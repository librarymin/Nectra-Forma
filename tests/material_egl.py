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
W,H=map(int,os.getenv("FORMA_MATERIAL_SIZE","960,540").split(","))
surf=egl("eglCreatePbufferSurface",P,P,P,P)(d,cfg,ints(0x3057,W,0x3056,H,0x3038))
ctx=egl("eglCreateContext",P,P,P,P,P)(d,cfg,None,ints(0x3098,3,0x3038))
assert surf and ctx and egl("eglMakeCurrent",U,P,P,P,P)(d,surf,surf,ctx)
print("GL:",gl("GetString",S,U)(0x1F02),gl("GetString",S,U)(0x1F01),flush=True)
source=pathlib.Path(__file__).resolve().parents[1].joinpath("shader-engine.js").read_text()+pathlib.Path(__file__).resolve().parents[1].joinpath("material-engine.js").read_text()
def compile(kind,name):
    src=re.search(r"const "+name+r"=`(.*?)`;",source,re.S).group(1).encode()
    s=gl("CreateShader",U,U)(kind);a=S(src)
    gl("ShaderSource",None,U,I,P,P)(s,1,C.byref(a),None);gl("CompileShader",None,U)(s);ok=I()
    gl("GetShaderiv",None,U,U,P)(s,0x8B81,C.byref(ok))
    if not ok.value:
        log=C.create_string_buffer(4096);gl("GetShaderInfoLog",None,U,I,P,P)(s,4096,None,log);raise RuntimeError(log.value.decode())
    return s
pr=gl("CreateProgram",U)()
for kind,name in [(0x8B31,"shaderVertex"),(0x8B30,"materialFragment")]:gl("AttachShader",None,U,U)(pr,compile(kind,name))
gl("LinkProgram",None,U)(pr);ok=I();gl("GetProgramiv",None,U,U,P)(pr,0x8B82,C.byref(ok))
if not ok.value:
    log=C.create_string_buffer(4096);gl("GetProgramInfoLog",None,U,I,P,P)(pr,4096,None,log);raise RuntimeError(log.value.decode())
gl("UseProgram",None,U)(pr);vao=U();gl("GenVertexArrays",None,I,P)(1,C.byref(vao));gl("BindVertexArray",None,U)(vao)
loc=lambda name:gl("GetUniformLocation",I,U,S)(pr,("u"+name).encode())
one=gl("Uniform1f",None,I,F);three=gl("Uniform3f",None,I,F,F,F);gl("Viewport",None,I,I,I,I)(0,0,W,H);gl("Uniform2f",None,I,F,F)(loc("Size"),W,H)
for i,h in enumerate(["3972a6","7fb8e4","aca1d8","70b9b5"]):three(loc("C"+str(i)),*[int(h[j:j+2],16)/255 for j in (0,2,4)])
pixels=(C.c_ubyte*(W*H*4))()
palettes=[("28537d","79bddc","b8aee0","9ad4cb"),("675360","c7afa0","d3b6be","b8b5aa"),("534c95","b5b9e6","d2abcd","adc7de"),("346a86","9dc9dd","e1bcd7","b0d8c3"),("2d5381","8ea4ce","b0a7da","83b3c6")]
backgrounds=["#f4f8fc","#f9f6ef","#f9f7fc","#edf6f6","#182230"]
def bg_color(mode): return backgrounds[mode] if os.getenv("FORMA_CURATED") else "#f8fbff"
def frame(mode,t,bass=.4,mid=.25,high=.15,energy=.45,motion=(0,0,0,0),lighting=0):
    if os.getenv("FORMA_CURATED"):
        for i,h in enumerate(palettes[mode]):three(loc("C"+str(i)),*[int(h[j:j+2],16)/255 for j in (0,2,4)])
    gl("Uniform1i",None,I,I)(loc("Mode"),mode)
    gl("Uniform1i",None,I,I)(loc("Lighting"),lighting)
    gl("Uniform4f",None,I,F,F,F,F)(loc("Motion"),*motion)
    gl("Uniform1i",None,I,I)(loc("Samples"),int(os.getenv("FORMA_SAMPLES","1")))
    for k,v in dict(Time=t,Bass=bass,Mid=mid,High=high,Energy=energy,Flow=1,Stroke=1,Texture=1,Seed=314).items():one(loc(k),v)
    gl("DrawArrays",None,U,I,I)(4,0,3);gl("ReadPixels",None,I,I,I,I,U,U,P)(0,0,W,H,0x1908,0x1401,pixels)
    assert gl("GetError",U)()==0
    img=Image.frombytes("RGBA",(W,H),bytes(pixels)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    assert img.getchannel("A").getextrema()[1]>50 and img.getchannel("A").getextrema()[0]==0
    return img
out=pathlib.Path(os.environ.get("FORMA_SHADER_OUT","/tmp/forma14-materials"));out.mkdir(parents=True,exist_ok=True)
hashes=[]
names=["Aero-Glass","Porcelain-Bloom","Satin-Loop","Opal-Veil","Mercury-Fold"]
for i,n in enumerate(names):
    if os.getenv("FORMA_VIDEO_ONLY"):continue
    if os.getenv("FORMA_SINGLE") and n!=os.getenv("FORMA_SINGLE"):continue
    a=frame(i,1)
    if os.getenv("FORMA_STILLS_ONLY"):
        bg=Image.new("RGBA",(W,H),bg_color(i));bg.alpha_composite(a);bg.convert("RGB").save(out/(n+".png"));print(n,flush=True);continue
    b=frame(i,1);c=frame(i,2)
    assert a.tobytes()==b.tobytes() and a.tobytes()!=c.tobytes()
    if True: assert a.tobytes()!=frame(i,1,.85,.6,.65,.9).tobytes(), n+" audio response"
    m=frame(i,1,motion=(.75,.7,.5,.85))
    assert a.tobytes()!=m.tobytes()
    assert a.getchannel("A").tobytes()!=m.getchannel("A").tobytes(), n+" geometry"
    # Light rig changes shading, never geometry/coverage.
    rigs=[frame(i,1,lighting=k) for k in range(1,4)]
    assert all(r.getchannel("A").tobytes()==a.getchannel("A").tobytes() for r in rigs)
    assert len(set(r.tobytes() for r in [a,*rigs]))==4,n+" lighting diversity"
    hashes.append(hashlib.sha256(a.tobytes()).digest())
    bg=Image.new("RGBA",(W,H),bg_color(i));bg.alpha_composite(a);bg.convert("RGB").save(out/(n+".png"))
if not (os.getenv("FORMA_STILLS_ONLY") or os.getenv("FORMA_VIDEO_ONLY")): assert len(set(hashes))==5
if not os.getenv("FORMA_VIDEO_ONLY"): print("Still render finished" if os.getenv("FORMA_STILLS_ONLY") else "5 material shaders rendered; deterministic time, movement, alpha, audio, motion-only geometry response and four distinct lighting rigs verified",flush=True)
if os.environ.get("FORMA_SHADER_VIDEO"):
    # Audio modulation matches the original synthetic test pulse; output includes all three shaders.
    import wave,struct
    fps=int(os.getenv("FORMA_FPS","24"));secs=int(os.getenv("FORMA_SECS","10"))
    for i in range(fps*secs):
        t=i/fps;mode=min(4,int(t//(secs/5)));beat=math.exp(-(t%.5)*8);img=frame(mode,t,.22+.53*beat,.25+.18*beat,.12+.2*beat,.4+.3*beat)
        bg=Image.new("RGBA",(W,H),bg_color(mode));bg.alpha_composite(img);bg.convert("RGB").save(out/f"frame{i:04d}.png");
        if i%fps==0:print("Video second",i//fps,flush=True)
    with wave.open(str(out/"sample.wav"),"wb") as a:
        a.setparams((1,2,44100,0,"NONE","not compressed"))
        a.writeframes(b"".join(struct.pack("<h",int(10000*(.26*math.sin(2*math.pi*220*t/44100)+.65*math.sin(2*math.pi*65*t/44100)*math.exp(-((t/44100)%.5)*14)))) for t in range(44100*secs)))

if os.getenv("FORMA_MOTION_INPUT"):
    import json,shutil
    inp=pathlib.Path(os.environ["FORMA_MOTION_INPUT"])
    rows=json.loads((inp/"motion.json").read_text())
    selected={int(k) for k in os.getenv("FORMA_MOTION_STILL_INDICES","").split(",") if k}
    for i,r in enumerate(rows):
        if selected and i not in selected:continue
        img=frame(r["mode"],r["t"],*r["audio"],motion=r["motion"])
        bg=Image.new("RGBA",(W,H),bg_color(r["mode"]));bg.alpha_composite(img);bg.convert("RGB").save(out/f"frame{i:04d}.png")
        if i%24==0:print("Motion video second",i//24,flush=True)
    shutil.copy2(inp/"sample.wav",out/"sample.wav")

if os.getenv("FORMA_COMPOSE_JOBS"):
    import json
    root=pathlib.Path(os.environ["FORMA_COMPOSE_JOBS"])
    jobs=json.loads((root/"jobs.json").read_text());dest=root/"rgba";dest.mkdir(exist_ok=True)
    for job in jobs:
        if (job["w"],job["h"])!=(W,H):continue
        for i,h in enumerate(job["colors"]):
            h=h.lstrip("#");three(loc("C"+str(i)),*[int(h[j:j+2],16)/255 for j in (0,2,4)])
        # Exact layer uniforms supplied by JS sampler, including motion and palette.
        gl("Uniform1i",None,I,I)(loc("Mode"),job["mode"])
        gl("Uniform1i",None,I,I)(loc("Lighting"),job.get("lighting",0))
        gl("Uniform1i",None,I,I)(loc("Samples"),job["samples"])
        gl("Uniform4f",None,I,F,F,F,F)(loc("Motion"),*job["motion"])
        b,m,hi,e=job["audio"]
        for k,v in dict(Time=job["t"],Bass=b,Mid=m,High=hi,Energy=e,Flow=job["flow"],Stroke=job["stroke"],Texture=job["texture"],Seed=job["seed"]%10000).items():one(loc(k),v)
        gl("DrawArrays",None,U,I,I)(4,0,3);gl("ReadPixels",None,I,I,I,I,U,U,P)(0,0,W,H,0x1908,0x1401,pixels)
        assert gl("GetError",U)()==0
        img=Image.frombytes("RGBA",(W,H),bytes(pixels)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        assert img.getchannel("A").getextrema()[1]>50 and img.getchannel("A").getextrema()[0]==0
        img.save(dest/job["filename"])
        if not job["name"].startswith("frame") or job["name"].endswith("00"):print(job["filename"],flush=True)
