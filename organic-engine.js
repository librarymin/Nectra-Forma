'use strict';
// Deterministic flow trajectories using midpoint integration. Positions are
// reconstructed from seed and time so seek, preview and export agree.
function flowVelocity(x,y,t,seed){
 return [Math.sin(y*3.5+t*.24+seed)*.55+.28*Math.cos(x*5-y*2-t*.16),
         -Math.sin(x*3.4-t*.21+seed)*.55+.26*Math.sin(y*5+x*2+t*.19)];
}
function flowMove(x,y,t,dt,seed){let [a,b]=flowVelocity(x,y,t,seed);let [u,v]=flowVelocity(x+a*dt*.5,y+b*dt*.5,t+dt*.5,seed);return[x+u*dt,y+v*dt]}
registerVisual('streamweave','Linear',({c,w,h,S,q,seed,col,D,p,en,bass,band,rng})=>{
 c.translate(w*.5,h*.48);c.rotate(-.28+.10*Math.sin(q*.2));const N=Math.round(135*D),steps=88;
 let paint=inkGradient(c,-S*.44,-S*.35,S*.44,S*.35,[col[0],mixInk(col[1],col[0],.25),col[2],col[3],col[0]]);
 for(let i=0;i<N;i++){let k=i/(N-1),x=-.49+.10*Math.sin(k*Math.PI),y=(k-.5)*.60,phase=q*.47+seed*.002;
  c.beginPath();for(let j=0;j<=steps;j++){
   let u=j/steps,xx=x+u*.96,yy=y*(.55+.45*Math.sin(u*Math.PI))+.095*Math.sin(u*7.0+phase+k*3)+.08*Math.cos(u*12.-phase+k*2);
   let [vx,vy]=flowMove(xx,yy,phase,.16+.16*bass,seed*.001);
   let tx=vx*S,ty=vy*S;j?c.lineTo(tx,ty):c.moveTo(tx,ty);
  }
  c.strokeStyle=paint;c.lineWidth=Math.max(.48,S*(.00065+.00115*Math.sin(k*Math.PI))*p.stroke);c.globalAlpha=.34+.60*Math.sin(k*Math.PI);c.stroke();
 }
 c.globalAlpha=1;
});
registerVisual('fluxbirds','Particle',({c,w,h,S,q,seed,rng,col,D,p,bass,treble,band})=>{
 c.translate(w*.5,h*.47);c.rotate(.10);let buckets=Array.from({length:8},()=>[]),N=Math.min(24000,Math.round(12000*D)),T=Math.PI*2;
 for(let i=0;i<N;i++){
  let a=rng()*T,z=rng(),r=Math.sqrt(rng())*.36,phase=q*.48+seed*.003;
  let x=Math.cos(a)*r,y=Math.sin(a)*r*.83,dt=(.38+.28*z+.26*bass)/6;
  for(let j=0;j<6;j++)[x,y]=flowMove(x,y,phase+j*dt,dt,seed*.001);
  let mask=Math.max(0,1-Math.pow(Math.hypot(x,y)/.62,6));if(mask<.03)continue;
  let k=Math.min(7,Math.floor(z*8));buckets[k].push([x*S,y*S,S*(.0013+.0019*z+.0008*treble),mask]);
 }
 for(let k=0;k<8;k++){c.fillStyle=mixInk(col[0],col[(k%3)+1],k/9);c.globalAlpha=.46+k*.068;for(let [x,y,r,mask] of buckets[k]){if(mask<.3&&k<4)continue;c.beginPath();c.arc(x,y,Math.max(.4,r*(.32+.68*mask)),0,T);c.fill()}}
 c.globalAlpha=1;
});
// Canvas compatibility art, not numerical parity with the shader.
function organicFallback(c,id,w,h,t,col,D,p,audio){
 if(!['mineral','inkdiffuse','cellular','dyeplume'].includes(id))return false;
 let S=Math.min(w,h),q=t*p.flow,rng=random(p.seed),[bass,mid,high,en]=audio,T=Math.PI*2;
 c.save();c.translate(w*.5,h*.48);c.rotate(-.12+.10*Math.sin(q*.23));
 if(id==='mineral'){
  c.save();c.beginPath();c.ellipse(0,0,S*.40,S*.35,0,0,T);c.clip();
  for(let i=0;i<Math.round(105*D);i++){let k=i/(105*D),color=mixInk(col[i%4],col[0],.2);pathInk(c,100,u=>{let x=S*(u-.5)*.95,y=S*((k-.5)*.82+.10*Math.sin(u*8+k*4+q*.5)+.065*Math.cos(u*15-k*6+q*.3)+.025*bass*Math.sin(u*24));return[x,y]},color,Math.max(.8,S*.0085*p.stroke),.7)}
  c.restore();
 }else if(id==='cellular'){
  let n=Math.round(100*D);for(let j=0;j<n;j++){let a=j*2.39996+q*.07,r=Math.sqrt(j/n)*S*.39,x=Math.cos(a)*r,y=Math.sin(a)*r,rad=S*(.019+.024*rng()+.012*bass);let g=c.createRadialGradient(x-rad*.25,y-rad*.24,0,x,y,rad);g.addColorStop(0,rgba(col[1],.22));g.addColorStop(.7,rgba(col[j%4],.58));g.addColorStop(1,rgba(col[0],.17));c.beginPath();c.arc(x,y,rad,0,T);c.fillStyle=g;c.fill();c.strokeStyle=rgba(col[0],.34);c.lineWidth=Math.max(.45,S*.0008);c.stroke()}
 }else{
  for(let j=0;j<Math.round(28*D);j++){let k=j/28,rad=S*(.075+.04*rng()+.04*bass),a=j*2.39996+q*.1,x=id==='dyeplume'?S*.12*Math.sin(k*10+q*.33):Math.cos(a)*S*.23*Math.sqrt(k),y=id==='dyeplume'?S*(k-.5)*.77:Math.sin(a)*S*.23*Math.sqrt(k);
   let g=c.createRadialGradient(x-rad*.2,y-rad*.15,rad*.04,x,y,rad*1.5);g.addColorStop(0,rgba(col[j%4],.57));g.addColorStop(.6,rgba(col[j%4],.31));g.addColorStop(1,rgba(col[j%4],0));pathInk(c,80,u=>{let aa=u*T,r=rad*1.5*(1+.15*Math.sin(aa*3+j+q*.25)+.08*Math.cos(aa*7-j));return[x+Math.cos(aa)*r,y+Math.sin(aa)*r]},g,1,1,true,true)
  }
 }
 c.restore();return true;
}
