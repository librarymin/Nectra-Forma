// Actual Canvas backend rendering, validation, and deterministic motion showcase.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master',artCategory:'all'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(640,800),doc={documentElement:{dataset:{}},getElementById(id){return id==='preview'?preview:el[id]??=fake(id)},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder};vm.createContext(sb);
for(const f of ['studio-ui','shader-engine','motion-engine','material-engine','animation','offline-render','art-engine','studio-services','music','visual-engine','organic-engine','gpu-effects','effect-chain','art-templates','composition-engine','composition','forma'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+f+'.js'),'utf8'),sb);
const run=(s)=>vm.runInContext(s,sb),hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');


const same=(x,y)=>assert.equal(JSON.stringify(x),JSON.stringify(y));
same(run("rasterPlan(1080,1350,'master')"),{w:2160,h:2700,scale:2});
same(run("rasterPlan(1080,1350,'studio')"),{w:1620,h:2025,scale:1.5});
assert(run("rasterPlan(3840,2160,'master').w*rasterPlan(3840,2160,'master').h")<=12000000);
same(run("rasterPlan(7680,4320,'master')"),{w:7680,h:4320,scale:1});
assert(run("shaderRasterSize(7680,4320,8192)[0]*shaderRasterSize(7680,4320,8192)[1]")<=12000000);
assert.equal(run("materialSampleCount('balanced',1080,1350,false,'export','master')"),8);
assert.equal(run("materialSampleCount('balanced',1080,1350,false,'preview','master')"),1);
assert.equal(run("materialSampleCount('balanced',1080,1350,false,'preview-still','master')"),4);
assert.equal(run("materialSampleCount('ultra',1080,1350,false,'realtime','master')"),4);
run("resetPreviewBudget();for(let i=0;i<100;i++)updatePreviewBudget(90,30)");
assert.equal(run('previewRenderScale'),.55);
run("for(let i=0;i<200;i++)updatePreviewBudget(5,30)");assert.equal(run('previewRenderScale'),1);
run("templateLayout('afterimage');$('labels').checked=false;$('showSubtitle').checked=false;$('renderQuality').value='standard';preview.width=480;preview.height=480;renderScene(preview,1)");
let native=hash();
run("$('renderQuality').value='master';renderScene(preview,1)");let master=hash();assert.notEqual(master,native);assert.equal(preview.width,480);assert.equal(preview.height,480);
run("renderScene(preview,1)");assert.equal(hash(),master);assert.equal(run('hiResCanvas.width'),960);
run("$('transparent').checked=true;renderScene(preview,1)");assert.equal(preview.getContext('2d').getImageData(0,0,1,1).data[3],0);
run("$('transparent').checked=false;renderScene(preview,1,false,'realtime')");assert.equal(hash(),native);
assert.equal(run('renderIntent'),'direct');
console.log('Raster size, budget cap, adaptive hysteresis, sample policy, deterministic SSAA, alpha, native realtime passed');
