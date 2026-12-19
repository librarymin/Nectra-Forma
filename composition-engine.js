'use strict';
// Local procedural alpha masks; separate scene-space previous-layer alpha matte.
const maskKinds=['none','radial','ring','linear','previous'];
const maskDefaults=()=>({kind:'none',x:0,y:0,size:.42,feather:.12,angle:0,invert:false});
const layerVisualDefaults=()=>({mask:maskDefaults(),layerPalette:-1,layerShadow:0});
function maskValid(m){return !!m&&maskKinds.includes(m.kind)&&validNumber(m.x,-.5,.5)&&validNumber(m.y,-.5,.5)&&validNumber(m.size,.05,.9)&&validNumber(m.feather,0,.4)&&validNumber(m.angle,-180,180)&&typeof m.invert==='boolean'}
function layerVisualValid(l){return maskValid(l.mask)&&Number.isInteger(l.layerPalette)&&l.layerPalette>=-1&&l.layerPalette<palettes.length&&validNumber(l.layerShadow,0,1)}
function layerPaletteFor(l){return Number.isInteger(l.layerPalette)&&l.layerPalette>=0?palettes[l.layerPalette]||getPalette():getPalette()}
function applyLocalMask(c,w,h,m){
 if(!m||m.kind==='none'||m.kind==='previous')return;
 const S=Math.min(w,h),x=w*(.5+m.x),y=h*(.5+m.y),r=m.size*S,soft=Math.max(.5,m.feather*S);
 const color=a=>'rgba(255,255,255,'+(m.invert?1-a:a)+')';
 let g,stops=[];
 if(m.kind==='radial'){
  const outer=r+soft;g=c.createRadialGradient(x,y,0,x,y,outer);
  stops=[[0,1],[r/outer,1],[1,0]];
 }else if(m.kind==='ring'){
  const inner=r*.63,outer=r+soft;
  g=c.createRadialGradient(x,y,0,x,y,outer);
  stops=[[0,0],[Math.max(0,inner-soft)/outer,0],[inner/outer,1],[r/outer,1],[1,0]];
 }else{
  const a=m.angle*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a);
  const center=r-S*.42;g=c.createLinearGradient(x+dx*(center-soft*.5),y+dy*(center-soft*.5),x+dx*(center+soft*.5),y+dy*(center+soft*.5));
  stops=[[0,1],[1,0]];
 }
 for(const [at,a] of stops)g.addColorStop(at,color(a));
 c.save();c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.fillStyle=g;c.fillRect(0,0,w,h);c.restore();
}
let layerMatteCanvases=[];
function matteBuffer(i,w,h){
 let can=layerMatteCanvases[i]||(layerMatteCanvases[i]=document.createElement('canvas'));
 if(can.width!==w)can.width=w;if(can.height!==h)can.height=h;const c=can.getContext('2d');c.clearRect(0,0,w,h);return can;
}
function drawTransformed(c,img,w,h,l,withShadow=false){
 c.save();c.translate(w*(.5+l.x),h*(.5+l.y));c.rotate(l.rotation*Math.PI/180);c.scale(l.scale,l.scale);
 c.globalAlpha=l.opacity;if(withShadow&&l.layerShadow>0){const S=Math.min(w,h);c.shadowColor='rgba(24,35,55,'+(.32*l.layerShadow)+')';c.shadowBlur=S*.035*l.layerShadow;c.shadowOffsetY=S*.018*l.layerShadow;c.shadowOffsetX=S*.006*l.layerShadow}
 c.drawImage(img,-w*.5,-h*.5,w,h);c.restore();
}
function compositeAdvanced(c,w,h,t,visible){
 // Previous means immediately preceding visible rendered pass (not the accumulated scene).
 // Two recyclable buffers, with opacity/transform already applied, avoid extra shader renders.
 let prior=null,idx=0;
 for(const l of visible){
  if(l.opacity<=0)continue;
  const can=matteBuffer(idx,w,h),ctx=can.getContext('2d'),img=renderLayer(w,h,t,l);
  drawTransformed(ctx,img,w,h,l);
  if(l.mask?.kind==='previous'){
   if(prior){ctx.save();ctx.globalCompositeOperation=l.mask.invert?'destination-out':'destination-in';ctx.drawImage(prior,0,0);ctx.restore()}
   else if(!l.mask.invert)ctx.clearRect(0,0,w,h);
  }
  c.save();c.globalCompositeOperation=l.blend;if(l.layerShadow>0){const S=Math.min(w,h);c.shadowColor='rgba(24,35,55,'+(.32*l.layerShadow)+')';c.shadowBlur=S*.035*l.layerShadow;c.shadowOffsetY=S*.018*l.layerShadow;c.shadowOffsetX=S*.006*l.layerShadow}
  c.drawImage(can,0,0);c.restore();
  prior=can;idx=1-idx;
 }
}
function refreshLayerVisual(){
 const l=layers[selectedLayer],m=l.mask||maskDefaults();$('maskKind').value=m.kind;$('maskInvert').checked=m.invert;
 for(const k of ['x','y','size','feather','angle']){const id='mask'+k[0].toUpperCase()+k.slice(1);$(id).value=m[k];$(id+'Val').textContent=k==='angle'?Math.round(m[k])+'°':Math.round(m[k]*100)+'%'}
 $('maskShapeControls').hidden=['none','previous'].includes(m.kind);
 $('maskInvert').disabled=m.kind==='none';$('layerPalette').value=String(l.layerPalette??-1);
 $('layerShadow').value=l.layerShadow??0;$('layerShadowVal').textContent=Math.round((l.layerShadow||0)*100)+'%';
}
function initLayerVisual(){
 const sel=$('layerPalette');for(let i=0;i<palettes.length;i++){let op=document.createElement('option');op.value=String(i);op.textContent=palettes[i].name;sel.append(op)}
 const safe=()=>!recording&&!helperBusy;
 $('maskKind').onchange=()=>{if(!safe()||!maskKinds.includes($('maskKind').value))return;layers[selectedLayer].mask.kind=$('maskKind').value;refreshLayerVisual();customLayout()};
 $('maskInvert').onchange=()=>{if(!safe())return;layers[selectedLayer].mask.invert=$('maskInvert').checked;customLayout()};
 for(const k of ['x','y','size','feather','angle']){const id='mask'+k[0].toUpperCase()+k.slice(1);$(id).oninput=()=>{if(!safe())return;let v=Number($(id).value),next={...layers[selectedLayer].mask,[k]:v};if(!maskValid(next))return;layers[selectedLayer].mask=next;refreshLayerVisual();customLayout()}}
 $('maskReset').onclick=()=>{if(!safe())return;layers[selectedLayer].mask=maskDefaults();refreshLayerVisual();customLayout()};
 $('layerPalette').onchange=()=>{if(!safe())return;const i=Number(sel.value);if(!Number.isInteger(i)||i<-1||i>=palettes.length)return;layers[selectedLayer].layerPalette=i;customLayout()};
 $('layerShadow').oninput=()=>{if(!safe())return;let v=Number($('layerShadow').value);if(!validNumber(v,0,1))return;layers[selectedLayer].layerShadow=v;refreshLayerVisual();customLayout()};
}
