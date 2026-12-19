// Actual Canvas backend rendering, validation, and deterministic motion showcase.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master',artCategory:'all'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(640,800),doc={documentElement:{dataset:{}},getElementById(id){return id==='preview'?preview:el[id]??=fake(id)},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder};vm.createContext(sb);
for(const f of ['studio-ui','shader-engine','motion-engine','material-engine','animation','offline-render','art-engine','studio-services','music','visual-engine','organic-engine','gpu-effects','effect-chain','art-templates','composition-engine','composition','forma'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+f+'.js'),'utf8'),sb);
const run=(s)=>vm.runInContext(s,sb),hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');

(async()=>{
const out=process.env.FORMA_MOTION_OUT||'/tmp/forma15-motion-input';fs.mkdirSync(out,{recursive:true});
await run(`(async()=>{ctx={currentTime:0,createBuffer:(channels,length,sampleRate)=>{const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]}}};await demo()})()`);
const sample=run(`(t,p)=>materialMotion(t,frame(t),1,{...artDefaults(),...p})`);
let a=sample(2.14,{motionStyle:'elastic'}),b=sample(2.14,{motionStyle:'elastic'});assert.deepEqual(a,b);assert.notDeepEqual(a,sample(2.38,{motionStyle:'elastic'}));assert.notDeepEqual(a,sample(2.14,{motionStyle:'cinematic'}));assert(sample(2.14,{motionDepth:0}).motion.every(v=>v===0));assert(sample(2.14,{motionStyle:'legacy'}).motion.every(v=>v===0));
run("activeReaction={...reactionDefaults(),gain:0}");assert(sample(2.14,{motionStyle:'elastic'}).motion.every(v=>v===0));run("activeReaction=null");
run("activeSource='drums'");let drums=sample(2.14,{motionStyle:'elastic'});run("activeSource='bass'");assert.notDeepEqual(drums,sample(2.14,{motionStyle:'elastic'}));run("activeSource='master'");
let pulse=run(`(t)=>motionSample(x=>x<0?[0,0,0,0,0]:(x<.04?[1,0,0,1,1]:[0,0,0,0,0]),t,{...motionDefaults(),motionStyle:'elastic',flow:1})`);
assert(pulse(.13).motion[0]>0);assert(pulse(.13).motion[0]>pulse(.45).motion[0]);assert(pulse(1).motion.every(v=>Math.abs(v)<1e-8));
run("layers=[layerDefaults('aeroglass')];selectedLayer=0;layers[0].motionDepth=1.3;layers[0].motionInertia=.9;layers[0].motionStyle='ripple';addLayer(true);layers[1].motionDepth=.2");assert.equal(run('layers[0].motionDepth'),1.3);
let state=JSON.parse(JSON.stringify(run('sceneState()')));sb.state=state;run('applyScene(state)');assert.equal(run('layers[0].motionStyle'),'ripple');assert.equal(run('layers[0].motionInertia'),.9);state.layers[0].motionDepth=5;sb.state=state;assert.throws(()=>run('applyScene(state)'));for(const l of state.layers)for(const k of ['motionStyle','motionDepth','motionInertia'])delete l[k];sb.state=state;run('applyScene(state)');assert.equal(run('layers[0].motionStyle'),'legacy');
console.log('Deterministic motion, seek, response profiles, zero gain/depth, source isolation, decaying transient and v9 optional-field migration passed');
const fps=24,sec=8,rows=[];
for(let i=0;i<fps*sec;i++){
 const t=i/fps,mode=t<4?0:2,profile=t<4?'elastic':'ripple',v=sample(t,{motionStyle:profile,motionDepth:1.5,motionInertia:.55});rows.push({t,mode,profile,...v});
}
fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify(rows));
const pcm=run('buffer.getChannelData(0).slice(0,44100*8)'),wav=Buffer.alloc(44+pcm.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(44100,24);wav.writeUInt32LE(88200,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length*2,40);for(let i=0;i<pcm.length;i++)wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),44+i*2);fs.writeFileSync(path.join(out,'sample.wav'),wav);
console.log('8-second motion inputs from actual original demo PCM and FFT generated');
})().catch(e=>{console.error(e);process.exit(1)});
