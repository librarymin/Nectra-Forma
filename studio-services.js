'use strict';
let helperConfig=null,helperBusy=false,liveCapture=null,livePending=false;
function helperURL(path){return path}
async function helperRequest(path,options={}){
 if(!helperConfig)throw Error('Start-Local-Studio.bat으로 실행해주세요.');
 const res=await fetch(helperURL(path),{...options,headers:{'X-Forma-Token':helperConfig.token,...options.headers}});
 if(!res.ok){let detail='HTTP '+res.status;try{detail=(await res.json()).error||detail}catch{}throw Error(detail)}return res;
}
async function helperJob(kind,blob,params,statusId,onDone){
 if(helperBusy)throw Error('다른 작업이 실행 중입니다.');helperBusy=true;updateButtons();let id=null;
 try{
 const query=new URLSearchParams({kind,...params});
 $(statusId).textContent='로컬 처리 준비 중…';
 const data=await (await helperRequest('/api/jobs?'+query,{method:'POST',body:blob})).json();id=data.id;
 for(;;){let job=await (await helperRequest('/api/jobs/'+id)).json();$(statusId).textContent=job.message;
  if(job.state==='error')throw Error(job.message);if(job.state==='done'){await onDone(job,id);return}
  await new Promise(r=>setTimeout(r,750));
 }
 }finally{if(id)try{await helperRequest('/api/jobs/'+id,{method:'DELETE'})}catch{}helperBusy=false;updateButtons()}
}
async function saveVideoRecording(blob,active){
 if(active.codec==='webm'||!active.codec){download(blob,active.name);$('exportStatus').textContent='WebM 저장 요청 완료';return}
 if(!helperConfig?.ffmpeg){download(blob,active.name);$('exportStatus').textContent='FFmpeg 미연결 · 원본 WebM 저장';return}
 try{await helperJob('convert',blob,{filename:active.name,codec:active.codec,encoder:active.encoder,fps:String(active.fps)},'exportStatus',async(job,id)=>{
 const output=await (await helperRequest('/api/jobs/'+id+'/files/forma.mp4')).blob();download(output,active.name.replace(/\.webm$/i,'.mp4'));$('exportStatus').textContent='MP4 저장 · '+job.encoder;
 });}catch(e){download(blob,active.name);$('exportStatus').textContent='변환 실패 · WebM 보존: '+e.message}
}
async function startAI(){
 if(!originalAsset?.file||!helperConfig?.ai||helperBusy||loading||recording||liveCapture)return;
 const asset=originalAsset;
 try{await helperJob('separate',asset.file,{filename:asset.file.name},'helperStatus',async(job,id)=>{
 if(originalAsset!==asset)throw Error('원본이 변경되었습니다.');let files=[];
 for(let name of job.files){let blob=await (await helperRequest('/api/jobs/'+id+'/files/'+name)).blob();files.push(new File([blob],name,{type:'audio/wav'}))}
 await importStems(files);$('helperStatus').textContent='AI 스텀 분석 완료';
 });}catch(e){$('helperStatus').textContent='분리 실패: '+e.message}
}
function updateServiceButtons(){
 $('offlineVideo').disabled=!buffer||loading||!!recording||helperBusy||!!liveCapture||livePending||!helperConfig?.ffmpeg;
 const liveLock=!!liveCapture||livePending;
 $('keyAdd').disabled=!buffer||loading||!!recording||helperBusy||liveLock;
 for(let id of ['reactBand','reactgain','reactsmooth','reactbass','reactmid','reacttreble','reactReset','timelineKey','timelinePrev','timelineNext','artEngine','artStroke','artFlow','artTexture','artSeed','randomSeed','keyClear','keyEase','fxglow','fxecho','fxwarp','fxgrain','fxReset'])$(id).disabled=!!recording||helperBusy;$('artReveal').disabled=!!recording||helperBusy||modes.find(m=>m[0]===layers[selectedLayer].look)[3]!=='art';
 $('timelineKey').disabled=$('keyAdd').disabled;$('timelinePrev').disabled=$('keyAdd').disabled;$('timelineNext').disabled=$('keyAdd').disabled;
 $('liveStart').disabled=liveLock||loading||!!recording||helperBusy;
 $('liveStop').disabled=!liveCapture;
 $('aiSeparate').disabled=helperBusy||loading||!!recording||liveLock||!originalAsset?.file||!helperConfig?.ai;
 $('videoCodec').disabled=!!recording||helperBusy||liveLock;
 $('videoFPS').disabled=!!recording||helperBusy||liveLock;
 $('videoEncoder').disabled=!!recording||helperBusy||liveLock;
 $('sceneFade').disabled=!!recording;
 if(liveLock||helperBusy){for(let id of ['demo','file','sourceClear','midiOpen','midiClear','playbackSource','stemOpen','stemClear','video','play','stop','seek'])$(id).disabled=true;}
}
async function startLive(){
 if(liveCapture||livePending||loading||recording||helperBusy)return;
 if(typeof navigator==='undefined'||!navigator.mediaDevices?.getDisplayMedia){$('liveStatus').textContent='이 브라우저에서는 화면/시스템 오디오 공유를 지원하지 않습니다.';return}
 livePending=true;pause();updateButtons();let stream=null;
 try{
 stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,systemAudio:'include'});
 const tracks=stream.getAudioTracks();if(!tracks.length)throw Error('공유 창에서 오디오 공유를 체크해주세요.');
 let ac=audioContext();await ac.resume();
 let audioStream=new MediaStream(tracks),node=ac.createMediaStreamSource(audioStream),analyser=ac.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.55;node.connect(analyser);
 liveCapture={stream,node,analyser,started:ac.currentTime,last:-1,latest:emptyFrame(),samples:new Float32Array(analyser.fftSize),bins:new Float32Array(analyser.frequencyBinCount),previous:new Float32Array(48),history:[],peak:0};
 for(let tr of stream.getTracks())tr.addEventListener('ended',()=>{if(liveCapture?.stream===stream)stopLive()});
 $('liveStatus').textContent='LIVE · 공유 오디오 분석 중';$('bpm').textContent='—';$('key').textContent='—';$('peak').textContent='—';$('rms').textContent='—';dirty=true;
 }catch(e){if(stream)stream.getTracks().forEach(tr=>tr.stop());$('liveStatus').textContent=e.message||'오디오 공유 취소'}finally{livePending=false;updateButtons()}
}
function stopLive(){
 if(!liveCapture)return;let old=liveCapture;liveCapture=null;old.node.disconnect();old.stream.getTracks().forEach(tr=>tr.stop());
 $('liveStatus').textContent='파일 재생 모드';$('time').textContent=fmt(position())+' / '+fmt(buffer?.duration||0);
 $('bpm').textContent=analysis?.bpm??'—';$('key').textContent=analysis?.key??'—';$('peak').textContent=analysis?.peak??'—';$('rms').textContent=analysis?.rms??'—';dirty=true;updateButtons()
}
function sampleLive(t){
 let l=liveCapture;if(!l||t-l.last<.033)return;l.last=t;l.analyser.getFloatFrequencyData(l.bins);l.analyser.getFloatTimeDomainData(l.samples);
 let energy=0,peak=0;for(let x of l.samples){energy+=x*x;peak=Math.max(peak,Math.abs(x))}l.peak=Math.max(l.peak,peak);
 let sr=ctx.sampleRate,binHz=sr/l.analyser.fftSize,top=Math.min(18000,sr/2),flux=0,centroid=0,total=0;
 let bands=Array.from({length:48},(_,i)=>{let a=Math.max(1,Math.floor(35*Math.pow(top/35,i/48)/binHz)),z=Math.min(l.bins.length,Math.max(a+1,Math.ceil(35*Math.pow(top/35,(i+1)/48)/binHz))),max=-100;for(let k=a;k<z;k++)max=Math.max(max,l.bins[k]);let v=clamp((max+90)/70);flux+=Math.max(0,v-l.previous[i]);l.previous[i]=v;total+=v;centroid+=v*35*Math.pow(top/35,(i+.5)/48);return v});
 l.latest={time:t,bands,rms:Math.sqrt(energy/l.samples.length),hit:clamp(flux/5),stereo:0,centroid:total?centroid/total:0};
 if(l.history.length>=18000)l.history.shift();l.history.push(l.latest);$('peak').textContent=db(l.peak);$('rms').textContent=db(l.latest.rms);
}
function initServices(){
 $('liveStart').onclick=startLive;$('liveStop').onclick=stopLive;$('aiSeparate').onclick=startAI;
 if(typeof location!=='undefined'&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)){
 fetch('/api/config').then(r=>r.ok?r.json():null).then(c=>{if(c?.token){helperConfig=c;$('helperStatus').textContent='Local Studio · FFmpeg '+(c.ffmpeg?'연결':'미설치')+' · AI '+(c.ai?'준비':'미설치');updateButtons()}}).catch(()=>{});
 }
}
