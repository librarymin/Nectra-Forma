'use strict';
// Deterministic time-addressed motion envelopes. No playback-state integrator for files.
const motionProfiles=['legacy','drift','elastic','ripple','cinematic'];
const motionDefaults=()=>({motionStyle:'drift',motionDepth:.75,motionInertia:.55});
const motionLegacy=()=>({motionStyle:'legacy',motionDepth:.75,motionInertia:.55});
function motionValid(p){return motionProfiles.includes(p.motionStyle)&&validNumber(p.motionDepth,0,1.5)&&validNumber(p.motionInertia,0,1)}
function motionClamp(x,a=0,b=1){return Math.max(a,Math.min(b,x))}
function motionLerp(a,b,q){return a+(b-a)*q}
function motionFeatures(f,I){
 const b=f.bands,mean=(l,r)=>motionClamp(b.slice(l,r).reduce((s,x)=>s+x,0)/(r-l)*I*1.7);
 return [mean(0,12),mean(12,32),mean(32,48),motionClamp(f.rms*I*5),motionClamp((f.hit||0)*I)];
}
// sampledAt(t) returns frequency/energy/onset features at an arbitrary time.
// Fast attack / slow release via a bounded historical max; a second low-pass
// envelope controls broad changes, not a BPM-clock approximation.
function motionSample(sampledAt,t,p){
 const now=sampledAt(t),fast=[],slow=[],peak=[];
 const inertia=motionClamp(p.motionInertia??.55),release=.09+.38*inertia,span=.18+.80*inertia;
 const samples=Array.from({length:17},(_,i)=>{let age=i*span/16;return {age,v:sampledAt(t-age)}});
 for(let j=0;j<5;j++){
  let f=0,s=0,pk=0,fw=0,sw=0;
  for(const {age,v} of samples){const w=Math.exp(-age/(.025+.07*inertia)),w2=Math.exp(-age/(span*.38));f+=v[j]*w;s+=v[j]*w2;fw+=w;sw+=w2;pk=Math.max(pk,v[j]*Math.exp(-age/release))}
  fast.push(f/fw);slow.push(s/sw);peak.push(pk)
 }
 const d=motionClamp(p.motionDepth??.75,0,1.5),type=p.motionStyle||'drift',dt=t*(p.flow||1);
 if(type==='legacy')return {audio:now.slice(0,4),motion:[0,0,0,0]};
 const bass=fast[0],body=slow[1],detail=fast[2],energy=slow[3],accent=motionClamp((peak[4]-slow[4]*.45)*1.5),punch=motionClamp(peak[0]-.45*slow[0]),swing=Math.sin(dt*.9);
 let m;
 switch(type){
 case 'elastic':m=[.78*punch+.35*accent,.48*body*swing+.30*accent,.75*punch-.22*body,.82*accent+.16*detail];break;
 case 'ripple':m=[.35*bass+.22*accent,.50*body*swing+.34*detail,.62*detail*Math.sin(dt*2.1)+.28*accent,.64*detail+.35*accent];break;
 case 'cinematic':m=[.58*energy,.75*(body+.25*energy)*Math.sin(dt*.45),.53*(body-.4*bass),.74*energy+.20*accent];break;
 default:m=[.45*energy+.20*punch,.50*body*swing,.38*(body-.5*bass),.42*detail+.24*accent];break;
 }
 return {audio:[motionLerp(fast[0],peak[0],.24),slow[1],fast[2],slow[3]],motion:m.map(x=>motionClamp(x*d,-1.3,1.3))};
}
function materialMotion(t,f,I,p){
 if((p.motionStyle||'drift')==='legacy')return {audio:studioEnvelope(t,f,I),motion:[0,0,0,0]};
 const a=sourceAnalysis(),live=liveCapture&&activeSource==='master';
 const sample=x=>{
  if(x<0)return [0,0,0,0,0];
  if(live){
   const hist=liveCapture.history;if(!hist.length)return motionFeatures(f,I);
   if(x<hist[0].time)return [0,0,0,0,0];
   let lo=0,hi=hist.length-1;
   while(lo<hi){const m=(lo+hi+1)>>1;if(hist[m].time<=x)lo=m;else hi=m-1}
   const u=hist[lo],v=hist[Math.min(lo+1,hist.length-1)],q=u===v?0:motionClamp((x-u.time)/Math.max(.0001,v.time-u.time));
   const a=motionFeatures(reactiveFrame(u,u.time,activeReaction),I),b=motionFeatures(reactiveFrame(v,v.time,activeReaction),I);
   return a.map((n,j)=>motionLerp(n,b[j],q))
  }
  if(a&&a.step>0){
   if(x>=a.frames.length*a.step)return [0,0,0,0,0];
   const k=Math.floor(x/a.step),q=motionClamp(x/a.step-k),v=motionFeatures(frame(k*a.step+.000001),I),w=motionFeatures(frame(Math.min(a.frames.length-1,k+1)*a.step+.000001),I);return v.map((n,j)=>motionLerp(n,w[j],q))
  }
  return motionFeatures(frame(x),I)
 };
 return motionSample(sample,t,p);
}
function refreshMotion(){
 const l=layers[selectedLayer],show=materialLooks.includes(l.look);
 $('motionControls').hidden=!show;
 $('motionStyle').value=l.motionStyle;
 $('motionDepth').value=l.motionDepth;$('motionDepthVal').textContent=Math.round(l.motionDepth*100)+'%';
 $('motionInertia').value=l.motionInertia;$('motionInertiaVal').textContent=Math.round(l.motionInertia*100)+'%';
}
function initMotion(){
 for(const id of ['motionStyle','motionDepth','motionInertia'])$(id).oninput=()=>{
  if(recording||helperBusy)return;const l=layers[selectedLayer],value=id==='motionStyle'?$(id).value:Number($(id).value);
  if(id==='motionStyle'?!motionProfiles.includes(value):!Number.isFinite(value)||value<0||value>(id==='motionDepth'?1.5:1))return;
  l[id]=value;refreshMotion();customLayout();
 };
 $('motionReset').onclick=()=>{if(recording||helperBusy)return;Object.assign(layers[selectedLayer],motionDefaults());refreshMotion();customLayout()};
}
