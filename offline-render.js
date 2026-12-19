'use strict';
let offlineActive=false,offlineAbort=false;
function offlineWav(b,start,duration){
 const sr=b.sampleRate,ch=Math.min(2,b.numberOfChannels),n=Math.max(1,Math.round(duration*sr)),ab=new ArrayBuffer(44+n*ch*2),v=new DataView(ab),str=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,ab.byteLength-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*ch*2,true);
 let data=Array.from({length:ch},(_,i)=>b.getChannelData(i)),offset=Math.floor(start*sr);for(let i=0;i<n;i++)for(let j=0;j<ch;j++)v.setInt16(44+2*(i*ch+j),Math.round(clamp(data[j][offset+i]||0,-1,1)*32767),true);return new Blob([ab],{type:'audio/wav'});
}
async function offlineVideo(){
 if(offlineActive||helperBusy||loading||recording||liveCapture||!buffer||!helperConfig?.ffmpeg)return;
 if($('transparent').checked){$('exportStatus').textContent='불투명 배경을 선택해주세요.';return}
 pause();const start=position(),fps=Number($('videoFPS').value)||30,remaining=buffer.duration-start,dur=Math.min(remaining,Number($('duration').value)||remaining),count=Math.ceil(dur*fps),size=Number($('quality').value),[w,h]=dimensions(size);
 if(count<1||dur>1200||size>3840){$('exportStatus').textContent='재생 위치 / 최대 20분 / 3840px를 확인해주세요.';return}
 const codec=$('videoCodec').value==='webm'?'h264':$('videoCodec').value,encoder=$('videoEncoder').value||'auto',outName=filename('mp4'),c=document.createElement('canvas');c.width=w;c.height=h;
 offlineActive=true;offlineAbort=false;helperBusy=true;updateButtons();let id=null;
 const area=document.querySelector('.workspace'),header=document.querySelector('header');if(area)area.inert=true;if(header)header.inert=true;$('offlinePanel').hidden=false;$('offlineCancel').disabled=false;
 const status=s=>{$('offlineProgress').textContent=s;$('exportStatus').textContent=s};
 try{
  status('오디오 준비 중…');const q=new URLSearchParams({fps,count,w,h,codec,encoder});id=(await (await helperRequest('/api/render?'+q,{method:'POST',body:offlineWav(buffer,start,count/fps)})).json()).id;
  for(let i=0;i<count;i++){if(offlineAbort)throw Error('출력 취소');renderScene(c,start+i/fps);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('프레임 생성 실패');await helperRequest('/api/render/'+id+'/frame?index='+i,{method:'POST',body:blob});status('프레임 '+(i+1)+' / '+count+' · '+Math.round((i+1)/count*100)+'%')}
  if(offlineAbort)throw Error('출력 취소');await helperRequest('/api/render/'+id+'/finish',{method:'POST'});$('offlineCancel').disabled=true;
  for(;;){const job=await (await helperRequest('/api/jobs/'+id)).json();status(job.message);if(job.state==='error')throw Error(job.message);if(job.state==='done'){const blob=await (await helperRequest('/api/jobs/'+id+'/files/forma.mp4')).blob();download(blob,outName);status('오프라인 MP4 저장 · '+job.encoder);break}await new Promise(r=>setTimeout(r,750))}
 }catch(e){status('오프라인 출력: '+e.message)}finally{if(id)try{await helperRequest('/api/jobs/'+id,{method:'DELETE'})}catch{}offlineActive=false;helperBusy=false;if(area)area.inert=false;if(header)header.inert=false;$('offlinePanel').hidden=true;updateButtons();dirty=true}
}
function initOffline(){ $('offlineVideo').onclick=offlineVideo;$('offlineCancel').onclick=()=>{offlineAbort=true;$('offlineCancel').disabled=true};}
