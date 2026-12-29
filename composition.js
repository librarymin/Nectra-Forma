'use strict';
const MAX_LAYERS=8;
const layerDefaults=(look='aeroglass')=>({look,source:'master',x:0,y:0,scale:1,opacity:1,rotation:0,blend:'source-over',visible:true,...artDefaults(),...motionDefaults(),...layerVisualDefaults(),keyframes:[],ease:'smooth',reaction:reactionDefaults(),chain:[]});
let layers=[layerDefaults()], selectedLayer=0, scratch=null, gpuEngine=null, gpuFailed=false;
const blends=['source-over','multiply','screen','overlay','lighter','soft-light','hard-light','color-dodge','color-burn','difference','exclusion','darken','lighten'];
const transforms=[['layerScale','scale','scaleVal',v=>Math.round(v*100)+'%'],['layerOpacity','opacity','opacityVal',v=>Math.round(v*100)+'%'],['layerX','x','xVal',v=>Math.round(v*100)+'%'],['layerY','y','yVal',v=>Math.round(v*100)+'%'],['layerRot','rotation','rotationVal',v=>Math.round(v)+'°']];
function lookName(id){return modes.find(m=>m[0]===id)?.[1]||id}
function customLayout(){ $('template').value='custom';dirty=true; }
function selectLook(id){if(recording||helperBusy)return;const l=layers[selectedLayer];if(materialLooks.includes(id)&&!materialLooks.includes(l.look)&&l.motionStyle==='legacy')Object.assign(l,motionDefaults());l.look=id;mode=id;customLayout();refreshLayers()}
function refreshLayers(){
 const current=layers[selectedLayer];mode=current.look;
 $('modeTitle').textContent=layers.length===1?lookName(mode):'Composition';$('modeCategory').textContent=layers.length===1?(modes.find(m=>m[0]===mode)[3]==='motion'?'MOTION':'ARTWORK'):'LAYERS · '+layers.length;
 document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x.dataset.mode===mode));
 $('layerCount').textContent=layers.length+' / '+MAX_LAYERS;
 const list=$('layerList');list.replaceChildren();
 for(let i=layers.length-1;i>=0;i--){const l=layers[i],row=document.createElement('div');row.className='layer-row'+(i===selectedLayer?' selected':'');
 const visible=document.createElement('button');visible.textContent=l.visible?'◉':'○';visible.title=l.visible?'레이어 숨기기':'레이어 표시';visible.setAttribute('aria-label',visible.title);visible.onclick=()=>{if(recording)return;l.visible=!l.visible;customLayout();refreshLayers()};
 const name=document.createElement('button');name.className='layer-name';name.textContent=lookName(l.look);name.onclick=()=>{if(recording)return;selectedLayer=i;showGroup(modes.find(m=>m[0]===l.look)[3]);refreshLayers()};
 row.append(visible,name);list.append(row)}
 for(let [id,key,val,format] of transforms){$(id).value=current[key];$(val).textContent=format(current[key])}
 $('artEngine').value=current.engine;$('artReveal').checked=current.reveal;for(let [id,key] of [['artStroke','stroke'],['artFlow','flow'],['artTexture','texture'],['artSeed','seed']])$(id).value=current[key];$('artEngineInfo').textContent=materialLooks.includes(current.look)?'Material 3D · 독립 라이팅 / 광학 엔진':visualGenerators.has(current.look)?'Forma Visual Engine · '+visualGroup(current.look):shaderLooks.includes(current.look)?'Studio 3D / GLSL · WebGL2 우선':studioVectorLooks.has(current.look)?'Studio Vector · 광학적 그라데이션과 곡선':expressiveLooks.has(current.look)?'Expressive 지원 · 10종 그래픽':'이 프리셋은 기본 엔진을 사용합니다.';$('artReveal').disabled=modes.find(m=>m[0]===current.look)[3]!=='art';$('layerBlend').value=current.blend;stemOptions();$('layerSource').value=current.source||'master';
 $('addLayer').disabled=layers.length>=MAX_LAYERS;$('duplicateLayer').disabled=layers.length>=MAX_LAYERS;$('removeLayer').disabled=layers.length<=1;
 $('materialLighting').value=current.lighting||'classic';$('materialLighting').disabled=!materialLooks.includes(current.look);refreshAnimation();refreshMotion();refreshLayerVisual();refreshReaction();refreshChain();timelineSignature='';$('layerUp').disabled=selectedLayer>=layers.length-1;$('layerDown').disabled=selectedLayer<=0;dirty=true;
}
function addLayer(duplicate=false){if(recording||layers.length>=MAX_LAYERS)return;const newLayer=duplicate?{...layers[selectedLayer],keyframes:layers[selectedLayer].keyframes.map(k=>({...k})),reaction:{...layers[selectedLayer].reaction},mask:{...layers[selectedLayer].mask},chain:cloneChain(layers[selectedLayer].chain)}:{...layerDefaults('particles'),scale:.76,opacity:.78};layers.splice(selectedLayer+1,0,newLayer);selectedLayer++;customLayout();refreshLayers()}
function moveLayer(dir){if(recording)return;let to=selectedLayer+dir;if(to<0||to>=layers.length)return;[layers[to],layers[selectedLayer]]=[layers[selectedLayer],layers[to]];selectedLayer=to;customLayout();refreshLayers()}
function templateLayout(id){if(recording||helperBusy||id==='custom')return;if(applyArtTemplate(id))return;masterChain=[];refreshChain();
 const templates={
 single:{ratio:'16:9',style:'minimal',border:false,items:[layerDefaults()]},
 cover:{ratio:'1:1',style:'centered',border:false,items:[{...layerDefaults('radial'),scale:.9,y:-.07},{...layerDefaults('particles'),scale:.85,y:-.07,opacity:.5}]},
 poster:{ratio:'297:420',style:'editorial',border:true,items:[{...layerDefaults('ink'),scale:.88,y:.04,opacity:.45},{...layerDefaults('radial'),scale:.72,y:.05}]},
 duo:{ratio:'16:9',style:'minimal',border:false,items:[{...layerDefaults('orbit'),x:-.23,scale:.62},{...layerDefaults('atlas'),x:.23,scale:.58}]},
 reel:{ratio:'9:16',style:'centered',border:false,items:[{...layerDefaults('ribbon'),y:-.14,scale:.86,opacity:.6},{...layerDefaults('bloom'),y:.10,scale:1.10}]}
 };const t=templates[id];if(!t)return;layers=t.items;selectedLayer=layers.length-1;$('ratio').value=t.ratio;$('typography').value=t.style;$('backgroundStyle').value='flat';$('posterBorder').checked=t.border;$('template').value=id;resize();showGroup(modes.find(m=>m[0]===layers[selectedLayer].look)[3]);refreshLayers();
}
function scratchCanvas(w,h){if(!scratch)scratch=document.createElement('canvas');if(scratch.width!==w)scratch.width=w;if(scratch.height!==h)scratch.height=h;return scratch}
function renderLayer(w,h,t,l){let c=scratchCanvas(w,h),old=activeSource,oldReaction=activeReaction;activeSource=l.source||'master';activeReaction=l.reaction||null;try{render(c,t,l.look,false,true,l);runEffectChain(c.getContext('2d'),w,h,t,l.chain,frame(t));if(l.reveal&&buffer&&modes.find(m=>m[0]===l.look)[3]==='art'){let q=clamp(t/buffer.duration);if(q<1){let g=c.getContext('2d');g.clearRect(w*q,0,w*(1-q)+1,h)}}applyLocalMask(c.getContext('2d'),w,h,l.mask)}finally{activeSource=old;activeReaction=oldReaction}return c}
const backgroundStyles=['flat','mist','halo','paper','studio'];
function backgroundMode(){const v=$('backgroundStyle').value;return backgroundStyles.includes(v)?v:'flat'}
function paintBackground(c,w,h,p,mode){
 c.fillStyle=p.bg;c.fillRect(0,0,w,h);if(mode==='flat')return;
 const S=Math.min(w,h),add=(x,y,r,color,alpha)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color+alpha);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,w,h)};
 if(mode==='mist'){add(w*.82,h*.14,S*1.05,p.colors[1],'32');add(w*.12,h*.89,S*.95,p.colors[2],'36')}
 if(mode==='halo'){add(w*.5,h*.49,S*.68,p.colors[1],'48');add(w*.72,h*.18,S*.75,p.colors[3],'16')}
 if(mode==='studio'){
  // Broad photographic backdrop with soft lighting falloff, no ground-plane line.
  add(w*.24,h*.22,S*1.08,p.colors[1],'42');add(w*.83,h*.68,S*.83,p.colors[2],'38');
  add(w*.52,h*.46,S*.60,'#ffffff',parseInt(p.bg.slice(1,3),16)>110?'65':'12');
  add(w*.51,h*1.01,S*.72,p.colors[0],'20');
 }
 if(mode==='paper'){add(w*.08,h*.12,S*.95,p.colors[2],'22');add(w*.95,h*.96,S*1.02,p.colors[1],'28')}
}
function editionWrap(c,text,limit,maxLines=2){
 let lines=[],line='';for(const word of text.split(/\s+/)){let test=line?line+' '+word:word;if(line&&c.measureText(test).width>limit){lines.push(line);line=word}else line=test}
 if(line)lines.push(line);return lines.length<=maxLines&&lines.every(v=>c.measureText(v).width<=limit)?lines:null;
}
function editionText(c,w,h,p,layout,scale,title,sub,meta){
 const S=Math.min(w,h),center=layout!=='edition',x=center?w*.5:w*.075,limit=w*(center?.84:.85),family=layout==='reeltype'?'system-ui, sans-serif':'Georgia, serif';let size=S*(layout==='edition'?.112:layout==='coverline'?.10:.083)*scale,lines=[];
 c.textAlign=center?'center':'left';c.textBaseline='top';c.fillStyle=p.colors[0];
 if(title){for(let i=0;i<30;i++){c.font='500 '+size+'px '+family;lines=editionWrap(c,title,limit);if(lines)break;size*=.88}if(!lines){lines=[title];c.font='500 '+size+'px '+family}}
 const subSize=Math.max(10,Math.min(S*.026*scale,h*.04)),metaSize=Math.max(9,Math.min(S*.017*scale,h*.028)),lineH=size*1.09,gap=S*.017,block=lines.length*lineH+(sub?subSize+gap:0);
 let y=layout==='edition'?h*.067:layout==='coverline'?h*.925-block:h*.79-block/2;
 y=Math.max(h*.05,Math.min(y,h*.94-block));
 c.globalAlpha=1;for(const l of lines){c.fillText(l,x,y,limit);y+=lineH}
 if(sub){c.font='400 '+subSize+'px system-ui, sans-serif';c.globalAlpha=.80;c.fillText(sub,x,y+(lines.length?gap:0),limit)}
 if(meta){c.font='400 '+metaSize+'px system-ui, sans-serif';c.globalAlpha=.72;c.fillText(meta,x,layout==='coverline'?h*.05:h*.955-metaSize,limit)}
}
function posterText(c,w,h,t=position()){
 const S=Math.min(w,h),p=getPalette(),layout=$('typography').value,scale=Number($('fontSize').value)||1;
 const title=$('labels').checked?($('caption').value.trim()||(liveCapture?'Live Audio':track)):'',sub=$('showSubtitle').checked?$('subtitle').value.trim():'',meta=[$('showBpm').checked&&!liveCapture&&analysis?.bpm?analysis.bpm+' BPM':'',$('showKey').checked&&!liveCapture?analysis?.key||'':'',$('showDuration').checked?(liveCapture?fmt(t)+' / LIVE':buffer?fmt(clamp(t,0,buffer.duration))+' / '+fmt(buffer.duration):''):''].filter(Boolean).join('  /  ');
 const rows=[title&&{text:title,pct:layout==='editorial'?.075:layout==='centered'?.052:.042,bold:true},sub&&{text:sub,pct:.022},meta&&{text:meta,pct:.016}].filter(Boolean);
 c.save();c.fillStyle=p.colors[0];if($('posterBorder').checked){c.strokeStyle=p.colors[0];c.globalAlpha=.5;c.lineWidth=S*.0015;c.strokeRect(w*.045,h*.035,w*.91,h*.93);c.globalAlpha=1}
 if(['edition','coverline','reeltype'].includes(layout)){editionText(c,w,h,p,layout,scale,title,sub,meta);c.restore();return}
 if(rows.length){let x=layout==='centered'?w*.5:w*.07,align=layout==='centered'?'center':'left',font=layout==='editorial'?'Georgia, serif':'system-ui',sizes=rows.map(r=>Math.max(8,Math.round(S*r.pct*scale))),gap=S*.013*scale,total=sizes.reduce((a,b)=>a+b,0)+gap*(rows.length-1);
 let y=layout==='editorial'?h*.065:h*.94-total; y=Math.max(h*.025,y);c.textAlign=align;c.textBaseline='top';
 rows.forEach((r,i)=>{c.font=(r.bold?'600 ':'')+sizes[i]+'px '+(r.bold?font:'system-ui');c.globalAlpha=r.bold?1:.75;c.fillText(r.text,x,y,w*.86);y+=sizes[i]+gap;});
 }
 c.restore();
}
function drawCPU(c,w,h,t,visible,includeBackground=true){if(includeBackground&&!$('transparent').checked){paintBackground(c,w,h,getPalette(),backgroundMode())}
 if(visible.some(l=>l.mask?.kind==='previous'||l.layerShadow>0)){compositeAdvanced(c,w,h,t,visible);return}
 for(const l of visible){const img=renderLayer(w,h,t,l);c.save();c.translate(w*(.5+l.x),h*(.5+l.y));c.rotate(l.rotation*Math.PI/180);c.scale(l.scale,l.scale);c.globalAlpha=l.opacity;c.globalCompositeOperation=l.blend;c.drawImage(img,-w*.5,-h*.5,w,h);c.restore()}}
const rasterProfiles={standard:1,studio:1.5,master:2};
const rasterBudget=12000000,rasterLongLimit=6144;
let renderIntent='direct',renderProfile='standard',hiResCanvas=null,previewRenderScale=1,previewRenderEMA=0,previewRenderCount=0;
function rasterPlan(w,h,profile,override){
 const desired=override??rasterProfiles[profile]??1;
 const scale=desired<=1?desired:Math.max(1,Math.min(desired,Math.sqrt(rasterBudget/(w*h)),rasterLongLimit/Math.max(w,h)));
 return {w:Math.max(1,Math.floor(w*scale)),h:Math.max(1,Math.floor(h*scale)),scale};
}
function shaderRasterSize(w,h,max,thumb=false){
 const desired=thumb&&Math.max(w,h)<=200?1.5:1;
 const scale=Math.min(desired,max/Math.max(w,h),Math.sqrt(rasterBudget/(w*h)));
 return [Math.max(1,Math.floor(w*scale)),Math.max(1,Math.floor(h*scale))];
}
function previewTargetFPS(){return Number($('previewFPS').value)===60?60:30}
function resetPreviewBudget(){previewRenderScale=1;previewRenderEMA=0;previewRenderCount=0}
function updatePreviewBudget(ms,fps){
 if(!Number.isFinite(ms)||ms<0)return;
 previewRenderEMA=previewRenderEMA?previewRenderEMA*.82+ms*.18:ms;
 if(++previewRenderCount<10)return;
 previewRenderCount=0;const budget=1000/fps;
 if(previewRenderEMA>budget*.91)previewRenderScale=Math.max(.55,previewRenderScale-.15);
 else if(previewRenderEMA<budget*.49)previewRenderScale=Math.min(1,previewRenderScale+.10);
}
function renderScene(canvas,t,previewPass=false,mode='export'){
 const w=canvas.width,h=canvas.height,oldIntent=renderIntent,oldProfile=renderProfile;
 const realtime=mode==='realtime',profile=realtime?'standard':(rasterProfiles[$('renderQuality').value]?$('renderQuality').value:'standard');
 const adaptive=previewPass&&$('adaptivePreview').checked&&(playing||liveCapture);
 const plan=rasterPlan(w,h,profile,previewPass?(adaptive?previewRenderScale:1):undefined);
 renderIntent=previewPass?(playing||liveCapture?'preview':'preview-still'):realtime?'realtime':'export';renderProfile=profile;
 try{
  if(plan.w===w&&plan.h===h){if(previewPass&&hiResCanvas&&hiResCanvas.width*hiResCanvas.height>4000000){hiResCanvas.width=1;hiResCanvas.height=1;}renderSceneRaster(canvas,t,previewPass);if(!previewPass)$('renderQualityInfo').textContent=w+' × '+h+(realtime?' · Live / Native':' · Native');}
  else{
   if(!hiResCanvas)hiResCanvas=document.createElement('canvas');
   if(hiResCanvas.width!==plan.w)hiResCanvas.width=plan.w;if(hiResCanvas.height!==plan.h)hiResCanvas.height=plan.h;
   renderSceneRaster(hiResCanvas,t,previewPass,false);
   const c=canvas.getContext('2d');c.save();c.clearRect(0,0,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(hiResCanvas,0,0,w,h);c.restore();posterText(c,w,h,t);
   if(!previewPass)$('renderQualityInfo').textContent=plan.w+' × '+plan.h+' → '+w+' × '+h+' · SSAA';
  }
  if(previewPass)$('previewRenderInfo').textContent=(formaSafeMode?'Studio · ':'')+Math.round(plan.scale*100)+'% raster · '+plan.w+' × '+plan.h+' · '+previewTargetFPS()+' fps target';
 }finally{renderIntent=oldIntent;renderProfile=oldProfile;}
}
function renderSceneRaster(canvas,t,previewPass=false,includeText=true){
 fxFrameGPU=fxFrameCPU=0;const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,visible=activeLayers(t);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.clearRect(0,0,w,h);
 let usedGPU=false;
 if(!formaSafeMode&&previewPass&&$('gpu').checked&&!gpuFailed&&backgroundMode()==='flat'&&visible.every(l=>l.blend==='source-over'&&l.mask?.kind!=='previous'&&!l.layerShadow)){try{if(!gpuEngine)gpuEngine=createGPUCompositor();gpuEngine.draw(w,h,t,visible);c.drawImage(gpuEngine.canvas,0,0);usedGPU=true;$('gpuStatus').textContent='WebGL2 · Normal 합성'}catch(e){gpuFailed=true;$('gpuStatus').textContent='WebGL 사용 불가 · Canvas 2D로 전환'}}
 if(!usedGPU){drawCPU(c,w,h,t,visible);if(previewPass&&!gpuFailed)$('gpuStatus').textContent=$('gpu').checked?'마스크 / 그림자 / 혼합 · Canvas 2D':'Canvas 2D'}
 postProcess(c,w,h,t);runEffectChain(c,w,h,t,masterChain,frame(t),!$('transparent').checked);
 if(previewPass)$('fxBackendStatus').textContent=fxFrameGPU&&fxFrameCPU?'Mixed GPU / Canvas':fxFrameGPU?'GPU · WebGL2':fxFrameCPU?(fxPreference==='canvas'?'Canvas · compatibility':'Canvas fallback · '+gpuFxError):'No active chain';
 if(previewPass)$('shaderStatus').textContent=visible.some(l=>shaderLooks.includes(l.look)||materialLooks.includes(l.look))?shaderBackend:'Canvas 2D 프리셋';
 if(includeText)posterText(c,w,h,t);
}
// WebGL2 preview-only normal alpha compositing. Layer artwork itself remains Canvas2D.
function createGPUCompositor(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL2 unavailable');
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const v=shader(gl.VERTEX_SHADER,'#version 300 es\nin vec2 a; in vec2 uv; out vec2 vUV; uniform mat2 transform; uniform vec2 offset; void main(){vUV=uv;gl_Position=vec4(transform*a+offset,0.,1.);}'),f=shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision mediump float; in vec2 vUV; uniform sampler2D image; uniform float alpha; out vec4 color; void main(){color=texture(image,vUV)*alpha;}');
 const program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,1,-1,1,1,-1,1,0,0,1,1,1,0]),gl.STATIC_DRAW);
 for(const [name,off] of [['a',0],['uv',8]]){let loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,off)}
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(gl.getUniformLocation(program,'image'),0);
 const at=gl.getUniformLocation(program,'transform'),off=gl.getUniformLocation(program,'offset'),alpha=gl.getUniformLocation(program,'alpha');
 return {canvas,draw(w,h,t,visible){if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;if(gl.isContextLost())throw Error('WebGL context lost');gl.viewport(0,0,w,h);let hex=getPalette().bg,rgba=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);gl.clearColor(...($('transparent').checked?[0,0,0,0]:[...rgba,1]));gl.clear(gl.COLOR_BUFFER_BIT);
 for(const l of visible){let a=l.rotation*Math.PI/180,cs=Math.cos(a)*l.scale,sn=Math.sin(a)*l.scale;gl.uniformMatrix2fv(at,false,[cs,-sn*w/h,sn*h/w,cs]);gl.uniform2f(off,l.x*2,-l.y*2);gl.uniform1f(alpha,l.opacity);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,renderLayer(w,h,t,l));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL render error');
 }};
}
function sceneState(){return {format:'nectra-forma',version:9,masterChain:cloneChain(masterChain),stems:stemSettingsSnapshot(),effects:{...effects},sceneFade,metadata:{subtitle:$('showSubtitle').checked,bpm:$('showBpm').checked,key:$('showKey').checked,duration:$('showDuration').checked},autoScenes,sceneInterval,midiOffset,midiChannel,layers:layers.map(l=>({...l,mask:{...l.mask},reaction:{...l.reaction},chain:cloneChain(l.chain),keyframes:l.keyframes.map(k=>({...k}))})),ratio:$('ratio').value,caption:$('caption').value,subtitle:$('subtitle').value,typography:$('typography').value,backgroundStyle:backgroundMode(),fontSize:Number($('fontSize').value),border:$('posterBorder').checked,labels:$('labels').checked,transparent:$('transparent').checked,intensity:Number($('intensity').value),density:Number($('density').value),palette:{bg:getPalette().bg,colors:getPalette().colors.slice()}}}
function validNumber(v,min,max){return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max}
function validateScene(s){
 if(!s||s.format!=='nectra-forma'||![1,2,3,4,5,6,7,8,9].includes(s.version)||!Array.isArray(s.layers)||!s.layers.length||s.layers.length>MAX_LAYERS)throw Error('지원하지 않는 프로젝트입니다.');
 if(!s.layers.every(l=>l&&modes.some(m=>m[0]===l.look)&&validNumber(l.x,-.5,.5)&&validNumber(l.y,-.5,.5)&&validNumber(l.scale,.15,2)&&validNumber(l.opacity,0,1)&&validNumber(l.rotation,-180,180)&&blends.includes(l.blend)&&typeof l.visible==='boolean'&&(!l.source||validStemId(l.source))))throw Error('레이어 정보가 올바르지 않습니다.');
 if(!['16:9','9:16','1:1','4:5','3:4','297:420','420:297'].includes(s.ratio)||!['minimal','editorial','centered','edition','coverline','reeltype'].includes(s.typography)||!validNumber(s.fontSize,.5,2.5)||!validNumber(s.intensity,.3,2.5)||!validNumber(s.density,.5,2)||typeof s.caption!=='string'||s.caption.length>80||typeof s.subtitle!=='string'||s.subtitle.length>100||!['border','labels','transparent'].every(k=>typeof s[k]==='boolean')||!s.palette||!validColor(s.palette.bg)||!Array.isArray(s.palette.colors)||s.palette.colors.length!==4||!s.palette.colors.every(validColor))throw Error('프로젝트 설정이 올바르지 않습니다.');
 if(s.backgroundStyle!==undefined&&!backgroundStyles.includes(s.backgroundStyle))throw Error('배경 설정 오류');
 if(s.version>=2&&(![4,8,16].includes(s.sceneInterval)||typeof s.autoScenes!=='boolean'||!validNumber(s.midiOffset,-30,30)||!Number.isInteger(s.midiChannel)||s.midiChannel<-1||s.midiChannel>15))throw Error('음악 설정 오류');
 if(s.version>=3&&(!s.metadata||!['subtitle','bpm','key','duration'].every(k=>typeof s.metadata[k]==='boolean')))throw Error('출력 정보 설정 오류');
 if(s.version>=4&&![0,.35,.75,1.5].includes(s.sceneFade))throw Error('장면 전환 설정 오류');
 if(s.version>=5&&!s.layers.every(l=>['classic','expressive'].includes(l.engine)&&validNumber(l.stroke,.4,2.5)&&validNumber(l.flow,.1,3)&&validNumber(l.texture,0,2)&&Number.isInteger(l.seed)&&validNumber(l.seed,1,999999)&&typeof l.reveal==='boolean'))throw Error('그래픽 설정 오류');
 if(s.version>=6&&(!s.effects||!Object.keys(fxDefaults()).every(k=>validNumber(s.effects[k],0,1))||!s.layers.every(validKeyframes)))throw Error('애니메이션 / 효과 설정 오류');
 if(s.version>=7&&!s.layers.every(l=>reactionValid(l.reaction)))throw Error('오디오 반응 설정 오류');
 if(s.version>=9&&(!validChain(s.masterChain)||!s.layers.every(l=>validChain(l.chain))))throw Error('이펙트 체인 설정 오류');
 if(s.layers.some(l=>l.lighting!==undefined&&!materialLighting.includes(l.lighting)))throw Error('Material 라이팅 설정 오류');
 if(s.layers.some(l=>['motionStyle','motionDepth','motionInertia'].some(k=>Object.hasOwn(l,k))&&!motionValid(l)))throw Error('Material 모션 설정 오류');
 if(s.layers.some(l=>['mask','layerPalette','layerShadow'].some(k=>Object.hasOwn(l,k))&&!layerVisualValid({...layerVisualDefaults(),...l})))throw Error('레이어 합성 설정 오류');
 if(s.version>=8&&!validStemSettings(s.stems))throw Error('스텀 설정 오류');
 return s;
}
// One canonical, bounded v9 representation after validating the source schema.
// Never spread unrecognized JSON fields onto live layers or loaded audio assets.
function normalizeScene(raw){
 const s=validateScene(raw),pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
 const chain=c=>(c||[]).map(e=>pick(e,['type','amount','enabled','mod','depth']));
 const normalized={format:'nectra-forma',version:9,
  masterChain:s.version>=9?chain(s.masterChain):[],
  stems:s.version>=8?Object.fromEntries(Object.entries(s.stems).map(([k,v])=>[k,pick(v,['name','offset','volume'])])):{},
  effects:s.version>=6?pick(s.effects,Object.keys(fxDefaults())):fxDefaults(),
  sceneFade:s.version>=4?s.sceneFade:0,
  metadata:s.version>=3?pick(s.metadata,['subtitle','bpm','key','duration']):{subtitle:s.labels,bpm:s.labels,key:s.labels,duration:s.labels},
  autoScenes:s.version>=2?s.autoScenes:false,sceneInterval:s.version>=2?s.sceneInterval:8,
  midiOffset:s.version>=2?s.midiOffset:0,midiChannel:s.version>=2?s.midiChannel:-1,
  ...pick(s,['ratio','caption','subtitle','typography','fontSize','border','labels','transparent','intensity','density']),
  backgroundStyle:s.backgroundStyle||'flat',palette:{bg:s.palette.bg,colors:[...s.palette.colors]},
  layers:s.layers.map(l=>({
   ...layerDefaults(l.look),...motionLegacy(),...layerVisualDefaults(),
   ...pick(l,['look','x','y','scale','opacity','rotation','blend','visible']),source:l.source||'master',
   ...(s.version>=5?pick(l,['engine','stroke','flow','texture','seed','reveal']):{engine:'classic'}),
   ...(l.motionStyle!==undefined?pick(l,['motionStyle','motionDepth','motionInertia']):{}),
   mask:l.mask?pick(l.mask,Object.keys(maskDefaults())):maskDefaults(),
   layerPalette:l.layerPalette??-1,layerShadow:l.layerShadow??0,lighting:l.lighting??'classic',
   keyframes:s.version>=6?l.keyframes.map(k=>pick(k,['t',...poseKeys])):[],
   ease:s.version>=6?l.ease:'smooth',reaction:s.version>=7?pick(l.reaction,['band','gain','smooth','bass','mid','treble']):reactionDefaults(),
   chain:s.version>=9?chain(l.chain):[]
  }))
 };
 return validateScene(normalized);
}
function applyScene(raw){let s=normalizeScene(raw);sceneFade=s.version>=4?s.sceneFade:0;$('sceneFade').value=String(sceneFade);layers=s.layers.map(l=>({source:'master',...artDefaults(),...motionLegacy(),...layerVisualDefaults(),...(s.version<5?{engine:'classic'}:{}),...l,mask:{...(l.mask||maskDefaults())},keyframes:s.version>=6?l.keyframes.map(k=>({...k})):[],ease:s.version>=6?l.ease:'smooth',reaction:s.version>=7?{...l.reaction}:reactionDefaults(),chain:s.version>=9?cloneChain(l.chain):[]}));if(s.version>=2){autoScenes=s.autoScenes;sceneInterval=s.sceneInterval;midiOffset=s.midiOffset;midiChannel=s.midiChannel;$('autoScene').checked=autoScenes;$('sceneInterval').value=String(sceneInterval);$('midiOffset').value=String(midiOffset);rebuildSegments()}masterChain=s.version>=9?cloneChain(s.masterChain):[];effects=s.version>=6?Object.fromEntries(Object.keys(fxDefaults()).map(k=>[k,s.effects[k]])):fxDefaults();setFxUI();selectedLayer=layers.length-1;restoreStemSettings(s.version>=8?s.stems:{});for(let key of ['ratio','caption','subtitle','typography','fontSize','intensity','density'])$(key).value=s[key];$('backgroundStyle').value=s.backgroundStyle||'flat';$('posterBorder').checked=s.border;$('labels').checked=s.labels;for(let [id,k] of [['showSubtitle','subtitle'],['showBpm','bpm'],['showKey','key'],['showDuration','duration']])$(id).checked=s.version>=3?s.metadata[k]:s.labels;$('transparent').checked=s.transparent;$('fontSizeVal').textContent=Math.round(s.fontSize*100)+'%';$('intensityVal').textContent=s.intensity.toFixed(1);$('densityVal').textContent=s.density.toFixed(1);customPalette={name:'Custom',bg:s.palette.bg,colors:s.palette.colors};palette=-1;prefsSet('custom',customPalette);updatePalette();customLayout();resize();refreshLayers()}
function pdfBytes(jpeg,width,height){const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;const put=v=>{const p=typeof v==='string'?enc.encode(v):v;parts.push(p);length+=p.length};const obj=(n,body)=>{offsets[n]=length;put(n+' 0 obj\n');if(typeof body==='string')put(body);else for(let p of body)put(p);put('\nendobj\n')};
 const max=1190.551,ratio=max/Math.max(width,height),pw=(width*ratio).toFixed(3),ph=(height*ratio).toFixed(3);const stream='q\n'+pw+' 0 0 '+ph+' 0 0 cm\n/Im0 Do\nQ\n';
 put('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');obj(4,['<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream']);obj(5,'<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream');const xref=length;put('xref\n0 6\n0000000000 65535 f \n');for(let n=1;n<=5;n++)put(String(offsets[n]).padStart(10,'0')+' 00000 n \n');put('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');const result=new Uint8Array(length);let pos=0;for(let p of parts){result.set(p,pos);pos+=p.length}return result}
async function exportPDF(){if(recording)return;if($('transparent').checked){$('exportStatus').textContent='PDF 출력은 불투명 배경으로 변경해주세요.';return}try{$('exportStatus').textContent='PDF 렌더링 중…';let c=document.createElement('canvas');[c.width,c.height]=dimensions(Number($('quality').value));renderScene(c,position());const jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.96));if(!jpg)throw Error('JPEG 인코딩 실패');download(new Blob([pdfBytes(new Uint8Array(await jpg.arrayBuffer()),c.width,c.height)],{type:'application/pdf'}),filename('pdf'));$('exportStatus').textContent='PDF 저장 요청 완료 (긴 변 420mm)'}catch(e){$('exportStatus').textContent='PDF 오류: '+e.message}}
function initComposition(){
 initAnimation();initEffectChain();initMotion();initLayerVisual();
 $('materialLighting').onchange=()=>{if(recording||helperBusy)return;const l=layers[selectedLayer],v=$('materialLighting').value;if(materialLooks.includes(l.look)&&materialLighting.includes(v)){l.lighting=v;customLayout()}};
 for(const button of document.querySelectorAll('[data-edition]'))button.onclick=()=>templateLayout(button.dataset.edition);
 for(let [id,key] of [['artStroke','stroke'],['artFlow','flow'],['artTexture','texture'],['artSeed','seed']])$(id).oninput=()=>{if(recording||helperBusy)return;let v=Number($(id).value);if(!Number.isFinite(v)||(key==='seed'&&!Number.isInteger(v))||v<Number($(id).min)||v>Number($(id).max))return;layers[selectedLayer][key]=v;customLayout()};$('artEngine').onchange=()=>{if(recording||helperBusy)return;layers[selectedLayer].engine=$('artEngine').value;customLayout()};$('artReveal').onchange=()=>{if(recording||helperBusy)return;layers[selectedLayer].reveal=$('artReveal').checked;customLayout()};$('randomSeed').onclick=()=>{if(recording||helperBusy)return;layers[selectedLayer].seed=1+Math.floor(Math.random()*999999);refreshLayers();customLayout()};
 $('template').onchange=()=>templateLayout($('template').value);$('addLayer').onclick=()=>addLayer();$('duplicateLayer').onclick=()=>addLayer(true);$('removeLayer').onclick=()=>{if(recording||layers.length===1)return;layers.splice(selectedLayer,1);selectedLayer=Math.min(selectedLayer,layers.length-1);customLayout();refreshLayers()};$('layerDown').onclick=()=>moveLayer(-1);$('layerUp').onclick=()=>moveLayer(1);$('resetTransform').onclick=()=>{if(recording)return;let l=layers[selectedLayer];layers[selectedLayer]={...l,x:0,y:0,scale:1,opacity:1,rotation:0,blend:'source-over'};customLayout();refreshLayers()};
 for(const [id,key,val,format] of transforms)$(id).oninput=()=>{if(recording)return;let v=Number($(id).value);layers[selectedLayer][key]=v;$(val).textContent=format(v);customLayout()};
 $('layerSource').onchange=()=>{if(recording)return;layers[selectedLayer].source=$('layerSource').value;customLayout()};$('layerBlend').onchange=()=>{if(recording)return;layers[selectedLayer].blend=$('layerBlend').value;customLayout()};$('gpu').onchange=()=>{gpuFailed=false;dirty=true};
 for(let id of ['subtitle','typography','fontSize','posterBorder','backgroundStyle'])$(id).oninput=()=>{if(id==='fontSize')$('fontSizeVal').textContent=Math.round(Number($(id).value)*100)+'%';customLayout()};
 $('openScene').onclick=()=>{if(!recording)$('sceneFile').click()};$('sceneFile').onchange=async()=>{const f=$('sceneFile').files[0];$('sceneFile').value='';if(!f||recording||helperBusy||loading||liveCapture)return;try{if(f.size>128000)throw Error('프로젝트 파일이 너무 큽니다.');const raw=JSON.parse(await f.text());if(recording||helperBusy||loading||liveCapture)throw Error('다른 작업이 실행 중입니다.');applyScene(raw);historyReset();recoveryCheckpoint(true);$('status').textContent='프로젝트 복원 · 음원은 별도로 열기'}catch(e){$('status').textContent=e.message}};
 $('saveScene').onclick=()=>{try{const s=normalizeScene(sceneState());download(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}),filename('forma'));recoveryCheckpoint(true)}catch(e){$('status').textContent=e.message}};$('pdf').onclick=exportPDF;
 refreshLayers();
}
