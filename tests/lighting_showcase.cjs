// Actual Canvas backend rendering, validation, and deterministic motion showcase.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas}=require('@napi-rs/canvas');
const el={},saved={};function fake(id){return {id,value:({volume:'.65',intensity:'1',density:'1',ratio:'16:9',quality:'1080',duration:'15',caption:'',subtitle:'',theme:'sky',typography:'minimal',fontSize:'1',template:'single',sceneInterval:'8',midiOffset:'0',midiChannel:'-1',layerSource:'master',artCategory:'all'})[id]||'',checked:['labels','showSubtitle','showBpm','showKey','showDuration'].includes(id),style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},setAttribute(){},textContent:''}}
const preview=createCanvas(640,800),doc={documentElement:{dataset:{}},getElementById(id){return id==='preview'?preview:el[id]??=fake(id)},createElement(id){return id==='canvas'?createCanvas(160,88):fake('new')},createTextNode(s){return s},querySelectorAll(){return []},body:{}};
const sb={document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},requestAnimationFrame:()=>1,setTimeout,Math,console,TextEncoder};vm.createContext(sb);
for(const f of ['studio-ui','shader-engine','motion-engine','material-engine','animation','offline-render','art-engine','studio-services','music','visual-engine','organic-engine','gpu-effects','effect-chain','art-templates','composition-engine','composition','forma'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+f+'.js'),'utf8'),sb);
const run=(s)=>vm.runInContext(s,sb),hash=()=>require('crypto').createHash('sha256').update(preview.toBuffer('image/png')).digest('hex');

// Two-phase export: JS creates exact material uniforms from the analyzed PCM;
// Mesa renders those shaders to transparent PNGs, then the application's actual
// renderScene() composes the materials and Canvas layers at the requested size.
const {loadImage}=require('@napi-rs/canvas');
(async()=>{
const out=process.env.FORMA_COMPOSE_OUT||'/tmp/forma21-showcase';fs.mkdirSync(out,{recursive:true});
await run(`(async()=>{ctx={currentTime:0,createBuffer:(channels,length,sampleRate)=>{const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]}}};await demo()})()`);
const frames=process.env.FORMA_LIGHTING_VIDEO?Array.from({length:72},(_,i)=>({name:"frame"+String(i).padStart(4,"0"),id:"frostlight",w:480,h:600,t:i/24})):[
 {name:'frostlight',id:'frostlight',w:1080,h:1350,t:1.5},
 {name:'roseveil',id:'roseveil',w:1080,h:1350,t:2.5},
 {name:'quiettide',id:'quiettide',w:1080,h:1350,t:3.5},
 {name:'afterdark',id:'afterdark',w:1080,h:1350,t:2.0},
 {name:'frostlight-classic',id:'frostlight',w:1080,h:1350,t:1.5,classic:true}
];
function setScene(fr){run(`templateLayout('${fr.id}');$('caption').value=artTemplates['${fr.id}'].label;$('subtitle').value='Nectra Forma';`);if(fr.classic)run("layers.forEach(l=>l.lighting='classic')");preview.width=fr.w;preview.height=fr.h}
if(process.env.FORMA_COMPOSE_PREPARE){
 const jobs=[];
 for(let i=0;i<frames.length;i++){
  const fr=frames[i];if(!i||!process.env.FORMA_LIGHTING_VIDEO)setScene(fr);
  sb.t=fr.t;
  const mats=run(`activeLayers(t).filter(l=>materialLooks.includes(l.look)).map(l=>{let old=activeSource,r=activeReaction;activeSource=l.source;activeReaction=l.reaction;try{const v=materialMotion(t,frame(t),Number($('intensity').value),l);return {look:l.look,mode:materialLooks.indexOf(l.look),lighting:materialLighting.indexOf(l.lighting),colors:layerPaletteFor(l).colors,flow:l.flow,stroke:l.stroke,texture:l.texture,seed:l.seed,...v}}finally{activeSource=old;activeReaction=r}})`);
  for(let j=0;j<mats.length;j++)jobs.push({...fr,...mats[j],filename:fr.name+'-'+mats[j].look+'.png',samples:process.env.FORMA_LIGHTING_VIDEO?1:4});
  if(i<4&&!process.env.FORMA_LIGHTING_VIDEO)fs.writeFileSync(path.join(out,fr.id+'.forma'),JSON.stringify(run('sceneState()'),null,2));
 }
 fs.writeFileSync(path.join(out,'jobs.json'),JSON.stringify(jobs));
 const pcm=run('buffer.getChannelData(0).slice(0,44100*4)'),wav=Buffer.alloc(44+pcm.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(44100,24);wav.writeUInt32LE(88200,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length*2,40);for(let i=0;i<pcm.length;i++)wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),44+i*2);fs.writeFileSync(path.join(out,'sample.wav'),wav);
 console.log('Prepared '+jobs.length+' shader jobs from actual demo audio');return;
}
const jobs=JSON.parse(fs.readFileSync(path.join(out,'jobs.json'),'utf8'));
const byFrame=new Map();for(const j of jobs){if(!byFrame.has(j.name))byFrame.set(j.name,[]);byFrame.get(j.name).push(j)}
sb.blit=(c,id,w,h,t,thumb)=>{if(thumb)return false;const img=sb.materialImages?.[id];if(!img)throw Error('missing exact material: '+id);c.drawImage(img,0,0,w,h);return true};
run("const materialOriginal=materialDraw;materialDraw=(c,id,w,h,t,f,col,I,D,p,thumb)=>materialLooks.includes(id)&&!thumb?blit(c,id,w,h,t,thumb):materialOriginal(c,id,w,h,t,f,col,I,D,p,thumb)");
for(let i=0;i<frames.length;i++){
 const f=frames[i];if(!i||!process.env.FORMA_LIGHTING_VIDEO)setScene(f);preview.width=f.w;preview.height=f.h;sb.materialImages={};
 for(const j of byFrame.get(f.name)||[])sb.materialImages[j.look]=await loadImage(path.join(out,'rgba',j.filename));
 sb.t=f.t;run('renderScene(preview,t)');fs.writeFileSync(path.join(out,f.name+'.png'),preview.toBuffer('image/png'));if(i<6||i%24===6)console.log('Composed',f.name);
}
})().catch(e=>{console.error(e);process.exit(1)});
