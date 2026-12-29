'use strict';
// Studio workspace navigation, timeline, and deterministic per-layer frequency response.
const reactionDefaults=()=>({band:'full',gain:1,smooth:0,bass:1,mid:1,treble:1});
const reactionBands={full:[0,48],bass:[0,16],mid:[16,32],treble:[32,48]};
let timelineSignature='',timelineLast=-1,libraryGroup='motion',inspectorGroup='layer',leftGroup='library';
let timelineDragging=false,keyDrag=null;const reactionCache=new WeakMap();
function reactionValid(r){return !!r&&Object.hasOwn(reactionBands,r.band)&&validNumber(r.gain,0,3)&&validNumber(r.smooth,0,.5)&&['bass','mid','treble'].every(k=>validNumber(r[k],0,2))}
function reactiveFrame(f,t,r){
 if(!r||r.band==='full'&&r.gain===1&&r.smooth===0&&r.bass===1&&r.mid===1&&r.treble===1)return f;
 let a=(!liveCapture?sourceAnalysis():null),cached=null,idx=0;
 if(a&&a.frames.length&&t<a.frames.length*a.step){let sig=JSON.stringify(r),prev=reactionCache.get(r);if(!prev||prev.a!==a||prev.sig!==sig){prev={a,sig,frames:new Map()};reactionCache.set(r,prev)}idx=clamp(Math.floor(t/a.step),0,a.frames.length-1);cached=prev.frames;if(cached.has(idx))return cached.get(idx)}
 let base=f;
 if(r.smooth>0&&!liveCapture){if(a&&a.frames.length){let n=Math.min(14,Math.ceil(r.smooth/a.step)),b=Array(48).fill(0),sum=0,out={rms:0,hit:0,stereo:0,centroid:0};
  for(let i=0;i<=n;i++){let k=a.frames[clamp(Math.floor(t/a.step)-i,0,a.frames.length-1)],w=Math.exp(-3*i/Math.max(1,n));sum+=w;for(let j=0;j<48;j++)b[j]+=k.bands[j]*w;for(let name of Object.keys(out))out[name]+=(k[name]||0)*w}for(let name of Object.keys(out))out[name]/=sum;base={...out,bands:b.map(x=>x/sum)};
 }}
 let [lo,hi]=reactionBands[r.band],bands=base.bands.map((v,i)=>i<lo||i>=hi?0:clamp(v*r.gain*(i<16?r.bass:i<32?r.mid:r.treble),0,1.5));
 let orig=base.bands.reduce((s,x)=>s+x,0),next=bands.reduce((s,x)=>s+x,0),factor=orig>1e-8?next/orig:0;
 const out={...base,bands,rms:base.rms*factor,hit:clamp(base.hit*factor),stereo:base.stereo*factor};if(cached){if(cached.size>=4096)cached.delete(cached.keys().next().value);cached.set(idx,out);}return out;
}
function refreshReaction(){let r=layers[selectedLayer].reaction||reactionDefaults();$('reactBand').value=r.band;for(let k of ['gain','smooth','bass','mid','treble']){$('react'+k).value=r[k];$('react'+k+'Val').textContent=k==='smooth'?Math.round(r[k]*1000)+' ms':r[k].toFixed(2)+'×'}$('reactHint').textContent=liveCapture?'실시간 입력 · 평활화는 파일 분석에서만 적용':'주파수 반응 · 모션 및 주파수 기반 아트워크'}
function showLeft(group){leftGroup=group;for(let k of ['collections','library','source']){ $('left-'+k).hidden=k!==group;$('tab-'+k).classList.toggle('active',k===group);$('tab-'+k).setAttribute('aria-selected',String(k===group))}}
function showInspector(group){inspectorGroup=group;for(let k of ['layer','style','export']){$('inspector-'+k).hidden=k!==group;$('inspect-'+k).classList.toggle('active',k===group);$('inspect-'+k).setAttribute('aria-selected',String(k===group))}}
function filterLooks(){let q=$('lookSearch').value.trim().toLowerCase(),n=0;for(let m of modes){let tile=$('look-'+m[0]);let group=$('artCategory').value;let match=(m[1].toLowerCase().includes(q)||m[0].includes(q))&&(!group||group==='all'||(group==='legacy'&&!materialLooks.includes(m[0]))||visualGroup(m[0])===group);tile.hidden=!match;if(match&&m[3]===libraryGroup)n++}$('lookResults').textContent=(q||$('artCategory').value&&$('artCategory').value!=='all')?n+'개 검색 결과':''}
function timelineDuration(){return buffer?.duration||0}
function timelineGeometry(w,h){let left=Math.min(120,Math.max(74,w*.18)),end=w-12,top=20,wave=43,row=Math.max(12,Math.min(23,(h-top-wave-5)/Math.max(1,layers.length)));return {left,end,top,wave,row,span:Math.max(1,end-left)}}
function timelineX(t,d,g){return g.left+clamp(d?t/d:0)*g.span}
function timelineT(x,d,g){return clamp((x-g.left)/g.span)*d}
function timelineTicks(d,w){if(!d)return [0];let target=d/Math.max(2,Math.floor(w/82)),p=10**Math.floor(Math.log10(target)),step=[1,2,5,10].map(x=>x*p).find(v=>v>=target)||p*10,out=[];for(let x=0;x<=d+.001;x+=step)out.push(x);return out}
function timelineEnvelope(a,count){const list=a?.frames||[];if(!list.length)return [];let out=[];for(let i=0;i<count;i++){let start=Math.floor(i*list.length/count),end=Math.max(start+1,Math.ceil((i+1)*list.length/count)),v=0;for(let j=start;j<Math.min(end,list.length);j++)v=Math.max(v,list[j].rms||0);out.push(v)}return out}
let envAnalysis=null,envValues=[];
function timelineDraw(t,force=false){
 let el=$('timelineCanvas');if(!el?.getContext||!el.getBoundingClientRect)return;
 if(el.style)el.style.height=Math.min(225,76+layers.length*19)+'px';let rect=el.getBoundingClientRect();if(rect.width<10||rect.height<10)return;
 let w=Math.round(rect.width),h=Math.round(rect.height),d=timelineDuration(),sig=JSON.stringify([w,h,d,selectedLayer,layers.map(l=>[l.look,l.visible,l.keyframes.map(k=>k.t)]),theme]);
 if(!force&&sig===timelineSignature&&Math.abs(t-timelineLast)<.04&&envAnalysis===analysis)return;timelineSignature=sig;timelineLast=t;
 let px=Math.min(2,window.devicePixelRatio||1);if(el.width!==Math.round(w*px))el.width=Math.round(w*px);if(el.height!==Math.round(h*px))el.height=Math.round(h*px);
 let c=el.getContext('2d');c.setTransform(px,0,0,px,0,0);let g=timelineGeometry(w,h),dark=['night','graphite'].includes(theme),muted=dark?'#9baec4':'#687b90',ink=dark?'#cedded':'#344d66',line=dark?'#3a495a':'#d8e3ed',accent=dark?'#91c8f7':'#568cb9';c.clearRect(0,0,w,h);
 c.font='10px system-ui';c.textBaseline='middle';c.fillStyle=muted;c.fillText('Audio',8,g.top+g.wave/2);
 for(let k of timelineTicks(d,g.span)){let x=timelineX(k,d,g);c.strokeStyle=line;c.beginPath();c.moveTo(x,g.top-2);c.lineTo(x,h);c.stroke();c.fillStyle=muted;c.fillText(fmt(k),Math.min(x+3,w-40),10)}
 if(envAnalysis!==analysis){envAnalysis=analysis;envValues=timelineEnvelope(analysis,600)}
 let baseline=g.top+g.wave/2;c.fillStyle=dark?'#34465d':'#e5eef7';c.fillRect(g.left,g.top,g.span,g.wave-3);c.strokeStyle=line;c.beginPath();c.moveTo(g.left,baseline);c.lineTo(g.end,baseline);c.stroke();
 if(envValues.length){let max=Math.max(.12,...envValues);let bw=g.span/envValues.length;for(let i=0;i<envValues.length;i++){let x=g.left+i*bw,v=Math.max(1,envValues[i]/max*(g.wave-7));c.fillStyle=x<=timelineX(t,d,g)?accent:dark?'#63778e':'#9ab5cc';c.fillRect(x,baseline-v/2,Math.max(.65,bw*.83),v)}}else{c.fillStyle=muted;c.fillText(liveCapture?'LIVE · 실시간 입력':'음원을 불러오면 파형이 표시됩니다',g.left+8,baseline)}
 for(let i=layers.length-1;i>=0;i--){let l=layers[i],r=layers.length-1-i,y=g.top+g.wave+r*g.row; c.fillStyle=i===selectedLayer?(dark?'#304b69':'#e2eef9'):(dark?'#222d3c':'#edf2f7');c.fillRect(g.left,y+1,g.span,g.row-2);c.fillStyle=ink;c.save();c.beginPath();c.rect(3,y,g.left-9,g.row);c.clip();c.fillText((l.visible?'':'◌ ')+lookName(l.look),8,y+g.row/2);c.restore();
  let keys=l.keyframes||[];if(keys.length>1){c.strokeStyle=accent;c.lineWidth=1;c.beginPath();c.moveTo(timelineX(keys[0].t,d,g),y+g.row/2);c.lineTo(timelineX(keys.at(-1).t,d,g),y+g.row/2);c.stroke()}for(let k of keys){if(k.t>d)continue;let x=timelineX(k.t,d,g),yy=y+g.row/2,r=4;c.fillStyle=i===selectedLayer?accent:muted;c.beginPath();c.moveTo(x,yy-r);c.lineTo(x+r,yy);c.lineTo(x,yy+r);c.lineTo(x-r,yy);c.closePath();c.fill()}}
 if(d){let x=timelineX(t,d,g);c.strokeStyle=accent;c.lineWidth=1.4;c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();c.fillStyle=accent;c.fillRect(x-3,0,6,5)}
 $('timelineInfo').textContent=d?fmt(t)+' / '+fmt(d):liveCapture?'LIVE':'00:00 / 00:00';
}
function seekTimeline(t,wasPlaying=false){if(!buffer||recording||helperBusy||liveCapture||loading)return;pause();baseOffset=clamp(t,0,buffer.duration);dirty=true;if(wasPlaying&&baseOffset<buffer.duration)startSource(baseOffset,gain);timelineDraw(baseOffset,true)}
function timelinePointer(e,initial){let el=$('timelineCanvas'),r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,g=timelineGeometry(r.width,r.height),d=timelineDuration();if(!d||recording||helperBusy||liveCapture||loading)return;
 if(initial&&y>=g.top+g.wave){let row=Math.floor((y-g.top-g.wave)/g.row),i=layers.length-1-row;if(i>=0&&i<layers.length){selectedLayer=i;let key=layers[i].keyframes.find(k=>k.t<=d&&Math.abs(timelineX(k.t,d,g)-x)<=8);if(key){seekTimeline(key.t);Object.assign(layers[i],poseOf(key));refreshLayers();keyDrag={layer:layers[i],key,old:key.t,startX:x};if(el.setPointerCapture)el.setPointerCapture(e.pointerId);timelineDraw(key.t,true);return}refreshLayers();if(x<g.left){timelineDraw(position(),true);return}}}
 if(!initial&&keyDrag){if(Math.abs(x-keyDrag.startX)<3&&keyDrag.key.t===keyDrag.old)return;let keys=keyDrag.layer.keyframes,t=Math.round(timelineT(x,d,g)*1000)/1000;let others=keys.filter(k=>k!==keyDrag.key);if(others.some(k=>Math.abs(k.t-t)<.001))return;keyDrag.key.t=t;keys.sort((a,b)=>a.t-b.t);customLayout();seekTimeline(t);refreshAnimation();timelineDraw(t,true);return}
 if(x>=g.left){timelineDragging=true;seekTimeline(timelineT(x,d,g));if(initial&&el.setPointerCapture)el.setPointerCapture(e.pointerId)}
}
function initStudioUI(){
 $('artCategory').onchange=filterLooks;
 for(let k of ['collections','library','source'])$('tab-'+k).onclick=()=>showLeft(k);
 for(let k of ['layer','style','export'])$('inspect-'+k).onclick=()=>showInspector(k);
 $('quickOpen').onclick=()=>{if(document.documentElement.dataset.focus==='1')$('focusMode').onclick();showLeft('source');$('drop').onclick()};$('quickExport').onclick=()=>{if(document.documentElement.dataset.focus==='1')$('focusMode').onclick();showInspector('export')};$('lookSearch').oninput=filterLooks;
 $('focusMode').onclick=()=>{let active=document.documentElement.dataset.focus==='1';document.documentElement.dataset.focus=active?'0':'1';$('focusMode').textContent=active?'집중 보기':'편집 보기';dirty=true;timelineSignature=''};
 $('reactBand').onchange=()=>{if(recording||helperBusy)return;layers[selectedLayer].reaction.band=$('reactBand').value;customLayout();refreshReaction()};
 for(let k of ['gain','smooth','bass','mid','treble'])$('react'+k).oninput=()=>{if(recording||helperBusy)return;layers[selectedLayer].reaction[k]=Number($('react'+k).value);customLayout();refreshReaction()};
 $('reactReset').onclick=()=>{if(recording||helperBusy)return;layers[selectedLayer].reaction=reactionDefaults();refreshReaction();customLayout()};
 const el=$('timelineCanvas');let keyBefore=null;el.onpointerdown=e=>{const before=editingAllowed()?editSnapshot():null;timelinePointer(e,true);keyBefore=keyDrag?before:null};el.onpointermove=e=>{if(timelineDragging||keyDrag)timelinePointer(e,false)};el.onpointerup=el.onpointercancel=()=>{if(keyBefore&&keyDrag&&keyDrag.old!==keyDrag.key.t)historyCommit(keyBefore);keyBefore=null;timelineDragging=false;keyDrag=null};
 $('timelineKey').onclick=()=>{showInspector('layer');$('keyAdd').onclick()};$('timelineKey').title='현재 재생 위치에 선택 레이어의 포즈 저장';
 $('timelinePrev').onclick=()=>{let a=layers[selectedLayer].keyframes.filter(k=>k.t<position()-.001);if(a.length){let k=a.at(-1);seekTimeline(k.t);Object.assign(layers[selectedLayer],poseOf(k));refreshLayers()}};
 $('timelineNext').onclick=()=>{let k=layers[selectedLayer].keyframes.find(k=>k.t>position()+.001&&k.t<=timelineDuration());if(k){seekTimeline(k.t);Object.assign(layers[selectedLayer],poseOf(k));refreshLayers()}};
 $('modeCount').textContent=modes.length+' looks';$('motionTab').textContent='Motion · '+modes.filter(m=>m[3]==='motion').length;$('artTab').textContent='Artwork · '+modes.filter(m=>m[3]==='art').length;
 showLeft('collections');showInspector('layer');refreshReaction();initCollections();initCanvasEditing();initHistory();
}

// v0.19: scene-only editing history. Media buffers never enter history.
const HISTORY_LIMIT=40;
let editUndo=[],editRedo=[],editPending=null,editBaseline=null,historyApplying=false,historyButtonSig='';
function editingAllowed(){return !recording&&!helperBusy&&!loading&&!liveCapture}
function editSnapshot(){
 const scene=JSON.parse(JSON.stringify(sceneState()));delete scene.stems;delete scene.midiOffset;delete scene.midiChannel;
 return {scene,layer:selectedLayer,template:$('template').value,paletteIndex:palette,paletteName:getPalette().name};
}
function sameEdit(a,b){return !!a&&!!b&&JSON.stringify(a.scene)===JSON.stringify(b.scene)}
function historyButtons(){
 const locked=!editingAllowed(),centerLocked=locked||!canEditCanvas(),sig=[locked,centerLocked,editUndo.length,editRedo.length].join(':');if(sig===historyButtonSig)return;historyButtonSig=sig;$('canvasTool').disabled=locked;$('centerLayer').disabled=centerLocked;$('undoEdit').disabled=locked||!editUndo.length;$('redoEdit').disabled=locked||!editRedo.length;
 $('historyInfo').textContent=editUndo.length+' / '+HISTORY_LIMIT;
}
function historyReset(){editUndo=[];editRedo=[];editPending=null;editBaseline=editSnapshot();historyButtons()}
function historyCommit(before){
 if(historyApplying||!before)return false;const after=editSnapshot();editBaseline=after;
 if(sameEdit(before,after)){historyButtons();return false}
 editUndo.push(before);if(editUndo.length>HISTORY_LIMIT)editUndo.shift();editRedo=[];historyButtons();return true;
}
function historyRestore(s){
 historyApplying=true;try{
  const state=JSON.parse(JSON.stringify(s.scene));state.stems=stemSettingsSnapshot();state.midiOffset=midiOffset;state.midiChannel=midiChannel;
  applyScene(state);selectedLayer=clamp(s.layer,0,layers.length-1);
  if(Number.isInteger(s.paletteIndex)&&s.paletteIndex>=0&&s.paletteIndex<palettes.length){palette=s.paletteIndex;$('paletteName').textContent=getPalette().name;document.querySelectorAll('.swatch').forEach((x,j)=>x.classList.toggle('active',palette===j));prefsSet('palette',palette)}
  else if(customPalette){customPalette.name=s.paletteName||'Custom';prefsSet('custom',customPalette);$('paletteName').textContent=customPalette.name}
  $('template').value=s.template||'custom';showGroup(modes.find(m=>m[0]===layers[selectedLayer].look)[3]);refreshLayers();editBaseline=editSnapshot();
 }finally{historyApplying=false}
}
function historyFlush(){if(editPending){let before=editPending.before;editPending=null;historyCommit(before)}}
function historyStep(dir){
 if(!editingAllowed()||canvasGesture)return false;historyFlush();const from=dir<0?editUndo:editRedo,to=dir<0?editRedo:editUndo;
 if(!from.length)return false;const current=editSnapshot(),next=from.pop();to.push(current);
 try{historyRestore(next)}catch(e){to.pop();from.push(next);$('status').textContent='작업 이력 복원 실패: '+e.message;return false}
 historyButtons();return true;
}
const editFieldIds=new Set(['ratio','template','layerSource','layerBlend','artEngine','artReveal','artStroke','artFlow','artTexture','artSeed','subtitle','caption','labels','transparent','showSubtitle','showBpm','showKey','showDuration','typography','fontSize','posterBorder','backgroundStyle','intensity','density','bgColor','color0','color1','color2','color3','autoScene','sceneInterval','sceneFade','keyEase','materialLighting','motionStyle','motionDepth','motionInertia','maskKind','maskInvert','maskX','maskY','maskSize','maskFeather','maskAngle','layerPalette','layerShadow','reactBand','reactgain','reactsmooth','reactbass','reactmid','reacttreble','layerScale','layerOpacity','layerX','layerY','layerRot','fxglow','fxecho','fxwarp','fxgrain']);
const editButtonIds=new Set(['addLayer','duplicateLayer','removeLayer','layerDown','layerUp','resetTransform','randomSeed','motionReset','maskReset','reactReset','fxReset','keyAdd','keyClear','timelineKey','resetPalette','chainAdd','chainClear','finishApply']);
function trackedField(el){return !!el&&(editFieldIds.has(el.id)||!!el.closest?.('.fx-card input,.fx-card select'))}
function trackedButton(el){return !!el&&(editButtonIds.has(el.id)||!!el.closest?.('[data-edition],.mode,.swatch,.layer-row button,.key-row button,.fx-card button'))}
function beginEdit(el){
 if(!editingAllowed()||historyApplying)return;
 if(editPending?.el===el)return;historyFlush();editPending={el,before:editSnapshot()};
}
function initHistory(){
 $('undoEdit').onclick=()=>historyStep(-1);$('redoEdit').onclick=()=>historyStep(1);
 if(document.addEventListener){
  const beforeField=e=>{if(trackedField(e.target))beginEdit(e.target)};
  document.addEventListener('pointerdown',beforeField,true);document.addEventListener('focusin',beforeField,true);document.addEventListener('keydown',beforeField,true);
  document.addEventListener('input',e=>{if(trackedField(e.target)&&editingAllowed()&&!editPending)editPending={el:e.target,before:editBaseline||editSnapshot()}});
  document.addEventListener('change',e=>{if(trackedField(e.target)){if(!editPending)editPending={el:e.target,before:editBaseline};historyFlush()}});
  document.addEventListener('focusout',e=>{if(editPending?.el===e.target)historyFlush()});
  document.addEventListener('click',e=>{let b=e.target.closest?.('button');if(trackedButton(b))beginEdit(b)},true);
  document.addEventListener('click',e=>{let b=e.target.closest?.('button');if(b&&editPending?.el===b)historyFlush()});
  document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||!editingAllowed()||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||e.target?.isContentEditable)return;
   if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();historyStep(e.key.toLowerCase()==='y'||e.shiftKey?1:-1)}
   else if(e.target?.tagName!=='BUTTON'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&canvasTool()!=='view'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();nudgeLayer(e.key,e.shiftKey?.025:.005)}
  });
 }
 historyReset();
}
// Direct editing is a view-only tool. Guide elements never touch the exported canvas.
let canvasGesture=null,guideSignature='',collectionFavorites=new Set();
function canvasTool(){return ['move','scale','rotate'].includes($('canvasTool').value)?$('canvasTool').value:'view'}
function canvasDisplayRect(r,w,h){
 const scale=Math.min(r.width/w,r.height/h),width=w*scale,height=h*scale;
 return {left:r.left+(r.width-width)/2,top:r.top+(r.height-height)/2,width,height};
}
function gesturePose(base,tool,dx,dy,snap){
 const out={...base};
 if(tool==='move'){out.x=clamp(base.x+dx,-.5,.5);out.y=clamp(base.y+dy,-.5,.5);if(snap){if(Math.abs(out.x)<.018)out.x=0;if(Math.abs(out.y)<.018)out.y=0}}
 else if(tool==='scale')out.scale=clamp(base.scale*Math.exp((dx-dy)*2),.15,2);
 else if(tool==='rotate'){let a=clamp(base.rotation+dx*360,-180,180);out.rotation=snap?Math.round(a/15)*15:a}
 return out;
}
function canEditCanvas(){
 const l=layers[selectedLayer];return editingAllowed()&&!playing&&document.documentElement.dataset.focus!=='1'&&l?.visible&&(!l.keyframes.length||!!buffer);
}
function refreshCanvasGuide(){
 const overlay=$('canvasOverlay'),stage=$('artStage');if(!preview.getBoundingClientRect||!stage.getBoundingClientRect)return;
 const tool=canvasTool(),grid=$('canvasGuides').checked,focus=document.documentElement.dataset.focus==='1';
 let edit=tool!=='view'&&canEditCanvas()&&!focus,show=!focus&&(grid||edit);
 if(!show){if(guideSignature!=='hidden'){guideSignature='hidden';overlay.hidden=true;preview.style.cursor='default';preview.style.touchAction='auto'}return}
 const r=canvasDisplayRect(preview.getBoundingClientRect(),preview.width,preview.height),sr=stage.getBoundingClientRect();
 const l=layers[selectedLayer],pose=l?animatedLayer(l,position()):null;
 let sig=JSON.stringify([r,sr.left,sr.top,show,edit,grid,pose?.x,pose?.y,pose?.scale,pose?.rotation,selectedLayer,tool]);
 if(sig===guideSignature)return;guideSignature=sig;overlay.hidden=!show;preview.style.cursor=edit?(tool==='move'?'grab':tool==='scale'?'nwse-resize':'ew-resize'):'default';preview.style.touchAction=edit?'none':'auto';
 if(!show)return;Object.assign(overlay.style,{left:r.left-sr.left+'px',top:r.top-sr.top+'px',width:r.width+'px',height:r.height+'px'});
 $('guideGrid').hidden=!grid;const box=$('guideSelection');box.hidden=!edit;
 if(edit){Object.assign(box.style,{left:(.5+pose.x)*100+'%',top:(.5+pose.y)*100+'%',width:pose.scale*100+'%',height:pose.scale*100+'%',transform:'translate(-50%,-50%) rotate('+pose.rotation+'deg)'});$('guideLabel').textContent=lookName(l.look)}
}
function canvasEditStart(e){
 if(canvasTool()==='view'||!canEditCanvas()||e.button!==0)return;
 const l=layers[selectedLayer],r=canvasDisplayRect(preview.getBoundingClientRect(),preview.width,preview.height);
 if(r.width<1||r.height<1)return;const t=position(),keys=l.keyframes.map(k=>({...k}));
 if(keys.length>=MAX_KEYS&&!keys.some(k=>Math.abs(k.t-Math.round(t*1000)/1000)<.0005)){$('canvasHint').textContent='키프레임 한도에 도달했습니다.';return}
 historyFlush();e.preventDefault();canvasGesture={id:e.pointerId,layer:l,index:selectedLayer,t,r,tool:canvasTool(),x:e.clientX,y:e.clientY,original:poseOf(l),keys,base:poseOf(animatedLayer(l,t)),before:editSnapshot(),moved:false};
 preview.focus?.({preventScroll:true});preview.setPointerCapture?.(e.pointerId);preview.style.cursor='grabbing';
}
function canvasEditMove(e){
 const g=canvasGesture;if(!g||e.pointerId!==g.id||!canEditCanvas()||layers[g.index]!==g.layer)return;
 const dx=(e.clientX-g.x)/g.r.width,dy=(e.clientY-g.y)/g.r.height;if(!g.moved&&Math.abs(dx)+Math.abs(dy)<.002)return;
 g.moved=true;Object.assign(g.layer,gesturePose(g.base,g.tool,dx,dy,$('canvasSnap').checked||e.shiftKey));
 if(g.keys.length)storeKeyframe(g.layer,g.t);
 customLayout();for(const [id,key,val,format] of transforms){$(id).value=g.layer[key];$(val).textContent=format(g.layer[key])}refreshCanvasGuide();
}
function canvasEditEnd(e,cancel=false){
 let g=canvasGesture;if(!g||e.pointerId!==g.id)return;canvasGesture=null;
 if(cancel&&g.moved){Object.assign(g.layer,g.original);g.layer.keyframes=g.keys;$('template').value=g.before.template;dirty=true}
 else if(g.moved)historyCommit(g.before);
 if(preview.hasPointerCapture?.(e.pointerId))preview.releasePointerCapture(e.pointerId);refreshLayers();guideSignature='';refreshCanvasGuide();
}
function changeCanvasPose(fn){
 if(!canEditCanvas())return false;historyFlush();const l=layers[selectedLayer],t=position(),before=editSnapshot();
 if(l.keyframes.length>=MAX_KEYS&&!l.keyframes.some(k=>Math.abs(k.t-Math.round(t*1000)/1000)<.0005))return false;
 Object.assign(l,fn(poseOf(animatedLayer(l,t))));if(l.keyframes.length)storeKeyframe(l,t);customLayout();refreshLayers();historyCommit(before);return true;
}
function nudgeLayer(key,step){return changeCanvasPose(p=>({...p,x:clamp(p.x+(key==='ArrowRight'?step:key==='ArrowLeft'?-step:0),-.5,.5),y:clamp(p.y+(key==='ArrowDown'?step:key==='ArrowUp'?-step:0),-.5,.5)}))}
function initCanvasEditing(){
 for(const id of ['canvasTool','canvasGuides','canvasSnap'])$(id).onchange=()=>{guideSignature='';$('canvasHint').textContent=canvasTool()==='view'?'View only':'선택 레이어 드래그 · 방향키 이동 · 정지 상태에서 편집';refreshCanvasGuide()};
 $('centerLayer').onclick=()=>changeCanvasPose(p=>({...p,x:0,y:0}));
 preview.onpointerdown=canvasEditStart;preview.onpointermove=canvasEditMove;preview.onpointerup=e=>canvasEditEnd(e);preview.onpointercancel=e=>canvasEditEnd(e,true);preview.onlostpointercapture=e=>canvasEditEnd(e,true);
}
function collectionMatches(item,q,favoritesOnly,favorites){
 return (!favoritesOnly||favorites.has(item.id))&&(!q||(item.label+' '+item.id+' '+item.group+' '+item.ratio).toLowerCase().includes(q));
}
function filterCollections(){
 const q=$('collectionSearch').value.trim().toLowerCase(),fav=$('collectionFavorites').checked;let count=0;
 for(const card of document.querySelectorAll('[data-collection]')){const id=card.dataset.collection,a=artTemplates[id];if(!a)continue;
  const match=collectionMatches({id,label:a.label,group:card.dataset.group,ratio:a.ratio},q,fav,collectionFavorites);card.hidden=!match;if(match)count++;
  const star=card.querySelector('[data-favorite]');if(star){const on=collectionFavorites.has(id);star.textContent=on?'★':'☆';star.setAttribute('aria-pressed',String(on));star.title=on?'즐겨찾기 해제':'즐겨찾기 추가'}
 }
 $('collectionCount').textContent=count+' / '+Object.keys(artTemplates).length;
}
function toggleCollectionFavorite(id){if(!Object.hasOwn(artTemplates,id))return false;if(collectionFavorites.has(id))collectionFavorites.delete(id);else collectionFavorites.add(id);prefsSet('collectionFavorites',[...collectionFavorites]);filterCollections();return true}
function initCollections(){
 const saved=prefsGet('collectionFavorites',[]);collectionFavorites=new Set(Array.isArray(saved)?saved.filter(id=>Object.hasOwn(artTemplates,id)):[]);
 $('collectionSearch').oninput=$('collectionFavorites').onchange=filterCollections;
 for(const star of document.querySelectorAll('[data-favorite]'))star.onclick=()=>toggleCollectionFavorite(star.dataset.favorite);
 filterCollections();
}

// v0.20: recover project settings locally without storing media or silently
// replacing a previous draft before the owner has chosen Restore / Discard.
const RECOVERY_KEY='forma.v020.recovery',RECOVERY_LIMIT=160000;
let recoveryEnabled=true,recoveryPending=null,recoveryBaseline='',recoveryLastCheck=0,recoveryStorageFailed=false;
function recoveryParse(raw){
 if(typeof raw!=='string'||raw.length>RECOVERY_LIMIT)throw Error('복구 데이터 크기 오류');
 const x=JSON.parse(raw);if(!x||x.format!=='nectra-forma-recovery'||x.version!==1||!Number.isFinite(x.savedAt)||x.savedAt<=0)throw Error('복구 데이터 형식 오류');
 return {format:x.format,version:1,savedAt:x.savedAt,scene:normalizeScene(x.scene)};
}
function recoveryRefresh(){
 $('recoveryEnabled').checked=recoveryEnabled;$('recoveryBanner').hidden=!recoveryPending;
 if(recoveryPending)$('recoveryPrompt').textContent='이전 작업 임시 저장 · '+new Date(recoveryPending.savedAt).toLocaleString();
 $('recoverySaveNow').disabled=!recoveryEnabled||!!recoveryPending||recoveryStorageFailed;
 $('recoveryState').textContent=recoveryStorageFailed?'브라우저 저장소에 기록할 수 없습니다. 프로젝트 파일로 저장하세요.':recoveryPending?'복원 또는 삭제를 선택하세요.':recoveryEnabled?'프로젝트 설정만 자동 저장 (음원 제외)':'자동 임시 저장 꺼짐';
}
function recoveryForget(){
 try{localStorage.removeItem(RECOVERY_KEY)}catch{recoveryStorageFailed=true}
 recoveryPending=null;try{recoveryBaseline=JSON.stringify(normalizeScene(sceneState()))}catch{recoveryBaseline=''}recoveryRefresh();
}
function recoveryCheckpoint(force=false){
 if(!recoveryEnabled||recoveryPending||recoveryStorageFailed||recording||helperBusy||loading||liveCapture||canvasGesture)return false;
 let scene,sig;try{scene=normalizeScene(sceneState());sig=JSON.stringify(scene)}catch(e){$('recoveryState').textContent='현재 설정 검사 실패 · '+e.message;return false}
 if(!force&&sig===recoveryBaseline)return false;
 try{
  const draft=JSON.stringify({format:'nectra-forma-recovery',version:1,savedAt:Date.now(),scene});
  if(draft.length>RECOVERY_LIMIT)throw Error('복구 데이터 크기 초과');
  localStorage.setItem(RECOVERY_KEY,draft);
  if(localStorage.getItem(RECOVERY_KEY)!==draft)throw Error('임시 저장 확인 실패');
  recoveryBaseline=sig;$('recoveryState').textContent='임시 저장 완료 · '+new Date().toLocaleTimeString();return true;
 }catch(e){recoveryStorageFailed=true;recoveryRefresh();return false}
}
function recoveryTick(now=Date.now()){
 if(now-recoveryLastCheck<8000)return;recoveryLastCheck=now;recoveryCheckpoint()
}
function restoreRecovery(){
 if(!recoveryPending||!editingAllowed())return false;
 try{
  applyScene(recoveryPending.scene);historyReset();recoveryPending=null;recoveryBaseline='';recoveryRefresh();recoveryCheckpoint(true);
  $('status').textContent='작품 설정 복구 완료 · 음원은 별도로 열어주세요.';return true;
 }catch(e){$('status').textContent='복구 실패: '+e.message;return false}
}
function initRecovery(){
 recoveryEnabled=prefsGet('recoveryEnabled',true)!==false;
 try{recoveryBaseline=JSON.stringify(normalizeScene(sceneState()))}catch{recoveryBaseline=""}
 try{let raw=localStorage.getItem(RECOVERY_KEY);if(raw)recoveryPending=recoveryParse(raw)}
 catch(e){recoveryPending=null;$('status').textContent='이전 임시 저장을 읽을 수 없습니다.'}
 $('recoveryEnabled').onchange=()=>{recoveryEnabled=$('recoveryEnabled').checked;prefsSet('recoveryEnabled',recoveryEnabled);recoveryRefresh()};
 $('recoveryRestore').onclick=restoreRecovery;$('recoveryDiscard').onclick=recoveryForget;
 $('recoveryForget').onclick=recoveryForget;$('recoverySaveNow').onclick=()=>recoveryCheckpoint(true);
 window.addEventListener('pagehide',()=>recoveryCheckpoint());recoveryRefresh();
}
// User-requested diagnostics exclude track/file names and helper tokens.
function diagnosticReport(){
 let gl=formaSafeMode?'disabled (safe mode)':'not tested';if(!formaSafeMode)try{const c=document.createElement('canvas'),g=c.getContext('webgl2');if(g){gl='available';g.getExtension('WEBGL_lose_context')?.loseContext()}else gl='unavailable'}catch{gl='unavailable'}
 return {version:'0.22.1',safeMode:formaSafeMode,projectFormat:9,webgl2:gl,webAudio:typeof AudioContext!=='undefined'||typeof webkitAudioContext!=='undefined',mediaRecorder:typeof MediaRecorder!=='undefined',captureStream:typeof preview.captureStream==='function',localHelper:!!helperConfig,helperVersion:helperConfig?.version||null,ffmpeg:!!helperConfig?.ffmpeg,aiEnvironment:!!helperConfig?.ai,storage:recoveryStorageFailed?'unavailable':'not known to fail',preview:[preview.width,preview.height],lookCount:modes.length,collectionCount:Object.keys(artTemplates).length};
}
function initDiagnostics(){
 $('diagnosticsRefresh').onclick=()=>{$('diagnosticsText').textContent=JSON.stringify(diagnosticReport(),null,2)};
 $('diagnosticsSave').onclick=()=>download(new Blob([JSON.stringify(diagnosticReport(),null,2)],{type:'application/json'}),'Nectra-Forma-Diagnostics.json');
}
