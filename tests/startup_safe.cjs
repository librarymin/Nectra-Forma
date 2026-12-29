// npm install --no-save @napi-rs/canvas (only needed to run this test)
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(960,540),timelineCanvas=createCanvas(640,160);timelineCanvas.style={};timelineCanvas.getBoundingClientRect=()=>({width:640,height:160,left:0,top:0});const doc={documentElement:{dataset:{}},getElementById(id){return id==='preview'?preview:id==='timelineCanvas'?timelineCanvas:el[id]??=fake(id)},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const queued=[];const sb={document:doc,window:{location:{hash:'#safe'},addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:cb=>{queued.push(cb);return queued.length},setTimeout,Math,console,TextEncoder};vm.createContext(sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../studio-ui.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../shader-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../motion-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../material-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../animation.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../offline-render.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../art-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../studio-services.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../music.js'),'utf8'),sb);for(const src of ['visual-engine.js','organic-engine.js','gpu-effects.js','effect-chain.js','art-templates.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+src),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../composition-engine.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../composition.js'),'utf8'),sb);vm.runInContext(fs.readFileSync(path.join(__dirname,'../forma.js'),'utf8'),sb);

const run=s=>vm.runInContext(s,sb);
assert(run('formaSafeMode'));
assert.equal(el.previewQuality.value,'960');
assert.equal(el.gpu.disabled,true);
assert.equal(el.fxBackend.disabled,true);
assert.equal(run('fxPreference'),'canvas');
assert.equal(queued.length,2,'startup queues thumbnail batches and render loop, no synchronous rendering');
assert(!run('formaStartup.ready'));
queued.shift()();assert(!run('formaStartup.ready'));
queued.shift()();assert(run('formaStartup.ready'));
assert.equal(run('formaStartup.renderedFrames'),1);
run("makeMaterialGPU=()=>{throw Error('unexpected WebGL material creation')};makeShaderGPU=()=>{throw Error('unexpected WebGL shader creation')};makeGpuEffects=()=>{throw Error('unexpected WebGL effect creation')};createGPUCompositor=()=>{throw Error('unexpected WebGL composition creation')}");
for(let i=0;i<180&&queued.length;i++)queued.shift()();
assert.equal(run('materialFailure'),'');
assert.equal(run('shaderFailure'),'');
assert.equal(run('gpuFxError'),'');
assert.equal(run("diagnosticReport().webgl2"),'disabled (safe mode)');
assert.equal(run('lastTime'),0);
assert.equal(run('thumbnailRendering'),false);
assert(preview.toBuffer('image/png').length>1500);
console.log('Safe-mode startup, deferred thumbnail queue, frame rendering and WebGL bypass passed (mock DOM + native Canvas).');
// Verify all redesigned looks really render distinct, deterministic pixels.
const hashes=new Set();
const crypto=require('crypto');
const hash=()=>crypto.createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');
for(const id of run('materialLooks.slice()')){
 run("layers=[layerDefaults('"+id+"')];$('labels').checked=false;renderScene(preview,0)");
 const first=hash();hashes.add(first);
 run("renderScene(preview,0)");assert.equal(hash(),first,id+' deterministic');
 run("renderScene(preview,3)");assert.notEqual(hash(),first,id+' motion');
}
assert.equal(hashes.size,5);
console.log('Five Studio looks render distinct, animated and deterministic frames.');

// A transient draw failure must not terminate the animation loop.
run("const originalRender=renderScene;renderScene=()=>{throw Error('injected draw failure')};dirty=true;loop()");
assert(el.status.textContent.includes('injected draw failure'));
assert(queued.length>0);
run("renderScene=originalRender;dirty=true;loop()");
assert(run('formaStartup.renderedFrames')>=2);
console.log('Frame error recovery passed.');
