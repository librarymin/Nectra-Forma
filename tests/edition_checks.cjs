// Actual Canvas backend rendering, validation, and deterministic motion showcase.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master',artCategory:'all'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(640,800),doc={documentElement:{dataset:{}},getElementById(id){return id==='preview'?preview:el[id]??=fake(id)},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder};vm.createContext(sb);
for(const f of ['studio-ui','shader-engine','motion-engine','material-engine','animation','offline-render','art-engine','studio-services','music','visual-engine','organic-engine','gpu-effects','effect-chain','art-templates','composition-engine','composition','forma'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+f+'.js'),'utf8'),sb);
const run=(s)=>vm.runInContext(s,sb),hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');

const ids=['bluehour','papermoon','mistral','afterimage','lumen','daybreak'];
for(const id of ids){run(`templateLayout('${id}');$('caption').value='This is a long album title for an editorial artwork';$('subtitle').value='Artist';renderScene(preview,0)`);const first=hash();let state=JSON.parse(JSON.stringify(run('sceneState()')));sb.state=state;run('applyScene(state);renderScene(preview,0)');assert.equal(hash(),first);assert.notEqual(state.backgroundStyle,'flat');state.backgroundStyle='bad';assert.throws(()=>run('applyScene(state)'));delete state.backgroundStyle;run('applyScene(state)');assert.equal(run('backgroundMode()'),'flat');console.log(id,'background persistence and old-scene migration passed')}
const c=createCanvas(300,400).getContext('2d');sb.c=c;
// Georgia may fall back to a different font on headless CI. Derive the
// available width from the actual Canvas metrics rather than a fixed 160 px.
for(const font of ['24px Georgia','40px sans-serif']){
 c.font=font;
 const title='A quiet song in winter';
 sb.wrapLimit=Math.ceil(Math.max(c.measureText('A quiet song').width,c.measureText('in winter').width));
 const lines=run("editionWrap(c,'A quiet song in winter',wrapLimit)");
 assert.ok(Array.isArray(lines),'Expected the title to fit within two lines: '+font);
 assert.equal(lines.join(' '),title);
 assert.ok(lines.length<=2 && lines.every(line=>c.measureText(line).width<=sb.wrapLimit));
 // Force wrapping and verify the maximum-line rejection independently.
 sb.wordLimit=Math.ceil(c.measureText('echo').width);
 assert.deepEqual(Array.from(run("editionWrap(c,'echo echo',wordLimit)")),['echo','echo']);
 assert.equal(run("editionWrap(c,'echo echo echo',wordLimit)"),null);
 sb.tooNarrow=Math.max(0,c.measureText('unbreakablylongtext').width-1);
 assert.equal(run("editionWrap(c,'unbreakablylongtext',tooNarrow)"),null);
}
console.log('Typography wrapping checks passed');
