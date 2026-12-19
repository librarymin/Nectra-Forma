// npm install --no-save @napi-rs/canvas (only needed to run this test)
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(960,540),timelineCanvas=createCanvas(640,160);timelineCanvas.style={};timelineCanvas.getBoundingClientRect=()=>({width:640,height:160,left:0,top:0});const doc={documentElement:{dataset:{}},getElementById(id){return id==='preview'?preview:id==='timelineCanvas'?timelineCanvas:el[id]??=fake(id)},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder};vm.createContext(sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../studio-ui.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../shader-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../motion-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../material-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../animation.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../offline-render.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../art-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../studio-services.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../music.js'),'utf8'),sb);for(const src of ['visual-engine.js','organic-engine.js','gpu-effects.js','effect-chain.js','art-templates.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+src),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../composition-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../composition.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../forma.js'),'utf8'),sb);
(async()=>{
const result=await vm.runInContext(`(async()=>{let sr=44100,len=sr*10,l=new Float32Array(len),r=new Float32Array(len);for(let i=0;i<len;i++){let t=i/sr,bt=t%.5;l[i]=r[i]=Math.sin(TAU*220*t)*.15+Math.sin(TAU*66*t)*Math.exp(-bt*30)*.4;}buffer={sampleRate:sr,length:len,duration:10,numberOfChannels:2,getChannelData:i=>i?r:l};analysis=await analyze(buffer,serial);return {bpm:analysis.bpm,key:analysis.key,peak:analysis.peak,rms:analysis.rms,count:analysis.frames.length};})()`,sb);
console.log('FFT:',result);assert(result.count===250);assert(Math.abs(result.bpm-120)<=6);
sb.midiFixture=Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,0,0,0,28,0,144,60,100,131,96,60,0,0,255,81,3,15,66,64,0,144,64,90,131,96,128,64,0,0,255,47,0]);
const parsed=vm.runInContext("parseMIDI(midiFixture)",sb);
assert.equal(parsed.notes.length,2);assert.equal(parsed.notes[0].end,.5);assert.equal(parsed.notes[1].start,.5);assert.equal(parsed.notes[1].end,1.5);
assert.throws(()=>vm.runInContext("parseMIDI(midiFixture.slice(0,20))",sb));
vm.runInContext("midiData=demoMIDI(10);stems={drums:{buffer,analysis},bass:{buffer,analysis},other:{buffer,analysis}};rebuildSegments();refreshMusic()",sb);
assert(vm.runInContext("noteWindow(1,1,2).length",sb)>0);assert(vm.runInContext("segments.length",sb)>0);
const commercialDemo=fs.readFileSync(path.join(__dirname,'../Samples/Signal-Bloom-demo.mid'));sb.demoFile=new Uint8Array(commercialDemo);
assert.equal(vm.runInContext("parseMIDI(demoFile).notes.length",sb),110);
vm.runInContext("activeSource='vocals'",sb);assert.equal(vm.runInContext("frame(1).rms",sb),0);vm.runInContext("activeSource='drums'",sb);assert(vm.runInContext("frame(1).rms",sb)>0);vm.runInContext("activeSource='master';autoScenes=true;sceneInterval=4;rebuildSegments()",sb);assert(vm.runInContext("segments.length",sb)>1);assert.notEqual(vm.runInContext("autoLook('phase',segments[1].start+.001,0)",sb),'phase');vm.runInContext("autoScenes=false;sceneInterval=8;rebuildSegments()",sb);
console.log('MIDI running status, tempo changes, note lookup, and scene segmentation passed');
const modes=vm.runInContext('modes.map(m=>m[0])',sb);assert.equal(modes.length,87);assert.equal(vm.runInContext('palettes.length',sb),15);
let hashes=new Set();for(const id of modes){vm.runInContext(`mode='${id}';render(preview,1)`,sb);let png=preview.toBuffer('image/png');assert(png.length>1500);if(!vm.runInContext('materialLooks.includes('+JSON.stringify(id)+')',sb))hashes.add(require('crypto').createHash('sha256').update(png).digest('hex'));if(process.env.FORMA_PREVIEWS)fs.writeFileSync(path.join(process.env.FORMA_PREVIEWS,id+'.png'),png);console.log(id,png.length);}
assert.equal(hashes.size,82);
vm.runInContext("setTheme('lavender');palette=-1;customPalette={name:'Custom',bg:'#ffffff',colors:['#123456','#e3b1df','#a2dfbe','#3697cc']};updatePalette();render(preview,1)",sb);
assert.equal(doc.documentElement.dataset.theme,'lavender');assert.equal(saved['forma.v02.palette'],'-1');assert.equal(el.bgColor.value,'#ffffff');assert.equal(el.color0.value,'#123456');
console.log('82 unique legacy renders and 5 Material compatibility renders, 15 palettes, custom color selection, theme setting, and FFT passed.');
const composed=[];
for(const name of ['single','cover','poster','duo','reel']){
 vm.runInContext(`templateLayout('${name}');renderScene(preview,1)`,sb);const img=preview.toBuffer('image/png');assert(img.length>1500);composed.push(require('crypto').createHash('sha256').update(img).digest('hex'));if(process.env.FORMA_PREVIEWS)fs.writeFileSync(path.join(process.env.FORMA_PREVIEWS,'template-'+name+'.png'),img);
}
assert.equal(new Set(composed).size,5);
vm.runInContext("templateLayout('poster');addLayer(true);moveLayer(-1);layers[selectedLayer].opacity=.4;layers[selectedLayer].blend='multiply';renderScene(preview,1)",sb);
const scene=JSON.parse(JSON.stringify(vm.runInContext("sceneState()",sb)));
assert.equal(scene.layers.length,3);sb.rawScene=scene;vm.runInContext("applyScene(rawScene);renderScene(preview,1)",sb);
assert.equal(vm.runInContext("layers.length",sb),3);
let bad=JSON.parse(JSON.stringify(scene));bad.layers[0].scale=100;sb.bad=bad;assert.throws(()=>vm.runInContext("validateScene(bad)",sb));
sb.jpeg=new Uint8Array(preview.toBuffer('image/jpeg'));const pdf=vm.runInContext("pdfBytes(jpeg,preview.width,preview.height)",sb);assert(Buffer.from(pdf).subarray(0,8).toString()==='%PDF-1.4');if(process.env.FORMA_PREVIEWS)fs.writeFileSync(path.join(process.env.FORMA_PREVIEWS,'test-poster.pdf'),pdf);
console.log('5 templates, layer operations, scene restoration and validation, PDF serialization passed.');
await vm.runInContext(`(async()=>{ctx={currentTime:0,createBuffer:(channels,length,sampleRate)=>{const channelsData=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>channelsData[i]}}};await demo()})()`,sb);
assert.equal(vm.runInContext("Object.keys(stems).length",sb),3);
assert.equal(vm.runInContext("buffer.duration",sb),20);
assert(vm.runInContext("midiData.notes.length>100",sb));
assert(vm.runInContext("new Set(Object.values(stems).map(s=>s.analysis.rms)).size>1",sb));
console.log("Demo synthesis, three real isolated synthetic stems and MIDI generation passed.");
// Actual generated PCM, source lifecycle, mocked browser audio transport and metadata.
assert.equal(vm.runInContext("playbackKind",sb),'audio');
assert.equal(el.sourceClear.disabled,false);
await vm.runInContext("removeAudio()",sb);
assert.equal(vm.runInContext("originalAsset",sb),null);
assert.equal(vm.runInContext("playbackKind",sb),'midi');
assert(vm.runInContext("buffer.getChannelData(0).some(x=>Math.abs(x)>.01)",sb));
assert.equal(el.sourceClear.disabled,true);assert.equal(el.play.disabled,false);
vm.runInContext("removeMIDI()",sb);assert.equal(vm.runInContext("buffer",sb),null);assert.equal(el.play.disabled,true);
sb.fakeFile={name:'test.mid',size:commercialDemo.length,arrayBuffer:()=>Promise.resolve(new Uint8Array(commercialDemo))};
await vm.runInContext("openMIDIFile(fakeFile)",sb);assert.equal(vm.runInContext("playbackKind",sb),'midi');assert.equal(el.play.disabled,false);
vm.runInContext("ctx.resume=async()=>{};ctx.createBufferSource=()=>({connect(){},start(when,offset){this.started=offset},stop(){}});gain={gain:{value:.65}}",sb);
await vm.runInContext("play()",sb);assert(vm.runInContext("playing&&source.buffer===buffer",sb));vm.runInContext("ctx.currentTime=2;pause()",sb);assert.equal(vm.runInContext("baseOffset",sb),2);
vm.runInContext("originalAsset={buffer,analysis,name:'Original test'};activateAsset(originalAsset,'audio')",sb);await vm.runInContext("choosePlayback('midi')",sb);assert.equal(vm.runInContext("playbackKind",sb),'midi');vm.runInContext("removeMIDI()",sb);assert.equal(vm.runInContext("playbackKind",sb),'audio');assert.equal(vm.runInContext("track",sb),'Original test');
await vm.runInContext("removeAudio()",sb);assert.equal(vm.runInContext("buffer",sb),null);
el.caption.value='My title';el.subtitle.value='My artist';el.labels.checked=true;el.showSubtitle.checked=true;el.showBpm.checked=false;el.showKey.checked=false;el.showDuration.checked=false;
const lines=[];sb.textCtx={save(){},restore(){},strokeRect(){},fillText(s){lines.push(s)}};
vm.runInContext("posterText(textCtx,960,540)",sb);assert.deepEqual(lines,['My title','My artist']);
el.labels.checked=false;el.showSubtitle.checked=false;lines.length=0;vm.runInContext("posterText(textCtx,960,540)",sb);assert.equal(lines.length,0);
let scene3=JSON.parse(JSON.stringify(vm.runInContext("sceneState()",sb)));assert.equal(scene3.version,9);assert.equal(scene3.metadata.bpm,false);sb.scene3=scene3;el.showBpm.checked=true;vm.runInContext("applyScene(scene3)",sb);assert.equal(el.showBpm.checked,false);
console.log('MIDI only import, PCM synthesis, transport, switching, source deletion, MIDI deletion and independent metadata toggles passed.');
// The visual clock uses explicit render time (not wall clock); same for artwork and video.
el.labels.checked=false;el.showSubtitle.checked=false;el.showBpm.checked=false;el.showKey.checked=false;el.showDuration.checked=true;lines.length=0;
vm.runInContext("buffer={duration:210,sampleRate:44100,numberOfChannels:1,getChannelData:()=>new Float32Array(32)};posterText(textCtx,960,540,90)",sb);
assert.deepEqual(lines,['01:30 / 03:30']);lines.length=0;vm.runInContext("posterText(textCtx,960,540,91)",sb);assert.deepEqual(lines,['01:31 / 03:30']);
vm.runInContext("autoScenes=true;sceneFade=.75;segments=[{start:0},{start:4}]",sb);
let blend=vm.runInContext("sceneLayers({...layerDefaults('pulse'),opacity:1},4.375,0)",sb);assert.equal(blend.length,2);assert(Math.abs(blend[0].opacity-.5)<1e-6);assert(Math.abs(blend[1].opacity-.5)<1e-6);
assert.notEqual(blend[0].look,blend[1].look);assert.equal(vm.runInContext("sceneLayers(layerDefaults('pulse'),5,0).length",sb),1);
console.log('Explicit time readout and scene crossfade passed.');
vm.runInContext("autoScenes=false;buffer={...buffer,duration:20};layers=[{...layerDefaults('ink'),reveal:true}];",sb);
const alphas=t=>vm.runInContext(`(()=>{let c=renderLayer(320,180,${t},layers[0]),d=c.getContext('2d').getImageData(0,0,320,180).data,n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})()`,sb);
const a0=alphas(0),a1=alphas(10),a2=alphas(20);assert.equal(a0,0);assert(a1>0&&a1<a2);
const hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');
vm.runInContext("layers=[layerDefaults('particles')];renderScene(preview,1)",sb);let h0=hash();vm.runInContext("renderScene(preview,1)",sb);assert.equal(hash(),h0);vm.runInContext("layers[0].seed=913;renderScene(preview,1)",sb);assert.notEqual(hash(),h0);vm.runInContext("layers[0].engine='classic';renderScene(preview,1)",sb);assert.notEqual(hash(),h0);
console.log('Expressive determinism, seed, Classic fallback and artwork reveal verified');
vm.runInContext("layers=[layerDefaults('particles')];selectedLayer=0;storeKeyframe(layers[0],0);Object.assign(layers[0],{x:.4,scale:1.8,opacity:.4});storeKeyframe(layers[0],10);layers[0].ease='linear'",sb);
let pose=vm.runInContext("animatedLayer(layers[0],5)",sb);assert(Math.abs(pose.x-.2)<1e-9&&Math.abs(pose.scale-1.4)<1e-9&&Math.abs(pose.opacity-.7)<1e-9);
vm.runInContext("layers[0].ease='smooth'",sb);pose=vm.runInContext("animatedLayer(layers[0],2.5)",sb);assert(Math.abs(pose.x-.0625)<1e-9);
vm.runInContext("addLayer(true);layers[1].keyframes[0].x=.1",sb);assert.equal(vm.runInContext("layers[0].keyframes[0].x",sb),0);
vm.runInContext("layers=[layers[0]];selectedLayer=0;effects={glow:0,echo:0,warp:0,grain:0};renderScene(preview,4)",sb);let noFx=hash();
for(let effect of ['glow','echo','warp','grain']){vm.runInContext(`effects={...fxDefaults(),${effect}:.8};renderScene(preview,4)`,sb);assert.notEqual(hash(),noFx,effect);let one=hash();vm.runInContext("renderScene(preview,4)",sb);assert.equal(hash(),one,effect+' deterministic')}
const v6=JSON.parse(JSON.stringify(vm.runInContext('sceneState()',sb)));sb.savedV6=v6;vm.runInContext('applyScene(savedV6)',sb);assert.equal(vm.runInContext('layers[0].keyframes.length',sb),2);assert.equal(vm.runInContext('effects.grain',sb),.8);
const v5={...v6,version:5};sb.savedV5=v5;vm.runInContext('applyScene(savedV5)',sb);assert.equal(vm.runInContext('layers[0].keyframes.length',sb),0);assert.equal(vm.runInContext('effects.grain',sb),0);
v6.layers[0].keyframes[1].t=0;sb.badV6=v6;assert.throws(()=>vm.runInContext('validateScene(badV6)',sb));
const newScene=JSON.parse(JSON.stringify(vm.runInContext('sceneState()',sb)));newScene.version=7;newScene.layers[0].reaction={band:'bass',gain:1.6,smooth:.1,bass:1.3,mid:1,treble:1};sb.reactionScene=newScene;vm.runInContext('applyScene(reactionScene)',sb);
assert.equal(vm.runInContext('layers[0].reaction.band',sb),'bass');assert.equal(vm.runInContext('layers[0].reaction.gain',sb),1.6);
let rr=vm.runInContext("reactiveFrame({bands:Array(48).fill(.4),rms:.2,hit:.5,stereo:.01},0,{...reactionDefaults(),band:'bass',gain:2})",sb);assert.equal(rr.bands[0],.8);assert.equal(rr.bands[20],0);
vm.runInContext("layers=[layerDefaults('particles')];selectedLayer=0;renderScene(preview,2)",sb);let neutral=hash();vm.runInContext("layers[0].reaction={...reactionDefaults(),gain:0};renderScene(preview,2)",sb);assert.notEqual(hash(),neutral);
vm.runInContext("layers[0].reaction.gain=1.5;addLayer(true);layers[1].reaction.gain=0.5",sb);assert.equal(vm.runInContext('layers[0].reaction.gain',sb),1.5);
assert.equal(vm.runInContext("timelineT(timelineX(4,20,timelineGeometry(640,160)),20,timelineGeometry(640,160))",sb),4);
assert.equal(vm.runInContext("timelineEnvelope({frames:[{rms:.1},{rms:.4},{rms:.2},{rms:.3}]},2)[0]",sb),.4);
let old7=JSON.parse(JSON.stringify(vm.runInContext('sceneState()',sb)));old7.version=6;sb.old7=old7;vm.runInContext('applyScene(old7)',sb);assert.equal(vm.runInContext('layers[0].reaction.gain',sb),1);
vm.runInContext("timelineDraw(2,true)",sb);let timelineHash=require('crypto').createHash('sha256').update(timelineCanvas.toBuffer('image/png')).digest('hex');vm.runInContext("timelineDraw(5,true)",sb);assert.notEqual(require('crypto').createHash('sha256').update(timelineCanvas.toBuffer('image/png')).digest('hex'),timelineHash);
vm.runInContext("timelinePointer({clientX:320,clientY:40,pointerId:1},true);timelineDragging=false",sb);assert(vm.runInContext("baseOffset>0&&baseOffset<buffer.duration",sb));
console.log('Frequency selection, layer sensitivity, duplicate isolation, timeline mapping/drawing/seeking and v6 migration passed');
console.log('Keyframe interpolation, independent duplicates, 4 deterministic effects, v6 roundtrip and v5 migration passed');





// arbitrary named stems, varying lengths, duplicate protection, per-file error, alignment and persistence
await vm.runInContext(`(async()=>{let sr=8000,make=d=>{let b=ctx.createBuffer(1,Math.round(sr*d),sr);let a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=.2*Math.sin(i*.12);return b};originalAsset={buffer:make(3),name:'Test'};buffer=originalAsset.buffer;analysis=await analyze(buffer,serial);stems={};stemSettings={};ctx.decodeAudioData=async a=>{let v=new Uint8Array(a)[0];if(v===99)throw Error('invalid WAV');return make(v)};let files=[['Piano.wav',2],['Lead Synth.wav',4],['Strings.wav',3],['Guitar.wav',2],['Piano.wav',3],['Broken.wav',99]].map(([name,v])=>({name,size:90*1024*1024,arrayBuffer:async()=>new Uint8Array([v]).buffer}));let result=await importStems(files);if(result.filter(x=>x.ok).length!==5)throw Error(JSON.stringify(result));return result})()`,sb);
assert.equal(vm.runInContext('stemIds().length',sb),5);assert.equal(vm.runInContext('new Set(stemIds()).size',sb),5);
vm.runInContext("let id09=stemIds()[0];stems[id09].offset=.5;stems[id09].name='Piano custom';updateStemSettings(id09);layers=[layerDefaults('orbit')];selectedLayer=0;layers[0].source=id09",sb);
assert.equal(vm.runInContext("stemFrame(id09,.1).rms",sb),0);assert(vm.runInContext("stemFrame(id09,1).rms",sb)>0);assert.equal(vm.runInContext("stemFrame(id09,2.9).rms",sb),0);
let saved09=JSON.parse(JSON.stringify(vm.runInContext('sceneState()',sb)));assert.equal(saved09.version,9);sb.saved09=saved09;vm.runInContext("applyScene(saved09)",sb);assert.equal(vm.runInContext("stemSettings[id09].name",sb),'Piano custom');
console.log('5 arbitrary stems, duplicate names, mismatched durations, failure report, offset and v8 project verified');
vm.runInContext("layers[0].keyframes=[{t:1,x:0,y:0,scale:1,opacity:1,rotation:0}];let g09=timelineGeometry(640,160);timelinePointer({clientX:timelineX(1,3,g09),clientY:g09.top+g09.wave+g09.row/2,pointerId:1},true);timelinePointer({clientX:timelineX(1.6,3,g09),clientY:g09.top+g09.wave+g09.row/2,pointerId:1},false);keyDrag=null",sb);
assert.equal(vm.runInContext("layers[0].keyframes[0].t",sb),1.6);
await vm.runInContext("(async()=>{ctx.createGain=()=>({gain:{value:1},connect(){},disconnect(){}});ctx.createBufferSource=()=>({connect(){},start(){},stop(){}});await auditionStem(id09);if(stemAuditionId!==id09)throw Error('audition failed');stopStemAudition();if(stemAuditionId!==null)throw Error('audition did not stop')})()",sb);
console.log('Timeline keyframe drag and individual audition transport verified (mock Web Audio)');

})().catch(e=>{console.error(e);process.exit(1)});
