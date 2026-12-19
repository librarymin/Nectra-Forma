'use strict';
// Ordered, reusable image passes. Canvas implementation is the reference backend;
// each pass consumes a distinct snapshot so ordering and export are deterministic.
const effectRegistry={
 mirror:{label:'Mirror',apply(c,s,w,h,a,t){c.save();c.translate(w,0);c.scale(-1,1);c.globalAlpha=a;c.drawImage(s,0,0);c.restore()}},
 repeat:{label:'Repeat',apply(c,s,w,h,a,t){const dx=w*.16*a,dy=h*.13*a;c.save();c.globalAlpha=.43*a;c.drawImage(s,-dx,-dy);c.drawImage(s,dx,dy);c.restore()}},
 warp:{label:'Fluid warp',apply(c,s,w,h,a,t){c.clearRect(0,0,w,h);let n=76;for(let j=0;j<n;j++){let y=Math.floor(j*h/n),y1=Math.floor((j+1)*h/n),d=Math.sin(j*.18+t*.7)*Math.min(w,h)*.045*a;if(y1>y)c.drawImage(s,0,y,w,y1-y,d,y,w,y1-y)}}},
 twist:{label:'Twist',apply(c,s,w,h,a,t){c.clearRect(0,0,w,h);let n=80;for(let j=0;j<n;j++){let y=Math.floor(j*h/n),y1=Math.floor((j+1)*h/n),d=Math.sin((j/n-.5)*Math.PI*2+t*.35)*w*.055*a;if(y1>y)c.drawImage(s,0,y,w,y1-y,d,y,w,y1-y)}}},
 echo:{label:'Spatial echo',apply(c,s,w,h,a,t){c.save();for(let i=3;i>=1;i--){c.globalAlpha=a*.17/i;let k=1+i*.037*a;c.drawImage(s,(w-w*k)/2+i*w*.013,(h-h*k)/2-i*h*.009,w*k,h*k)}c.restore()}},
 bloom:{label:'Soft bloom',apply(c,s,w,h,a){c.save();c.filter='blur('+Math.max(.6,Math.min(w,h)*.014*a)+'px)';c.globalAlpha=.65*a;c.drawImage(s,0,0);c.restore()}},
 blur:{label:'Soft focus',apply(c,s,w,h,a){c.clearRect(0,0,w,h);c.save();c.filter='blur('+Math.max(.6,Math.min(w,h)*.010*a)+'px)';c.drawImage(s,0,0);c.restore()}},
 chromatic:{label:'Chromatic split',apply(c,s,w,h,a){let d=Math.max(1,Math.min(w,h)*.007*a);c.save();c.globalAlpha=.32*a;c.filter='hue-rotate(70deg)';c.drawImage(s,-d,0);c.filter='hue-rotate(290deg)';c.drawImage(s,d,0);c.restore()}},
 tone:{label:'Color wash',apply(c,s,w,h,a){c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=a*.35;let p=getPalette().colors;c.fillStyle=inkGradient(c,0,0,w,h,[p[0],p[2],p[3]]);c.fillRect(0,0,w,h);c.restore()}},
 grain:{label:'Fine grain',apply(c,s,w,h,a){let rng=random(7182),n=Math.min(15000,Math.round(w*h/70)),r=Math.max(.7,Math.min(w,h)*.0008);c.save();c.globalCompositeOperation='source-atop';for(let j=0;j<n;j++){c.fillStyle=j%2?'#000':'#fff';c.globalAlpha=a*(.04+.13*rng());c.fillRect(rng()*w,rng()*h,r,r)}c.restore()}},
 halftone:{label:'Halftone',apply(c,s,w,h,a){let step=Math.max(3,Math.min(w,h)*.012);c.save();c.globalCompositeOperation='source-atop';c.fillStyle=getPalette().colors[0];c.globalAlpha=.20*a;for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step){c.beginPath();c.arc(x,y,step*(.08+.12*a),0,Math.PI*2);c.fill()}c.restore()}},
 vignette:{label:'Vignette',apply(c,s,w,h,a){c.save();c.globalCompositeOperation='source-atop';let g=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.28,w/2,h/2,Math.max(w,h)*.65);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+(.25*a)+')');c.fillStyle=g;c.fillRect(0,0,w,h);c.restore()}}
 ,
 kaleido:{label:'Kaleidoscope',apply(c,s,w,h,a){c.save();c.globalAlpha=a*.52;for(let i=1;i<=5;i++){c.save();c.translate(w/2,h/2);c.rotate(i*Math.PI/3);if(i%2)c.scale(-1,1);c.drawImage(s,-w/2,-h/2);c.restore()}c.restore()}},
 lens:{label:'Lens curvature',apply(c,s,w,h,a){c.clearRect(0,0,w,h);const n=90;for(let i=0;i<n;i++){let y=Math.floor(i*h/n),y1=Math.floor((i+1)*h/n),k=1+a*.24*Math.pow((i/n-.5)*2,2);if(y1>y)c.drawImage(s,0,y,w,y1-y,(1-k)*w/2,y,w*k,y1-y)}}},
 duotone:{label:'Duotone',apply(c,s,w,h,a){c.save();c.globalAlpha=a;c.filter='grayscale(1)';c.drawImage(s,0,0);c.filter='none';c.globalCompositeOperation='source-atop';c.globalAlpha=a*.27;c.fillStyle=getPalette().colors[0];c.fillRect(0,0,w,h);c.restore()}},
 dither:{label:'Print dither',apply(c,s,w,h,a){const q=Math.max(2,Math.min(w,h)*.004);c.save();c.globalCompositeOperation='source-atop';c.fillStyle=getPalette().colors[0];c.globalAlpha=a*.22;for(let y=0;y<h;y+=q*2)for(let x=0;x<w;x+=q*2)c.fillRect(x+(Math.round(y/q)%4?q:0),y,q,q);c.restore()}},
 halation:{label:'Halation',apply(c,s,w,h,a){c.save();c.globalAlpha=a*.40;c.filter='blur('+Math.max(1,Math.min(w,h)*.017*a)+'px) sepia(.65)';c.drawImage(s,0,0);c.restore()}},
 paper:{label:'Paper texture',apply(c,s,w,h,a){let rng=random(2765),n=Math.min(18000,Math.round(w*h/45)),r=Math.max(.8,Math.min(w,h)*.001);c.save();c.globalCompositeOperation='source-atop';for(let i=0;i<n;i++){c.fillStyle=i%2?'#302b24':'#fff';c.globalAlpha=a*(.06+.12*rng());c.fillRect(rng()*w,rng()*h,r*(1+rng()*2),r*.55)}c.restore()}}
};
const MAX_CHAIN=8;let masterChain=[],chainTarget='layer',chainScratch=null;
function cloneChain(chain){return (chain||[]).map(e=>({...e}))}
function validChain(chain){return Array.isArray(chain)&&chain.length<=MAX_CHAIN&&chain.every(e=>e&&Object.hasOwn(effectRegistry,e.type)&&validNumber(e.amount,0,1)&&typeof e.enabled==='boolean'&&['none','bass','mid','high','energy','hit'].includes(e.mod)&&validNumber(e.depth,0,1))}
function effectAmount(e,f){if(e.mod==='none')return e.amount;let band=(lo,hi)=>f.bands.slice(lo,hi).reduce((s,x)=>s+x,0)/(hi-lo);let v={bass:()=>band(0,12)*2,mid:()=>band(12,32)*2,high:()=>band(32,48)*2,energy:()=>f.rms*5,hit:()=>f.hit}[e.mod]();return clamp(e.amount+e.depth*clamp(v))}
function runEffectChain(c,w,h,t,chain,f,opaque=false){const passes=(chain||[]).filter(e=>e.enabled).map(e=>({type:e.type,amount:effectAmount(e,f)})).filter(e=>e.amount>0);if(!passes.length)return;if(gpuEffectChain(c,w,h,t,passes,opaque))return;fxBackend='Canvas 2D';fxFrameCPU++;if(!chainScratch)chainScratch=document.createElement('canvas');if(chainScratch.width!==w)chainScratch.width=w;if(chainScratch.height!==h)chainScratch.height=h;
 let s=chainScratch.getContext('2d');for(let e of passes){let a=e.amount;s.clearRect(0,0,w,h);s.drawImage(c.canvas,0,0);c.save();try{effectRegistry[e.type].apply(c,chainScratch,w,h,a,t)}finally{c.restore()}}
}
function currentChain(){return chainTarget==='master'?masterChain:layers[selectedLayer].chain||(layers[selectedLayer].chain=[])}
function chainLocked(){return !!(recording||helperBusy)}
function refreshChain(){const list=$('chainList');if(!list)return;list.replaceChildren();$('chainScope').value=chainTarget;let chain=currentChain();$('chainCount').textContent=chain.length+' / '+MAX_CHAIN;$('chainAdd').disabled=chain.length>=MAX_CHAIN||chainLocked();
 function make(tag,txt){let el=document.createElement(tag);if(txt)el.textContent=txt;return el}
 for(let [i,e] of chain.entries()){let row=make('div');row.className='fx-card';let head=make('div');head.className='fx-head';let label=make('strong',effectRegistry[e.type].label);let on=make('button',e.enabled?'ON':'OFF');on.title='효과 켜기/끄기';on.onclick=()=>{if(chainLocked())return;e.enabled=!e.enabled;customLayout();refreshChain()};let up=make('button','↑'),down=make('button','↓'),del=make('button','×');up.disabled=i===0;down.disabled=i===chain.length-1;function move(d){if(chainLocked())return;[chain[i],chain[i+d]]=[chain[i+d],chain[i]];customLayout();refreshChain()}up.onclick=()=>move(-1);down.onclick=()=>move(1);del.onclick=()=>{if(chainLocked())return;chain.splice(i,1);customLayout();refreshChain()};head.append(label,on,up,down,del);row.append(head);
 for(let [k,name] of [['amount','Amount'],['depth','Music depth']]){let line=make('label',name),input=make('input');input.type='range';input.min=0;input.max=1;input.step=.025;input.value=e[k];input.oninput=()=>{if(chainLocked())return;e[k]=Number(input.value);customLayout()};line.append(input);row.append(line)}
 let sel=make('select');for(let k of ['none','bass','mid','high','energy','hit']){let opt=make('option',k==='none'?'No modulation':k);opt.value=k;sel.append(opt)}sel.value=e.mod;sel.onchange=()=>{if(chainLocked())return;e.mod=sel.value;customLayout()};row.append(sel);list.append(row)}
}
function makeEffect(type,amount=.35,mod='none',depth=0){return {type,amount,mod,depth,enabled:true}}
const fxFinishes={
 optical:[['lens',.22],['chromatic',.30,'high',.16],['bloom',.34,'energy',.19],['grain',.16]],
 print:[['duotone',.27],['halftone',.18],['paper',.52],['vignette',.16]],
 dream:[['warp',.26,'bass',.22],['echo',.37],['halation',.43],['paper',.22]],
 prism:[['kaleido',.77],['chromatic',.22],['bloom',.28],['grain',.2]]
};
function initEffectChain(){
 fxPreference=prefsGet('fxBackend','auto')==='canvas'?'canvas':'auto';$('fxBackend').value=fxPreference;
 $('fxBackend').onchange=()=>{if(chainLocked()){$('fxBackend').value=fxPreference;return}fxPreference=$('fxBackend').value==='canvas'?'canvas':'auto';gpuFxError='';prefsSet('fxBackend',fxPreference);dirty=true};
 $('finishApply').onclick=()=>{if(chainLocked())return;let recipe=fxFinishes[$('finishPreset').value];if(!recipe)return;let chain=currentChain();chain.splice(0,chain.length,...recipe.map(([id,a,m,d])=>makeEffect(id,a,m||'none',d||0)));customLayout();refreshChain()};
for(let [id,e] of Object.entries(effectRegistry)){let o=document.createElement('option');o.value=id;o.textContent=e.label;$('chainType').append(o)}$('chainType').value='grain';$('chainScope').onchange=()=>{chainTarget=$('chainScope').value;refreshChain()};$('chainAdd').onclick=()=>{if(chainLocked()||currentChain().length>=MAX_CHAIN)return;let type=$('chainType').value;if(Object.hasOwn(effectRegistry,type)){currentChain().push(makeEffect(type));customLayout();refreshChain()}};$('chainClear').onclick=()=>{if(chainLocked())return;currentChain().splice(0);customLayout();refreshChain()};refreshChain()}
