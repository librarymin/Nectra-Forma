'use strict';
// Pure time-addressable procedural graphics. No accumulated simulation state.
// Studio vector materials: layered gradient strokes, optical depth and smooth curves.
// The existing Classic renderer remains available for each of these looks.
const studioVectorLooks=new Set(['orbit','pulse','ripple','tunnel','helix','lens','halo','water','beacon','lissajous']);
function studioVector(c,active,w,h,t,f,col,I,D,p){
 if(!studioVectorLooks.has(active)||p.engine==='classic')return false;
 const S=Math.min(w,h),cx=w/2,cy=h/2,T=Math.PI*2,ph=t*p.flow,en=clamp(f.rms*I*5),seed=p.seed*.007;
 const band=q=>{let x=clamp(q)*47,i=Math.floor(x);return clamp(lerp(f.bands[i],f.bands[Math.min(47,i+1)],x-i)*I)};
 const gradient=(x,y,xx,yy)=>{let g=c.createLinearGradient(x,y,xx,yy);[col[0],col[1],col[2],col[3],col[0]].forEach((v,i)=>g.addColorStop(i/4,v));return g};
 const grad=gradient(cx-S*.4,cy-S*.32,cx+S*.4,cy+S*.32);
 const stroke=(fn,n,width,a,close=false,paint=grad)=>{c.beginPath();for(let i=0;i<=n;i++){let [x,y]=fn(i/n);i?c.lineTo(x,y):c.moveTo(x,y)}if(close)c.closePath();c.lineWidth=Math.max(.55,width*S*p.stroke);c.strokeStyle=paint;c.globalAlpha=a;c.stroke();c.globalAlpha=1};
 const bead=(x,y,r,a)=>{r=Math.max(.55,r*S);let g=c.createRadialGradient(x-r*.38,y-r*.42,r*.03,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.42,col[1]);g.addColorStop(.78,col[2]);g.addColorStop(1,col[0]);c.fillStyle=g;c.globalAlpha=a;c.beginPath();c.arc(x,y,r,0,T);c.fill();c.globalAlpha=1};
 if(active==='orbit'||active==='halo'||active==='beacon'){
  let N=Math.round((active==='orbit'?58:active==='halo'?24:36)*D);
  for(let j=0;j<N;j++){let k=j/Math.max(1,N-1),phase=ph*.24+k*.6+seed;stroke(q=>{let a=q*T, b=band((1+Math.sin(a+phase))/2),rr=.16+.22*k+.031*en*Math.sin(a*3+phase)+.025*b;
   if(active==='halo')rr=.065+.32*k+.025*Math.sin(a*2-ph*.4+k*3)+b*.028;
   if(active==='beacon')rr=.14+.20*k+.047*Math.cos(a*7+phase*2)*(b+.35);
   return[cx+S*Math.cos(a+phase*.17)*rr,cy+S*Math.sin(a+phase*.17)*rr*(active==='orbit'?.86+.14*Math.sin(k*3+ph*.2):1)];
  },220,.0008+.0011*Math.sin(k*Math.PI),.20+.55*Math.sin(k*Math.PI),true)}
  if(active!=='orbit')for(let j=0;j<12;j++){let a=j*T/12+ph*.31;bead(cx+S*.38*Math.cos(a),cy+S*.38*Math.sin(a),.003+band(j/12)*.005,.90)}
 }else if(active==='pulse'){
  let N=Math.round(62*D),dx=w*.79/N;
  for(let i=0;i<N;i++){let q=i/(N-1),v=band(q),x=w*.105+dx*i,h0=S*(.018+.48*v)*(.7+.3*Math.sin(q*Math.PI)),y=cy-h0*.5,ww=dx*.58;
   let g=c.createLinearGradient(x,y,x,y+h0);g.addColorStop(0,col[1]);g.addColorStop(.45,col[2]);g.addColorStop(1,col[0]);c.strokeStyle=g;c.globalAlpha=.90;c.lineWidth=Math.max(1,ww*p.stroke);c.beginPath();c.moveTo(x,y+ww*.5);c.lineTo(x,y+h0-ww*.5);c.stroke();c.globalAlpha=1;
  }
 }else if(active==='ripple'||active==='lens'||active==='tunnel'){
  let N=Math.round((active==='tunnel'?32:44)*D);
  for(let j=0;j<N;j++){let k=j/Math.max(1,N-1),past=active==='ripple'?frame(Math.max(0,t-j*.045)):f,energy=clamp(past.rms*I*5),base=.038+.36*k;
   stroke(q=>{let a=q*T,rr=base+.021*energy*Math.sin(a*3+ph*.35+k*5);if(active==='lens')rr=base*(.80+.19*Math.cos(4*a+ph*.4+k*2))+band(q)*.027;
    if(active==='tunnel')rr=(.035+.38*k*k)*(1+.08*Math.cos(a*6+ph*.3+k*3));let shift=active==='tunnel'?S*.09*Math.sin(k*3+ph*.23):0;return[cx+shift+S*rr*Math.cos(a),cy+S*rr*Math.sin(a)*(active==='lens'?.84:1)]},180,.001+.0019*k,.24+.64*k,true)
  }
 }else if(active==='water'||active==='helix'){
  let N=Math.round(54*D);for(let j=0;j<N;j++){let k=j/Math.max(1,N-1);stroke(q=>{let x=w*.09+w*.82*q,b=band(q),spin=q*T*1.5-ph*.58;let y=active==='water'?cy+S*((k-.5)*.54+(.055+.065*b)*Math.sin(spin+k*3)*Math.sin(q*Math.PI)):cy+S*(.17*Math.sin(spin+k*6.28)+.13*(k-.5)*Math.cos(spin+k*3))*(.8+.18*b);return[x,y]},190,.00075+.0016*Math.sin(k*Math.PI),.19+.66*Math.sin(k*Math.PI))}
 }else{
  // Smoothly interpolated stereo-like spectral phase portrait.
  for(let j=0;j<Math.round(30*D);j++){let k=j/(30*D),phase=ph*.32+k*.18;stroke(q=>{let a=q*T,v=band(q),r=S*(.20+k*.18+.026*v);return[cx+r*Math.sin(a*3.+phase),cy+r*Math.sin(a*2.+phase*1.4)*.82]},340,.001+.0008*k,.22+.52*k,true)}
 }
 return true;
}

const expressiveLooks=new Set(['particles','ribbon','bloom','aurora','prism','ink','petri','radial','groove','topoline']);
const artDefaults=()=>({engine:'expressive',stroke:1,flow:1,texture:1,seed:314,reveal:false,lighting:'classic',...motionDefaults()});
function expressiveRender(c,active,w,h,t,f,col,I,D,params){
 if(studioVector(c,active,w,h,t,f,col,I,D,params))return true;
 if(!expressiveLooks.has(active)||params.engine==='classic')return false;
 const S=Math.min(w,h),cx=w/2,cy=h/2,T=Math.PI*2,seed=params.seed,rs=random(seed),speed=params.flow,stroke=params.stroke,tex=params.texture;
 const amp=v=>clamp(v*I,0,1.5), energy=amp(f.rms*5),phase=t*speed;
 const path=(n,fn,color,width,alpha,fill=false,close=false)=>{c.beginPath();for(let i=0;i<=n;i++){let [x,y]=fn(i/n,i);i?c.lineTo(x,y):c.moveTo(x,y)}if(close)c.closePath();c.globalAlpha=alpha;c.lineWidth=Math.max(.4,S*width*stroke);c.strokeStyle=color;c.fillStyle=color;fill?c.fill():c.stroke();c.globalAlpha=1};
 const dot=(x,y,r,color,a)=>{c.beginPath();c.arc(x,y,Math.max(.4,S*r),0,T);c.fillStyle=color;c.globalAlpha=a;c.fill();c.globalAlpha=1};
 if(active==='particles'){
  for(let i=0;i<Math.round(310*D);i++){let a=rs()*T,r=.035+rs()*.35,z=rs(),band=amp(f.bands[i%48]),len=8+Math.round(tex*7);
   const xy=q=>{let p=phase*(.23+z*.3)-q*.34,theta=a+p+Math.sin(r*21+p*2+a)*.55,rad=r+.025*Math.sin(a*3-p)+band*.055;return[cx+S*rad*Math.cos(theta)*(1+.13*Math.sin(p+a)),cy+S*rad*Math.sin(theta)]};
   path(len,xy,col[i%4],.0008+z*.0018,.12+z*.47);let [x,y]=xy(0);dot(x,y,.0015+z*.002+band*.003,col[i%4],.48+z*.45);
  }
 }else if(active==='ribbon'||active==='aurora'){
  let rows=Math.round((active==='aurora'?43:25)*D);
  for(let j=0;j<rows;j++){let k=j/(rows-1),off=(k-.5)*S*.38,base=rs()*T;path(145,(q,i)=>{let x=w*.08+w*.84*q,b=amp(f.bands[(Math.floor(q*47)+j)%48]),s=Math.sin(q*T*(active==='aurora'?1.25:1.8)+phase*.75+k*2.6),fold=Math.sin(q*T*3-phase*.43+k*4);return[x,cy+off*(.45+.55*Math.sin(q*Math.PI))+S*(.11*s+.029*fold+b*.035*Math.sin(q*T*2+base))]},col[Math.floor(k*4)%4],.0011+tex*.0005,.20+.55*Math.sin(k*Math.PI))}
 }else if(active==='bloom'){
  let petals=9,turn=phase*.08;
  for(let j=0;j<Math.round(38*D);j++){let k=j/(38*D),r=S*(.045+.34*k),a0=turn+k*.72,band=amp(f.bands[j%48]);path(220,q=>{let a=q*T+a0,rr=r*(.67+.29*Math.cos(petals*a+k*3-phase*.28)+.055*Math.sin(a*3+phase)+band*.16);return[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]},col[j%4],.0011+.0007*tex,.29+.44*k,false,true)}
  for(let j=0;j<32;j++){let a=j/32*T;dot(cx+S*.038*Math.cos(a),cy+S*.038*Math.sin(a),.002+energy*.002,col[0],.65)}
 }else if(active==='prism'){
  let angle=phase*.33;for(let j=0;j<Math.round(20*D);j++){let k=j/(20*D),r=.07+k*.28,band=amp(f.bands[j%48]);let pts=Array.from({length:8},(_,i)=>{let x=(i&1?1:-1)*r,y=(i&2?1:-1)*r,z=(i&4?1:-1)*r;let xx=x*Math.cos(angle+k)-z*Math.sin(angle+k),zz=x*Math.sin(angle+k)+z*Math.cos(angle+k),yy=y*Math.cos(.35)-zz*Math.sin(.35),p=1/(1.3+zz);return[cx+S*xx*p*(1+band*.12),cy+S*yy*p]});for(let i=0;i<8;i++)for(let bit of [1,2,4])if(!(i&bit))path(1,q=>q?pts[i|bit]:pts[i],col[j%4],.0012,.12+k*.55)}
 }else if(active==='ink'||active==='topoline'){
  let rows=Math.round((active==='ink'?95:40)*D),n=170;
  for(let j=0;j<rows;j++){let k=j/(rows-1),ph=rs()*T;path(n,(q,i)=>{let fr=fullFrame(i,n+1),v=amp(fr.bands[Math.floor(k*47)]),en=amp(fr.rms*5),x=w*(.08+.84*q),y=h*(.12+.76*k),hill=Math.sin(q*T*2.2+k*4+seed*.003)*Math.sin(k*Math.PI);return[x+S*.012*Math.sin(k*T*3+q*7)*v,y+S*(.042*hill+.058*en*Math.sin(q*9+k*5)-.055*v+tex*.003*Math.sin(i*1.3+ph))]},col[Math.floor(k*4)%4],active==='ink'?.00065:.00115,.30+.36*Math.sin(k*Math.PI))}
 }else if(active==='petri'){
  let count=Math.round(66*D);
  for(let j=0;j<count;j++){let fr=fullFrame(j,count),a=j*2.399963+seed*.004,r=Math.sqrt(j/count)*S*.37,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,rad=S*(.012+.027*amp(fr.rms*7)+rs()*.024),ph=rs()*T;
   for(let k=0;k<4;k++)path(44,q=>{let th=q*T,rr=rad*(.4+k*.19)*(1+.17*Math.sin(th*3+ph)+.09*tex*Math.sin(th*7+ph));return[x+rr*Math.cos(th),y+rr*Math.sin(th)]},col[j%4],.0008,.65-k*.10,false,true);dot(x,y,.0028,col[j%4],.8);
  }
 }else if(active==='radial'||active==='groove'){
  let n=Math.round((active==='groove'?3200:1800)*D),turns=active==='groove'?22:1;
  for(let j=0;j<(active==='groove'?3:14);j++){path(n,q=>{let fr=fullFrame(Math.min(n-1,Math.floor(q*n)),n),a=q*T*turns-Math.PI/2+(active==='groove'?j*.035:0),v=amp(fr.bands[(j*3)%48]),r=S*(active==='groove'?(.025+.345*q+.0015*j+.004*v*Math.sin(q*490)): .075+j*.020+v*.045+.007*tex*Math.sin(a*13+j*.5));return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]},col[j%4],.0008+tex*.00025,.65,false,active==='radial')}
 }
 return true;
}
