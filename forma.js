'use strict';
// Opt-in diagnostic mode: no WebGL contexts are created by Forma.
const formaSafeMode=window.location?.hash!=='#gpu';
const formaStartup=window.formaStartup??(window.formaStartup={ready:false,error:null,renderedFrames:0});
formaStartup.renderErrorCount=0;
const $=id=>document.getElementById(id), TAU=Math.PI*2, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
const palettes=[
 {name:'Sky',bg:'#f8fbff',colors:['#3972a6','#7fb8e4','#aca1d8','#70b9b5']},
 {name:'Cloud',bg:'#ffffff',colors:['#536a94','#a8ccec','#d4b6de','#a4d4c9']},
 {name:'Lavender',bg:'#fcfaff',colors:['#7d59ad','#b0a4e6','#e9b8d1','#9db7dd']},
 {name:'Mint',bg:'#f8fefc',colors:['#398579','#8bcab5','#b4dcd0','#b5b4dd']},
 {name:'Peach',bg:'#fff8f4',colors:['#a75b60','#e6a49f','#f3c5a1','#b2a8dc']},
 {name:'Rosewater',bg:'#fffafd',colors:['#a65783','#dda0b7','#e9bfc9','#a4bddd']},
 {name:'Butter',bg:'#fffdf4',colors:['#98713d','#e8bd73','#9bc8c2','#c4b3e2']},
 {name:'Ocean Mist',bg:'#eef8fc',colors:['#2d7b9a','#78bad2','#a2d8db','#7388c6']},
 {name:'Monochrome',bg:'#ffffff',colors:['#343945','#687180','#929ba7','#c4cad2']},
 {name:'Aurora',bg:'#111b30',colors:['#bcecff','#a7a8ff','#8de8ce','#eaa4ff']},
 {name:'Moss',bg:'#111b17',colors:['#d4fca7','#70c898','#e6c66e','#4f7d64']},
 {name:'Ember',bg:'#211517',colors:['#ffca83','#ee7067','#f8e1ba','#94576b']},
 {name:'Glacier',bg:'#0e1622',colors:['#81d9ff','#bdc7ff','#e8f5ff','#557aab']},
 {name:'Orchid',bg:'#1b1425',colors:['#ebadff','#a494ff','#f8bbd0','#7755a8']},
 {name:'Paper',bg:'#eee8d7',colors:['#2c3936','#b05336','#477a78','#b5a579']}
];
const modes=[
 ['aeroglass','Aero Glass','◇','motion'],['porcelainbloom','Porcelain Bloom','◉','motion'],['satinloop','Satin Loop','≋','motion'],['opalveil','Opal Veil','◈','motion'],['mercuryfold','Mercury Fold','◇','motion'],
 ['mineral','Mineral Current','≋','motion'],['inkdiffuse','Ink Diffusion','◉','motion'],['cellular','Cellular Garden','⁙','motion'],['dyeplume','Dye Plume','≋','motion'],['streamweave','Streamweave','∿','motion'],['fluxbirds','Flux Flock','⁙','motion'],
 ['aeolian','Aeolian Ink','≋','motion'],['lacuna','Lacuna Wash','◉','motion'],['foldlight','Foldlight','◇','motion'],['murmur','Murmur Field','⁙','motion'],['paperfold','Paper Architecture','▱','motion'],['printscore','Edition Score','▧','art'],
 ['pearl','Opaline Pearl','◉','motion'],['chrysalis','Porcelain Chrysalis','◇','motion'],['tidal','Tidal Threads','≋','motion'],['kinetic','Kinetic Stones','◈','motion'],['glass','Prismatic Glass','◈','motion'],['dust','Particle Veil','⁙','motion'],['silk','Silk Current','≋','motion'],['liquid','Liquid Chroma','≋','motion'],['sculpture','SDF Sculpture','◇','motion'],['nebula','Nebula Field','✦','motion'],
 ['orbit','Orbit Field','◉','motion'],['pulse','Impulse','▂▇▃','motion'],['wave','Wave Relay','〰','motion'],['phase','Phase Garden','∞','motion'],['particles','Particle Drift','⁙','motion'],['ribbon','Harmonic Ribbons','≋','motion'],
 ['bloom','Petal Bloom','✿','motion'],['ripple','Ripple Echo','◎','motion'],['grid','Lumen Grid','▦','motion'],['tunnel','Depth Tunnel','◈','motion'],['aurora','Aurora Curtain','≋','motion'],['comet','Comet Trail','✦','motion'],
 ['prism','Prism Array','◇','motion'],['pendulum','Pendulum Choir','∿','motion'],['spark','Spark Fountain','✶','motion'],['meter','Band Meters','▁','motion'],['helix','Twin Helix','≋','motion'],['lens','Frequency Lens','◉','motion'],
 ['pianoroll','Piano Roll','▥','motion'],['falling','Falling Notes','▤','motion'],['noteorbit','Note Orbit','◎','motion'],['drumwave','Drum Pulse','▂','motion'],['stemmeters','Stem Meters','▇','motion'],['pitchtrail','Pitch Trail','∿','motion'],
 ['halo','Halo Cascade','◎','motion'],['water','Waterline','≋','motion'],['hex','Hex Array','⬡','motion'],['lissajous','Spectral Lissajous','∞','motion'],['beacon','Beacon','◉','motion'],['chromaflow','Chroma Flow','▰','motion'],
 ['atlas','Spectral Atlas','▧','art'],['groove','Groove Fossil','◎','art'],['ink','Ink Topography','▤','art'],['constellation','Beat Constellation','✳','art'],['weave','Frequency Weave','▥','art'],['strata','Signal Strata','▱','art'],
 ['tessera','Tessera Map','▦','art'],['radial','Time Rosette','❋','art'],['thread','Thread Archive','≋','art'],['silhouette','Sound Silhouette','▂','art'],['seism','Seismic Diary','〰','art'],['barcode','Spectral Code','▥','art'],
 ['mosaic','Chromatic Mosaic','▧','art'],['dial','Time Dial','◷','art'],['fold','Paper Folds','▱','art'],['ridgewalk','Ridge Walk','∿','art'],['petri','Petri Atlas','⁙','art'],['rays','Solar Print','✳','art'],
 ['scoremap','Score Tapestry','▧','art'],['chordatlas','Chord Atlas','◎','art'],['notematrix','Note Matrix','▦','art'],['velocityprint','Velocity Print','▥','art'],['stematlas','Stem Atlas','≋','art'],['structuremap','Structure Map','▱','art'],
 ['folded','Folded Spectrum','▱','art'],['sundial','Sundial Archive','◷','art'],['dotprint','Dot Print','⁙','art'],['bandbook','Band Book','▥','art'],['spectralis','Spectralis','▧','art'],['topoline','Topo Lines','≋','art']
];
let ctx, gain, source, buffer, analysis, track='Forma', baseOffset=0, startTime=0, playing=false, palette=0, mode='aeroglass', serial=0, recording=null, loading=false, dirty=true, lastTime=-1;
let customPalette=null;
function prefsGet(key,fallback){try{return JSON.parse(localStorage.getItem('forma.v02.'+key))??fallback}catch{return fallback}}
function prefsSet(key,value){try{localStorage.setItem('forma.v02.'+key,JSON.stringify(value))}catch{}}
const validColor=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const savedCustom=prefsGet('custom',null);
if(savedCustom&&validColor(savedCustom.bg)&&Array.isArray(savedCustom.colors)&&savedCustom.colors.length===4&&savedCustom.colors.every(validColor))customPalette={name:'Custom',bg:savedCustom.bg,colors:savedCustom.colors};
let savedPalette=prefsGet('palette',0);
if(Number.isInteger(savedPalette)&&savedPalette>=0&&savedPalette<palettes.length)palette=savedPalette;
else if(savedPalette===-1&&customPalette)palette=-1;
function getPalette(){return palette===-1&&customPalette?customPalette:palettes[palette]||palettes[0]}
const preview=$('preview'), pc=preview.getContext('2d');
let frameId;
function audioContext(){if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();gain.gain.value=Number($('volume').value);gain.connect(ctx.destination);}return ctx;}
function position(){if(liveCapture)return Math.max(0,ctx.currentTime-liveCapture.started);return buffer?clamp(playing?baseOffset+ctx.currentTime-startTime:baseOffset,0,buffer.duration):0;}
async function play(){if(!buffer||loading||recording||liveCapture||livePending||helperBusy)return;await audioContext().resume();if(playing){pause();return}if(baseOffset>=buffer.duration-.02)baseOffset=0;startSource(baseOffset,gain);}
function startSource(offset,target){stopStemAudition();if(source){source.onended=null;try{source.stop()}catch{}}source=ctx.createBufferSource();source.buffer=buffer;source.connect(target);baseOffset=offset;startTime=ctx.currentTime;playing=true;const local=source;source.onended=()=>{if(source!==local)return;playing=false;baseOffset=buffer.duration;source=null;updateButtons();if(recording)finishRecording();};source.start(0,offset);updateButtons();}
function pause(){stopStemAudition();if(playing){baseOffset=position();dirty=true;}playing=false;if(source){source.onended=null;try{source.stop()}catch{}source=null;}updateButtons();}
function updateButtons(){$('play').textContent=playing?'❚❚':'▶';$('play').disabled=!buffer||loading||!!recording;$('stop').disabled=!buffer||loading||!!recording;$('video').disabled=!buffer||loading||!!recording||!window.MediaRecorder||!preview.captureStream;$('seek').disabled=!buffer||loading||!!recording;$('demo').disabled=loading||!!recording;$('file').disabled=loading||!!recording;for(const id of ['ratio','quality','previewQuality','materialQuality','previewFPS','adaptivePreview','renderQuality','backgroundStyle','motionStyle','motionDepth','motionInertia','motionReset','maskKind','maskInvert','maskX','maskY','maskSize','maskFeather','maskAngle','maskReset','layerPalette','layerShadow','duration','intensity','density','caption','labels','transparent','png','bgColor','color0','color1','color2','color3','resetPalette','template','openScene','pdf','layerScale','layerOpacity','layerX','layerY','layerRot','layerBlend','subtitle','typography','fontSize','posterBorder','gpu','layerSource','midiOpen','midiClear','midiChannel','midiOffset','stemOpen','stemClear','autoScene','sceneInterval','showSubtitle','showBpm','showKey','showDuration'])$(id).disabled=!!recording;$('sourceClear').disabled=loading||!!recording||!originalAsset;$('midiOpen').disabled=loading||!!recording;$('midiClear').disabled=loading||!!recording||!midiData;$('stemOpen').disabled=loading||!!recording||!originalAsset;$('stemClear').disabled=loading||!!recording||!Object.keys(stems).length;$('playbackSource').disabled=loading||!!recording||(!originalAsset&&!midiData);const opts=$('playbackSource').options;if(opts){opts[0].disabled=!originalAsset;opts[1].disabled=!midiData;}updateServiceButtons();$('midiOffset').disabled=!!recording||playbackKind==='midi';if(formaSafeMode){$('gpu').disabled=true;$('fxBackend').disabled=true;}}
function fmt(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
function db(x){return (20*Math.log10(Math.max(x,1e-8))).toFixed(1)}
function fft(re,im){let n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}for(let len=2;len<=n;len*=2){let a=-TAU/len,wr0=Math.cos(a),wi0=Math.sin(a);for(let i=0;i<n;i+=len){let wr=1,wi=0;for(let j=0;j<len/2;j++){let p=i+j,q=p+len/2,vr=re[q]*wr-im[q]*wi,vi=re[q]*wi+im[q]*wr;re[q]=re[p]-vr;im[q]=im[p]-vi;re[p]+=vr;im[p]+=vi;let t=wr;wr=t*wr0-wi*wi0;wi=t*wi0+wi*wr0}}}}
function estimateTempo(flux,step){if(flux.length<100)return null;let avg=flux.reduce((a,b)=>a+b,0)/flux.length, best=0,lagBest=0,scores={};for(let lag=Math.round(60/(190*step));lag<=Math.round(60/(65*step));lag++){let xy=0,xx=0,yy=0;for(let i=lag;i<flux.length;i++){let x=flux[i]-avg,y=flux[i-lag]-avg;xy+=x*y;xx+=x*x;yy+=y*y}let ac=xy/Math.sqrt(xx*yy+1e-12);scores[lag]=ac;if(ac>best){best=ac;lagBest=lag}}let a=scores[lagBest-1],b=scores[lagBest+1],shift=Number.isFinite(a)&&Number.isFinite(b)?clamp(.5*(a-b)/(a-2*best+b||1),-.5,.5):0;return best>.12?Math.round(60/((lagBest+shift)*step)):null}
function estimateKey(chroma){let total=chroma.reduce((a,b)=>a+b,0);if(total<1e-7)return null;let names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'],major=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],minor=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17],best=-Infinity,label;for(let k=0;k<12;k++)for(let p=0;p<2;p++){let profile=p?minor:major,avg=profile.reduce((a,b)=>a+b)/12;let score=chroma.reduce((a,b,i)=>a+(b-total/12)*(profile[(i-k+12)%12]-avg),0);if(score>best){best=score;label=names[k]+(p?'m':' maj')}}return label}
async function analyze(b,token){
 const sr=b.sampleRate,n=2048,step=Math.max(.04,b.duration/14000),hop=Math.round(sr*step),count=Math.max(1,Math.ceil(b.length/hop)),channels=Array.from({length:Math.min(b.numberOfChannels,2)},(_,i)=>b.getChannelData(i)), left=channels[0],right=channels[1]||left;
 const windowFn=Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(TAU*i/(n-1))), re=new Float32Array(n),im=new Float32Array(n), prev=new Float32Array(n/2), chroma=new Float64Array(12), frames=[],flux=[];let peak=0,sum=0;
 for(let i=0;i<b.length;i++){for(const c of channels){let x=c[i];peak=Math.max(peak,Math.abs(x));sum+=x*x}if(i%2000000===0&&i){await new Promise(r=>setTimeout(r,0));if(token!==serial)return null;}}
 const edges=Array.from({length:49},(_,i)=>Math.max(1,Math.min(n/2,Math.round(35*Math.pow(Math.min(18000,sr/2)/35,i/48)*n/sr))));
 for(let f=0;f<count;f++){let center=f*hop, energy=0,stereo=0;
 for(let i=0;i<n;i++){let j=center+i-(n>>1),l=left[j]||0,r=right[j]||0,m=(l+r)/2;re[i]=m*windowFn[i];im[i]=0;energy+=m*m;stereo+=(l-r)*(l-r);}
 fft(re,im);let bins=new Float32Array(n/2),onset=0,centroid=0,weight=0;
 for(let k=1;k<bins.length;k++){let mag=Math.hypot(re[k],im[k])*4/n;bins[k]=mag;onset+=Math.max(0,mag-prev[k]);prev[k]=mag;centroid+=mag*k*sr/n;weight+=mag;let hz=k*sr/n;if(hz>65&&hz<2500&&mag>bins[k-1]&&mag>Math.hypot(re[k+1],im[k+1])*4/n){let midi=Math.round(69+12*Math.log2(hz/440));chroma[(midi%12+12)%12]+=mag}}
 let bands=Array.from({length:48},(_,i)=>{let a=Math.min(edges[i],bins.length-1),z=Math.max(a+1,Math.min(edges[i+1],bins.length));let max=0;for(let k=a;k<z;k++)max=Math.max(max,bins[k]);return clamp(Math.log1p(max*100)/Math.log(101))});
 frames.push({bands,rms:Math.sqrt(energy/n),stereo:Math.sqrt(stereo/n),centroid:weight?centroid/weight:0,flux:onset});flux.push(onset);
 if(f%96===0){$('progress').value=f/count;$('status').textContent='음원 분석 '+Math.floor(f/count*100)+'%';await new Promise(r=>setTimeout(r,0));if(token!==serial)return null;}
 }
 let q=flux.slice().sort((a,b)=>a-b),threshold=q[Math.floor(q.length*.84)]||0;frames.forEach(f=>f.hit=clamp(f.flux/(threshold*1.8+1e-6)));
 return {frames,step:hop/sr,bpm:estimateTempo(flux,hop/sr),key:estimateKey(chroma),peak:db(peak),rms:db(Math.sqrt(sum/(b.length*channels.length)))};
}
async function setTrack(b,name,token){if(token!==serial)return;pause();const a=await analyze(b,token);if(token!==serial||!a)return;stems={};originalAsset={buffer:b,analysis:a,name};activateAsset(originalAsset,'audio');$('status').textContent='분석 완료';}
async function loadFile(file){if(!file||loading||recording||liveCapture||livePending||helperBusy)return;const token=++serial;loading=true;pause();updateButtons();$('status').textContent='디코딩 중…';try{const b=await audioContext().decodeAudioData(await file.arrayBuffer());await setTrack(b,file.name.replace(/\.[^.]+$/,''),token);if(originalAsset?.buffer===b)originalAsset.file=file}catch(e){$('status').textContent='열기 실패: '+e.message}finally{loading=false;updateButtons()}}
function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
async function demo(){if(loading||recording||liveCapture||livePending||helperBusy)return;let token=++serial;loading=true;pause();updateButtons();$('status').textContent='데모 합성 중…';try{let ac=audioContext(),sr=44100,duration=20,b=ac.createBuffer(2,sr*duration,sr),l=b.getChannelData(0),r=b.getChannelData(1),rng=random(120),beat=.5,parts={drums:ac.createBuffer(2,sr*duration,sr),bass:ac.createBuffer(2,sr*duration,sr),other:ac.createBuffer(2,sr*duration,sr)},chans=Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,[v.getChannelData(0),v.getChannelData(1)]]));for(let i=0;i<l.length;i++){let t=i/sr,bt=t%beat,eighth=t%.25,bar=Math.floor(t/2)%4,root=[130.81,110,87.31,98][bar],kick=Math.sin(TAU*(50*bt+1.5*(1-Math.exp(-bt*35))))*Math.exp(-bt*15)*.36,snare=(Math.floor(t/beat)%2?(rng()*2-1)*Math.exp(-bt*25)*.17:0),hat=(rng()*2-1)*Math.exp(-eighth*65)*.065,pad=(Math.sin(TAU*root*t)+Math.sin(TAU*root*1.5*t)+Math.sin(TAU*root*1.25*t))*.045,pl=(Math.sin(TAU*root*4*t)+.4*Math.sin(TAU*root*8*t))*Math.exp(-eighth*9)*.035,fade=Math.min(1,t*6,(duration-t)*4);l[i]=(kick+snare+hat+pad+pl)*fade;r[i]=(kick+snare*.9-hat*.4+pad*.9-pl*.65)*fade;chans.drums[0][i]=(kick+snare+hat)*fade;chans.drums[1][i]=(kick+snare*.9-hat*.4)*fade;chans.bass[0][i]=pad*fade;chans.bass[1][i]=pad*.9*fade;chans.other[0][i]=pl*fade;chans.other[1][i]=-pl*.65*fade}resetMusic();await setTrack(b,'Forma — Signal Bloom',token);for(let [k,part] of Object.entries(parts)){let a=await analyze(part,token);if(a)stems[k]={buffer:part,analysis:a}}midiData=demoMIDI(duration);midiName='Signal Bloom';refreshMusic();repaintThumbs();$('status').textContent='데모 음원 · 3개 합성 스텀 · MIDI 분석 완료'}catch(e){$('status').textContent='데모 실패: '+e.message}finally{loading=false;updateButtons()}}
function rawFrame(t){if(liveCapture&&activeSource==='master')return liveCapture.latest;const a=sourceAnalysis();if(activeSource!=='master'&&!a)return emptyFrame();if(!a)return {bands:Array.from({length:48},(_,i)=>.12+.23*Math.exp(-i/34)*(.7+.3*Math.sin(i*.6+t))),rms:.12,hit:.25,stereo:.08,centroid:1300};return activeSource!=='master'&&t>=a.frames.length*a.step?emptyFrame():a.frames[clamp(Math.floor(t/a.step),0,a.frames.length-1)]}
function rawFullFrame(i,n){if(liveCapture&&activeSource==='master'&&liveCapture.history.length)return liveCapture.history[Math.floor(clamp(i/Math.max(1,n-1))*(liveCapture.history.length-1))];let a=sourceAnalysis();return a?a.frames[Math.floor(clamp(i/Math.max(1,n-1))*(a.frames.length-1))]:rawFrame(i*.11)}
let activeReaction=null;
function frame(t){return reactiveFrame(rawFrame(t),t,activeReaction)}
function fullFrame(i,n){let a=sourceAnalysis(),q=clamp(i/Math.max(1,n-1)),t=a?Math.floor(q*(a.frames.length-1))*a.step:q*(buffer?.duration||0);return reactiveFrame(rawFullFrame(i,n),t,activeReaction)}
function render(canvas,t,look=null,thumb=false,layerOnly=false,params=artDefaults()){
 const active=look||mode;
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,S=Math.min(w,h),p=layerPaletteFor(params),col=p.colors,bg=getPalette().bg,I=Number($('intensity').value),D=Number($('density').value),f=frame(t),art=modes.find(m=>m[0]===active)[3]==='art',cx=w/2,cy=h/2;
 c.clearRect(0,0,w,h);if(!layerOnly&&(thumb||!$('transparent').checked)){c.fillStyle=bg;c.fillRect(0,0,w,h)}c.save();c.lineCap='round';c.lineJoin='round';const line=(x1,y1,x2,y2,color,width=1,alpha=1)=>{c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.globalAlpha=1};const circle=(x,y,r,color,width=1,alpha=1,fill=false)=>{c.globalAlpha=alpha;c.beginPath();c.arc(x,y,Math.max(.5,r),0,TAU);if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}c.globalAlpha=1};
 const level=(v)=>clamp(v*I,0,1.5), r=S*.22, n=Math.round(96*D);
 if(drawVisual(c,active,w,h,t,f,col,I,D,params)){}
 else if(materialDraw(c,active,w,h,t,f,col,I,D,params,thumb)){}
 else if(shaderDraw(c,active,w,h,t,f,col,I,D,params)){}
 else if(expressiveRender(c,active,w,h,t,f,col,I,D,params)){}
 else if(active==='orbit'){for(let j=0;j<3;j++)circle(cx,cy,r+j*S*.038,col[j],S*.0015,.18);for(let i=0;i<n;i++){let a=i/n*TAU-Math.PI/2,band=f.bands[Math.floor(i/n*48)],v=level(band),inner=r+S*.012*Math.sin(i*.12+t*2),outer=inner+S*(.015+.20*v);line(cx+Math.cos(a)*inner,cy+Math.sin(a)*inner,cx+Math.cos(a)*outer,cy+Math.sin(a)*outer,col[Math.floor(i/n*4)],S*.0035,.9)}circle(cx,cy,S*(.038+.045*level(f.rms*4)),col[0],S*.002,.8);circle(cx,cy,S*.015,col[0],1,.8,true)}
 else if(active==='pulse'){let bw=w*.78/n;for(let i=0;i<n;i++){let v=level(f.bands[Math.floor(i/n*48)]),hh=S*(.025+.64*v),x=w*.11+i*bw;c.fillStyle=col[Math.floor(i/n*4)];c.globalAlpha=.85;c.fillRect(x,cy-hh/2,Math.max(1,bw*.55),hh)}c.globalAlpha=1;line(w*.09,cy,w*.91,cy,col[0],S*.001,.5)}
 else if(active==='wave'||active==='phase'){let b=liveCapture?null:sourceBuffer(), l=liveCapture?.samples||b?.getChannelData(0), rr=liveCapture?.samples||b?.getChannelData(Math.min(1,b.numberOfChannels-1)),steps=Math.round(850*D),span=liveCapture?liveCapture.samples.length:b?Math.floor(b.sampleRate*.05):steps,offset=b?Math.floor(stemTime(activeSource,t)*b.sampleRate):0;for(let k=0;k<(active==='wave'?2:1);k++){c.beginPath();for(let i=0;i<steps;i++){let j=offset+Math.floor(i/steps*span),xv=l?(l[j]||0):(activeSource==='master'?Math.sin(i*.13+t):0),yv=rr?(rr[j]||0):(activeSource==='master'?Math.sin(i*.17+t):0),x=active==='wave'?w*.07+w*.86*i/(steps-1):cx+xv*S*.42*I,y=active==='wave'?cy+(k-.5)*S*.27+(k?yv:xv)*S*.27*I:cy+yv*S*.42*I;i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[k];c.globalAlpha=.8;c.lineWidth=S*.002;c.stroke()}c.globalAlpha=1}
 else if(active==='particles'){let rng=random(314);for(let i=0;i<Math.round(420*D);i++){let a=rng()*TAU,rad=rng(),v=f.bands[i%48],q=a+t*(.04+rad*.13),rr=S*(.08+rad*.32+v*.10*I);circle(cx+Math.cos(q)*rr,cy+Math.sin(q)*rr,S*(.0015+rng()*.003+v*.006*I),col[i%4],1,.25+v*.65,true)}}
 else if(active==='ribbon'){for(let j=0;j<7;j++){c.beginPath();for(let i=0;i<=n;i++){let x=w*.08+w*.84*i/n,v=f.bands[(i+j*5)%48],y=cy+(j-3)*S*.071+Math.sin(i/n*TAU*2+t*2+j*.65)*S*(.017+level(v)*.065);i?c.lineTo(x,y):c.moveTo(x,y)}c.lineWidth=S*.0035;c.strokeStyle=col[j%4];c.globalAlpha=.85;c.stroke()}c.globalAlpha=1}
 else if(active==='atlas'){let nx=Math.round(180*D),ny=48,x0=w*.10,y0=h*.13,ww=w*.80,hh=h*.72;for(let i=0;i<nx;i++){let f=fullFrame(i,nx);for(let j=0;j<ny;j++){let v=level(f.bands[j]);c.fillStyle=col[Math.min(3,Math.floor(j/12))];c.globalAlpha=clamp(v*.95);c.fillRect(x0+i*ww/nx,y0+(ny-j-1)*hh/ny,ww/nx+.2,hh/ny+.2)}}c.globalAlpha=1;}
 else if(active==='groove'){let steps=Math.round(2200*D);c.beginPath();for(let i=0;i<steps;i++){let v=fullFrame(i,steps),q=i/(steps-1),a=q*TAU*19,rr=S*(.028+.36*q+.006*level(v.rms*8)*Math.sin(i*.8));let x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[0];c.lineWidth=S*.0018;c.stroke();circle(cx,cy,S*.405,col[2],S*.0015,.7);circle(cx,cy,S*.017,col[1],1,1,true)}
 else if(active==='ink'||active==='strata'){let rows=Math.round((active==='ink'?80:34)*D),cols=130;for(let j=0;j<rows;j++){c.beginPath();for(let i=0;i<cols;i++){let f=fullFrame(i+j*cols,cols*rows),x=w*.08+w*.84*i/(cols-1),v=f.bands[(j+i%4)%48],y=h*.12+h*.73*j/rows+S*.13*level(v)*Math.sin(i*.21+j*.11);i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.lineWidth=S*(active==='ink'?.0014:.003);c.globalAlpha=.65;c.stroke()}c.globalAlpha=1}
 else if(active==='constellation'){let steps=Math.round(200*D);for(let i=0;i<steps;i++){let f=fullFrame(i,steps),q=i/(steps-1),x=w*.08+w*.84*q,y=cy+Math.sin(q*TAU*5)*S*.18+(f.centroid/7000-.2)*S*.35,rad=S*(.003+.025*level(f.hit));circle(x,y,rad,col[i%4],S*.0015,.7);if(f.hit>.48)line(x,cy,x,y,col[1],S*.001,.25)}line(w*.08,cy,w*.92,cy,col[0],S*.001,.3)}
 else if(active==='weave'){let cols=Math.round(130*D),rows=36;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let f=fullFrame(i,cols),v=level(f.bands[j]),x=w*.08+w*.84*i/cols,y=h*.12+h*.72*j/rows,dx=w*.84/cols,dy=h*.72/rows;line(x,y,x+dx*(.4+v*.6),y+dy*(j%2?1:-1)*v,col[j%4],S*.001+S*.002*v,.25+v*.7)}}

 else if(active==='bloom'){let petals=Math.round(12*D);for(let j=0;j<petals;j++){let a=j*TAU/petals+t*.15,v=level(f.bands[Math.floor(j*48/petals)]),rad=S*(.09+.26*v);c.save();c.translate(cx,cy);c.rotate(a);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(rad*.45,-rad*.34,rad,-rad*.13,rad,0);c.bezierCurveTo(rad,rad*.13,rad*.45,rad*.34,0,0);c.strokeStyle=col[j%4];c.globalAlpha=.85;c.lineWidth=S*.003;c.stroke();c.globalAlpha=.12;c.fillStyle=col[j%4];c.fill();c.restore()}circle(cx,cy,S*(.018+.035*level(f.rms*5)),col[0],S*.002,1,true)}
 else if(active==='ripple'){let count=Math.round(20*D);for(let j=0;j<count;j++){let prev=frame(Math.max(0,t-j*.065)),rad=S*(.03+j/count*.39+level(prev.rms*4)*.025);circle(cx,cy,rad,col[j%4],S*(.0015+prev.hit*.004),.8*(1-j/count)+.05)}}
 else if(active==='grid'){let nx=Math.round(16*D),ny=8,dx=w*.8/nx,dy=h*.65/ny;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let band=f.bands[(i*3+j*5)%48],v=level(band),x=w*.1+(i+.5)*dx,y=h*.16+(j+.5)*dy,rr=Math.min(dx,dy)*(.07+.35*v);circle(x,y,rr,col[(i+j)%4],1,.3+.6*v,true)}}
 else if(active==='tunnel'){let count=Math.round(18*D);for(let j=0;j<count;j++){let q=(j/count+t*.16)%1,rad=S*(.03+.42*q*q),v=level(f.bands[(j*3)%48]);c.beginPath();for(let i=0;i<=6;i++){let a=i*TAU/6+t*.12+q*.4,x=cx+Math.cos(a)*rad*(1+v*.08),y=cy+Math.sin(a)*rad;i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.globalAlpha=.3+.65*q;c.lineWidth=S*.0025;c.stroke()}c.globalAlpha=1}
 else if(active==='aurora'){for(let j=0;j<4;j++){c.beginPath();let count=Math.round(160*D);for(let i=0;i<=count;i++){let q=i/count,v=level(f.bands[Math.min(47,Math.floor(q*48))]),x=w*.06+w*.88*q,y=cy+S*(.1*(j-1.5)+Math.sin(q*TAU*1.3+t*.8+j*.6)*(.04+.18*v));i?c.lineTo(x,y):c.moveTo(x,y)}c.lineTo(w*.94,h*.77);c.lineTo(w*.06,h*.77);c.closePath();c.fillStyle=col[j%4];c.globalAlpha=.12;c.fill();c.strokeStyle=col[j];c.globalAlpha=.7;c.lineWidth=S*.002;c.stroke()}c.globalAlpha=1}
 else if(active==='comet'){let count=Math.round(6*D);for(let j=0;j<count;j++){let rad=S*(.105+.28*j/Math.max(1,count-1)),speed=.45+j*.065,a=t*speed+j*1.7;for(let i=0;i<42;i++){let q=i/42,angle=a-q*(.85+level(f.bands[(j*7)%48]));circle(cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad,S*(.002+.011*(1-q)*level(f.bands[(j*7)%48])),col[j%4],1,(1-q)*.7,true)}}}
 else if(active==='tessera'){let nx=Math.round(28*D),ny=18,dx=w*.84/nx,dy=h*.72/ny;for(let i=0;i<nx;i++){let f=fullFrame(i,nx);for(let j=0;j<ny;j++){let v=level(f.bands[Math.floor(j*48/ny)]);c.globalAlpha=.15+.8*v;c.fillStyle=col[(Math.floor(v*4)+j)%4];let pad=Math.min(dx,dy)*(.08+.18*(1-v));c.fillRect(w*.08+i*dx+pad,h*.12+j*dy+pad,dx-2*pad,dy-2*pad)}}c.globalAlpha=1}
 else if(active==='radial'){let steps=Math.round(360*D);for(let i=0;i<steps;i++){let v=fullFrame(i,steps),a=i*TAU/steps-Math.PI/2,inner=S*.13,outer=inner+S*(.04+.25*level(v.rms*5)+.05*v.hit);line(cx+Math.cos(a)*inner,cy+Math.sin(a)*inner,cx+Math.cos(a)*outer,cy+Math.sin(a)*outer,col[Math.floor(i/steps*4)],S*.0018,.8)}circle(cx,cy,S*.115,col[1],S*.002,.6)}
 else if(active==='thread'){let n=Math.round(160*D),old=null;for(let i=0;i<n;i++){let f=fullFrame(i,n),q=i/(n-1),x=w*.08+w*.84*q,y=cy+(f.bands[4]-f.bands[30])*S*.31+Math.sin(q*TAU*3)*S*.11;circle(x,y,S*(.002+.008*f.hit),col[1],1,.7,true);if(old){line(old.x,old.y,x,y,col[0],S*.0018,.8);line(old.x,old.y,x,h-y,col[2],S*.0009,.23)}old={x,y}}}
 else if(active==='silhouette'){let n=Math.round(450*D);for(let k=0;k<4;k++){c.beginPath();c.moveTo(w*.07,cy);for(let i=0;i<=n;i++){let f=fullFrame(i,n+1),q=i/n,v=f.bands[k*12+3];c.lineTo(w*.07+w*.86*q,cy-S*level(v)*(.32-k*.055))}for(let i=n;i>=0;i--){let f=fullFrame(i,n+1),q=i/n,v=f.bands[k*12+3];c.lineTo(w*.07+w*.86*q,cy+S*level(v)*(.32-k*.055))}c.closePath();c.fillStyle=col[k];c.globalAlpha=.32;c.fill();c.strokeStyle=col[k];c.globalAlpha=.7;c.lineWidth=S*.001;c.stroke()}c.globalAlpha=1}
 else if(active==='seism'){let rows=Math.round(18*D),cols=220;for(let j=0;j<rows;j++){c.beginPath();for(let i=0;i<cols;i++){let f=fullFrame(j*cols+i,rows*cols),x=w*.07+w*.86*i/(cols-1),y=h*.12+h*.73*j/rows+(f.hit-.5)*S*.035*I*Math.sin(i*1.7);i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.lineWidth=S*.0014;c.globalAlpha=.8;c.stroke()}c.globalAlpha=1}
 else if(active==='barcode'){let n=Math.round(250*D),dx=w*.86/n;for(let i=0;i<n;i++){let f=fullFrame(i,n),v=level(f.rms*6),x=w*.07+i*dx,hh=S*(.10+.6*v);c.fillStyle=col[Math.floor(f.centroid/800)%4];c.globalAlpha=.25+.7*f.hit;c.fillRect(x,cy-hh*.5,Math.max(.6,dx*.68),hh)}c.globalAlpha=1}

 else if(active==='prism'){let count=Math.round(11*D);for(let j=0;j<count;j++){let a=j/count*TAU+t*.2,v=level(f.bands[Math.floor(j*48/count)]),rr=S*(.1+.22*v);c.save();c.translate(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);c.rotate(a);c.beginPath();c.moveTo(-S*.04,0);c.lineTo(0,-S*(.025+.08*v));c.lineTo(S*.04,0);c.lineTo(0,S*(.025+.08*v));c.closePath();c.fillStyle=col[j%4];c.globalAlpha=.25+.6*v;c.fill();c.restore()}}
 else if(active==='pendulum'){let count=Math.round(16*D);for(let j=0;j<count;j++){let x=w*.13+w*.74*j/Math.max(1,count-1),v=level(f.bands[Math.floor(j*48/count)]),a=Math.sin(t*2+j*.8)*(.3+.7*v),len=S*(.25+.25*v),y=h*.19;line(x,y,x+Math.sin(a)*len,y+Math.cos(a)*len,col[j%4],S*.0018,.58);circle(x+Math.sin(a)*len,y+Math.cos(a)*len,S*(.007+.018*v),col[j%4],1,.8,true)}}
 else if(active==='spark'){let rng=random(22);for(let j=0;j<Math.round(360*D);j++){let ph=(rng()+t*(.13+rng()*.08))%1,a=rng()*Math.PI, v=level(f.bands[j%48]),x=cx+Math.cos(a)*S*.48*ph*(.5+v*.5),y=h*.78-Math.sin(a)*S*.85*ph*(.5+v*.5);circle(x,y,S*(.001+.005*v)*(1-ph*.7),col[j%4],1,(1-ph)*.8,true)}}
 else if(active==='meter'){let n=12,dx=w*.8/n;for(let i=0;i<n;i++){let v=level(f.bands[i*4]);for(let j=0;j<24;j++){c.fillStyle=col[Math.min(3,Math.floor(j/6))];c.globalAlpha=j/24<=v?.92:.10;c.fillRect(w*.1+i*dx,h*.8-j*h*.026,dx*.68,h*.017)}}c.globalAlpha=1}
 else if(active==='helix'){for(let j=0;j<2;j++){c.beginPath();for(let i=0;i<=n;i++){let q=i/n,v=level(f.bands[Math.min(47,Math.floor(q*48))]),x=w*.07+w*.86*q,y=cy+Math.sin(q*TAU*2+t*2+j*Math.PI)*S*(.10+.17*v);i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j];c.lineWidth=S*.004;c.stroke()}for(let i=0;i<20;i++){let q=i/19,v=level(f.bands[Math.floor(q*47)]),x=w*.07+w*.86*q,y=Math.sin(q*TAU*2+t*2)*S*(.10+.17*v);line(x,cy-y,x,cy+y,col[2],S*.001,.5)}}
 else if(active==='lens'){for(let j=0;j<8;j++){let a=j*TAU/8+t*.12,v=level(f.bands[j*6]),d=S*(.03+.18*v);c.beginPath();c.ellipse(cx+Math.cos(a)*d,cy+Math.sin(a)*d,S*(.11+.08*v),S*(.05+.05*v),a,0,TAU);c.strokeStyle=col[j%4];c.lineWidth=S*.0025;c.globalAlpha=.78;c.stroke()}c.globalAlpha=1}
 else if(active==='mosaic'){let nx=Math.round(25*D),ny=15,dx=w*.82/nx,dy=h*.72/ny;for(let i=0;i<nx;i++){let f=fullFrame(i,nx);for(let j=0;j<ny;j++){let v=level(f.bands[Math.floor(j*48/ny)]),x=w*.09+i*dx,y=h*.12+j*dy;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y);c.lineTo(x+(j%2?0:dx),y+dy);c.closePath();c.fillStyle=col[(i+j)%4];c.globalAlpha=.12+.8*v;c.fill()}}c.globalAlpha=1}
 else if(active==='dial'){let count=Math.round(240*D);for(let j=0;j<count;j++){let f=fullFrame(j,count),a=j/count*TAU-Math.PI/2,r0=S*.18,r1=S*(.23+.14*level(f.hit));line(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,col[j%4],S*.002,.75)}for(let j=0;j<12;j++){let a=j*TAU/12;circle(cx+Math.cos(a)*S*.39,cy+Math.sin(a)*S*.39,S*.006,col[0],1,.8,true)}}
 else if(active==='fold'){let count=Math.round(50*D);for(let j=0;j<count;j++){let f=fullFrame(j,count),q=j/count,x=w*.08+q*w*.84,dx=w*.84/count,amp=S*(.11+.25*level(f.rms*5));c.beginPath();c.moveTo(x,cy-amp);c.lineTo(x+dx,cy);c.lineTo(x,cy+amp);c.closePath();c.fillStyle=col[j%4];c.globalAlpha=.45+.4*f.hit;c.fill()}c.globalAlpha=1}
 else if(active==='ridgewalk'){for(let j=0;j<10;j++){c.beginPath();let n=Math.round(160*D);for(let i=0;i<n;i++){let f=fullFrame(i,n),q=i/(n-1),v=level(f.bands[(j*4)%48]),x=w*.06+w*.88*q,y=h*.21+j*h*.056-v*S*.17;i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.globalAlpha=.78;c.lineWidth=S*.0024;c.stroke()}c.globalAlpha=1}
 else if(active==='petri'){let rng=random(628),count=Math.round(120*D);for(let j=0;j<count;j++){let f=fullFrame(j,count),a=rng()*TAU,rr=Math.sqrt(rng())*S*.37,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr,rad=S*(.003+.023*level(f.hit));circle(x,y,rad,col[j%4],S*.0015,.65);circle(x,y,rad*.3,col[j%4],1,.4,true)}circle(cx,cy,S*.40,col[0],S*.0014,.5)}
 else if(active==='rays'){let n=Math.round(450*D);for(let i=0;i<n;i++){let f=fullFrame(i,n),a=i/n*TAU+f.centroid*.00002,r0=S*(.04+.16*f.hit),r1=S*(.18+.20*level(f.bands[6]));line(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,col[Math.floor(i/n*4)],S*.001,.65)}}

 else if(['pianoroll','falling','noteorbit','pitchtrail','scoremap','chordatlas','notematrix','velocityprint'].includes(active)){
 const all=midiData||(thumb?demoMIDI():null);
 if(!all){c.fillStyle=col[0];c.textAlign='center';c.font=Math.round(S*.04)+'px system-ui';c.fillText('MIDI 파일을 열어주세요',cx,cy,w*.85)}
 else{
 let span=Math.max(.01,all.duration),nt=t-effectiveMidiOffset(),notes=['scoremap','chordatlas','notematrix','velocityprint'].includes(active)?filteredNotes(thumb):[],pitchMin=36,pitchMax=96;
 if(active==='pianoroll'||active==='falling'||active==='pitchtrail'){let past=active==='falling'?.15:2,future=active==='falling'?4:4,nw=noteWindow(t,past,future,thumb),lo=nt-past,range=past+future,x0=w*.08,y0=h*.1,ww=w*.84,hh=h*.73;
 for(let k=0;k<61;k+=12){let y=y0+hh*(1-k/60);line(x0,y,x0+ww,y,col[3],S*.001,.25)}
 if(active==='falling'){const min=36,max=96,whiteCount=35,kw=ww/whiteCount,black=p=>[1,3,6,8,10].includes(p%12),whiteBefore=p=>{let ct=0;for(let k=min;k<p;k++)if(!black(k))ct++;return ct},keybox=p=>{let x=x0+whiteBefore(p)*kw;return black(p)?[x-kw*.31,kw*.62]:[x,kw]};let keyboardY=y0+hh,keyH=S*.105;
 for(let p=min;p<max;p++)if(!black(p)){let [x,k]=keybox(p),on=nw.some(n=>n.pitch===p&&n.start<=nt&&n.end>nt);c.fillStyle=on?col[1]:bg;c.fillRect(x,keyboardY,k-1,keyH);c.strokeStyle=col[3];c.globalAlpha=.7;c.lineWidth=S*.0009;c.strokeRect(x,keyboardY,k-1,keyH);c.globalAlpha=1}
 for(let p=min;p<max;p++)if(black(p)){let [x,k]=keybox(p),on=nw.some(n=>n.pitch===p&&n.start<=nt&&n.end>nt);c.fillStyle=on?col[1]:col[0];c.fillRect(x,keyboardY,k,keyH*.58)}
 c.save();c.beginPath();c.rect(x0,y0,ww,hh);c.clip();for(let n of nw){if(n.pitch<min||n.pitch>=max)continue;let [x,k]=keybox(n.pitch),top=y0+hh-(n.end-nt)/future*hh,bottom=y0+hh-(n.start-nt)/future*hh;c.fillStyle=col[n.channel%4];c.globalAlpha=.35+.65*n.velocity/127;c.fillRect(x+1,top,Math.max(1,k-2),Math.max(1,bottom-top))}c.restore();line(x0,keyboardY,x0+ww,keyboardY,col[0],S*.002,.7)}
 else{let cursor=x0+ww*past/range;line(cursor,y0,cursor,y0+hh,col[0],S*.002,.8);for(let n of nw){let x=x0+ww*clamp((n.start-lo)/range),x2=x0+ww*clamp((n.end-lo)/range),y=y0+hh*(1-clamp((n.pitch-pitchMin)/(pitchMax-pitchMin)));if(active==='pitchtrail'){circle(x,y,S*(.004+.013*n.velocity/127),col[n.channel%4],1,.8,true);line(x,y,x2,y,col[n.channel%4],S*.002,.5)}else{c.globalAlpha=.35+.6*n.velocity/127;c.fillStyle=col[n.channel%4];c.fillRect(x,y,Math.max(1,x2-x),Math.max(2,hh/61*.76));c.globalAlpha=1}}}}
 else if(active==='noteorbit'){let nw=noteWindow(t,.4,.08,thumb);for(let j=0;j<12;j++){let a=j*TAU/12-Math.PI/2;circle(cx+Math.cos(a)*S*.31,cy+Math.sin(a)*S*.31,S*.006,col[3],1,.5,true)}for(let n of nw){let a=n.pitch%12*TAU/12-Math.PI/2,rr=S*(.09+.27*clamp(n.pitch/100)),v=n.velocity/127,alpha=n.end>=nt?.9:.28;circle(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,S*(.012+.033*v),col[n.channel%4],S*.002,alpha);line(cx,cy,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,col[n.channel%4],S*.001,alpha*.5)}}
 else if(active==='scoremap'||active==='velocityprint'||active==='notematrix'){let step=Math.max(1,Math.ceil(notes.length/8000)),x0=w*.08,y0=h*.12,ww=w*.84,hh=h*.70;for(let i=0;i<notes.length;i+=step){let n=notes[i],x=x0+n.start/span*ww,y=y0+(1-clamp((n.pitch-24)/84))*hh,v=n.velocity/127;if(active==='scoremap')line(x,y,x+Math.max(1,(n.end-n.start)/span*ww),y,col[n.channel%4],S*(.002+.005*v),.6+.3*v);else if(active==='notematrix'){circle(x,y,S*(.002+.008*v),col[n.channel%4],1,.65,true)}else{line(x,y0+hh,x,y0+hh-hh*v,col[n.channel%4],S*.002,.5)}}}
 else if(active==='chordatlas'){let counts=new Array(12).fill(0);for(let n of notes)if(n.channel!==9)counts[n.pitch%12]+=(n.end-n.start)*n.velocity/127;let max=Math.max(1,...counts);for(let i=0;i<12;i++){let a=i*TAU/12-Math.PI/2,v=counts[i]/max,rr=S*(.12+.21*v);line(cx+Math.cos(a)*S*.09,cy+Math.sin(a)*S*.09,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,col[i%4],S*.013,.8);circle(cx+Math.cos(a)*S*.37,cy+Math.sin(a)*S*.37,S*.004,col[0],1,.8,true)}}
 }}
 else if(active==='drumwave'){let f=stems.drums&&!liveCapture?stemFrame('drums',t):frame(t);let count=48;for(let i=0;i<count;i++){let delay=(count-1-i)*.065,ff=stems.drums&&!liveCapture?stemFrame('drums',Math.max(0,t-delay)):frame(Math.max(0,t-delay)),v=clamp(ff.hit),x=w*.07+w*.86*i/count;line(x,cy-S*.27*v,x,cy+S*.27*v,col[i%4],S*.003,.35+.6*v)}circle(cx,cy,S*(.018+.035*f.hit),col[0],S*.003,.8)}
 else if(active==='stemmeters'){let available=liveCapture?[]:stemIds();if(!available.length){c.fillStyle=col[0];c.textAlign='center';c.font=Math.round(S*.04)+'px system-ui';c.fillText('스텀 파일을 열어주세요',cx,cy,w*.85)}else{for(let j=0;j<available.length;j++){let k=available[j],f=stemFrame(k,t),x=w*(.08+.84*(j+.5)/available.length),hh=S*.56*clamp(f.rms*5);c.globalAlpha=.16;c.fillStyle=col[j%4];c.fillRect(x-Math.min(S*.029,w*.3/available.length),h*.18,Math.min(S*.058,w*.6/available.length),S*.56);c.globalAlpha=.88;c.fillRect(x-Math.min(S*.029,w*.3/available.length),h*.18+S*.56-hh,Math.min(S*.058,w*.6/available.length),hh);c.globalAlpha=1;c.textAlign='center';c.font=Math.round(S*.022)+'px system-ui';c.fillStyle=col[0];c.fillText(stemLabel(k),x,h*.84,w*.8/available.length)}}}
 else if(active==='stematlas'){let available=liveCapture?[]:stemIds();if(!available.length){c.fillStyle=col[0];c.textAlign='center';c.font=Math.round(S*.04)+'px system-ui';c.fillText('스텀 파일을 열어주세요',cx,cy,w*.85)}else{for(let j=0;j<available.length;j++){let k=available[j],a=alignedAnalysis(k),mid=h*(.09+.82*(j+.5)/available.length);c.beginPath();for(let i=0;i<180;i++){let f=a?a.frames[Math.floor(i/179*(a.frames.length-1))]:emptyFrame(),x=w*.08+w*.84*i/179,y=mid+Math.min(S*.07,h*.36/available.length)*clamp(f.rms*5);i?c.lineTo(x,y):c.moveTo(x,y)}for(let i=179;i>=0;i--){let f=a?a.frames[Math.floor(i/179*(a.frames.length-1))]:emptyFrame();c.lineTo(w*.08+w*.84*i/179,mid-Math.min(S*.07,h*.36/available.length)*clamp(f.rms*5))}c.closePath();c.fillStyle=col[j%4];c.globalAlpha=.5;c.fill();c.globalAlpha=1;c.font=Math.round(S*.018)+'px system-ui';c.fillStyle=col[0];c.textAlign='left';c.fillText(stemLabel(k),w*.08,mid-S*.085)}}}
 else if(active==='structuremap'){let duration=buffer?.duration||20,list=segments.length?segments:[{start:0}],x0=w*.08,ww=w*.84;for(let j=0;j<list.length;j++){let a=list[j].start,b=list[j+1]?.start??duration,x=x0+ww*a/duration,x2=x0+ww*b/duration;c.fillStyle=col[j%4];c.globalAlpha=.16;c.fillRect(x,h*.13,x2-x,h*.68);c.globalAlpha=1;line(x,h*.13,x,h*.81,col[j%4],S*.0015,.7);for(let i=0;i<60;i++){let t=a+(b-a)*i/59,f=frame(t),xx=x+(x2-x)*i/59;line(xx,cy-S*.25*clamp(f.rms*5),xx,cy+S*.25*clamp(f.rms*5),col[j%4],S*.0015,.75)}}}

 else if(active==='halo'){for(let j=0;j<9;j++){let q=(j/9+t*.22)%1,rad=S*(.06+.34*q),v=level(f.bands[Math.floor(j*5)]);circle(cx,cy,rad,col[j%4],S*(.001+.012*v),.2+.7*(1-q));for(let k=0;k<8;k++){let a=k*TAU/8+j*.26+t*.3;circle(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad,S*(.002+.006*v),col[j%4],1,.7,true)}}}
 else if(active==='water'){for(let j=0;j<5;j++){c.beginPath();for(let i=0;i<=n;i++){let q=i/n,v=level(f.bands[Math.min(47,Math.floor(q*48))]),x=w*.06+w*.88*q,y=cy+(j-2)*S*.10+Math.sin(q*TAU*2+t*2+j*.7)*S*(.02+.075*v);i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.lineWidth=S*.003;c.globalAlpha=.8;c.stroke()}c.globalAlpha=1}
 else if(active==='hex'){let cols=Math.round(12*D),rows=7,dx=w*.78/cols,dy=h*.62/rows;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let x=w*.1+(i+.5+(j%2)*.25)*dx,y=h*.15+(j+.5)*dy,v=level(f.bands[(i*3+j*7)%48]),r=Math.min(dx,dy)*(.16+.28*v);c.beginPath();for(let k=0;k<=6;k++){let a=k*TAU/6; k?c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.strokeStyle=col[(i+j)%4];c.lineWidth=S*.0015;c.globalAlpha=.4+.45*v;c.stroke()}c.globalAlpha=1}
 else if(active==='lissajous'){let v1=level(f.bands[4]),v2=level(f.bands[23]);for(let j=0;j<4;j++){c.beginPath();for(let i=0;i<=420;i++){let a=i*TAU/420,x=cx+S*(.19+.16*v1)*Math.sin(3*a+t*.75+j*.15),y=cy+S*(.13+.16*v2)*Math.sin(2*a+j*.18);i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j];c.globalAlpha=.65;c.lineWidth=S*.0018;c.stroke()}c.globalAlpha=1}
 else if(active==='beacon'){let q=level(f.hit),r=S*(.07+.19*level(f.rms*5));for(let j=0;j<24;j++){let a=j*TAU/24+t*.55,v=level(f.bands[j*2]);line(cx+Math.cos(a)*r,cy+Math.sin(a)*r,cx+Math.cos(a)*(r+S*.18*v),cy+Math.sin(a)*(r+S*.18*v),col[j%4],S*.003,.4+.55*v)}circle(cx,cy,r,col[0],S*.004,.7);circle(cx,cy,S*(.025+.045*q),col[1],1,.8,true)}
 else if(active==='chromaflow'){let count=12,dx=w*.78/count;for(let j=0;j<count;j++){let v=level(f.bands[j*4]),x=w*.11+j*dx,y=cy+S*.09*Math.sin(t*1.4+j*.6),r=S*(.02+.10*v);c.fillStyle=col[j%4];c.globalAlpha=.25+.55*v;c.fillRect(x,y-r,dx*.78,2*r);circle(x+dx*.39,y,r*.35,col[0],1,.65,true)}c.globalAlpha=1}
 else if(active==='folded'){let n=Math.round(90*D);for(let i=0;i<n;i++){let f=fullFrame(i,n),x=w*.08+w*.84*i/n,dx=w*.84/n,v=level(f.rms*5),y=cy+S*.09*Math.sin(i*.5);c.beginPath();c.moveTo(x,cy-S*.27*v);c.lineTo(x+dx,y);c.lineTo(x,cy+S*.27*v);c.closePath();c.fillStyle=col[i%4];c.globalAlpha=.23+.55*f.hit;c.fill()}c.globalAlpha=1}
 else if(active==='sundial'){let n=Math.round(220*D);for(let i=0;i<n;i++){let f=fullFrame(i,n),a=i*TAU/n-Math.PI/2,q=level(f.bands[5]),r1=S*(.13+.13*f.hit),r2=S*(.30+.10*q);line(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,cx+Math.cos(a)*r2,cy+Math.sin(a)*r2,col[Math.floor(i/n*4)],S*.0018,.65)}circle(cx,cy,S*.11,col[0],S*.002,.6)}
 else if(active==='dotprint'){let nx=Math.round(58*D),ny=20,dx=w*.84/nx,dy=h*.68/ny;for(let i=0;i<nx;i++){let f=fullFrame(i,nx);for(let j=0;j<ny;j++){let v=level(f.bands[Math.floor(j*48/ny)]),x=w*.08+(i+.5)*dx,y=h*.12+(j+.5)*dy;circle(x,y,Math.min(dx,dy)*(.055+.4*v),col[j%4],1,.15+.75*v,true)}}}
 else if(active==='bandbook'){let n=Math.round(220*D);for(let j=0;j<8;j++){let y=h*(.13+j*.09);for(let i=0;i<n;i++){let f=fullFrame(i,n),v=level(f.bands[j*6]),x=w*.08+w*.84*i/n;line(x,y-S*.036*v,x,y+S*.036*v,col[j%4],Math.max(.7,w*.84/n*.6),.25+.65*v)}}}
 else if(active==='spectralis'){let n=Math.round(100*D);for(let i=0;i<n;i++){let f=fullFrame(i,n),x=w*.08+w*.84*i/n,dx=w*.84/n;for(let j=0;j<12;j++){let v=level(f.bands[j*4]),y=h*.11+j*h*.06;c.fillStyle=col[(j+i%3)%4];c.globalAlpha=.1+.65*v;c.fillRect(x,y,dx*.88,h*.05*v)}}c.globalAlpha=1}
 else if(active==='topoline'){let rows=Math.round(22*D),n=180;for(let j=0;j<rows;j++){c.beginPath();for(let i=0;i<n;i++){let f=fullFrame(i,n),q=i/(n-1),x=w*.08+w*.84*q,y=h*.12+h*.7*j/rows+S*.04*Math.sin(q*TAU*3+j*.25)-S*.10*level(f.bands[(j*2)%48]);i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.lineWidth=S*.0015;c.globalAlpha=.7;c.stroke()}c.globalAlpha=1}
 if(!layerOnly&&!thumb)posterText(c,w,h,t);
 c.restore();
}
function dimensions(long){let [a,b]=$('ratio').value.split(':').map(Number),m=Math.max(a,b);return [Math.round(long*a/m/2)*2,Math.round(long*b/m/2)*2]}
function resize(){const size=Number($('previewQuality').value)||960;[preview.width,preview.height]=dimensions(size);$('stageInfo').textContent='PREVIEW · '+preview.width+' × '+preview.height;dirty=true}
function isStatic(){if(masterChain.some(e=>e.enabled&&(e.mod!=='none'||['warp','twist'].includes(e.type)))||layers.some(l=>l.chain?.some(e=>e.enabled&&(e.mod!=='none'||['warp','twist'].includes(e.type))))||autoScenes||effects.echo>0||effects.warp>0||layers.some(l=>l.visible&&l.keyframes?.length>0))return false;return layers.filter(l=>l.visible).every(l=>modes.find(m=>m[0]===l.look)[3]==='art'&&!l.reveal)}
let lastPreviewTick=-Infinity,lastRecordTick=-Infinity;
function renderClock(){return typeof performance!=='undefined'?performance.now():Date.now()}
function startupFrameReady(){
 formaStartup.renderedFrames++;
 if(formaStartup.ready)return;
 formaStartup.ready=true;formaStartup.error=null;
 try{window.chrome?.webview?.postMessage('forma-ready')}catch{}
}
function loop(){
 let rendered=false;
 try{
 const now=renderClock(),t=position(),fps=previewTargetFPS();if(liveCapture)sampleLive(t);
 if(recording&&recording.rec.state==='recording'){
  if(now-lastRecordTick>=1000/(recording.fps||30)-2){renderScene(recording.canvas,t,false,'realtime');lastRecordTick=now;const c=preview.getContext('2d');c.clearRect(0,0,preview.width,preview.height);c.drawImage(recording.canvas,0,0,preview.width,preview.height);lastTime=t;}
  let elapsed=ctx.currentTime-recording.started;$('exportStatus').textContent='녹화 '+fmt(elapsed)+' / '+fmt(recording.length);if(elapsed>=recording.length)finishRecording();
 }else{
  if(!playing&&!liveCapture&&previewRenderScale!==1){resetPreviewBudget();dirty=true;}
  if(!offlineActive&&(dirty||(now-lastPreviewTick>=1000/fps-2&&((!isStatic()&&(playing||liveCapture||Math.abs(t-lastTime)>.001))||($('showDuration').checked&&(buffer||liveCapture)&&Math.floor(t)!==Math.floor(lastTime)))))){
   const begin=renderClock();renderScene(preview,t,true);lastPreviewTick=now;dirty=false;lastTime=t;rendered=true;
   if($('adaptivePreview').checked&&(playing||liveCapture))updatePreviewBudget(renderClock()-begin,fps);
  }
 }
 if(liveCapture){$('time').textContent=fmt(t)+' / LIVE'}else if(buffer){$('seek').value=t/buffer.duration;$('time').textContent=fmt(t)+' / '+fmt(buffer.duration)}
 timelineDraw(t);refreshCanvasGuide();historyButtons();recoveryTick();
 if(rendered)startupFrameReady();
 }catch(e){
  formaStartup.renderErrorCount++;
  if(!formaStartup.ready)formaStartup.error=String(e?.message||e);
  console.error('Forma render loop:',e);
  try{if(recording)finishRecording();else if(playing)pause()}catch{}
  dirty=false;
  $('status').textContent='렌더링 오류 · '+String(e?.message||e).slice(0,160)+' · 설정 변경 후 재시도';
 }finally{frameId=requestAnimationFrame(loop)}
}
function filename(ext){return 'Forma-'+track.replace(/[\\/:*?"<>|]/g,'_').slice(0,60)+'-composition.'+ext}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),20000)}
function exportPNG(){let canvas=document.createElement('canvas');[canvas.width,canvas.height]=dimensions(Number($('quality').value));$('exportStatus').textContent='PNG 렌더링…';try{renderScene(canvas,position());canvas.toBlob(blob=>{if(!blob){$('exportStatus').textContent='PNG 변환 실패';return}download(blob,filename('png'));$('exportStatus').textContent=canvas.width+' × '+canvas.height+' PNG 저장 요청 완료';},'image/png')}catch(e){$('exportStatus').textContent='출력 실패: '+e.message}}
async function exportVideo(){if(!buffer||recording||loading||liveCapture||livePending||helperBusy)return;let selected=Number($('quality').value);if(selected>3840){$('exportStatus').textContent='영상은 3840px 이하로 선택해주세요.';return}if($('transparent').checked){$('exportStatus').textContent='영상의 투명 배경은 지원하지 않습니다.';return}try{
 await audioContext().resume();let from=position();if(from>=buffer.duration-.1)from=0;let requested=Number($('duration').value);if(!requested)from=0;let length=Math.min(requested||buffer.duration,buffer.duration-from);pause();
 const fps=Number($('videoFPS').value)||30;const canvas=document.createElement('canvas');[canvas.width,canvas.height]=dimensions(selected);renderScene(canvas,from,false,'realtime');lastRecordTick=-Infinity;let stream=canvas.captureStream(fps),dest=ctx.createMediaStreamDestination();for(let a of dest.stream.getAudioTracks())stream.addTrack(a);
 let mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));if(!mime)throw Error('이 브라우저는 WebM 녹화를 지원하지 않습니다.');
 let rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:selected>=3840?18000000:8000000,audioBitsPerSecond:192000}),chunks=[];
 recording={rec,canvas,dest,stream,length,started:ctx.currentTime,from,name:filename('webm'),codec:$('videoCodec').value,encoder:$('videoEncoder').value,fps};
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{let active=recording;if(!active)return;active.stream.getTracks().forEach(t=>t.stop());try{active.dest.disconnect()}catch{}recording=null;dirty=true;$('cancel').hidden=true;updateButtons();if(chunks.length){saveVideoRecording(new Blob(chunks,{type:mime}),active);}else $('exportStatus').textContent='녹화 데이터 없음';};
 rec.onerror=()=>{finishRecording();$('exportStatus').textContent='녹화 오류';};
 rec.start(500);startSource(from,dest);recording.started=ctx.currentTime;$('cancel').hidden=false;updateButtons();$('exportStatus').textContent='녹화 시작 · 창을 활성 상태로 유지하세요.';
 }catch(e){if(recording){recording.stream.getTracks().forEach(t=>t.stop());recording=null}pause();updateButtons();$('cancel').hidden=true;$('exportStatus').textContent='영상 출력 실패: '+e.message}}
function finishRecording(){if(!recording||recording.rec.state==='inactive')return;pause();recording.rec.stop();$('exportStatus').textContent='영상 마무리 중…'}
$('materialQuality').onchange=()=>{if(!recording&&!helperBusy)dirty=true;};$('previewQuality').onchange=()=>{if(!recording&&!helperBusy){resetPreviewBudget();resize()}};$('adaptivePreview').onchange=$('previewFPS').onchange=()=>{resetPreviewBudget();dirty=true};$('renderQuality').onchange=()=>{$('renderQualityInfo').textContent='Next export · '+$('renderQuality').value};
const thumbs=[];
let thumbnailGeneration=0, thumbnailRendering=false;
function repaintThumbs(){
 const generation=++thumbnailGeneration;let index=0;
 // Give the editor a chance to paint before rendering the library.
 const batch=()=>{
  if(generation!==thumbnailGeneration)return;
  if(!formaStartup.ready&&!formaStartup.error||playing||recording||offlineActive){requestAnimationFrame(batch);return;}
  const start=renderClock();
  do {
   const [id,can]=thumbs[index++];
   thumbnailRendering=true;
   try{render(can,position(),id,true)}catch(e){console.warn('Thumbnail unavailable:',id,e.message)}
   finally{thumbnailRendering=false}
  } while(index<thumbs.length&&renderClock()-start<8);
  if(index<thumbs.length)requestAnimationFrame(batch);
 };
 if(thumbs.length)requestAnimationFrame(batch);
}
function showGroup(group){libraryGroup=group;filterLooks();$('lookHelp').textContent=group==='motion'?'재생에 따라 움직이는 실시간 그래픽':'곡 전체를 한 장으로 표현하는 포스터 · 앨범 커버';$('motion').hidden=group!=='motion';$('art').hidden=group!=='art';$('motionTab').classList.toggle('active',group==='motion');$('artTab').classList.toggle('active',group==='art')}
$('motionTab').onclick=()=>showGroup('motion');$('artTab').onclick=()=>showGroup('art');
for(let [id,name,symbol,group] of modes){let b=document.createElement('button');b.className='mode'+(id===mode?' active':'');b.dataset.mode=id;b.id='look-'+id;let can=document.createElement('canvas');can.width=160;can.height=88;let label=document.createElement('span');label.className='mode-label';label.textContent=name;b.title=name;b.append(can,label);thumbs.push([id,can]);b.onclick=()=>{if(recording)return;selectLook(id)};$(group).append(b)}
const colorIds=['bgColor','color0','color1','color2','color3'];
function updatePalette(){const p=getPalette();$('paletteName').textContent=p.name;document.querySelectorAll('.swatch').forEach((x,j)=>x.classList.toggle('active',palette===j));colorIds.forEach((id,i)=>$(id).value=i===0?p.bg:p.colors[i-1]);prefsSet('palette',palette);dirty=true;repaintThumbs()}
palettes.forEach((p,i)=>{let b=document.createElement('button');b.className='swatch'+(i===palette?' active':'');b.title=p.name;b.setAttribute('aria-label',p.name);let sw=document.createElement('i');sw.style.background='linear-gradient(135deg,'+p.bg+' 0% 35%,'+p.colors.join(',')+')';b.append(sw);b.onclick=()=>{if(recording)return;palette=i;updatePalette()};$('palettes').append(b)});
$('customToggle').onclick=()=>{$('customPanel').hidden=!$('customPanel').hidden};
$('resetPalette').onclick=()=>{if(recording)return;palette=0;updatePalette()};
for(let id of colorIds)$(id).oninput=()=>{if(recording)return;customPalette={name:'Custom',bg:$('bgColor').value,colors:colorIds.slice(1).map(x=>$(x).value)};palette=-1;prefsSet('custom',customPalette);updatePalette()};
const themes=['sky','lavender','mint','peach','sand','night','graphite'];
let theme=prefsGet('theme','sky');if(!themes.includes(theme))theme='sky';
function setTheme(t){theme=t;document.documentElement.dataset.theme=t;$('theme').value=t;prefsSet('theme',t)}
$('theme').onchange=()=>setTheme($('theme').value);setTheme(theme);updatePalette();
$('drop').onclick=()=>{if(!loading&&!recording&&!liveCapture&&!livePending&&!helperBusy)$('file').click()};$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('drop').click()}};
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('drag')};$('drop').ondragleave=()=>$('drop').classList.remove('drag');$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('drag');loadFile(e.dataTransfer.files[0])};$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
$('demo').onclick=demo;$('play').onclick=play;$('stop').onclick=()=>{pause();baseOffset=0;dirty=true};$('seek').oninput=()=>{if(!buffer)return;let was=playing,t=Number($('seek').value)*buffer.duration;pause();baseOffset=t;if(was&&t<buffer.duration)startSource(t,gain);dirty=true};$('volume').oninput=()=>{if(gain)gain.gain.value=Number($('volume').value)};$('ratio').onchange=resize;
for(let id of ['intensity','density','caption','labels','transparent','showSubtitle','showBpm','showKey','showDuration'])$(id).oninput=()=>{if(id==='intensity'||id==='density')$(id+'Val').textContent=Number($(id).value).toFixed(1);dirty=true};
$('png').onclick=exportPNG;$('video').onclick=exportVideo;$('cancel').onclick=finishRecording;window.addEventListener('keydown',e=>{if(!helperBusy&&e.code==='Space'&&e.target===document.body){e.preventDefault();play()}});
initMusic();updateSourceUI();initComposition();initServices();initOffline();initStudioUI();initRecovery();initDiagnostics();
if(formaSafeMode){
 $('previewQuality').value='960';$('previewFPS').value='30';
 $('gpu').checked=false;$('gpu').disabled=true;
 $('fxBackend').value='canvas';$('fxBackend').disabled=true;fxPreference='canvas';
 $('status').textContent='Studio renderer · Canvas 2D';
}
resize();updateButtons();requestAnimationFrame(loop);
