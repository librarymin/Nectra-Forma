'use strict';
// Local Standard MIDI File parser (format 0/1, PPQN). All times are seconds.
function parseMIDI(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let p=0;
 const need=(n,end=bytes.length)=>{if(p+n>end)throw Error('잘린 MIDI 파일입니다.')};
 const str=()=>{need(4);return String.fromCharCode(...bytes.subarray(p,p+=4))};
 const u16=()=>{need(2);let n=v.getUint16(p);p+=2;return n},u32=()=>{need(4);let n=v.getUint32(p);p+=4;return n};
 const vlq=end=>{let n=0;for(let i=0;i<4;i++){need(1,end);let b=bytes[p++];n=n*128+(b&127);if(!(b&128))return n}throw Error('잘못된 MIDI VLQ')};
 if(str()!=='MThd')throw Error('Standard MIDI File이 아닙니다.');let head=u32();if(head<6)throw Error('MIDI 헤더 오류');let hEnd=p+head;need(head);let format=u16(),tracks=u16(),ppqn=u16();p=hEnd;
 if(format>1||!tracks||tracks>256||!ppqn||ppqn&0x8000)throw Error('MIDI format 0/1, PPQN 방식만 지원합니다.');
 let tempo=[{tick:0,us:500000}],raw=[],lastTick=0;const programs=new Map();
 for(let tr=0;tr<tracks;tr++){
  if(str()!=='MTrk')throw Error('MIDI 트랙 헤더 오류');let size=u32(),end=p+size;need(size);let tick=0,running=0;const down=new Map(),sustained=new Map(),pedal=new Array(16).fill(false);
  const finish=(note,at)=>{raw.push({...note,endTick:Math.max(note.tick+1,at)});if(raw.length>180000)throw Error('MIDI 음표 수 제한 초과 (180,000)')};
  while(p<end){
   tick+=vlq(end);lastTick=Math.max(lastTick,tick);need(1,end);let status=bytes[p++];if(status<128){if(!running)throw Error('MIDI running status 오류');p--;status=running}else if(status<240)running=status;else running=0;
   if(status===255){need(1,end);let type=bytes[p++],n=vlq(end);need(n,end);if(type===81&&n===3){let us=bytes[p]*65536+bytes[p+1]*256+bytes[p+2];if(us>0)tempo.push({tick,us})}p+=n;if(type===47)break;continue}
   if(status===240||status===247){let n=vlq(end);need(n,end);p+=n;continue}
   if(status>=240)throw Error('지원하지 않는 MIDI 시스템 이벤트');
   let type=status>>4,ch=status&15,n=(type===12||type===13)?1:2;need(n,end);let a=bytes[p++],b=n===2?bytes[p++]:0;if(a>127||b>127)throw Error('잘못된 MIDI 데이터');
   let key=ch*128+a;if(type===12)programs.set(tr*16+ch,a);
   if(type===9&&b>0){let q=down.get(key)||[];q.push({tick,pitch:a,velocity:b,channel:ch,track:tr,program:programs.get(tr*16+ch)||0});down.set(key,q)}
   else if(type===8||(type===9&&b===0)){let q=down.get(key);if(q?.length){let note=q.shift();if(!q.length)down.delete(key);if(pedal[ch]){let z=sustained.get(ch)||[];z.push(note);sustained.set(ch,z)}else finish(note,tick)}}
   else if(type===11&&a===64){let was=pedal[ch];pedal[ch]=b>=64;if(was&&!pedal[ch]){for(let note of sustained.get(ch)||[])finish(note,tick);sustained.delete(ch)}}
  }
  for(let q of down.values())for(let note of q)finish(note,tick);for(let q of sustained.values())for(let note of q)finish(note,tick);p=end;
 }
 tempo.sort((a,b)=>a.tick-b.tick);let map=[];for(let e of tempo){if(map.length&&map[map.length-1].tick===e.tick)map[map.length-1]=e;else map.push(e)}
 let seconds=0;for(let i=0;i<map.length;i++){if(i)seconds+=(map[i].tick-map[i-1].tick)*map[i-1].us/(ppqn*1e6);map[i].seconds=seconds}
 function ticksToSec(t){let lo=0,hi=map.length;while(lo+1<hi){let m=(lo+hi)>>1;if(map[m].tick<=t)lo=m;else hi=m}let e=map[lo];return e.seconds+(t-e.tick)*e.us/(ppqn*1e6)}
 let notes=raw.map(n=>({pitch:n.pitch,velocity:n.velocity,channel:n.channel,track:n.track,program:n.program,start:ticksToSec(n.tick),end:ticksToSec(n.endTick)})).sort((a,b)=>a.start-b.start);
 return {format,ppqn,tracks,tempo:map,notes,duration:Math.max(ticksToSec(lastTick),notes.length?notes.reduce((a,n)=>Math.max(a,n.end),0):0),maxLength:notes.reduce((a,n)=>Math.max(a,n.end-n.start),0)};
}
const stemKeys=['vocals','drums','bass','other'], stemNames={master:'Master mix',vocals:'Vocals',drums:'Drums',bass:'Bass',other:'Other'};
let stems={},midiData=null,midiOffset=0,midiChannel=-1,activeSource='master',segments=[],autoScenes=false,sceneInterval=8,sceneFade=.75;
let originalAsset=null,midiAsset=null,playbackKind='none',midiName='';
function effectiveMidiOffset(){return playbackKind==='midi'?0:midiOffset}
function updateSourceUI(){
 $('trackName').textContent=originalAsset?.name||'음원 없음';
 $('trackMeta').textContent=originalAsset?fmt(originalAsset.buffer.duration)+' · '+Math.round(originalAsset.buffer.sampleRate/100)/10+' kHz · '+originalAsset.buffer.numberOfChannels+' ch':'파일을 선택하거나 데모 재생';
 $('playbackSource').value=playbackKind==='none'?'':playbackKind;
 $('playbackInfo').textContent=playbackKind==='midi'?'MIDI 합성음 · 전체 채널 재생':playbackKind==='audio'?'원본 오디오 재생':'원본 오디오 또는 MIDI를 불러오세요.';
}
function activateAsset(asset,kind){
 pause();buffer=asset?.buffer||null;analysis=asset?.analysis||null;track=asset?.name||'Forma';playbackKind=asset?kind:'none';baseOffset=0;dirty=true;
 $('bpm').textContent=analysis?.bpm??'—';$('key').textContent=analysis?.key??'—';$('peak').textContent=analysis?.peak??'—';$('rms').textContent=analysis?.rms??'—';$('progress').value=asset?1:0;$('seek').value=0;$('time').textContent='00:00 / '+fmt(buffer?.duration||0);updateSourceUI();rebuildSegments();repaintThumbs();updateButtons();
}
// Bounded local additive synthesis for MIDI-only preview and rendering.
// No SoundFont or instruments are downloaded; all MIDI channels are audible.
async function synthesizeMIDI(data,ac,token){
 if(!data?.notes.length)throw Error('재생할 MIDI 음표가 없습니다.');
 const sr=22050,tail=.28,duration=data.duration+tail;
 if(!Number.isFinite(duration)||duration>1200)throw Error('MIDI 합성은 최대 20분까지 지원합니다.');
 const totalWork=data.notes.reduce((sum,n)=>sum+Math.ceil((n.end-n.start+tail)*sr),0);
 if(totalWork>160000000)throw Error('MIDI 음표가 너무 많아 합성 한도를 초과했습니다. 분할하거나 원본 음원과 함께 열어주세요.');
 const b=ac.createBuffer(1,Math.max(1,Math.ceil(duration*sr)),sr),out=b.getChannelData(0);
 let processed=0,checkpoint=0,rng=random(57);
 for(let n of data.notes){
  const from=Math.max(0,Math.round(n.start*sr)),hold=Math.max(1,Math.round((n.end-n.start)*sr)),length=Math.min(out.length-from,hold+Math.floor(tail*sr)),hz=440*Math.pow(2,(n.pitch-69)/12),amp=.16*Math.pow(n.velocity/127,1.3),drum=n.channel===9;
  const harmonics=hz*3<sr*.46?3:hz*2<sr*.46?2:1,decay=Math.exp(-1/(sr*(drum?.085:.85)));let d=1;
  for(let j=0;j<length;j++){let env=Math.min(1,j/(sr*.007))*d*(j<hold?1:Math.max(0,1-(j-hold)/(tail*sr)));
   const phase=TAU*hz*j/sr;let sample=drum?(.7*(rng()*2-1)+.3*Math.sin(phase)):Math.sin(phase)+(harmonics>1?.29*Math.sin(phase*2):0)+(harmonics>2?.12*Math.sin(phase*3):0);
   out[from+j]+=sample*env*amp;d*=decay;
  }
  processed+=length;if(processed-checkpoint>500000){checkpoint=processed;$('status').textContent='MIDI 합성 '+Math.floor(Math.min(100,processed/Math.max(1,totalWork)*100))+'%';await new Promise(r=>setTimeout(r,0));if(token!==serial)return null;}
 }
 let peak=0;for(let x of out)peak=Math.max(peak,Math.abs(x));if(peak>0){const gain=Math.min(4,.84/peak);for(let i=0;i<out.length;i++)out[i]*=gain}
 return b;
}
async function prepareMIDIPlayback(token){
 if(midiAsset)return midiAsset;
 const b=await synthesizeMIDI(midiData,audioContext(),token);if(!b||token!==serial)return null;const a=await analyze(b,token);if(!a||token!==serial)return null;
 if(midiData.tempo?.[0]?.us)a.bpm=Math.round(60000000/midiData.tempo[0].us);
 midiAsset={buffer:b,analysis:a,name:midiName||'MIDI'};return midiAsset;
}
async function choosePlayback(kind){
 if(loading||recording||liveCapture||livePending||helperBusy)return;
 if(kind==='audio'){if(originalAsset)activateAsset(originalAsset,'audio');return}
 if(kind!=='midi'||!midiData)return;
 loading=true;pause();updateButtons();try{const a=await prepareMIDIPlayback(serial);if(a){activateAsset(a,'midi');$('status').textContent='MIDI 합성 준비 완료'}}catch(e){$('status').textContent=e.message;updateSourceUI()}finally{loading=false;updateButtons()}
}
async function removeAudio(){
 if(loading||recording||!originalAsset)return;originalAsset=null;stems={};
 if(playbackKind==='audio'){activateAsset(null,'none');if(midiData){await choosePlayback('midi');if(playbackKind!=='midi')return}}else{updateSourceUI();refreshMusic();repaintThumbs();updateButtons()}
 $('status').textContent=playbackKind==='midi'?'원본 오디오 삭제 · MIDI 재생 가능':'원본 오디오 삭제';
}
async function openMIDIFile(f){
 if(!f||recording||loading)return;loading=true;pause();updateButtons();try{
 if(f.size>16*1024*1024)throw Error('MIDI 파일 크기 제한: 16MB');
 const parsed=parseMIDI(await f.arrayBuffer());midiData=parsed;midiName=f.name.replace(/\.[^.]+$/,'');midiAsset=null;midiChannel=-1;refreshMusic();repaintThumbs();
 if(!originalAsset||playbackKind==='midi'){activateAsset(null,'none');const a=await prepareMIDIPlayback(serial);if(a)activateAsset(a,'midi')}
 $('status').textContent='MIDI 분석 완료';
 }catch(e){$('status').textContent=e.message;updateSourceUI()}finally{loading=false;updateButtons()}
}
function removeMIDI(){
 if(loading||recording)return;midiData=null;midiAsset=null;midiName='';midiChannel=-1;
 if(playbackKind==='midi')activateAsset(originalAsset,originalAsset?'audio':'none');else{refreshMusic();repaintThumbs();updateButtons()}
 $('status').textContent='MIDI 삭제';
}
const emptyFrame=()=>({bands:Array(48).fill(0),rms:0,hit:0,stereo:0,centroid:0});
function sourceAnalysis(){return activeSource==='master'?analysis:(playbackKind==='midi'||liveCapture)?null:alignedAnalysis(activeSource)}
function sourceBuffer(){return activeSource==='master'?buffer:(playbackKind==='midi'||liveCapture)?null:stems[activeSource]?.buffer||null}
function stemFrame(key,t){if(liveCapture&&key!=='master')return emptyFrame();let a=key==='master'?analysis:alignedAnalysis(key);if(!a||t<0||t>=a.frames.length*a.step)return emptyFrame();return a.frames[Math.min(a.frames.length-1,Math.floor(t/a.step))]}
function classifyStem(filename){let n=filename.toLowerCase().replace(/\.[^.]+$/,'');return stemKeys.find(k=>new RegExp('(^|[^a-z])'+k+'([^a-z]|$)').test(n))||null}
function resetMusic(){stopStemAudition();stems={};$('stemReport').replaceChildren();midiData=null;midiAsset=null;midiName='';midiOffset=0;midiChannel=-1;segments=[];if($('midiOffset'))$('midiOffset').value='0';refreshMusic()}
function refreshMusic(){let attached=stemIds();$('stemStatus').textContent=attached.length?attached.length+'개 스텀 연결':'스텀 없음 · 악기별 WAV/FLAC 선택';stemOptions();refreshStemCards();$('midiStatus').textContent=midiData?(midiName?midiName+' · ':'')+midiData.notes.length.toLocaleString()+' notes · '+fmt(midiData.duration):'MIDI 없음';$('midiChannel').replaceChildren();let all=document.createElement('option');all.value='-1';all.textContent='모든 채널';$('midiChannel').append(all);
 if(midiData){for(let ch of [...new Set(midiData.notes.map(n=>n.channel))].sort((a,b)=>a-b)){let o=document.createElement('option');o.value=String(ch);o.textContent='CH '+(ch+1)+(ch===9?' · Drums':'');$('midiChannel').append(o)}}
 $('midiChannel').value=String(midiChannel);$('sceneStatus').textContent=segments.length?segments.length+'개 음악 구간':'음원 분석 후 자동 생성';dirty=true;
}
const MAX_STEMS=32,MAX_STEM_BYTES=1024**3;
let stemSettings={},stemAudition=null,stemAuditionGain=null,stemAuditionId=null;
const customStemId=k=>typeof k==='string'&&/^stem-[a-f0-9]{8}(?:-\d{1,2})?$/.test(k);
function validStemId(k){return k==='master'||stemKeys.includes(k)||customStemId(k)}
function stemIds(){return Object.keys(stems)}
function stemLabel(k){return stems[k]?.name||stemSettings[k]?.name||stemNames[k]||k}
function filenameStem(name){return name.replace(/\.[^.]+$/,'').trim().slice(0,100)||'Instrument'}
function stemIDFor(name){const base=filenameStem(name),known=classifyStem(name);if(known&&!stems[known])return known;let v=2166136261;for(let ch of base.toLowerCase().normalize('NFC'))v=Math.imul(v^ch.codePointAt(0),16777619);let root='stem-'+(v>>>0).toString(16).padStart(8,'0'),id=root,n=2;while(stems[id])id=root+'-'+n++;return id}
function stemTime(k,t){return t-(stems[k]?.offset||0)}
function alignedAnalysis(k){let s=stems[k];if(!s?.analysis)return null;let a=s.analysis,d=originalAsset?.buffer.duration||buffer?.duration||0;if(!d)return a;
 let offset=s.offset||0,n=Math.max(1,Math.ceil(d/a.step));if(!offset&&n===a.frames.length)return a;
 if(s.aligned?.duration===d&&s.aligned.offset===offset)return s.aligned.data;
 let zero=emptyFrame(),frames=Array.from({length:n},(_,i)=>{let t=i*a.step-offset,j=Math.floor(t/a.step+1e-8);return j>=0&&j<a.frames.length&&t<s.buffer.duration?a.frames[j]:zero});
 let data={...a,frames};s.aligned={duration:d,offset,data};return data
}
function updateStemSettings(id){let s=stems[id];if(s)stemSettings[id]={name:stemLabel(id),offset:s.offset||0,volume:s.volume??1}}
function stemOptions(){
 const sel=$('layerSource'),current=layers[selectedLayer]?.source||'master';sel.replaceChildren();
 let ids=['master',...new Set([...stemIds(),...stemKeys,...Object.keys(stemSettings),...(validStemId(current)?[current]:[])])];
 for(const id of ids){let o=document.createElement('option');o.value=id;o.textContent=stemLabel(id)+(id!=='master'&&!stems[id]?' (미연결)':'');sel.append(o)}sel.value=current
}
function stopStemAudition(){if(stemAudition){stemAudition.onended=null;try{stemAudition.stop()}catch{}stemAudition=null}if(stemAuditionGain){try{stemAuditionGain.disconnect()}catch{}stemAuditionGain=null}stemAuditionId=null;refreshStemAuditionButtons()}
function refreshStemAuditionButtons(){if(!document.querySelectorAll)return;for(let b of document.querySelectorAll('[data-stem-audition]'))b.textContent=b.dataset.stemAudition===stemAuditionId?'■':'▶'}
async function auditionStem(id){if(loading||recording||liveCapture||livePending||helperBusy||!stems[id])return;if(stemAuditionId===id){stopStemAudition();return}let s=stems[id];pause();let ac=audioContext();await ac.resume();if(stems[id]!==s||loading||recording||liveCapture||helperBusy)return;stopStemAudition();let node=ac.createBufferSource(),g=ac.createGain(),t=stemTime(id,position());node.buffer=s.buffer;g.gain.value=s.volume??1;node.connect(g);g.connect(gain);stemAudition=node;stemAuditionGain=g;stemAuditionId=id;node.onended=()=>{if(stemAudition===node)stopStemAudition()};node.start(0,t>=0&&t<s.buffer.duration?t:0);refreshStemAuditionButtons()}
function stemBusy(){return loading||!!recording||!!liveCapture||livePending||helperBusy}
function refreshStemCards(){
 const list=$('stemTracks');list.replaceChildren();let dur=originalAsset?.buffer.duration||0;
 for(let id of stemIds()){let s=stems[id],row=document.createElement('div');row.className='stem-card';
  let title=document.createElement('div');title.className='stem-card-title';let name=document.createElement('input');name.type='text';name.value=stemLabel(id);name.maxLength=100;name.title='악기 이름';name.onchange=()=>{if(stemBusy())return;s.name=name.value.trim().slice(0,100)||filenameStem(s.fileName||id);updateStemSettings(id);stemOptions();dirty=true};
  let playBtn=document.createElement('button');playBtn.dataset.stemAudition=id;playBtn.textContent=id===stemAuditionId?'■':'▶';playBtn.title='개별 스텀 미리 듣기';playBtn.onclick=()=>auditionStem(id);
  let del=document.createElement('button');del.textContent='×';del.title='스텀 삭제';del.onclick=()=>{if(stemBusy())return;if(stemAuditionId===id)stopStemAudition();delete stems[id];refreshMusic();repaintThumbs();updateButtons()};
  title.append(name,playBtn,del);row.append(title);
  let info=document.createElement('div');info.className='small';let diff=s.buffer.duration-dur;info.textContent=fmt(s.buffer.duration)+' · '+(Math.abs(diff)>.5?'길이 차이 '+(diff>0?'+':'')+diff.toFixed(2)+'s · 시작 기준 정렬':'원곡 길이 일치');row.append(info);
  let controls=document.createElement('div');controls.className='stem-controls';
  let ol=document.createElement('label');ol.textContent='Offset (초)';let offset=document.createElement('input');offset.type='number';offset.min=-3600;offset.max=3600;offset.step=.01;offset.value=s.offset||0;offset.title='양수는 지연, 음수는 앞당김';offset.onchange=()=>{if(stemBusy())return;let v=clamp(Number(offset.value)||0,-3600,3600);s.offset=v;offset.value=v;s.aligned=null;updateStemSettings(id);dirty=true;if(stemAuditionId===id)stopStemAudition()};ol.append(offset);
  let vl=document.createElement('label');vl.textContent='청취 볼륨';let vol=document.createElement('input');vol.type='range';vol.min=0;vol.max=1;vol.step=.01;vol.value=s.volume??1;vol.oninput=()=>{if(stemBusy())return;s.volume=Number(vol.value);if(stemAuditionId===id&&stemAuditionGain)stemAuditionGain.gain.value=s.volume;updateStemSettings(id)};vl.append(vol);controls.append(ol,vl);row.append(controls);list.append(row)
 }
}
function stemSettingsSnapshot(){for(let id of stemIds())updateStemSettings(id);return Object.fromEntries([...new Set([...stemIds(),...Object.keys(stemSettings)])].filter(k=>validStemId(k)&&k!=='master'&&stemSettings[k]).slice(0,64).map(k=>[k,stemSettings[k]]))}
function validStemSettings(s){return s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length<=64&&Object.entries(s).every(([k,v])=>k!=='master'&&validStemId(k)&&v&&typeof v.name==='string'&&v.name.length<=100&&validNumber(v.offset,-3600,3600)&&validNumber(v.volume,0,1))}
function restoreStemSettings(settings){stemSettings={...settings};for(let id of stemIds()){let s=stems[id],p=stemSettings[id];if(p){Object.assign(s,{name:p.name,offset:p.offset,volume:p.volume});s.aligned=null}}stemOptions();refreshStemCards()}
async function importStems(files){
 if(!originalAsset||loading||recording)return;loading=true;pause();updateButtons();const token=serial;let results=[],ok=0;
 try{for(const file of files){let id=null;try{
  if(stemIds().length>=MAX_STEMS)throw Error('최대 32개 스텀');if(file.size>MAX_STEM_BYTES)throw Error('단일 파일 1 GiB 초과');
  $('status').textContent=file.name+' 디코딩…';let b=await audioContext().decodeAudioData(await file.arrayBuffer());
  let bytes=b.length*b.numberOfChannels*4+Object.values(stems).reduce((n,s)=>n+s.buffer.length*s.buffer.numberOfChannels*4,0);if(bytes>MAX_STEM_BYTES)throw Error('스텀 PCM 메모리 한도 1 GiB 초과');
  let a=await analyze(b,token);if(!a||token!==serial)throw Error('분석이 중단되었습니다');
  id=stemIDFor(file.name);let p=stemSettings[id];stems[id]={buffer:b,analysis:a,name:p?.name||filenameStem(file.name),fileName:file.name,offset:p?.offset||0,volume:p?.volume??1};updateStemSettings(id);ok++;let delta=b.duration-originalAsset.buffer.duration;results.push({name:file.name,ok:true,reason:Math.abs(delta)>.5?'길이 차이 '+delta.toFixed(2)+'s · 원곡 시간축에 정렬':'분석 완료'});
 }catch(e){results.push({name:file.name,ok:false,reason:e.message||'디코딩/분석 실패'})}}
 $('status').textContent=ok+'개 스텀 추가 · '+(results.length-ok)+'개 실패';let report=$('stemReport');report.replaceChildren();for(let r of results){let item=document.createElement('div');item.className=r.ok?'stem-report-ok':'stem-report-error';item.textContent=(r.ok?'✓ ':'! ')+r.name+' — '+r.reason;report.append(item)}refreshMusic();repaintThumbs();
 }finally{loading=false;updateButtons()}return results
}
function demoMIDI(duration=20){let notes=[];for(let t=0;t<duration;t+=.25){let root=[48,45,41,43][Math.floor(t/2)%4];notes.push({pitch:root+24+(Math.floor(t*4)%4===3?7:0),velocity:72+Math.floor(t*4)%4*9,channel:0,start:t,end:Math.min(duration,t+.21)});if(Math.round(t*4)%8===0)for(let pitch of [root,root+7,root+4])notes.push({pitch,velocity:65,channel:1,start:t,end:Math.min(duration,t+2)})}notes.sort((a,b)=>a.start-b.start);return{notes,duration,maxLength:2}}
function filteredNotes(thumb=false){let m=midiData||(thumb?demoMIDI():null);return m?m.notes.filter(n=>midiChannel===-1||n.channel===midiChannel):[]}
function noteWindow(t,back,ahead,thumb=false){let m=midiData||(thumb?demoMIDI():null);if(!m)return[];let from=t-back-effectiveMidiOffset(),to=t+ahead-effectiveMidiOffset(),ns=m.notes,lo=0,hi=ns.length;let earliest=from-m.maxLength;while(lo<hi){let mid=(lo+hi)>>1;if(ns[mid].start<earliest)lo=mid+1;else hi=mid}let out=[];for(let i=lo;i<ns.length&&ns[i].start<=to;i++){let n=ns[i];if(n.end>=from&&(midiChannel===-1||n.channel===midiChannel)){out.push(n);if(out.length>=6000)break}}return out}
function makeSegments(a,duration,seconds=8){
 if(!a||!duration)return[];let step=a.step,window=Math.max(1,Math.round(seconds/step)),min=Math.max(1,Math.round(seconds*.55/step)),result=[{start:0,kind:'intro'}];let rms=a.frames.map(f=>f.rms),prefix=[0];for(let v of rms)prefix.push(prefix[prefix.length-1]+v);
 let last=0;while(last+window<rms.length){let target=last+window,best=target,bestScore=-1,span=Math.max(1,Math.round(1/step));for(let ix=Math.max(last+min,target-Math.round(window*.22));ix<Math.min(rms.length-1,target+Math.round(window*.22));ix++){let left=Math.max(0,ix-span),right=Math.min(rms.length,ix+span),before=(prefix[ix]-prefix[left])/Math.max(1,ix-left),after=(prefix[right]-prefix[ix])/Math.max(1,right-ix),score=Math.abs(after-before)+.018*a.frames[ix].hit;if(score>bestScore){bestScore=score;best=ix}}
 if((rms.length-best)*step<2)break;result.push({start:best*step,kind:'section'});last=best;
 }return result;
}
const sceneMotion=['orbit','ribbon','particles','bloom','tunnel','aurora','prism','helix'];
const sceneArt=['radial','ink','groove','tessera','rays','petri'];
function autoLook(look,t,index){if(!autoScenes||segments.length<2)return look;let i=0;while(i+1<segments.length&&segments[i+1].start<=t)i++;if(i===0)return look;let group=modes.find(m=>m[0]===look)?.[3];let choices=group==='art'?sceneArt:sceneMotion;return choices[(i-1+index)%choices.length]}
function sceneLayers(layer,t,index){
 let current=autoLook(layer.look,t,index);if(!autoScenes||!sceneFade||segments.length<2)return [{...layer,look:current}];
 let i=0;while(i+1<segments.length&&segments[i+1].start<=t)i++;
 if(i===0||t>=segments[i].start+sceneFade)return [{...layer,look:current}];
 const prev=autoLook(layer.look,Math.max(0,segments[i].start-.0001),index);if(prev===current)return [{...layer,look:current}];
 const u=clamp((t-segments[i].start)/sceneFade),v=u*u*(3-2*u);
 return [{...layer,look:prev,opacity:layer.opacity*(1-v)},{...layer,look:current,opacity:layer.opacity*v}];
}
function rebuildSegments(){segments=makeSegments(analysis,buffer?.duration||0,sceneInterval);refreshMusic()}
function initMusic(){
 $('stemOpen').onclick=()=>{if(originalAsset&&!loading&&!recording)$('stemFiles').click()};
 $('stemFiles').onchange=()=>{let files=Array.from($('stemFiles').files);$('stemFiles').value='';importStems(files)};
 $('stemClear').onclick=()=>{if(loading||recording)return;stopStemAudition();stems={};$('stemReport').replaceChildren();refreshMusic();repaintThumbs();updateButtons()};
 $('midiOpen').onclick=()=>{if(!recording&&!loading)$('midiFile').click()};
 $('midiFile').onchange=()=>{let f=$('midiFile').files[0];$('midiFile').value='';openMIDIFile(f)};
 $('midiClear').onclick=removeMIDI;$('sourceClear').onclick=removeAudio;$('playbackSource').onchange=()=>choosePlayback($('playbackSource').value);
 $('midiOffset').oninput=()=>{midiOffset=clamp(Number($('midiOffset').value)||0,-30,30);dirty=true};$('midiChannel').onchange=()=>{midiChannel=Number($('midiChannel').value);dirty=true;repaintThumbs()};
 $('autoScene').onchange=()=>{autoScenes=$('autoScene').checked;dirty=true};$('sceneInterval').onchange=()=>{sceneInterval=Number($('sceneInterval').value);rebuildSegments();dirty=true};
 $('sceneFade').onchange=()=>{sceneFade=Number($('sceneFade').value);dirty=true};
 refreshMusic();
}
