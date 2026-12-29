'use strict';
// WebGL2 ordered post-process backend: one source upload, two reusable RGBA8
// framebuffer attachments, one final composite. Textures carry premultiplied alpha.
const gpuEffectIds=['mirror','repeat','warp','twist','echo','bloom','blur','chromatic','tone','grain','halftone','vignette','kaleido','lens','duotone','dither','halation','paper'];
const fxVertex=`#version 300 es
out vec2 vUV;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUV=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fxFragment=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 frag;
uniform sampler2D uImage;
uniform vec2 uSize;
uniform int uMode,uOpaque;
uniform float uAmount,uTime;
uniform vec3 uC0,uC1,uC2,uC3;
vec4 src(vec2 uv){if(uOpaque==1)return texture(uImage,clamp(uv,0.,1.));if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec4(0.);return texture(uImage,uv);}
vec3 straight(vec4 c){return c.rgb/max(c.a,.00001);}
vec4 premul(vec3 c,float a){return vec4(clamp(c,0.,1.)*a,a);}
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float smoothNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec2 metric(vec2 uv){return (uv-.5)*uSize/min(uSize.x,uSize.y);}
vec2 unmetric(vec2 p){return p*min(uSize.x,uSize.y)/uSize+.5;}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
vec4 blur13(vec2 uv,float r){
 vec2 d=vec2(r)/uSize;vec4 a=src(uv)*.20;
 a+=(src(uv+vec2(d.x,0.))+src(uv-vec2(d.x,0.))+src(uv+vec2(0.,d.y))+src(uv-vec2(0.,d.y)))*.11;
 a+=(src(uv+d)+src(uv-d)+src(uv+vec2(d.x,-d.y))+src(uv+vec2(-d.x,d.y)))*.07;
 a+=(src(uv+vec2(2.*d.x,0.))+src(uv-vec2(2.*d.x,0.))+src(uv+vec2(0.,2.*d.y))+src(uv-vec2(0.,2.*d.y)))*.02;
 return a;
}
vec3 bright(vec4 c){vec3 x=straight(c);return x*smoothstep(.45,.90,lum(x))*c.a;}
vec3 glow(vec2 uv,float r){vec2 d=vec2(r)/uSize;vec3 a=bright(src(uv))*.20;
 a+=(bright(src(uv+vec2(d.x,0.)))+bright(src(uv-vec2(d.x,0.)))+bright(src(uv+vec2(0.,d.y)))+bright(src(uv-vec2(0.,d.y))))*.095;
 a+=(bright(src(uv+d))+bright(src(uv-d))+bright(src(uv+vec2(d.x,-d.y)))+bright(src(uv+vec2(-d.x,d.y))))*.065;
 a+=(bright(src(uv+vec2(2.*d.x,0.)))+bright(src(uv-vec2(2.*d.x,0.)))+bright(src(uv+vec2(0.,2.*d.y)))+bright(src(uv-vec2(0.,2.*d.y))))*.04;return a;
}
void main(){
 vec2 uv=vUV,p=metric(uv);float a=clamp(uAmount,0.,1.),S=min(uSize.x,uSize.y),t=uTime;
 vec4 c=src(uv),o=c;vec3 rgb=straight(c);
 if(uMode<0||a<=0.){frag=c;return;}
 if(uMode==0){o=over(src(vec2(1.-uv.x,uv.y))*a,c);}
 else if(uMode==1){vec2 d=vec2(.17,.12)*a;o=over(src(uv+d)*(.42*a),over(src(uv-d)*(.42*a),c));}
 else if(uMode==2){vec2 d=vec2(sin(p.y*15.+t*.8)+.45*sin(p.x*13.-t*.62),cos(p.x*12.-t*.62)+.5*sin(p.y*14.+t*.34));o=src(unmetric(p+d*.032*a));}
 else if(uMode==3){float r=length(p);o=src(unmetric(rot(a*.85*exp(-r*r*4.)*sin(t*.37+.8))*p));}
 else if(uMode==4){for(int i=3;i>=1;i--){float k=float(i);vec2 q=uv-.5;q/=1.+k*.055*a;q+=vec2(k*.011,-k*.008);o=over(src(q+.5)*(a*.21/k),o);}}
 else if(uMode==5){vec3 g=glow(uv,max(1.,S*.009*a))*.67+glow(uv,max(1.,S*.027*a))*.33;if(uOpaque==1)g*=1.-smoothstep(.64,.98,lum(straight(blur13(uv,max(1.,S*.038)))));float coverage=max(c.a,clamp(max(max(g.r,g.g),g.b)*a*.66,0.,1.));vec3 light=1.-(1.-rgb)*(1.-clamp(g*a*.85,0.,1.));o=premul(light,coverage);o.rgb=max(o.rgb,min(vec3(coverage),g*a*.45));}
 else if(uMode==6){o=mix(c,blur13(uv,max(1.,S*.008*a)),a);}
 else if(uMode==7){vec2 d=(p+vec2(.13,0.))*a*.025;vec4 r=src(unmetric(p+d)),b=src(unmetric(p-d));float alpha=max(c.a,max(r.a,b.a));vec3 split=vec3(straight(r).r,rgb.g,straight(b).b);o=mix(c,premul(split,alpha),a);}
 else if(uMode==8){vec3 v=mix(mix(uC0,uC2,clamp(uv.x,0.,1.)),uC3,uv.y*.7);o=premul(mix(rgb,v,a*.35),c.a);}
 else if(uMode==9){float n=hash(floor(gl_FragCoord.xy*.75))-.5;o=premul(rgb+n*a*.15,c.a);}
 else if(uMode==10){vec2 g=metric(uv)*95.;vec2 q=fract(rot(.38)*g)-.5;float r=mix(.07,.43,1.-lum(rgb));float ink=1.-smoothstep(r-.04,r+.04,length(q));o=premul(mix(rgb,uC0,ink*a*.65),c.a);}
 else if(uMode==11){float k=smoothstep(.22,.77,length(p));o=premul(rgb*(1.-k*a*.38),c.a);}
 else if(uMode==12){float theta=atan(p.y,p.x),r=length(p),sector=1.04719755;theta=abs(mod(theta+sector*.5,sector)-sector*.5);vec2 q=vec2(cos(theta),sin(theta))*r;o=mix(c,src(unmetric(rot(.35)*q)),a);}
 else if(uMode==13){float r=dot(p,p);o=src(unmetric(p*(1.+a*.58*r)));}
 else if(uMode==14){float v=lum(rgb);vec3 tone=v<.5?mix(uC0,uC2,v*2.):mix(uC2,vec3(1.),(v-.5)*2.);o=premul(mix(rgb,tone,a),c.a);}
 else if(uMode==15){vec2 q=mod(floor(gl_FragCoord.xy),4.);float k=mod(q.x*2.+q.y*3.+mod(q.x+q.y,2.)*7.,16.)/16.;float levels=mix(12.,4.,a);vec3 d=floor(rgb*levels+k)/levels;o=premul(mix(rgb,d,a),c.a);}
 else if(uMode==16){vec4 soft=blur13(uv,max(1.,S*.018*a));float edge=max(0.,lum(straight(soft))-lum(rgb));float halo=clamp(edge*a*.85,0.,1.);vec3 v=rgb+vec3(1.,.40,.24)*halo;float alpha=max(c.a,soft.a*a*.28);o=premul(v,alpha);}
 else if(uMode==17){vec2 q=gl_FragCoord.xy;float grain=hash(floor(q))-.5;float fiber=smoothNoise(q*vec2(.17,.8))-.5;float paper=(grain*.045+fiber*.075)*a;o=premul(rgb+paper,c.a);}
 frag=vec4(clamp(o.rgb,vec3(0.),vec3(o.a)),clamp(o.a,0.,1.));
}`;
let gpuFx=null,gpuFxError='',fxBackend='Canvas 2D',fxPreference='auto',fxFrameGPU=0,fxFrameCPU=0;
function makeGpuEffects(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});if(!gl)throw Error('WebGL2 unavailable');
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,fxVertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fxFragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.bindVertexArray(gl.createVertexArray());
 const u={};for(let key of ['Image','Size','Mode','Opaque','Amount','Time','C0','C1','C2','C3'])u[key]=gl.getUniformLocation(program,'u'+key);gl.uniform1i(u.Image,0);gl.activeTexture(gl.TEXTURE0);
 const textures=Array.from({length:3},()=>{let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return tex});
 const fb=[gl.createFramebuffer(),gl.createFramebuffer()];let W=0,H=0;const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0],gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1]);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpuFx=null;gpuFxError='WebGL context lost';dirty=true});canvas.addEventListener('webglcontextrestored',()=>{gpuFxError='';gpuFx=null;dirty=true});
 return {canvas,render(input,w,h,t,passes,colors,opaque){if(gl.isContextLost())throw Error('WebGL context lost');if(w>limit||h>limit)throw Error('Texture size exceeds GPU limit');
  if(W!==w||H!==h){canvas.width=w;canvas.height=h;W=w;H=h;for(let i=0;i<2;i++){gl.bindTexture(gl.TEXTURE_2D,textures[i+1]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb[i]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,textures[i+1],0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete effect framebuffer')}}
  gl.useProgram(program);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.uniform2f(u.Size,w,h);gl.uniform1f(u.Time,t);gl.uniform1i(u.Opaque,opaque?1:0);for(let i=0;i<4;i++)gl.uniform3fv(u['C'+i],shaderRGB(colors[i]));
  gl.bindTexture(gl.TEXTURE_2D,textures[0]);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
  let prev=0;for(let i=0;i<passes.length;i++){let next=i%2+1;gl.bindFramebuffer(gl.FRAMEBUFFER,fb[next-1]);gl.bindTexture(gl.TEXTURE_2D,textures[prev]);gl.uniform1i(u.Mode,gpuEffectIds.indexOf(passes[i].type));gl.uniform1f(u.Amount,passes[i].amount);gl.drawArrays(gl.TRIANGLES,0,3);prev=next}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,textures[prev]);gl.uniform1i(u.Mode,-1);gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL effect pipeline error');return canvas;
 }};
}
function gpuEffectChain(c,w,h,t,passes,opaque=false){if(formaSafeMode||fxPreference==='canvas'||gpuFxError)return false;try{if(!gpuFx)gpuFx=makeGpuEffects();let output=gpuFx.render(c.canvas,w,h,t,passes,getPalette().colors,opaque);c.save();c.clearRect(0,0,w,h);c.drawImage(output,0,0);c.restore();fxBackend='WebGL2 · GPU passes';fxFrameGPU++;return true}catch(e){gpuFxError=String(e.message||e);gpuFx=null;return false}}
