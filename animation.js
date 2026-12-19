'use strict';
const poseKeys=['x','y','scale','opacity','rotation'],MAX_KEYS=32;
const fxDefaults=()=>({glow:0,echo:0,warp:0,grain:0});
let effects=fxDefaults(),fxCanvas=null,echoCanvas=null;
function poseOf(l){return Object.fromEntries(poseKeys.map(k=>[k,l[k]]))}
function animatedLayer(l,t){const keys=l.keyframes||[];if(!keys.length)return l;let a=keys[0],b=keys[keys.length-1];if(t<=a.t)return {...l,...poseOf(a)};if(t>=b.t)return {...l,...poseOf(b)};let i=1;while(keys[i].t<t)i++;a=keys[i-1];b=keys[i];let q=(t-a.t)/(b.t-a.t);if(l.ease!=='linear')q=q*q*(3-2*q);return {...l,...Object.fromEntries(poseKeys.map(k=>[k,a[k]+(b[k]-a[k])*q]))}}
function storeKeyframe(l,t){let k={t:Math.round(Math.max(0,t)*1000)/1000,...poseOf(l)},keys=l.keyframes||[],i=keys.findIndex(x=>Math.abs(x.t-k.t)<.0005);if(i>=0)keys[i]=k;else{if(keys.length>=MAX_KEYS)throw Error('최대 32개 키프레임');keys.push(k);keys.sort((a,b)=>a.t-b.t)}l.keyframes=keys;return k}
function activeLayers(t){return layers.filter(l=>l.visible).map(l=>animatedLayer(l,t)).flatMap((l,i)=>l.opacity>0?sceneLayers(l,t,i):[])}
function validKeyframes(l){return ['linear','smooth'].includes(l.ease)&&Array.isArray(l.keyframes)&&l.keyframes.length<=MAX_KEYS&&l.keyframes.every((k,i)=>k&&validNumber(k.t,0,86400)&&(!i||k.t>l.keyframes[i-1].t)&&validNumber(k.x,-.5,.5)&&validNumber(k.y,-.5,.5)&&validNumber(k.scale,.15,2)&&validNumber(k.opacity,0,1)&&validNumber(k.rotation,-180,180))}
function refreshAnimation(){
 const l=layers[selectedLayer];$('keyEase').value=l.ease||'smooth';const list=$('keyList');list.replaceChildren();
 for(const [i,k] of (l.keyframes||[]).entries()){let row=document.createElement('div');row.className='key-row';let b=document.createElement('button');b.textContent=fmt(k.t)+' · '+k.t.toFixed(2)+'s';b.title='이 포즈로 이동';b.onclick=()=>{if(recording||helperBusy||liveCapture)return;pause();if(buffer)baseOffset=clamp(k.t,0,buffer.duration);Object.assign(l,poseOf(k));refreshLayers();dirty=true};let del=document.createElement('button');del.textContent='×';del.title='키프레임 삭제';del.onclick=()=>{if(recording||helperBusy)return;l.keyframes.splice(i,1);customLayout();refreshAnimation()};row.append(b,del);list.append(row)}
 $('keyCount').textContent=(l.keyframes||[]).length+' / '+MAX_KEYS;
}
function setFxUI(){for(let k of Object.keys(effects)){$('fx'+k).value=effects[k];$('fx'+k+'Val').textContent=Math.round(effects[k]*100)+'%'}}
function initAnimation(){
 $('keyAdd').onclick=()=>{if(recording||helperBusy||liveCapture||!buffer)return;try{pause();storeKeyframe(layers[selectedLayer],position());customLayout();refreshAnimation();$('keyStatus').textContent='포즈 저장 · '+fmt(position())}catch(e){$('keyStatus').textContent=e.message}};
 $('keyClear').onclick=()=>{if(recording||helperBusy)return;layers[selectedLayer].keyframes=[];customLayout();refreshAnimation()};
 $('keyEase').onchange=()=>{if(recording||helperBusy)return;layers[selectedLayer].ease=$('keyEase').value;customLayout()};
 for(let k of Object.keys(effects))$('fx'+k).oninput=()=>{if(recording||helperBusy)return;effects[k]=clamp(Number($('fx'+k).value));$('fx'+k+'Val').textContent=Math.round(effects[k]*100)+'%';customLayout()};
 $('fxReset').onclick=()=>{if(recording||helperBusy)return;effects=fxDefaults();setFxUI();customLayout()};setFxUI();refreshAnimation();
}
function hasFx(){return Object.values(effects).some(v=>v>0)}
function postProcess(c,w,h,t){
 if(!hasFx())return;const S=Math.min(w,h);
 // Echo: deterministic historical layer poses and audio, not accumulated playback state.
 if(effects.echo>0){for(let j=3;j>=1;j--){let tt=t-j*.08;if(tt<0)continue;const history=activeLayers(tt);if(history.some(l=>l.mask?.kind==='previous'||l.layerShadow>0)){
 if(!echoCanvas)echoCanvas=document.createElement('canvas');if(echoCanvas.width!==w)echoCanvas.width=w;if(echoCanvas.height!==h)echoCanvas.height=h;const ec=echoCanvas.getContext('2d');ec.clearRect(0,0,w,h);drawCPU(ec,w,h,tt,history,false);c.save();c.globalAlpha=effects.echo*.15/j;c.drawImage(echoCanvas,0,0);c.restore();continue;
 }c.save();for(let l of history){let img=renderLayer(w,h,tt,l);c.save();c.translate(w*(.5+l.x),h*(.5+l.y));c.rotate(l.rotation*Math.PI/180);c.scale(l.scale,l.scale);c.globalCompositeOperation='source-over';c.globalAlpha=l.opacity*effects.echo*(.15/j);c.drawImage(img,-w*.5,-h*.5,w,h);c.restore()}c.restore()}}
 if(!fxCanvas)fxCanvas=document.createElement('canvas');if(fxCanvas.width!==w)fxCanvas.width=w;if(fxCanvas.height!==h)fxCanvas.height=h;let x=fxCanvas.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(c.canvas,0,0);
 if(effects.warp>0){c.clearRect(0,0,w,h);let rows=64,bh=h/rows;for(let i=0;i<rows;i++){let y=Math.floor(i*bh),y2=Math.min(h,Math.ceil((i+1)*bh)),dx=Math.sin(i*.26+t*2)*S*.028*effects.warp;c.drawImage(fxCanvas,0,y,w,y2-y,dx,y,w,y2-y);if(dx>0)c.drawImage(fxCanvas,0,y,1,y2-y,0,y,dx,y2-y);else if(dx<0)c.drawImage(fxCanvas,w-1,y,1,y2-y,w+dx,y,-dx,y2-y)}}
 if(effects.glow>0){x.clearRect(0,0,w,h);x.drawImage(c.canvas,0,0);c.save();c.globalAlpha=effects.glow*.6;c.filter='blur('+Math.max(1,S*.017*effects.glow)+'px)';c.drawImage(fxCanvas,0,0);c.restore()}
 if(effects.grain>0){let rng=random(7961),n=Math.round(Math.min(22000,w*h/75)),r=Math.max(1,S*.0011);c.save();c.globalAlpha=effects.grain*.12;c.globalCompositeOperation='source-atop';for(let i=0;i<n;i++){c.fillStyle=i%2?'#000000':'#ffffff';c.fillRect(rng()*w,rng()*h,r,r)}c.restore()}
}
