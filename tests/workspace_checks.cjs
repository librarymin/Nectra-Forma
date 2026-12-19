// Actual Canvas backend rendering, validation, and deterministic motion showcase.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={},listeners={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master',artCategory:'all'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(640,800);preview.style={};preview.getBoundingClientRect=()=>({left:10,top:20,width:640,height:800});const doc={documentElement:{dataset:{}},getElementById(id){if(id==='preview')return preview;const e=el[id]??=fake(id);if(id==='artStage')e.getBoundingClientRect=()=>({left:0,top:0,width:660,height:840});return e},addEventListener(type,fn,capture=false){(listeners[type]??=[]).push({fn,capture})},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder,el,listeners};vm.createContext(sb);
for(const f of ['studio-ui','shader-engine','motion-engine','material-engine','animation','offline-render','art-engine','studio-services','music','visual-engine','organic-engine','gpu-effects','effect-chain','art-templates','composition-engine','composition','forma'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+f+'.js'),'utf8'),sb);
const run=(s)=>vm.runInContext(s,sb),hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');



function equal(a,b){assert.equal(JSON.stringify(a),JSON.stringify(b))}
run("templateLayout('bluehour');historyReset()");
let before=run('editSnapshot()');run("const savedBefore=editSnapshot();layers[selectedLayer].x=.2;customLayout();historyCommit(savedBefore)");
assert.equal(run('editUndo.length'),1);assert(run('historyStep(-1)'));assert.equal(run('layers[selectedLayer].x'),before.scene.layers[before.layer].x);assert(run('historyStep(1)'));assert.equal(run('layers[selectedLayer].x'),.2);
run("historyStep(-1);const editBefore2=editSnapshot();layers[selectedLayer].scale=.77;historyCommit(editBefore2)");
assert.equal(run('editRedo.length'),0);
run("for(let i=0;i<45;i++){let b=editSnapshot();layers[selectedLayer].opacity=(i%2?.3:.5);historyCommit(b)}");
assert.equal(run('editUndo.length'),40);
run("historyReset();const preAdd=editSnapshot();addLayer(true);historyCommit(preAdd)");let count=run('layers.length');run('historyStep(-1)');assert.equal(run('layers.length'),count-1);run('historyStep(1)');assert.equal(run('layers.length'),count);
run("historyReset();const preTemplate=editSnapshot();templateLayout('daybreak');historyCommit(preTemplate);historyStep(-1)");
assert.equal(run("$('ratio').value"),'4:5');run('historyStep(1)');assert.equal(run("$('ratio').value"),'9:16');
// actual DOM event callbacks for a continuous slider gesture (single undo entry)
run("historyReset();const field=$('layerX');listeners.pointerdown.find(x=>x.capture).fn({target:field});field.value='.1';field.oninput();field.value='.2';field.oninput();listeners.change.find(x=>!x.capture).fn({target:field})");
assert.equal(run('editUndo.length'),1);assert.equal(run('layers[selectedLayer].x'),.2);run('historyStep(-1)');assert.notEqual(run('layers[selectedLayer].x'),.2);
// Direct canvas gestures, center snap, cancel, rotation quantization, nudge, native guide isolation.
equal(run("canvasDisplayRect({left:0,top:0,width:600,height:600},400,800)"),{left:150,top:0,width:300,height:600});
equal(run("gesturePose({x:.1,y:.1,scale:1,rotation:0},'move',-.09,-.1,true)"),{x:0,y:0,scale:1,rotation:0});
assert.equal(run("gesturePose({rotation:0},'rotate',.06,0,true).rotation"),15);
assert.equal(run("gesturePose({scale:1},'scale',10,0,false).scale"),2);
run("templateLayout('afterimage');historyReset();$('canvasTool').value='move';$('canvasSnap').checked=false;canvasEditStart({button:0,pointerId:1,clientX:200,clientY:300,preventDefault(){}});canvasEditMove({pointerId:1,clientX:260,clientY:330});canvasEditEnd({pointerId:1})");
assert.equal(run('editUndo.length'),1);let moved=run('layers[selectedLayer].x');run("canvasEditStart({button:0,pointerId:2,clientX:200,clientY:300,preventDefault(){}});canvasEditMove({pointerId:2,clientX:410,clientY:430});canvasEditEnd({pointerId:2},true)");assert.equal(run('layers[selectedLayer].x'),moved);assert.equal(run('editUndo.length'),1);
run("historyStep(-1);$('canvasTool').value='move';renderScene(preview,0)");let a=hash();run("$('canvasGuides').checked=true;refreshCanvasGuide();renderScene(preview,0)");assert.equal(hash(),a);
run("historyReset();nudgeLayer('ArrowRight',.005)");assert.equal(run('editUndo.length'),1);
run("toggleCollectionFavorite('bluehour')");assert(run("collectionFavorites.has('bluehour')"));run("initCollections()");assert(run("collectionFavorites.has('bluehour')"));
assert(run("collectionMatches({id:'bluehour',label:'Blue Hour',group:'Editions',ratio:'4:5'},'4:5',true,collectionFavorites)"));
assert(!run("collectionMatches({id:'lumen',label:'Lumen',group:'Editions',ratio:'9:16'},'9:16',true,collectionFavorites)"));
run("templateLayout('bluehour');historyReset();buffer={duration:4,sampleRate:44100,length:176400,numberOfChannels:1,getChannelData:()=>new Float32Array(176400)};baseOffset=.5;storeKeyframe(layers[selectedLayer],0);storeKeyframe(layers[selectedLayer],1);historyReset();changeCanvasPose(p=>({...p,x:.25}))");
assert.equal(run('layers[selectedLayer].keyframes.length'),3);assert.equal(run('layers[selectedLayer].keyframes[1].t'),.5);assert.equal(run('layers[selectedLayer].keyframes[1].x'),.25);
assert(!run("Object.hasOwn(editSnapshot().scene,'stems')"));assert(run('historyStep(-1)'));assert.equal(run('layers[selectedLayer].keyframes.length'),2);assert(run('historyStep(1)'));assert.equal(run('layers[selectedLayer].keyframes.length'),3);
console.log('Undo/redo, bounded history, branch invalidation, template and duplicate restore, continuous slider, pointer commit/cancel, snapping, guide export isolation, nudge and favorites passed');
