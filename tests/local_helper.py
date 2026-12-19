"""Loopback integration test. Requires FFmpeg + FFprobe on PATH."""
import json, pathlib, subprocess, tempfile, threading, time, urllib.request, urllib.error, sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import local_studio
from http.server import ThreadingHTTPServer
def request(url,method="GET",data=None,token=None):
    req=urllib.request.Request(url,data=data,method=method,headers={"X-Forma-Token":token} if token else {})
    with urllib.request.urlopen(req,timeout=60) as r:return r.read()
with tempfile.TemporaryDirectory() as d:
    d=pathlib.Path(d);src=d/"sample.webm"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","lavfi","-i","testsrc2=size=320x180:rate=30","-f","lavfi","-i","sine=frequency=440:sample_rate=48000","-t","1","-c:v","libvpx-vp9","-c:a","libopus",str(src)],check=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),local_studio.Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}"
    try:
        config=json.loads(request(url+"/api/config"));token=config["token"];assert config["ffmpeg"]
        try:request(url+"/api/jobs/"+"0"*24)
        except urllib.error.HTTPError as e:assert e.code==403
        else:raise AssertionError("Token is required")
        for codec,expected,mode in [("h264","h264","auto"),("hevc","hevc","cpu"),("av1","av1","cpu")]:
            j=json.loads(request(url+f"/api/jobs?kind=convert&codec={codec}&encoder={mode}&fps=30","POST",src.read_bytes(),token));jid=j["id"]
            for _ in range(600):
                state=json.loads(request(url+"/api/jobs/"+jid,token=token))
                if state["state"]=="error":raise AssertionError(state["message"])
                if state["state"]=="done":break
                time.sleep(.1)
            assert state["state"]=="done"
            out=d/(codec+".mp4");out.write_bytes(request(url+"/api/jobs/"+jid+"/files/forma.mp4",token=token))
            info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(out)]))
            assert any(s["codec_name"]==expected for s in info["streams"]);assert any(s["codec_name"]=="aac" for s in info["streams"])
            print(codec,state["encoder"],"verified video + AAC audio",flush=True)
            request(url+"/api/jobs/"+jid,"DELETE",token=token)
    finally:server.shutdown();server.server_close()
