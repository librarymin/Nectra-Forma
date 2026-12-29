'use strict';
// Original, time-addressable WebGL2 materials. Straight alpha for Canvas compositing.
const shaderLooks=['liquid','sculpture','nebula','silk','glass','dust','pearl','chrysalis','tidal','kinetic','mineral','inkdiffuse','cellular','dyeplume'];
let shaderGPU=null,shaderFailure='',shaderBackend='대기';
const shaderVertex=`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
const shaderFragment=`#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 uSize;
uniform float uTime,uBass,uMid,uHigh,uEnergy,uFlow,uStroke,uTexture,uSeed;
uniform vec3 uC0,uC1,uC2,uC3;
uniform int uMode;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uSeed*.013)*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=rot(.52)*p*2.05+17.;a*=.5;}return s;}
vec3 palette(float a){a=clamp(a,0.,.9999)*3.;return a<1.?mix(uC0,uC1,a):a<2.?mix(uC1,uC2,a-1.):mix(uC2,uC3,a-2.);}
float sdf(vec3 p){p.xz=rot(uTime*.28*uFlow+.3)*p.xz;p.yz=rot(.55)*p.yz;float a=atan(p.z,p.x);float r=length(p.xz)-(.55+.055*sin(5.*a+uTime*.7)+uBass*.12);float tube=.16+.045*cos(3.*a-uTime*.4)+uMid*.04;return length(vec2(r,p.y+.075*sin(3.*a+uTime*.5)))-tube;}
// Studio material lighting: broad softboxes, pearlescent scattering and contact shadow.
float smoothMin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float torus(vec3 p,float r,float tube){return length(vec2(length(p.xz)-r,p.y))-tube;}
float studioShape(vec3 p,int m){
 float t=uTime*uFlow;
 p.xy=rot(.18*sin(t*.33)+.18)*p.xy;
 p.yz=rot(.82+.22*sin(t*.22))*p.yz;
 p.xz=rot(t*.19+uSeed*.003)*p.xz;
 float a=atan(p.z,p.x), r=length(p.xz);
 if(m==7){float R=.57+.035*sin(3.*a+t*.4);float tube=.19+.012*cos(a*36.+p.y*17.);p.y+=.10*sin(a*3.+t*.45);return length(vec2(r-R,p.y))-tube-.035*uBass;}
 if(m==10){float R=.54+.09*cos(3.*a+t*.48);p.y+=.18*sin(3.*a+t*.45);float tube=.18+.025*sin(3.*a-t*.32)+uBass*.035;return length(vec2(r-R,p.y))-tube;}
 if(m==12){float r0=length(p);vec3 n=p/max(r0,.001);float v=.075*sin(n.x*5.+n.z*3.+t*.65)+.065*cos(n.y*5.-n.x*3.-t*.34)+.035*sin(n.z*9.+t*.32);return r0-(.60+v+uBass*.07);}
 if(m==13){float r0=length(p*vec3(1.,.90,1.));float lat=atan(p.y,r);float ribs=.026*cos(28.*a+lat*4.+sin(lat*5.));float shell=.52+.08*cos(lat*2.3)+.052*cos(a*3.+t*.45);return r0-shell-ribs*(.4+.6*cos(lat))-.035*uBass;}
 // Three orbiting ceramic forms with softly rounded individual silhouettes.
 float d=10.;
 for(int i=0;i<3;i++){float k=float(i),ph=t*.35+k*2.094;vec3 q=p-vec3(.45*cos(ph),.10*sin(ph*2.),.45*sin(ph));q.xy=rot(ph)*q.xy;float rr=length(q*vec3(.88,1.27,1.05))-(.31+.035*sin(ph*2.)+.035*uBass);d=min(d,rr);}
 return d;
}
vec3 studioColor(vec3 q,vec3 n,vec3 rd,int m){
 float t=uTime*uFlow, facing=max(dot(n,-rd),0.),edge=pow(1.-facing,2.1);
 vec3 L=normalize(vec3(-.7,.85,1.1)),R=normalize(vec3(.75,-.35,.65));
 float diffuse=.5+.5*dot(n,L),bounce=max(dot(n,R),0.);
 vec3 reflet=reflect(rd,n);float box1=pow(max(0.,dot(reflet,normalize(vec3(-.55,.75,.8)))),18.);
 float box2=pow(max(0.,dot(reflet,normalize(vec3(.88,.25,.32)))),32.);
 float tint=.5+.5*sin(q.x*3.5+q.y*4.1+q.z*3.3+t*.25+uMid*.8);
 vec3 base=mix(palette(.15+.75*tint),vec3(.96,.98,1.),.28);
 vec3 shade=base*(.48+.48*diffuse)+vec3(.12,.14,.17)*bounce;
 if(m==10){ // Stylised transmitted studio environment, not physical ray-traced glass.
  float spectral=.5+.5*sin((q.x+q.y)*9.+q.z*8.+t*.35);
  vec3 inside=mix(palette(spectral),vec3(.97,.99,1.),.38);
  shade=mix(inside,uC0,edge*.81);shade=mix(shade,vec3(.98,.99,1.),.2*diffuse+box1*.72+box2*.54);
 }else{
  float sheen=(m==12?.85:.54);
  shade=mix(shade,vec3(.98,.99,1.),clamp(box1*sheen+box2*.44+edge*.15,0.,1.));
 }
 return clamp(shade,0.,1.);
}
// Transparent studio image: only the object and its contact shadow are composited.
vec4 studioObject(vec2 p,int m){
 vec3 ro=vec3(0.,0.,3.2),rd=normalize(vec3(p*.86,-2.5));float d=0.,hit=0.;
 for(int j=0;j<84;j++){vec3 q=ro+rd*d;float h=studioShape(q,m);if(h<.0012){hit=1.;break;}d+=max(.001,h*.64);if(d>4.8)break;}
 if(hit>.5){vec3 q=ro+rd*d;vec2 e=vec2(.0017,0.);vec3 n=normalize(vec3(studioShape(q+e.xyy,m)-studioShape(q-e.xyy,m),studioShape(q+e.yxy,m)-studioShape(q-e.yxy,m),studioShape(q+e.yyx,m)-studioShape(q-e.yyx,m)));
  vec3 c=studioColor(q,n,rd,m);
  return vec4(c,1.);
 }
 float shade=exp(-dot((p-vec2(.05,-.69))*vec2(1.72,6.8),(p-vec2(.05,-.69))*vec2(1.72,6.8)))*.13;
 shade*=1.-smoothstep(.72,1.04,length(p));return vec4(mix(uC0,vec3(.42,.48,.59),.65),shade);
}
vec4 studioThreads(vec2 p,int m){
 float t=uTime*uFlow;
 vec3 acc=vec3(0.);float A=0.;
 if(m==9){ // Layered silk ribbons viewed obliquely; cross-sections shade as curved fabric.
  vec2 q=rot(.28+.12*sin(t*.24))*p;
  for(int j=0;j<5;j++){
   float k=float(j),x=q.x, y=q.y;
   float spine=.29*sin(x*2.7+t*.48+k*.47)+.11*cos(x*5.1-t*.34+k*.64)+(k-2.)*.13;
   float ww=(.105+.085*cos(x*2.0+k*.3)+.036*uBass)*(.55+.45*cos(clamp(x,-1.2,1.2)*1.2));
   float v=(y-spine)/max(.04,ww);float aa=max(2.4/min(uSize.x,uSize.y)/ww,.012);
   float mask=(1.-smoothstep(1.-aa,1.+aa,abs(v)))*(1.-smoothstep(.58,1.18,abs(x)));
   float fold=.5+.5*cos(v*3.0+x*5.+t*.45+k*.67);float edge=pow(abs(clamp(v,-1.,1.)),9.);
   float bright=pow(fold,5.),fine=.5+.5*cos(v*95.+x*29.+fold*5.);
   vec3 c=mix(palette(.10+k*.18),vec3(.98,.99,1.),.28+.53*bright);
   c*=.79+.21*fold; c=mix(c,uC0,edge*.23);c=mix(c,vec3(1.),fine*.045*uTexture);
   float a=mask*.86;acc=c*a+acc*(1.-a);A=a+A*(1.-a);
  }
 }else{
  vec2 q=rot(.15*sin(t*.26)+.18)*p;
  float x=q.x,y=q.y,r=length(q);
  if(m==6){ // Fine marbling within an organic flowing silhouette.
   float a=atan(y,x),radius=.69+.06*sin(a*3.+t*.45)+.035*cos(a*5.-t*.42)+.035*uBass;
   float mask=1.-smoothstep(radius-.008,radius+.008,r);
   vec2 z=q*2.0;float f=fbm(z+vec2(t*.10,-t*.07)),g=fbm(z+vec2(f*2.6,-f*2.2)+vec2(-t*.12,t*.09));
   float v=fbm(z+vec2(f,g)*3.2),u=v*12.+g*3.5;float stripe=1.-smoothstep(.025,.12,abs(fract(u)-.5));
   vec3 c=mix(palette(.1+.8*v),vec3(.98,.99,1.),.3+.38*g);c=mix(c,uC0,stripe*.36);c=mix(c,vec3(1.),pow(.5+.5*sin(u*2.2),8.)*.28);
   acc=c*mask;A=mask;
  }else if(m==14){ // A curved thread surface, shaded by varying line thickness and depth.
   float wave=.24*sin(x*3.2+t*.47)+.14*sin(x*5.5-t*.36);
   float width=.40*(.55+.45*cos(x*1.45))+.055*uBass;
   float v=(y-wave)/width;
   float field=(v+.12*sin(v*5.+x*5.-t*.44))*38.;
   float fw=max(.015,fwidth(field));float line=1.-smoothstep(.13-fw*.36,.13+fw*.45,abs(fract(field)-.5));
   float mask=(1.-smoothstep(.84,1.06,abs(v)))*(1.-smoothstep(.64,1.19,abs(x)));
   float light=.5+.5*sin(v*3.4+x*3.5+t*.32);
   A=mask*line*(.57+.38*light);acc=mix(palette(.27+.25*sin(v*2.+x+t*.15)),vec3(.98,.99,1.),light*.18)*A;
  }else{
   // Particle sheets with independent depth, time and scale; not a static grid.
   for(int j=0;j<4;j++){
    float k=float(j);vec2 z=rot(k*.53+.14*t)*q;
    float rad=length(z);float a=atan(z.y,z.x);a+=1.8*rad+.38*sin(rad*6.-t*.45+k);
    vec2 warp=vec2(cos(a),sin(a))*rad;warp.y*=1.3; if(m==11){warp=vec2(z.x,z.y-.35*sin(z.x*3.9+t*.48+k*.35));warp.y*=1.5;}
    warp+=vec2(.12*sin(warp.y*7.+t*.4+k),.08*cos(warp.x*7.-t*.35+k));
    float density=m==8?42.:52.;vec2 grid=warp*(density+k*9.+uTexture*5.);vec2 id=floor(grid),local=fract(grid)-.5;float rnd=hash(id+k*174.);local-=vec2(hash(id+4.),hash(id+7.))*.50-.25;
    float strand=m==8?pow(.5+.5*cos(a*3.+rad*9.-t*.62+k*.35),1.6):pow(.5+.5*cos(warp.y*13.+z.x*3.+t*.65+k*.55),2.0);
    float sz=.16+.19*rnd+.09*uHigh;float dotp=1.-smoothstep(sz*.48,sz+.13,length(local*vec2(1.,1.3)));
    float mask=(1.-smoothstep(.67,1.04,r))*pow(strand,.85);float alpha=dotp*mask*step(.24,rnd)*(.76+.07*k+.12*uEnergy);
    vec3 c=mix(palette(fract(rnd*.21+strand*.20+k*.085)),vec3(.97,.99,1.),.015+.025*k);
    acc=c*alpha+acc*(1.-alpha);A=alpha+A*(1.-alpha);
   }
  }
 }
 return vec4(acc/max(A,.00001),A);
}

// Organic Art Engine: seeded advected pigment, multiscale mineral veining,
// soft cellular boundaries and a volumetric-dye-style plume. Time-addressable.
vec2 organicVelocity(vec2 p,float t){
 return vec2(sin(p.y*2.8+t*.27)+.45*cos(p.x*4.1-p.y*2.3-t*.19),
             -sin(p.x*2.8-t*.23)+.45*sin(p.y*4.1+p.x*2.3+t*.17));
}
vec2 organicBacktrace(vec2 p,float t,float strength){
 // Fixed-step midpoint backtrace of an analytic, time-varying flow field.
 float endTime=1.8+.7*sin(t*.17)+.45*uBass,dt=endTime/8.;
 for(int j=0;j<8;j++){float tt=t-float(j)*dt;vec2 v=organicVelocity(p,tt)*strength;p-=dt*organicVelocity(p-.5*dt*v,tt-.5*dt)*strength;}
 return p;
}
float organicGrain(vec2 p){return hash(floor(gl_FragCoord.xy)+vec2(17.,29.))-.5;}
vec4 organicArt(vec2 p,int mode){
 float t=uTime*uFlow,seed=uSeed*.004,grain=organicGrain(p);
 vec2 q=rot(.19+.11*sin(t*.22))*p;
 float aa=2./min(uSize.x,uSize.y);
 if(mode==16){
  // Pigment bands deposited into a slow moving analytic flow. Fine seams
  // alternate with wider mineral bands; the elliptical perimeter stays soft.
  vec2 v=organicBacktrace(q*1.55,t+seed,.35+.12*uBass);
  float f=fbm(v*2.0+vec2(seed,-seed)),g=fbm(v*2.0+vec2(f*3.8,-f*3.2)+19.);
  float z=v.x*.34+v.y*.19+f*.60+g*.75;
  float bands=z*6.8+uMid*.26;
  float stripe=.5+.5*sin(bands*6.28318);
  float seam=1.-smoothstep(.023,.105,abs(fract(bands)-.5));
  float filament=1.-smoothstep(.018,.072,abs(fract(bands*2.8+f*.52)-.5));
  vec3 c=mix(uC0,uC1,smoothstep(.05,.82,stripe));
  c=mix(c,uC2,smoothstep(.45,.87,g)*.65);c=mix(c,uC3,smoothstep(.40,.78,f)*.50);
  c=mix(c,vec3(.97,.98,.98),pow(stripe,5.)*.44);
  c=mix(c,uC0,seam*.64);c=mix(c,vec3(1.),filament*.29);c+=grain*.035;
  float r=length(q*vec2(.91,1.12));float radius=.80+.06*sin(atan(q.y,q.x)*3.+t*.21)+.04*uBass;
  float mask=1.-smoothstep(radius-.018,radius+.018,r);return vec4(clamp(c,0.,1.),mask);
 }
 if(mode==17){
  // Ink diffuses out of uneven pigment deposits under an analytic advection field.
  vec2 v=organicBacktrace(q*1.6,t+seed,.30+.08*uBass);
  float f=fbm(v*2.3+seed),g=fbm(v*3.5+vec2(f*1.5,-f*2.2)+13.);
  float r=length(q*vec2(.90,1.15));float a=atan(q.y,q.x);
  float perimeter=.63+.09*sin(a*3.+t*.34)+.055*cos(a*5.-t*.18)+uBass*.10;
  float d=perimeter-r+(f-.5)*.37;
  float bloom=smoothstep(-.10,.16,d);float dry=pow(clamp(g,0.,1.),.8);
  float ridge=exp(-abs(d)*26.);float fine=pow(fbm(v*8.5+g*3.),2.);
  vec3 c=mix(uC1,uC0,smoothstep(.24,.75,g));
  c=mix(c,uC2,smoothstep(.39,.76,f)*.66);c=mix(c,uC3,smoothstep(.42,.83,g)*.30);
  c=mix(c,uC0,ridge*.66);c=mix(c,vec3(.95,.96,.97),fine*.28);c+=grain*.045;
  float alpha=bloom*(.27+.65*dry)+ridge*.18;return vec4(clamp(c,0.,1.),clamp(alpha*(1.-smoothstep(.82,1.08,r)),0.,1.));
 }
 if(mode==18){
  // Soft Voronoi microstructure influenced by audio and warped by slow flow.
  vec2 v=organicBacktrace(q*1.0,t+seed,.18+.08*uBass);
  vec2 grid=v*(7.7+uTexture*1.2);vec2 cell=floor(grid),local=fract(grid);
  float d1=9.,d2=9.,pick=0.;vec2 nearest=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 i=vec2(float(x),float(y)),id=cell+i;float h=hash(id),h2=hash(id+37.);
    vec2 pt=i+.5+.34*vec2(sin(h*6.283+t*.27),cos(h2*6.283-t*.22));vec2 dd=pt-local;float dist=dot(dd,dd);
    if(dist<d1){d2=d1;d1=dist;pick=h;nearest=dd;}else d2=min(d2,dist);
  }
  float edge=1.-smoothstep(.045,.12,d2-d1);float core=exp(-d1*8.);
  float texture=fbm(v*13.+seed);vec3 c=mix(uC0,uC1,.22+.72*pick);c=mix(c,uC2,pow(pick,2.)*.68);
  c=mix(c,vec3(.98,.98,.99),core*.62);c=mix(c,uC0,edge*.72);c+=grain*.04;
  float rr=length(q*vec2(1.03,.93));float mask=1.-smoothstep(.73,.98,rr+.05*sin(atan(q.y,q.x)*5.+t*.3));return vec4(clamp(c,0.,1.),mask*(.34+.38*texture+.25*edge));
 }
 // A layered, ascending dye plume; turbulence increases with the low band.
 vec2 v=organicBacktrace(q*1.5+vec2(0.,t*.11),t+seed,.27+.13*uBass);
 float f=fbm(v*2.9+seed),g=fbm(v*3.9+vec2(f*3.2,-f*1.6)+seed);
 float x=q.x-.28*sin(q.y*3.1+t*.32)-.16*cos(q.y*5.6-t*.15);
 float width=.18+.22*exp(-q.y*q.y*3.)+.075*uBass;
 float mask=exp(-pow(abs(x)/max(.03,width),2.0))*(1.-smoothstep(.69,1.0,abs(q.y)));
 float tendril=pow(.5+.5*sin((v.x+f*.41)*27.+g*5.),3.);
 float fine=fbm(v*11.+g*2.),cloud=smoothstep(.26,.74,f*.65+g*.35);
 vec3 c=mix(uC0,uC1,smoothstep(.12,.76,cloud));c=mix(c,uC2,smoothstep(.36,.80,g)*.78);c=mix(c,uC3,smoothstep(.48,.83,f)*.38);
 c=mix(c,uC0,tendril*.38);c=mix(c,vec3(.98,.99,1.),fine*.16);
 float alpha=mask*(.24+.72*cloud+.14*tendril);return vec4(clamp(c+grain*.025,0.,1.),clamp(alpha,0.,1.));
}

void main(){
 vec2 p=(gl_FragCoord.xy-.5*uSize)/min(uSize.x,uSize.y)*2.;float t=uTime*uFlow,energy=uEnergy;vec3 col=uC0;float alpha=0.;
 if(uMode>=16){frag=organicArt(p,uMode);return;}
 if(uMode>=6){frag=(uMode==7||uMode==10||uMode==12||uMode==13||uMode==15)?studioObject(p,uMode):studioThreads(p,uMode);return;}
 if(uMode==0){
  vec2 q=p*1.9;float a=fbm(q+vec2(t*.15,-t*.1));float b=fbm(q+vec2(a*3.,-a*2.)+vec2(-t*.13,t*.19));float n=fbm(q+vec2(a,b)*(2.8+uBass*2.));
  float v=n*(7.+uTexture*4.)+a*2.+uMid*1.2;float contour=1.-smoothstep(.045*uStroke,.16*uStroke,abs(fract(v)-.5));
  float mask=1.-smoothstep(.64,1.02,length(p*vec2(.85,1.)));col=mix(palette(b),palette(n*.9+.08),.55);col=mix(col,uC0,contour*.43);
  alpha=mask*(.38+.59*n+.21*contour);
 }else if(uMode==1){
  vec3 ro=vec3(0.,0.,3.4),rd=normalize(vec3(p*.77,-2.2));float d=0.,hit=0.;
  for(int i=0;i<76;i++){vec3 pos=ro+rd*d;float h=sdf(pos);if(h<.0018){hit=1.;break;}d+=max(h*.75,.001);if(d>6.)break;}
  if(hit>.5){vec3 q=ro+rd*d;vec2 e=vec2(.002,0.);vec3 n=normalize(vec3(sdf(q+e.xyy)-sdf(q-e.xyy),sdf(q+e.yxy)-sdf(q-e.yxy),sdf(q+e.yyx)-sdf(q-e.yyx)));
   vec3 L=normalize(vec3(-.6,.8,1.));float diff=max(dot(n,L),0.);float spec=pow(max(dot(reflect(-L,n),-rd),0.),28.);
   float h=.5+.43*sin(atan(q.y,q.x)+t*.3);col=palette(h);float ribs=.5+.5*sin(atan(q.z,q.x)*(22.+uTexture*14.)+q.y*35.);col=mix(col,uC0,ribs*.13*uStroke);col=mix(col,vec3(1.),diff*.38+spec*.6);col*=.68+.32*diff;alpha=1.;
  }
 }else if(uMode==2){
  float r=length(p),a=atan(p.y,p.x);float swirl=a+2.4*log(r+.15)-t*.16;
  float clouds=fbm(vec2(cos(swirl),sin(swirl))*(2.2+r*4.)+vec2(r*4.-t*.17,uSeed*.001));float arms=pow(.5+.5*cos(swirl*3.+clouds*5.),2.);
  float mist=arms*clouds*(1.-smoothstep(.25,1.02,r));col=palette(fract(clouds+.23+uMid*.25));alpha=mist*(.95+energy*.55);
  vec2 q=rot(t*.06)*p*vec2(50.,50.);vec2 cell=floor(q);vec2 local=fract(q)-.5;float rnd=hash(cell);float star=exp(-dot(local,local)*(35.+rnd*75.)/max(.4,uStroke));
  star*=step(.91-uHigh*.045,rnd)*(1.-smoothstep(.45,1.04,r));col=mix(col,mix(uC0,uC3,rnd),clamp(star*2.,0.,1.));alpha=max(alpha,star*(.7+uHigh*.3));
 }else if(uMode==3){
  // Layered, illuminated silk surface with a time-dependent fold field.
  vec2 q=rot(.24*sin(t*.3))*p;float x=q.x,y=q.y;
  float curve=.23*sin(x*2.7+t*.54)+.14*sin(x*5.0-t*.34+uSeed*.001);
  float width=.19+.16*exp(-x*x*1.7)+uBass*.10;
  float band=(y-curve)/width;float envelope=(1.-smoothstep(.83,1.04,abs(band)))*(1.-smoothstep(.66,1.27,abs(x)));
  float folds=sin(x*5.7+t*.4+band*4.1)+.38*sin(x*11.-band*9.+t*.8);
  float fine=.5+.5*cos(band*(22.+uTexture*15.)+folds*2.5);
  float spec=pow(max(0.,cos(folds*1.5+band*.8)),9.);
  float depth=.5+.5*sin(band*2.1-x*.7+folds*.5);
  col=palette(clamp(.15+depth*.72+uMid*.12,0.,1.));col=mix(col,uC0,(1.-fine)*.24*uStroke);col=mix(col,vec3(1.),spec*.50);col*=.77+.23*depth;
  alpha=envelope*(.66+.29*depth+.12*energy);
 }else if(uMode==4){
  // Refractive-style sculptural sphere with a carved, flowing surface.
  vec2 q=rot(.2*sin(t*.4))*p;float r=length(q),rad=.65+.07*uBass;float z=sqrt(max(0.,rad*rad-r*r));
  float mask=1.-smoothstep(rad-.006,rad+.006,r);vec3 n=normalize(vec3(q,z+.001));float a=atan(q.y,q.x);
  float ripple=sin(10.*a+z*13.+t*.55)+.4*sin(19.*a-z*15.-t*.4);
  float hue=.5+.45*sin(z*8.+ripple*.8+t*.4+uMid);vec3 material=palette(hue);
  float rim=pow(1.-max(0.,n.z),2.4);float gloss=pow(max(0.,dot(n,normalize(vec3(-.45,.6,.75)))),25.);
  float facet=.5+.5*cos(ripple*3.+z*8.);col=mix(material,uC0,rim*.62);col=mix(col,vec3(1.),gloss*.86+facet*.18);alpha=mask*(.52+.40*rim+.16*gloss);
 }else{
  // Deterministic warped lattice of particle-like points (no history buffer).
  vec2 q=rot(.14*t)*p;float r=length(q);q+=.14*vec2(sin(q.y*8.+t*.65),cos(q.x*8.-t*.6));
  q*=vec2(55.+uTexture*8.,55.+uTexture*8.);vec2 cell=floor(q),local=fract(q)-.5;float rnd=hash(cell),ang=rnd*6.283+t*.5;local-=.19*vec2(cos(ang),sin(ang));
  float size=.085+.08*rnd+.045*uBass;float dotf=1.-smoothstep(size*.6,size*1.25,length(local));float mask=1.-smoothstep(.61,1.04,r);
  float stream=.5+.5*sin(atan(p.y,p.x)*5.+r*18.-t*.8);alpha=dotf*mask*step(.25+stream*.35,rnd)*(.45+.55*uEnergy);col=palette(fract(rnd*.7+stream*.45+uMid*.1));
 }
 frag=vec4(clamp(col,0.,1.),clamp(alpha,0.,1.));
}`;
function makeShaderGPU(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false});if(!gl)throw Error('WebGL2 unavailable');
 const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,shaderVertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,shaderFragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.bindVertexArray(gl.createVertexArray());
 const u={};for(let k of ['Size','Time','Bass','Mid','High','Energy','Flow','Stroke','Texture','Seed','Mode','C0','C1','C2','C3'])u[k]=gl.getUniformLocation(program,'u'+k);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();shaderGPU=null;shaderFailure='WebGL context lost'});canvas.addEventListener('webglcontextrestored',()=>{shaderFailure='';shaderGPU=null;dirty=true});
 return {canvas,gl,program,u};
}
function shaderAudio(f,I){const band=(a,b)=>clamp(f.bands.slice(a,b).reduce((s,x)=>s+x,0)/(b-a)*I*1.7,0,1);return [band(0,12),band(12,32),band(32,48),clamp(f.rms*I*5,0,1)]}
function studioEnvelope(t,f,I){
 if(liveCapture||!sourceAnalysis())return shaderAudio(f,I);
 const a=sourceAnalysis(),step=a.step;if(!(step>0))return shaderAudio(f,I);
 const at=x=>{let k=Math.floor(x/step),u=clamp(x/step-k),v=shaderAudio(frame(Math.max(0,(k+.001)*step)),I),w=shaderAudio(frame(Math.max(0,(k+1.001)*step)),I);return v.map((n,i)=>lerp(n,w[i],u))};
 let cur=at(t),prev=at(Math.max(0,t-.055)),older=at(Math.max(0,t-.12));
 return cur.map((v,i)=>v*.56+prev[i]*.30+older[i]*.14);
}
function shaderRGB(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function shaderDraw(c,active,w,h,t,f,col,I,D,params){
 if(!shaderLooks.includes(active))return false;
 const audio=params.engine==='classic'?shaderAudio(f,I):studioEnvelope(t,f,I);
 if(!formaSafeMode&&!thumbnailRendering&&!shaderFailure)try{
  if(!shaderGPU)shaderGPU=makeShaderGPU();const {canvas,gl,program,u}=shaderGPU;
  const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0],gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1]);const [sw,sh]=typeof shaderRasterSize==='function'?shaderRasterSize(w,h,limit,Math.max(w,h)<=200):[Math.min(w,limit),Math.min(h,limit)];
  if(canvas.width!==sw)canvas.width=sw;if(canvas.height!==sh)canvas.height=sh;gl.viewport(0,0,sw,sh);gl.useProgram(program);gl.uniform2f(u.Size,sw,sh);const idx=shaderLooks.indexOf(active);gl.uniform1i(u.Mode,params.engine==='classic'&&idx<6?idx:idx+6);for(let [k,v] of Object.entries({Time:t,Bass:audio[0],Mid:audio[1],High:audio[2],Energy:audio[3],Flow:params.flow,Stroke:params.stroke,Texture:params.texture,Seed:params.seed%10000}))gl.uniform1f(u[k],v);
  for(let i=0;i<4;i++)gl.uniform3fv(u['C'+i],shaderRGB(col[i]));gl.drawArrays(gl.TRIANGLES,0,3);if(gl.isContextLost())throw Error('WebGL context lost');c.drawImage(canvas,0,0,w,h);shaderBackend='WebGL2 · GLSL';return true;
 }catch(e){shaderFailure=e.message;shaderGPU=null}
 shaderBackend='Canvas 2D 대체 그래픽';shaderFallback(c,active,w,h,t,audio,col,D,params);return true;
}
function shaderFallback(c,active,w,h,t,audio,col,D,p){
 const S=Math.min(w,h),cx=w/2,cy=h/2,T=Math.PI*2,q=t*p.flow,rand=random(p.seed),[bass,mid,high,en]=audio;
 if(organicFallback(c,active,w,h,t,col,D,p,audio))return;
 c.save();c.lineWidth=Math.max(.5,S*.002*p.stroke);
 if(active==='liquid'){for(let j=0;j<Math.round(46*D);j++){let k=j/(46*D);c.beginPath();for(let i=0;i<=130;i++){let a=i/130*T,r=S*(.12+.27*k+.045*Math.sin(a*4+q*.7+k*6)+bass*.035*Math.cos(a*7-q));let x=cx+Math.cos(a)*r*1.12,y=cy+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=col[j%4];c.globalAlpha=.22+k*.48;c.stroke()}}
 else if(active==='sculpture'){for(let j=0;j<76;j++){let a=j/76*T+q*.16,r=S*(.24+bass*.035),x=cx+r*Math.cos(a),y=cy+r*.67*Math.sin(a);c.beginPath();c.ellipse(x,y,S*.079,S*.039,a+q*.25,0,T);c.strokeStyle=col[j%4];c.globalAlpha=.65;c.stroke()}}
 else if(['glass','pearl','chrysalis','kinetic'].includes(active)){let r=S*(.31+bass*.035),g=c.createRadialGradient(cx-r*.3,cy-r*.32,r*.05,cx,cy,r);g.addColorStop(0,'#ffffff');g.addColorStop(.4,col[1]);g.addColorStop(.77,col[2]);g.addColorStop(1,col[0]);c.globalAlpha=.85;c.fillStyle=g;c.beginPath();if(active==='pearl'||active==='chrysalis'){for(let i=0;i<=200;i++){let a=i/200*T,rr=r*(1+.10*Math.cos(a*3+q*.5)+(active==='chrysalis'?.035*Math.cos(a*28):.03*Math.sin(5*a-q)));i?c.lineTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a)):c.moveTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a))}c.closePath()}else if(active==='kinetic'){for(let j=0;j<3;j++){let a=j*T/3+q*.35,x=cx+r*.58*Math.cos(a),y=cy+r*.58*Math.sin(a);c.moveTo(x+r*.59,y);c.arc(x,y,r*.59,0,T)}}else c.arc(cx,cy,r,0,T);c.fill();for(let j=0;j<(active==='pearl'?8:active==='chrysalis'?38:active==='kinetic'?12:22);j++){c.beginPath();c.ellipse(cx,cy,r*(.25+j*.03),r*(.12+j*.024),q*.2+j*.07,0,T);c.globalAlpha=.24;c.strokeStyle=col[j%4];c.stroke()}}
 else if(active==='silk'||active==='tidal'){for(let j=0;j<Math.round((active==='tidal'?82:42)*D);j++){let k=j/(42*D);c.beginPath();for(let i=0;i<160;i++){let x=(i/159-.5)*S*1.22,y=S*(.12*Math.sin(x/S*7+q*.5)+(.17+bass*.08)*(k-.5)*Math.cos(x/S*4+q*.18));i?c.lineTo(cx+x,cy+y):c.moveTo(cx+x,cy+y)}c.strokeStyle=col[j%4];c.globalAlpha=.35+k*.4;c.stroke()}}
 else if(active==='dust'){for(let j=0;j<Math.round(1700*D);j++){let a=rand()*T,r=Math.sqrt(rand())*.42,k=rand(),x=cx+S*r*Math.cos(a+q*.3)+S*.04*Math.sin(a*5+q),y=cy+S*r*Math.sin(a+q*.3)*.65;c.beginPath();c.arc(x,y,Math.max(.45,S*(.0008+k*.002+bass*.0008)),0,T);c.fillStyle=col[j%4];c.globalAlpha=.1+k*.7;c.fill()}}
 else {for(let j=0;j<Math.round(950*D);j++){let r=Math.sqrt(rand())*.47,a=rand()*T+Math.log(r+.1)*2.4+q*.1,k=rand(),x=cx+S*r*Math.cos(a),y=cy+S*r*Math.sin(a);c.beginPath();c.arc(x,y,Math.max(.5,S*(.001+k*.0025+high*.001)),0,T);c.fillStyle=col[j%4];c.globalAlpha=.12+k*.65;c.fill()}}
 c.restore();
}
