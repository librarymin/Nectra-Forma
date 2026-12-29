'use strict';
// Independent high-definition material renderer. No external artwork or textures.
const materialLooks=['aeroglass','porcelainbloom','satinloop','opalveil','mercuryfold'];
const materialLighting=['classic','daylight','pearl','noir'];
let materialGPU=null,materialFailure='';
const materialFragment=`#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 uSize;
uniform float uTime,uBass,uMid,uHigh,uEnergy,uFlow,uStroke,uTexture,uSeed;
uniform vec3 uC0,uC1,uC2,uC3;
uniform vec4 uMotion;
uniform int uMode,uSamples,uLighting;
const float PI=3.14159265359;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 linear(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
vec3 srgb(vec3 c){return pow(max(c,vec3(0.)),vec3(1./2.2));}
float sq(float x){return x*x;}
float fourth(float x){float v=x*x;return v*v;}
float sat(float x){return clamp(x,0.,1.);}
float sm(float a,float b,float k){float h=sat(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1.-h);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,.0001);}
vec3 objectP(vec3 p){
 float t=uTime*uFlow;
 // Time-addressed inverse shape warp. Primary pose changes globally;
 // deformation propagates through the material itself rather than 2D scaling.
 p.y-=.052*uMotion.x;
 p*=1./(1.+.085*uMotion.x);
 p.xz=rot(.18*uMotion.y)*p.xz;
 p.yz=rot(.12*uMotion.z)*p.yz;
 p.xy=rot(uMotion.y*.32*p.z)*p.xy;
 p.x+=.12*uMotion.z*sin(p.y*3.2+t*.7);
 p.z+=.12*uMotion.y*sin(p.x*3.3-t*.4);
 p.y*=1.+.14*uMotion.z;
 p.xy=rot(-.17+.10*sin(t*.27))*p.xy;
 p.xz=rot(.28+.24*sin(t*.22)+uSeed*.00021)*p.xz;
 p.yz=rot(.47+.16*cos(t*.19))*p.yz;
 return p;
}
float shape(vec3 pp){
 vec3 p=objectP(pp);float t=uTime*uFlow, a=atan(p.y,p.x),r=length(p.xy),beat=uBass*.028;
 if(uMode==0){
 // Sculpted thick three-lobed glass annulus.
 float R=.63+.095*cos(a*3.+.5)+.018*sin(a*6.-t*.6)+.060*uMotion.z*cos(a*2.-t*.8);
 float z=(.17+.055*uMotion.x)*sin(3.*a+.4+t*.32+uMotion.y*.35),b=atan(p.z-z,r-R);
 float tube=.185+.047*cos(3.*a-.4)+beat+.018*cos(b*5.+a*3.);
 return (length(vec2(r-R,p.z-z))-tube)*.68;
 }
 if(uMode==1){
 // Fluted porcelain shell; angular ribs fade towards poles.
 vec3 v=p/vec3(.86,1.06,.81);float l=length(v);vec3 n=v/max(l,.0001);
 float th=atan(n.z,n.x);float mask=pow(max(0.,1.-n.y*n.y),.65);
 float radius=.71+.043*cos(3.*PI*n.y+.6)+.052*cos(5.*th+n.y*3.+t*.23)*mask;
 float ribs=.013*cos(29.*th+n.y*6.+.8*sin(n.y*5.)+.45*uMotion.y*sin(n.y*7.))*mask;
 return (l-radius-ribs-beat)*.61;
 }
 if(uMode==2){
 // Continuous twisted satin band (rounded rectangular cross-section).
 float R=.66+.057*cos(a*3.-t*.28),z=(.11+.07*uMotion.z)*sin(a*3.+t*.25+uMotion.y);
 vec2 q=rot(a*2.+(.65+.22*uMotion.x)*sin(a*3.+t*.22+uMotion.y))*vec2(r-R,p.z-z);
 vec2 b=abs(q)-vec2(.225+beat,.048+.018*uMid);
 return (length(max(b,0.))+min(max(b.x,b.y),0.)-.035)*.60;
 }
 if(uMode==3){
 // Translucent asymmetrical opal; smooth shell with a broad curved groove.
 vec3 v=p/vec3(1.05,.94,.81);float l=length(v);vec3 n=v/max(l,.0001);
 float R=.75+.095*sin(n.x*4.+n.z*3.+t*.35)+.064*cos(n.y*5.-n.x*2.)+.028*cos(n.z*8.-t*.38);
 R+=.055*uMotion.z*cos(n.y*4.+n.x*3.-t*.4);
 float seam=.043*exp(-sq((n.y+.25*sin(n.x*5.+n.z*2.))*8.));
 return (l-R+seam-beat)*.68;
 }
 // Three merged liquid-metal droplet lobes.
 float d=9.;
 for(int i=0;i<3;i++){float k=float(i),ph=k*2.094+.35+t*.12;vec3 q=p-vec3((.39+.04*uMotion.x)*cos(ph),(.39+.04*uMotion.x)*sin(ph),(.13+.045*uMotion.z)*sin(ph*2.+uMotion.y));q.xy=rot(-ph+.33)*q.xy;
 float e=ell(q,vec3(.52+beat,.285,.36+.035*sin(ph+t*.2))); d=sm(d,e,.17);}
 return d*.73;
}
vec3 normalAt(vec3 p){const float e=.0012;vec2 k=vec2(1.,-1.);return normalize(k.xyy*shape(p+k.xyy*e)+k.yyx*shape(p+k.yyx*e)+k.yxy*shape(p+k.yxy*e)+k.xxx*shape(p+k.xxx*e));}
vec3 env(vec3 d,float rough){
 // Linear-light analytical area lights: broad luminous cards and dark studio strips.
 d.xz=rot(.20*uMotion.y)*d.xz;
 if(uLighting>0){
  // Independent studio rigs in linear light. Broad key, controlled negative fill,
  // cool/warm bounce and narrow edge cards; no bitmap environment required.
  vec3 low=vec3(.15,.28,.43),high=vec3(.83,.98,1.18),key=vec3(1.13,1.04,.94),rim=vec3(.62,.87,1.18);
  float power=3.5,fill=.72,edge=1.4;
  if(uLighting==2){low=vec3(.24,.18,.30);high=vec3(1.04,.91,1.03);key=vec3(1.14,.93,.91);rim=vec3(.77,.84,1.15);power=3.0;fill=.9;edge=1.2;}
  if(uLighting==3){low=vec3(.017,.023,.046);high=vec3(.31,.42,.68);key=vec3(.81,.94,1.22);rim=vec3(1.15,.62,.81);power=4.5;fill=.27;edge=2.5;}
  float horizon=smoothstep(-.90,.85,d.y);
  vec3 base=mix(low,high,horizon);
  float panel=exp(-fourth((d.x+.50)/(.35+rough*.42))-fourth((d.y-.40)/(.53+rough*.32)))*smoothstep(-.65,.55,d.z);
  float ribbon=exp(-sq((d.x-.63)/(.075+rough*.30))-fourth((d.y-.05)/(.73+rough*.3)))*(.60+.40*d.z);
  float floorBounce=pow(max(0.,-d.y),2.3),top=exp(-sq((d.y-.88)/(.16+rough*.3)));
  float flag=exp(-sq((d.x-.12)/(.21+rough*.16))-fourth((d.y+.02)/(.57+rough*.26)))*smoothstep(-.5,.65,d.z);
  return (base*(1.-flag*.43)+key*power*panel+rim*edge*ribbon+high*.72*top+rim*fill*floorBounce)*(1.+.08*uMotion.w);
 }
 vec3 c=mix(vec3(.045,.075,.13),vec3(.78,.94,1.15),smoothstep(-.75,.9,d.y));
 float a=exp(-fourth((d.x+.50)/(.23+rough*.36))-fourth((d.y-.43)/(.50+rough*.36)))*smoothstep(-.4,.6,d.z);
 float b=exp(-fourth((d.x-.64)/(.12+rough*.34))-fourth((d.y-.10)/(.67+rough*.31)))*(.65+.35*d.z);
 float ceiling=pow(max(d.y,0.),12./(1.+rough*7.));
 float strip=exp(-sq((d.x+.09)/(.055+rough*.25)))*smoothstep(.05,.75,d.z);
 c+=a*vec3(5.0,4.75,4.45)+b*vec3(2.1,2.9,4.2)+ceiling*vec3(1.7,1.7,1.6)+strip*.72;
 return c*(1.+.12*uMotion.w);
}
vec3 tone(vec3 x){return srgb(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.));}
vec3 pigment(vec3 p){float t=uTime*uFlow;float q=.5+.5*sin(p.x*4.+p.y*3.+p.z*4.+.25*t+uMid*.7);
 vec3 cold=mix(linear(uC0),linear(uC1),.46),warm=mix(linear(uC2),linear(uC3),.21);
 return mix(cold,warm,q);
}
float trace(vec3 ro,vec3 rd,float start,float end){float v=start;for(int i=0;i<112;i++){float d=shape(ro+rd*v);float eps=clamp(1.05/min(uSize.x,uSize.y),.00016,.00075);if(d<eps)return v;v+=max(d*(1.-.15*min(1.,length(uMotion.xyz))),eps*.85);if(v>end)break;}return -1.;}
float exitTrace(vec3 ro,vec3 rd){float v=.006;for(int i=0;i<64;i++){float d=-shape(ro+rd*v);if(d<.0008 && v>.009)return v;v+=max(d*(1.-.15*min(1.,length(uMotion.xyz))),.002);if(v>2.3)break;}return min(v,2.3);}
vec3 shade(vec3 p,vec3 rd,vec3 n){
 float face=sat(dot(n,-rd)),tir=pow(1.-face,5.);vec3 refl=reflect(rd,n);
 vec3 tint=pigment(objectP(p));
 if(uLighting>0 && uLighting<3)tint=mix(tint,linear(mix(uC1,uC2,.35)),.28);
 vec3 L=normalize(vec3(-.5,.8,.75)),F=normalize(vec3(.8,-.15,.6));
 float ndl=sat(dot(n,L)),fill=sat(dot(n,F));
 float oc=1.;for(int i=1;i<=3;i++){float h=.045*float(i);oc-=max(0.,h-shape(p+n*h))*1.1;}oc=clamp(oc,.55,1.);
 vec3 color;
 if(uMode==0||uMode==3){
 float eta=uMode==0?1.46:1.39;vec3 inside=refract(rd,n,1./eta);
 float thickness=exitTrace(p+inside*.005,inside);vec3 q=p+inside*(thickness+.004);vec3 n2=normalAt(q);
 vec3 trans=refract(inside,-n2,eta);if(length(trans)<.1)trans=reflect(inside,-n2);
 vec3 E=env(trans,uMode==0?.075:.22);
 // Beer-Lambert absorption and thin-film tinted edge reflections, no image backdrop refraction.
 vec3 absorption=exp(-(vec3(1.)-clamp(tint,0.,1.))*thickness*(uMode==0?2.6:1.95));
 float fr=.042+.958*tir;float ir=.5+.5*cos(12.*face+p.x*4.+p.y*3.+uHigh+.65*uMotion.w);
 vec3 film=mix(vec3(.62,.93,1.24),vec3(1.24,.68,1.06),ir);
 if(uLighting>0)film=mix(film,vec3(1.),.55);
 color=mix(E*absorption+vec3(.018,.025,.04),env(refl,.035)*film,fr);
 if(uMode==3){float swirl=.5+.5*sin(p.x*10.+p.z*8.+sin(p.y*9.)*1.7);vec3 pearl=mix(vec3(.55,.68,.83),tint,.55+.24*swirl);color=mix(color,pearl*(.34+ndl*.95)+env(refl,.16)*.17,.55+.17*(1.-face));}
 }else if(uMode==4){
 vec3 metal=mix(vec3(.65,.80,1.0),tint,.46);
 color=env(refl,.13)*metal*(.82+.18*face)+vec3(.02,.024,.03);
 }else{
 float rough=uMode==1?.30:.20;vec3 base=mix(vec3(.86,.91,1.0),tint,uMode==1?.48:.92);
 float fiber=sin(objectP(p).z*320.+objectP(p).x*60.);
 float weave=uMode==2?(.94+.06*fiber*uTexture):1.;
 float fr=.035+.28*tir;
 color=base*(.12+ndl*.94+fill*.28)*oc*weave+env(refl,rough)*fr;
 if(uMode==2)color+=vec3(.36,.44,.58)*sq(1.-face)*.55;
 }
 if(uLighting>0){
  // Subtle wrap light on opaque materials, preserve deep reflective edges.
  if(uMode==1||uMode==2)color+=mix(vec3(.11,.14,.19),tint,.4)*(.35+.65*fill)*(uLighting==3?.45:1.);
  if(uMode==0||uMode==3)color+=tint*.085*(1.-tir);
 }
 return tone(color*(.90+.15*uEnergy)*(uLighting==3?.88:1.));
}
vec4 sampleAt(vec2 pixel){
 vec2 uv=(pixel-uSize*.5)/min(uSize.x,uSize.y)*2.22;
 vec3 ro=vec3(uv.x,uv.y+.015,3.),rd=vec3(0.,0.,-1.);
 // Cheap bounding sphere skip. Transparent outside, so it layers over custom backgrounds.
 if(dot(uv,uv)>1.32+.35*min(1.,length(uMotion.xyz)))return vec4(0.);
 float v=trace(ro,rd,1.65,4.4);
 if(v<0.)return vec4(0.);
 vec3 p=ro+rd*v,n=normalAt(p);return vec4(shade(p,rd,n),1.);
}
vec4 coverage(vec2 offset){
 vec4 v=sampleAt(gl_FragCoord.xy+offset);
 return vec4(linear(v.rgb)*v.a,v.a);
}
void main(){
 vec4 s=vec4(0.);
 if(uSamples==1)s=coverage(vec2(0.));
 else if(uSamples==4){
 s=coverage(vec2(-.32,-.18))+coverage(vec2(.18,-.32))+coverage(vec2(-.18,.32))+coverage(vec2(.32,.18));s*=.25;
 }else{
 s=coverage(vec2(-.375,-.125))+coverage(vec2(.125,-.375))
  +coverage(vec2(.375,.125))+coverage(vec2(-.125,.375))
  +coverage(vec2(-.125,-.125))+coverage(vec2(.375,-.375))
  +coverage(vec2(.125,.125))+coverage(vec2(-.375,.375));s*=.125;
 }
 // Linear-light premultiplied accumulation, straight-alpha sRGB output.
 vec3 rgb=s.a>0.?srgb(s.rgb/s.a):vec3(0.);
 float dither=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 frag=vec4(clamp(rgb+dither*s.a,0.,1.),s.a);
}`;
function makeMaterialGPU(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!gl)throw Error('WebGL2 unavailable');
 const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,shaderVertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,materialFragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.bindVertexArray(gl.createVertexArray());
 const u={};for(let k of ['Size','Time','Bass','Mid','High','Energy','Flow','Stroke','Texture','Seed','Mode','Samples','Lighting','Motion','C0','C1','C2','C3'])u[k]=gl.getUniformLocation(program,'u'+k);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();materialGPU=null;materialFailure='WebGL context lost'});canvas.addEventListener('webglcontextrestored',()=>{materialFailure='';materialGPU=null;dirty=true});
 return {canvas,gl,program,u};
}
function materialSampleCount(quality,w,h,thumb,intent,profile){
 if(thumb||quality==='fast')return 1;
 if(intent==='realtime')return quality==='balanced'?1:4;
 if(quality==='ultra')return 8;
 if(quality==='fine')return 4;
 if(intent==='preview')return 1;
 if(intent==='preview-still')return 4;
 if(intent==='export'&&profile==='master')return 8;
 if(intent==='export'&&profile==='studio')return 4;
 return Math.max(w,h)>=1800?4:1;
}
// Forma Silk Surface — original parametric artwork. Closed mesh with
// projected depth, analytic lighting and deterministic musical deformation.
let silkRaster=null;
function drawSilkSurface(c,w,h,t,col,p,a,idx,thumb){
 const S=Math.min(w,h), T=Math.PI*2, flow=p.flow||1, time=t*.19*flow;
 const energy=Math.min(1,a[3]||0), bass=Math.min(1,a[0]||0);
 const seed=(p.seed||314)*.0007, phase=time+seed;
 if(idx===3){
  // Airy folded silk: projected, continuous filaments, no polygons or noisy dots.
  const count=thumb?46:120,steps=thumb?72:156;
  c.save();c.translate(w*.5,h*.46);c.rotate(-.27+.08*Math.sin(phase*.7));
  const grad=c.createLinearGradient(-S*.36,-S*.28,S*.36,S*.30);
  grad.addColorStop(0,col[0]+'a0');grad.addColorStop(.28,col[1]+'ef');grad.addColorStop(.49,col[0]+'aa');grad.addColorStop(.69,col[2]+'e8');grad.addColorStop(.87,col[3]+'e0');grad.addColorStop(1,col[0]+'a0');
  for(let k=0;k<count;k++){
   const v=k/(count-1),z=(v-.5)*2;
   c.beginPath();
   for(let j=0;j<=steps;j++){
    const u=j/steps,phi=u*T,env=Math.pow(Math.sin(Math.PI*u),.66),twist=phi*.85+phase*.45;
    let xx=(u-.5)*S*.83+Math.sin(phi*1.4+phase)*S*.064+z*.072*S*Math.sin(twist);
    let yy=S*(.135*Math.sin(phi+.1+phase*.4)+.07*Math.cos(phi*2.2-phase*.22)+z*.24*env*Math.cos(twist)+bass*.025*Math.sin(phi*2.2));
    j?c.lineTo(xx,yy):c.moveTo(xx,yy);
   }
   c.strokeStyle=grad;c.globalAlpha=.42+.50*Math.sin(v*Math.PI);c.lineWidth=Math.max(.45,S*.00125)*(1+.4*energy);c.stroke();
  }
  c.restore();return;
 }
 const high=Math.max(w,h)>1800&&!thumb, M=thumb?48:high?180:112,N=thumb?10:high?32:22;
 const tone=col.map(x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)));
 const mix=(x,y,f)=>x.map((v,i)=>v+(y[i]-v)*f);
 const cos=Math.cos,sin=Math.sin;
 // Closed ribbon / shell geometries. Each is distinct and bounded.
 function surface(u,v){
  const theta=u*T, q=v*T, twist=theta*(idx===1?3:2)+phase*.4;
  let x,y,z, radius, width, height;
  if(idx===1){
    radius=.25+.051*cos(5*theta+phase)+.022*sin(3*theta-phase);
    width=.073+.022*cos(5*theta+phase);
    x=(radius+width*cos(q))*cos(theta);y=(radius+width*cos(q))*sin(theta);z=.083*sin(q)+.067*sin(5*theta+phase);
  }else if(idx===2){
    const env=Math.pow(Math.max(0,sin(Math.PI*u)),.45);width=.126*env+.007;
    const d=width*cos(q);x=(u-.5)*.66+.055*sin(theta+phase);y=.135*sin(theta*1.35+phase*.35)+d*cos(twist*.62);z=.108*cos(theta-phase*.2)+d*sin(twist*.62)+.023*sin(q)*env;
  }else if(idx===3){
    radius=.22+.067*sin(2*theta+phase);width=.100;
    const d=width*cos(q),r=radius+d*cos(theta+phase);
    x=r*cos(theta);y=r*sin(theta);z=.16*sin(theta-phase)+d*sin(theta+phase)+.034*sin(q);
  }else if(idx===4){
    radius=.235+.042*sin(3*theta+phase);width=.095+.025*cos(3*theta+phase);
    x=(radius+width*cos(q))*cos(theta);y=(radius+width*cos(q))*sin(theta);z=.088*sin(q)+.095*sin(2*theta+phase);
  }else{
    radius=.237+.057*cos(3*theta+phase);width=.108*(.91+.09*sin(3*theta+phase));
    const d=width*cos(q),r=radius+d*cos(twist);
    x=r*cos(theta);y=r*sin(theta);z=.09*sin(3*theta+phase)+d*sin(twist)+.040*sin(q);
  }
  const scale=1+.055*bass*Math.min(1.5,p.motionDepth??.75), rx=.47+.15*sin(phase*.52), rz=-.48+.12*sin(phase*.42);
  const yy=y*cos(rx)-z*sin(rx),zz=y*sin(rx)+z*cos(rx);
  return [(x*cos(rz)-yy*sin(rz))*scale,(x*sin(rz)+yy*cos(rz))*scale,zz*scale];
 }
 function normal(a,b,d){
  const x=b.map((k,i)=>k-a[i]),y=d.map((k,i)=>k-a[i]);
  const n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1;
  return n.map(k=>k/l);
 }
 // Smooth-shaded software rasterizer. Depth testing handles overlapping
 // ribbons; colors are interpolated per pixel rather than per polygon.
 const outSize=Math.round(S*.96), R=Math.max(32,Math.min(2400,Math.round(outSize*(thumb?1.2:1.35))));
 if(!silkRaster||silkRaster.size!==R){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=R;
  const ctx=canvas.getContext('2d');silkRaster={size:R,canvas,ctx,image:ctx.createImageData(R,R),z:new Float32Array(R*R)};
 }
 const {canvas,ctx,image,z}=silkRaster, pixels=image.data;
 pixels.fill(0);z.fill(-Infinity);
 function shade(k,u){
  if(k[2]<0)k=k.map(x=>-x);
  const rig=p.lighting||'classic',lx=rig==='pearl'?.26:rig==='noir'?-.64:-.38,ly=rig==='noir'?-.16:-.55;
  let light=Math.max(0,k[0]*lx+k[1]*ly+k[2]*.74);
  let rim=Math.pow(1-Math.max(0,k[2]),2),spec=Math.pow(Math.max(0,k[0]*-.22+k[1]*-.32+k[2]*.92),idx===4?24:12);
  let color=mix(tone[1],tone[2],.5+.5*sin(u*T*1.6+seed));if(rig==='pearl')color=mix(color,[245,216,221],.12);
  color=mix(color,tone[3],.3+.25*cos(u*T*2+phase));
  color=mix(color,tone[0],Math.max(0,(rig==='noir'?.66:.47)-light*.64)+rim*.10);
  return mix(color,[255,255,255],Math.min(.93,.14+light*.47+spec*(idx===4?.65:.36)+energy*.04));
 }
 const points=Array.from({length:M+1},(_,i)=>Array.from({length:N+1},(_,j)=>{
  const u=i/M,v=j/N,a=surface(u,v),s=1/(1-.36*a[2]);
  const n=normal(surface(u-.0005,v),surface(u+.0005,v),surface(u-.0005,v+.0005));
  return [R*.5+a[0]*s*R/.96,R*.5+a[1]*s*R/.96,a[2],...shade(n,u)];
 }));
 function triangle(a,b,d){
  const det=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);
  if(Math.abs(det)<.00001)return;
  const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),maxX=Math.min(R-1,Math.ceil(Math.max(a[0],b[0],d[0])));
  const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),maxY=Math.min(R-1,Math.ceil(Math.max(a[1],b[1],d[1])));
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const ax=x+.5-d[0],ay=y+.5-d[1],u=((b[1]-d[1])*ax+(d[0]-b[0])*ay)/det;
   const v=((d[1]-a[1])*ax+(a[0]-d[0])*ay)/det, q=1-u-v;
   if(u<-.00001||v<-.00001||q<-.00001)continue;
   const k=y*R+x,depth=u*a[2]+v*b[2]+q*d[2];if(depth<=z[k])continue;
   z[k]=depth;const off=k*4;pixels[off]=u*a[3]+v*b[3]+q*d[3];pixels[off+1]=u*a[4]+v*b[4]+q*d[4];pixels[off+2]=u*a[5]+v*b[5]+q*d[5];pixels[off+3]=255;
  }
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){let a=points[i][j],b=points[i+1][j],d=points[i][j+1],e=points[i+1][j+1];triangle(a,b,d);triangle(b,e,d)}
 ctx.putImageData(image,0,0);
 c.save();
 const sh=c.createRadialGradient(w*.51,h*.68,0,w*.51,h*.68,S*.39);
 sh.addColorStop(0,'rgba(47,64,91,0.12)');sh.addColorStop(.55,'rgba(47,64,91,0.035)');sh.addColorStop(1,'rgba(47,64,91,0)');
 c.save();c.translate(0,h*.68);c.scale(1,.37);c.translate(0,-h*.68);c.fillStyle=sh;c.fillRect(w*.5-S*.40,h*.68-S*.4,S*.8,S*.8);c.restore();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(canvas,w*.5-outSize*.5,h*.46-outSize*.5,outSize,outSize);

 c.restore();
}
function materialDraw(c,active,w,h,t,f,col,I,D,p,thumb=false){
 const idx=materialLooks.indexOf(active);if(idx<0)return false;
 const state=materialMotion(t,f,I,p),a=state.audio;
 if(!formaSafeMode&&!thumbnailRendering&&window.location?.hash==='#gpu'&&!materialFailure)try{
  if(!materialGPU)materialGPU=makeMaterialGPU();const {canvas,gl,program,u}=materialGPU;
  const quality=$('materialQuality').value||'balanced',max=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS));const [sw,sh]=typeof shaderRasterSize==='function'?shaderRasterSize(w,h,max,thumb):[Math.min(w,max),Math.min(h,max)];
  if(canvas.width!==sw)canvas.width=sw;if(canvas.height!==sh)canvas.height=sh;gl.viewport(0,0,sw,sh);gl.useProgram(program);
  gl.uniform2f(u.Size,sw,sh);gl.uniform4fv(u.Motion,state.motion);gl.uniform1i(u.Mode,idx);gl.uniform1i(u.Lighting,Math.max(0,materialLighting.indexOf(p.lighting)));const samples=materialSampleCount(quality,w,h,thumb,typeof renderIntent==='undefined'?'direct':renderIntent,typeof renderProfile==='undefined'?'standard':renderProfile);gl.uniform1i(u.Samples,samples);
  for(let [k,v] of Object.entries({Time:t,Bass:a[0],Mid:a[1],High:a[2],Energy:a[3],Flow:p.flow,Stroke:p.stroke,Texture:p.texture,Seed:p.seed%10000}))gl.uniform1f(u[k],v);
  for(let i=0;i<4;i++)gl.uniform3fv(u['C'+i],shaderRGB(col[i]));
  gl.drawArrays(gl.TRIANGLES,0,3);if(gl.isContextLost())throw Error('WebGL context lost');c.drawImage(canvas,0,0,w,h);shaderBackend='Material 3D · WebGL2 · '+samples+'× AA';return true;
 }catch(e){materialFailure=e.message;materialGPU=null}
 shaderBackend='Silk Surface · Canvas 2D';drawSilkSurface(c,w,h,t,col,p,a,idx,thumb);return true;
}
