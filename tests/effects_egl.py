"""Compile and execute the actual GLSL ES 3 shader using EGL/GLES3 (Linux Mesa).
Requires libEGL, libGLESv2, Pillow. No browser or GPU required if Mesa software renderer exists.
"""
import os, ctypes as C, pathlib, re, hashlib, math
from PIL import Image
os.environ.setdefault("EGL_PLATFORM","surfaceless")
E=C.CDLL("libEGL.so.1");G=C.CDLL("libGLESv2.so.2")
I=C.c_int; U=C.c_uint; F=C.c_float; P=C.c_void_p; S=C.c_char_p
def bind(lib,n,rest,*args):
    f=getattr(lib,n);f.restype=rest;f.argtypes=list(args);return f
def egl(n,rest,*args):return bind(E,n,rest,*args)
def gl(n,rest,*args):return bind(G,"gl"+n,rest,*args)
def ints(*v):return (I*len(v))(*v)
get=egl("eglGetDisplay",P,P);d=get(None);major=I();minor=I();assert egl("eglInitialize",U,P,P,P)(d,C.byref(major),C.byref(minor))
assert egl("eglBindAPI",U,U)(0x30A0)
cfg=P();num=I();assert egl("eglChooseConfig",U,P,P,P,I,P)(d,ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038),C.byref(cfg),1,C.byref(num)) and num.value
W,H=480,600
surf=egl("eglCreatePbufferSurface",P,P,P,P)(d,cfg,ints(0x3057,W,0x3056,H,0x3038))
ctx=egl("eglCreateContext",P,P,P,P,P)(d,cfg,None,ints(0x3098,3,0x3038))
assert surf and ctx and egl("eglMakeCurrent",U,P,P,P,P)(d,surf,surf,ctx)
print("GL:",gl("GetString",S,U)(0x1F02),gl("GetString",S,U)(0x1F01),flush=True)

import json,numpy as np
from PIL import ImageDraw
source=pathlib.Path(__file__).resolve().parents[1].joinpath("gpu-effects.js").read_text()
def compile(kind,name):
    src=re.search(r"const "+name+r"`(.*?)`;",source,re.S)
    if not src: src=re.search(r"const "+name+r"=`(.*?)`;",source,re.S)
    a=S(src.group(1).encode());s=gl("CreateShader",U,U)(kind);gl("ShaderSource",None,U,I,P,P)(s,1,C.byref(a),None);gl("CompileShader",None,U)(s);ok=I();gl("GetShaderiv",None,U,U,P)(s,0x8B81,C.byref(ok))
    if not ok.value:
        log=C.create_string_buffer(8192);gl("GetShaderInfoLog",None,U,I,P)(s,8192,None,log);raise RuntimeError(log.value.decode())
    return s
pr=gl("CreateProgram",U)()
for kind,name in [(0x8B31,"fxVertex"),(0x8B30,"fxFragment")]:gl("AttachShader",None,U,U)(pr,compile(kind,name))
gl("LinkProgram",None,U)(pr);ok=I();gl("GetProgramiv",None,U,U,P)(pr,0x8B82,C.byref(ok));assert ok.value
gl("UseProgram",None,U)(pr);vao=U();gl("GenVertexArrays",None,I,P)(1,C.byref(vao));gl("BindVertexArray",None,U)(vao)
loc=lambda name:gl("GetUniformLocation",I,U,S)(pr,("u"+name).encode())
one=gl("Uniform1f",None,I,F);integer=gl("Uniform1i",None,I,I);three=gl("Uniform3f",None,I,F,F,F)
integer(loc("Image"),0);gl("ActiveTexture",None,U)(0x84C0);gl("Viewport",None,I,I,I,I)(0,0,W,H);gl("Uniform2f",None,I,F,F)(loc("Size"),W,H)
textures=(U*3)();fb=(U*2)();gl("GenTextures",None,I,P)(3,textures);gl("GenFramebuffers",None,I,P)(2,fb)
bindTex=gl("BindTexture",None,U,U);bindFB=gl("BindFramebuffer",None,U,U);img2d=gl("TexImage2D",None,U,I,I,I,I,I,U,U,P)
for i,tex in enumerate(textures):
    bindTex(0x0DE1,tex)
    for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:gl("TexParameteri",None,U,U,I)(0x0DE1,k,v)
    if i:
        img2d(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,None);bindFB(0x8D40,fb[i-1]);gl("FramebufferTexture2D",None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,tex,0);assert gl("CheckFramebufferStatus",U,U)(0x8D40)==0x8CD5
ids=re.search(r"const gpuEffectIds=\[(.*?)\]",source).group(1).replace("'",'"');ids=json.loads("["+ids+"]")
pix=(C.c_ubyte*(W*H*4))()
def render(image,chain,t=1.,colors=["#245072","#719ec4","#aaa4cb","#69a79e"]):
    im=image.convert("RGBA").resize((W,H));a=np.asarray(im,dtype=np.uint16)[::-1].copy();a[:,:,:3]=(a[:,:,:3]*a[:,:,3:]+127)//255;a=a.astype(np.uint8)
    bindTex(0x0DE1,textures[0]);img2d(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,a.ctypes.data)
    one(loc("Time"),t);integer(loc("Opaque"),int(im.getchannel("A").getextrema()==(255,255)))
    for i,h in enumerate(colors):three(loc("C"+str(i)),*[int(h[j:j+2],16)/255 for j in (1,3,5)])
    prev=0
    for i,e in enumerate(chain):
        nxt=i%2+1;bindFB(0x8D40,fb[nxt-1]);bindTex(0x0DE1,textures[prev]);integer(loc("Mode"),ids.index(e["type"]));one(loc("Amount"),e["amount"]);gl("DrawArrays",None,U,I,I)(4,0,3);prev=nxt
    bindFB(0x8D40,0);bindTex(0x0DE1,textures[prev]);integer(loc("Mode"),-1);gl("DrawArrays",None,U,I,I)(4,0,3)
    gl("ReadPixels",None,I,I,I,I,U,U,P)(0,0,W,H,0x1908,0x1401,pix);assert gl("GetError",U)()==0
    data=np.frombuffer(bytes(pix),dtype=np.uint8).reshape(H,W,4)[::-1].copy()
    assert np.all(data[:,:,:3]<=data[:,:,3:]),"premultiplied alpha contract"
    # Convert premultiplied buffer to PNG straight alpha for inspection.
    d=data.astype(np.float32);d[:,:,:3]=np.divide(d[:,:,:3]*255,np.maximum(d[:,:,3:],1));return Image.fromarray(np.uint8(np.clip(np.round(d),0,255)),"RGBA")
im=Image.new("RGBA",(W,H),(0,0,0,0));d=ImageDraw.Draw(im);d.rectangle((30,30,145,115),fill=(245,90,70,255));d.ellipse((100,130,380,440),fill=(146,204,240,180));d.line((20,540,455,60),fill=(255,255,255,255),width=14)
base=render(im,[]);assert base.getpixel((50,50))==(245,90,70,255) and base.getpixel((0,0))[3]==0
for id in ids:
    e=[dict(type=id,amount=.8)];a=render(im,e);b=render(im,e);assert a.tobytes()==b.tobytes() and a.tobytes()!=base.tobytes(),id
    assert render(im,[dict(type=id,amount=0)]).tobytes()==base.tobytes(),id
    assert a.getchannel("A").getextrema()[0]==0 and a.getchannel("A").getextrema()[1]>0,id
    print("GPU effect",id,"identity/alpha/determinism verified",flush=True)
ab=[dict(type="warp",amount=.7),dict(type="mirror",amount=.8)]
assert render(im,ab).tobytes()!=render(im,ab[::-1]).tobytes()
assert render(im,ab,1).tobytes()!=render(im,ab,2).tobytes()
assert render(im,ab*4).tobytes()==render(im,ab*4).tobytes()
opaque=Image.new("RGBA",(W,H),"#f7faff")
border=render(opaque,[dict(type="lens",amount=.8),dict(type="chromatic",amount=.8)])
assert border.getchannel("A").getextrema()==(255,255)
assert border.getpixel((0,0))==opaque.getpixel((0,0)),"opaque edge clamp"
print("GPU ordered eight-pass ping-pong, animation, no-op, orientation and alpha passed",flush=True)
if os.environ.get("FORMA_GPU_RENDER"):
    inp=pathlib.Path(os.environ["FORMA_GPU_RENDER"]);out=pathlib.Path(os.environ.get("FORMA_GPU_OUTPUT","/tmp/forma12-output"));out.mkdir(exist_ok=True)
    records=json.loads((inp/"records.json").read_text())
    for i,r in enumerate(records):
        image=Image.open(inp/r["name"]);result=render(image,r["chain"],r["time"],r["colors"])
        bg=Image.new("RGBA",(W,H),"#f8fbff");bg.alpha_composite(result);bg.convert("RGB").save(out/r["name"])
        if i%48==24: bg.convert("RGB").save(out/("gpu-"+r["id"]+".png"))
    print("Rendered",len(records),"actual application source frames with GLSL effect chains",flush=True)
