"""Actual HTTP frame upload and FFmpeg output; cancellation and invalid sequence tests."""
import json, pathlib, struct, subprocess, tempfile, threading, time, urllib.request, urllib.error, sys, wave
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import local_studio
from http.server import ThreadingHTTPServer
from PIL import Image, ImageDraw
from io import BytesIO
server=ThreadingHTTPServer(("127.0.0.1",0),local_studio.Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
def req(path,method="GET",data=None):
    r=urllib.request.Request(base+path,data=data,method=method,headers={"X-Forma-Token":local_studio.TOKEN})
    with urllib.request.urlopen(r,timeout=30) as f:return f.read()
def fail(path,code,data=b""):
    try:req(path,"POST",data)
    except urllib.error.HTTPError as e:assert e.code==code,(e.code,code)
    else:raise AssertionError("expected error")
buf=BytesIO()
with wave.open(buf,"wb") as a:
    a.setparams((1,2,44100,44100,"NONE","not compressed"));a.writeframes(b"\0\0"*44100)
query="/api/render?fps=24&count=24&w=320&h=180&codec=h264&encoder=cpu"
try:
    jid=json.loads(req(query,"POST",buf.getvalue()))["id"]
    p="/api/render/"+jid
    fail(p+"/finish",409);fail(p+"/frame?index=1",413,b"x"*30)
    for i in range(24):
        img=Image.new("RGB",(320,180),"white");ImageDraw.Draw(img).ellipse((i*8,50,i*8+40,90),fill="#7fb8e4");b=BytesIO();img.save(b,format="PNG");req(p+f"/frame?index={i}","POST",b.getvalue())
    req(p+"/finish","POST",b"")
    for _ in range(300):
        state=json.loads(req("/api/jobs/"+jid))
        if state["state"]=="done":break
        if state["state"]=="error":raise AssertionError(state)
        time.sleep(.1)
    assert state["state"]=="done"
    with tempfile.TemporaryDirectory() as d:
        output=pathlib.Path(d)/"offline.mp4";output.write_bytes(req("/api/jobs/"+jid+"/files/forma.mp4"))
        info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(output)]))
        v=next(s for s in info["streams"] if s["codec_type"]=="video");assert v["nb_frames"]=="24" and v["r_frame_rate"]=="24/1" and v["width"]==320
        assert any(s["codec_name"]=="aac" for s in info["streams"])
    req("/api/jobs/"+jid,"DELETE")
    cancel=json.loads(req(query,"POST",buf.getvalue()))["id"];req("/api/jobs/"+cancel,"DELETE")
    print("24/24 frames, fixed 24fps, AAC, sequence validation and receiving-job cancellation verified")
finally:server.shutdown();server.server_close()
