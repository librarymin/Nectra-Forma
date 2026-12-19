// Actual Canvas backend rendering, validation, and deterministic motion showcase.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={},listeners={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master',artCategory:'all'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(640,800);preview.style={};preview.getBoundingClientRect=()=>({left:10,top:20,width:640,height:800});const doc={documentElement:{dataset:{}},getElementById(id){if(id==='preview')return preview;const e=el[id]??=fake(id);if(id==='artStage')e.getBoundingClientRect=()=>({left:0,top:0,width:660,height:840});return e},addEventListener(type,fn,capture=false){(listeners[type]??=[]).push({fn,capture})},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder,el,listeners};vm.createContext(sb);
for(const f of ['studio-ui','shader-engine','motion-engine','material-engine','animation','offline-render','art-engine','studio-services','music','visual-engine','organic-engine','gpu-effects','effect-chain','art-templates','composition-engine','composition','forma'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+f+'.js'),'utf8'),sb);
const run=(s)=>vm.runInContext(s,sb),hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');




const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
run("templateLayout('bluehour');const baseline=normalizeScene(sceneState());historyReset();recoveryForget();recoveryBaseline=JSON.stringify(baseline)");
assert(!run('recoveryCheckpoint()'));
run("$('caption').value='Recovery test';layers[selectedLayer].x=.23");
assert(run('recoveryCheckpoint()'));
const first=saved['forma.v020.recovery'];assert(first.includes('Recovery test'));assert(!first.includes('getChannelData'));assert(!first.includes('token'));
run("initRecovery();$('caption').value='New unsaved scene'");
assert(run('!!recoveryPending'));assert(!run('recoveryCheckpoint(true)'));assert.equal(saved['forma.v020.recovery'],first);
assert(run('restoreRecovery()'));assert.equal(run("$('caption').value"),'Recovery test');assert.equal(run('layers[selectedLayer].x'),.23);
run("recoveryForget()");assert.equal(saved['forma.v020.recovery'],undefined);
run("recoveryEnabled=false;$('caption').value='disabled'");assert(!run('recoveryCheckpoint(true)'));
run("recoveryEnabled=true;recoveryStorageFailed=false");
assert.throws(()=>run("recoveryParse('invalid')"));
assert.throws(()=>run("recoveryParse(JSON.stringify({format:'nectra-forma-recovery',version:1,savedAt:1,scene:{}}))"));
run("const legacy=JSON.parse(JSON.stringify(sceneState()));legacy.version=1;legacy.layers[0].engine='invalid';legacy.layers[0].stroke=999;legacy.layers[0].extra='ignored';autoScenes=true;sceneInterval=16;midiOffset=3;midiChannel=2;applyScene(legacy)");
assert.equal(run('autoScenes'),false);assert.equal(run('sceneInterval'),8);assert.equal(run('midiOffset'),0);assert.equal(run('midiChannel'),-1);
assert.equal(run('layers[0].engine'),'classic');assert.equal(run('layers[0].stroke'),1);assert(!run("Object.hasOwn(layers[0],'extra')"));
run("const injected=sceneState();injected.layers[0].extra='not used';injected.stems.vocals={name:'Vocal',offset:0,volume:.5,buffer:null,analysis:null,privateField:'ignored'};stems.vocals={buffer:{duration:1},analysis:{frames:[emptyFrame()],step:.04},name:'Vocal',offset:0,volume:1};applyScene(injected)");
assert(run('!!stems.vocals.buffer'));assert(!run("Object.hasOwn(stems.vocals,'privateField')"));assert.equal(run('stems.vocals.volume'),.5);assert(!run("Object.hasOwn(layers[0],'extra')"));
const d=run('diagnosticReport()');assert.equal(d.version,'0.21.0');assert(!JSON.stringify(d).includes('Recovery test'));assert(!Object.hasOwn(d,'token'));
console.log('Recovery: unchanged/no overwrite, save/restore/forget/disabled, malformed draft, legacy migration defaults, unknown field stripping, stem integrity and private diagnostics passed');

for(const id of ['frostlight','roseveil','quiettide','afterdark']){
 run(`templateLayout('${id}')`);
 assert.equal(run('backgroundMode()'),'studio');assert.notEqual(run('layers[selectedLayer].lighting'),'classic');
 const rig=run('layers[selectedLayer].lighting');sb.savedLightingScene=run('normalizeScene(sceneState())');
 run('applyScene(savedLightingScene)');assert.equal(run('layers[selectedLayer].lighting'),rig);
 run("delete savedLightingScene.layers[savedLightingScene.layers.length-1].lighting;applyScene(savedLightingScene)");assert.equal(run('layers[selectedLayer].lighting'),'classic');
 run("savedLightingScene.layers[savedLightingScene.layers.length-1].lighting='not-a-light'");assert.throws(()=>run('applyScene(savedLightingScene)'));
}
assert.equal(run('Object.keys(artTemplates).length'),29);
console.log('Lighting template persistence, classic migration and invalid value rejection passed');
