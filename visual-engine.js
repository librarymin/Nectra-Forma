'use strict';
// Forma second-generation generator registry. Each generator receives a deterministic
// frame context; no retained simulation state or external asset dependencies.
const visualGenerators=new Map();
function registerVisual(id,group,draw){if(visualGenerators.has(id))throw Error('Duplicate visual '+id);visualGenerators.set(id,{group,draw})}
function visualGroup(id){if(materialLooks.includes(id))return 'Material 3D';return visualGenerators.get(id)?.group||({mineral:'Organic',inkdiffuse:'Organic',cellular:'Organic',dyeplume:'Organic',glass:'Sculpture',pearl:'Sculpture',chrysalis:'Sculpture',kinetic:'Sculpture',sculpture:'Sculpture',silk:'Organic',liquid:'Organic',dust:'Particle',nebula:'Particle',particles:'Particle',spark:'Particle',comet:'Particle',pianoroll:'Notation',falling:'Notation',noteorbit:'Notation',pitchtrail:'Notation',scoremap:'Notation',chordatlas:'Notation',notematrix:'Notation',velocityprint:'Notation',ribbon:'Linear',tidal:'Linear',wave:'Linear',ink:'Linear',topoline:'Linear',water:'Linear',thread:'Linear',groove:'Linear',ridgewalk:'Linear',seism:'Linear',strata:'Linear',helix:'Linear',aurora:'Linear',petri:'Organic',bloom:'Organic',lens:'Organic',silhouette:'Organic'}[id]||'Geometry')}
function visualFrame(c,w,h,t,f,col,I,D,p){
 const S=Math.min(w,h),q=t*p.flow,seed=p.seed;
 const band=x=>{let k=clamp(x)*47,j=Math.floor(k);return clamp(lerp(f.bands[j],f.bands[Math.min(47,j+1)],k-j)*I)};
 const rng=random(seed);return {c,w,h,S,q,seed,rng,band,col,I,D,p,en:clamp(f.rms*I*5),bass:Math.max(0,band(.03)),mid:band(.45),treble:band(.87)};
}
function drawVisual(c,id,w,h,t,f,col,I,D,p){const g=visualGenerators.get(id);if(!g)return false;c.save();try{g.draw(visualFrame(c,w,h,t,f,col,I,D,p));}finally{c.restore()}return true}
function rgba(hex,a){return 'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+clamp(a)+')'}
function mixInk(a,b,q){return '#'+[1,3,5].map(i=>Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),clamp(q))).toString(16).padStart(2,'0')).join('')}
function inkGradient(c,x0,y0,x1,y1,colors){const g=c.createLinearGradient(x0,y0,x1,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function pathInk(c,n,fn,paint,width,alpha,close=false,fill=false){c.beginPath();for(let j=0;j<=n;j++){let [x,y]=fn(j/n);j?c.lineTo(x,y):c.moveTo(x,y)}if(close)c.closePath();c.globalAlpha=alpha;fill?(c.fillStyle=paint,c.fill()):(c.strokeStyle=paint,c.lineWidth=width,c.stroke());c.globalAlpha=1}
// Long, filament-thin wind trajectories. Two intertwined families form a light calligraphic sculpture.
registerVisual('aeolian','Linear',({c,w,h,S,q,seed,band,col,D,p,en,bass})=>{
 c.translate(w*.5,h*.48);c.rotate(-.19+.07*Math.sin(q*.29));let color=inkGradient(c,-S*.43,-S*.29,S*.43,S*.29,[col[0],mixInk(col[1],col[0],.35),col[2],mixInk(col[3],col[0],.25),col[0]]);
 const N=Math.round(100*D),T=Math.PI*2;
 for(let k=0;k<N;k++){let z=k/(N-1),a=(z-.5)*2;
  pathInk(c,160,u=>{let x=(u-.5)*S*.88,env=Math.pow(Math.sin(Math.PI*u),.68),phase=T*(u*.91+z*.22)-q*.25+seed*.002;
   let y=S*(.16*Math.sin(phase)+.095*Math.sin(phase*1.83+z*1.2)+a*.225*env*(.58+.42*Math.cos(phase*.7))+.034*bass*Math.sin(phase*2.3));return[x+.045*S*Math.sin(phase*1.9)*a,y];},color,Math.max(.45,S*(.00065+.001*Math.sin(z*Math.PI))*p.stroke),.32+.60*Math.sin(z*Math.PI));
 }
 // small sparse secondary trajectories emphasize negative space
 for(let k=0;k<9;k++){let a=k/8;pathInk(c,100,u=>[(u-.5)*S*.82,S*(.255+.03*a+.045*Math.sin(u*T+q*.18+a*2))],col[0],Math.max(.45,S*.00065),.14)}
});
// Pigment-like translucent washes. Nested soft edges with fine pigment contours.
registerVisual('lacuna','Organic',({c,w,h,S,q,seed,rng,band,col,D,p,bass,mid})=>{
 c.translate(w*.48,h*.47);c.rotate(-.32+.10*Math.sin(q*.18));
 for(let k=0;k<4;k++){
  let a=k*1.95+q*.12,xx=Math.cos(a)*S*.105,yy=Math.sin(a)*S*.14,r=S*(.19+.043*k+.045*bass);
  let paint=c.createRadialGradient(xx-r*.22,yy-r*.25,r*.05,xx,yy,r*1.22);
  paint.addColorStop(0,rgba(col[(k+1)%4],.32));paint.addColorStop(.49,rgba(col[k],.37));paint.addColorStop(.82,rgba(col[k],.15));paint.addColorStop(1,rgba(col[k],.01));
  const pos=(u,scale=1)=>{let th=u*Math.PI*2,rr=r*scale*(1+.17*Math.sin(th*3+seed*.006+k+q*.24)+.10*Math.cos(th*5-k-q*.17)+.035*Math.sin(th*11+q*.3));return [xx+rr*Math.cos(th)*1.12,yy+rr*Math.sin(th)*.82]};
  pathInk(c,200,u=>pos(u),paint,1,.9,true,true);
  for(let j=0;j<Math.round(20*D);j++){let z=.68+j*.016;pathInk(c,180,u=>pos(u+0.003*j,z),col[k],Math.max(.4,S*.0005*p.stroke),.06+.10*Math.sin(j*.14),true)}
 }
 for(let j=0;j<Math.round(1300*D);j++){let a=rng()*Math.PI*2,r=Math.sqrt(rng())*S*.35,sz=(.00065+rng()*.0011)*S;c.fillStyle=rgba(col[j%4],.04+.10*rng());c.fillRect(Math.cos(a)*r,Math.sin(a)*r*.78,sz,sz)}
});
// Smooth sheet of individually projected 3D filaments, with a perspective twist.
registerVisual('foldlight','Sculpture',({c,w,h,S,q,seed,col,D,p,en,bass})=>{
 c.translate(w*.5,h*.47);const N=Math.round(90*D),M=135,T=Math.PI*2;
 const project=(u,v)=>{let x=(u-.5)*1.03,th=u*T*.77+q*.27+seed*.001,rad=.22*(.62+.38*Math.sin(u*Math.PI)),y=Math.sin(th)*v*rad+.115*Math.sin(th*1.14),z=Math.cos(th)*v*rad+.1*Math.cos(th*1.3);let angle=-.20+.11*Math.sin(q*.2),xx=x*Math.cos(angle)-y*Math.sin(angle),yy=x*Math.sin(angle)+y*Math.cos(angle),pers=1/(1.05+z*.72);return[S*xx*pers,S*(yy+.045*bass*Math.sin(th*2))*pers,z]};
 for(let j=0;j<N;j++){let v=j/(N-1)*2-1;let color=mixInk(col[0],col[1],.25+.68*Math.sin(j/N*Math.PI));let g=inkGradient(c,-S*.45,-S*.2,S*.45,S*.2,[rgba(color,.25),color,col[2],col[3],rgba(color,.35)]);pathInk(c,M,u=>project(u,v),g,Math.max(.5,S*.0013*p.stroke),.45+.47*Math.sin(j/N*Math.PI))}
 for(let k=0;k<9;k++){let u=k/8;pathInk(c,70,v=>project(u,v*2-1),col[0],Math.max(.5,S*.0009),.20)}
});
// Seeded point cloud, a folded annulus with a real depth projection and sparse satellites.
registerVisual('murmur','Particle',({c,w,h,S,q,rng,col,D,p,band,bass,treble})=>{
 let N=Math.round(5500*D),points=[],T=Math.PI*2;
 for(let j=0;j<N;j++){let a=rng()*T,b=rng()*T,k=rng(),r=.20+.10*Math.cos(b),th=a+q*.13,R=r+.045*Math.sin(a*3+q*.24)+.045*bass;let x=R*Math.cos(th),z=R*Math.sin(th),y=.10*Math.sin(b)+.09*Math.sin(th*2+q*.32);let yy=y*.78-z*.62,zz=y*.62+z*.78,ps=1/(1.05+zz*.95);points.push([w*.5+S*x*ps,h*.46+S*yy*ps,zz,(.0007+.0017*k+.001*treble)*S*ps,k])}
 points.sort((a,b)=>b[2]-a[2]);for(let [x,y,z,r,k] of points){let v=clamp((z+.4)/.8),color=mixInk(col[0],col[2],v*.8);c.fillStyle=rgba(color,.24+.65*k);c.beginPath();c.arc(x,y,Math.max(.35,r),0,T);c.fill()}
 for(let j=0;j<120;j++){let a=rng()*T,r=(.34+rng()*.11)*S;c.fillStyle=rgba(col[0],.1+.3*rng());c.fillRect(w*.5+Math.cos(a)*r,h*.46+Math.sin(a)*r*.74,S*.0013,S*.0013)}
});
// Architectural cut-paper contours, negative space, and music-responsive nested shapes.
registerVisual('paperfold','Geometry',({c,w,h,S,q,col,D,p,band,bass})=>{
 c.translate(w*.5,h*.47);c.rotate(-.16+.08*Math.sin(q*.22));let T=Math.PI*2,N=Math.round(29*D);
 for(let k=0;k<N;k++){let z=k/(N-1),scale=.38-.27*z,rx=S*scale,ry=S*scale*.73,shift=S*.035*Math.sin(z*3+q*.2);
  let g=inkGradient(c,-rx,-ry,rx,ry,[rgba(col[0],.80),rgba(col[1],.65),rgba(col[2],.85),rgba(col[3],.60)]);
  pathInk(c,150,u=>{let a=u*T,rad=1+.17*Math.cos(3*a+z*2+q*.26)+.06*bass*Math.sin(5*a);return [shift+rx*rad*Math.cos(a),ry*rad*Math.sin(a)+S*.06*z]},g,Math.max(.6,S*(.0014+.0023*Math.sin(z*Math.PI))*p.stroke),.77,true);
 }
 for(let i=0;i<18;i++){let x=(i/17-.5)*S*.72;c.strokeStyle=rgba(col[0],.35);c.lineWidth=Math.max(.5,S*.0008);c.beginPath();c.moveTo(x,S*.35);c.lineTo(x,S*(.35+(.008+band(i/17)*.03)));c.stroke()}
});
// Fine musical marks, using actual full-track analysis across time rather than repeated bars.
registerVisual('printscore','Notation',({c,w,h,S,col,D,p,seed,rng})=>{
 const cols=Math.round(44*D),rows=12,x0=w*.13,y0=h*.18,ww=w*.74,hh=h*.61,dx=ww/cols,dy=hh/rows;
 for(let j=0;j<rows;j++){for(let i=0;i<cols;i++){let f=fullFrame(i,cols),v=clamp(Math.sqrt(Math.max(0,f.bands[Math.min(47,j*4)]))*1.75),x=x0+(i+.5)*dx,y=y0+(j+.5)*dy,k=(i+2*j)%4;if(v<.045&&rng()<.35)continue;
  c.strokeStyle=rgba(mixInk(col[k],col[0],.6),.58+.40*v);c.lineWidth=Math.max(.8,S*.00175*p.stroke);c.beginPath();if((j+i)%5===0){c.arc(x,y,Math.min(dx,dy)*(.16+.27*v),0,Math.PI*2);c.stroke()}else{let a=(rng()-.5)*.8+f.hit*.6,rr=Math.min(dx,dy)*(.23+.29*v);c.moveTo(x-rr*Math.cos(a),y-rr*Math.sin(a));c.lineTo(x+rr*Math.cos(a),y+rr*Math.sin(a));c.stroke()}
 }}
 c.strokeStyle=rgba(col[0],.27);c.lineWidth=Math.max(.5,S*.0008);c.strokeRect(x0-dx*.12,y0-dy*.2,ww+dx*.24,hh+dy*.4);
});
