"""Forma loopback-only helper. Python 3 standard library; FFmpeg/Demucs optional."""
from __future__ import annotations
import struct, argparse, http.server, json, os, pathlib, re, secrets, shutil, subprocess, tempfile, threading, time, urllib.parse, webbrowser
ROOT = pathlib.Path(__file__).resolve().parent
ASSETS = {"index.html", "studio.css", "forma.js", "composition.js","composition-engine.js", "music.js", "studio-services.js", "art-engine.js", "offline-render.js", "shader-engine.js","material-engine.js","motion-engine.js", "animation.js", "studio-ui.js","visual-engine.js","organic-engine.js","gpu-effects.js","effect-chain.js","art-templates.js"}
TOKEN = secrets.token_urlsafe(32)
JOBS = {}
LOCK = threading.Lock()
WORK = tempfile.TemporaryDirectory(prefix="forma-jobs-")
CODECS = {"h264": ("h264_nvenc", "libx264"), "hevc": ("hevc_nvenc", "libx265"), "av1": ("av1_nvenc", "libsvtav1")}
MAX_INPUT = 2 * 1024**3
MAX_JOBS = 4
APP_VERSION = "0.21.0"
DEFAULT_PORT = 18765
STALE_RECEIVING_SECONDS = 30 * 60
STALE_RESULT_SECONDS = 60 * 60

def prune_jobs(now=None):
    now = time.time() if now is None else now
    expired=[]
    with LOCK:
        for jid,j in list(JOBS.items()):
            ttl=STALE_RECEIVING_SECONDS if j["state"]=="receiving" else STALE_RESULT_SECONDS if j["state"] in ("done","error") else None
            if ttl is not None and now-j.get("updatedAt",now)>ttl:
                JOBS.pop(jid,None);expired.append(jid)
    for jid in expired:shutil.rmtree(pathlib.Path(WORK.name)/jid,ignore_errors=True)
    return expired

def doctor():
    python=ROOT/"AI"/".venv"/("Scripts/python.exe" if os.name=="nt" else "bin/python")
    return {"version":APP_VERSION,"python":__import__("sys").version.split()[0],"ffmpeg":bool(ffmpeg_exe()),"aiEnvironment":python.is_file(),"missingAssets":sorted(n for n in ASSETS if not (ROOT/n).is_file()),"defaultPort":DEFAULT_PORT}


def ffmpeg_exe():
    local = ROOT / "Tools" / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg")
    return str(local) if local.is_file() else shutil.which("ffmpeg")

def make_ffmpeg_cmd(exe, source, target, codec, hardware, fps):
    encoder = CODECS[codec][0 if hardware else 1]
    quality = ["-preset", "p5", "-cq", "19"] if hardware else (
        ["-preset", "fast", "-crf", "19"] if codec == "h264" else
        ["-preset", "fast", "-crf", "23"] if codec == "hevc" else ["-preset", "8", "-crf", "30"])
    if codec=="hevc" and not hardware: quality += ["-x265-params","pools=2:frame-threads=2"]
    if codec=="av1" and not hardware: quality += ["-svtav1-params","lp=2"]
    return [exe, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", str(source),
            "-map","0:v:0","-map","0:a:0?", "-vf","pad=ceil(iw/2)*2:ceil(ih/2)*2",
            "-r",str(fps),"-c:v",encoder,*quality,"-pix_fmt","yuv420p","-c:a","aac","-b:a","192k",
            *(["-tag:v","hvc1"] if codec=="hevc" else []),"-movflags","+faststart",str(target)]

def run(cmd, log, timeout=7200):
    with log.open("wb") as out:
        result = subprocess.run(cmd, stdout=out, stderr=subprocess.STDOUT, timeout=timeout, check=False)
    if result.returncode:
        with log.open("rb") as f:
            f.seek(max(0,log.stat().st_size-3000)); message=f.read().decode("utf-8",errors="replace")
        raise RuntimeError(message or f"Process exited {result.returncode}")

def update(job, **data):
    with LOCK: job.update(data,updatedAt=time.time())

def do_job(job, source, params):
    d=source.parent
    try:
        if job["kind"] in ("convert","render"):
            exe=ffmpeg_exe()
            if not exe: raise RuntimeError("FFmpeg not found. Install FFmpeg or put ffmpeg.exe in Tools.")
            codec,mode,fps=params["codec"],params["encoder"],params["fps"]
            output=d/"forma.mp4"; log=d/"encode.log"; actual=None
            for hardware in ([True,False] if mode=="auto" else [mode=="nvenc"]):
                encoder=CODECS[codec][0 if hardware else 1]
                update(job,message="Encoding "+encoder)
                try:
                    cmd=make_ffmpeg_cmd(exe,source,output,codec,hardware,fps)
                    if job["kind"]=="render":
                        cmd=cmd[:cmd.index("-i")]+["-framerate",str(fps),"-i",str(d/"%08d.png"),"-i",str(source)]+cmd[cmd.index("-map"):]
                        cmd[cmd.index("0:a:0?")]="1:a:0"
                    run(cmd,log)
                    actual=encoder;break
                except Exception:
                    if not (mode=="auto" and hardware):raise
                    output.unlink(missing_ok=True)
            if not actual or not output.is_file() or output.stat().st_size<100: raise RuntimeError("No encoded video")
            update(job, state="done", files={"forma.mp4":output},message="Encoded: "+actual,encoder=actual)
        else:
            python=ROOT/"AI"/".venv"/("Scripts/python.exe" if os.name=="nt" else "bin/python")
            if not python.is_file():raise RuntimeError("Run Setup-AI-Windows.bat first.")
            output=d/"stems";update(job,message="Demucs separation")
            run([str(python),str(ROOT/"AI"/"separate.py"),str(source),"--output",str(output),"--device","auto"],d/"separate.log")
            folder=output/"htdemucs"/source.stem; files={k+".wav":folder/(k+".wav") for k in ("vocals","bass","drums","other")}
            if not all(p.is_file() for p in files.values()):raise RuntimeError("Missing stems")
            update(job,state="done",files=files,message="Demucs complete")
    except Exception as e:
        update(job,state="error",message=str(e)[-2500:])

class Handler(http.server.BaseHTTPRequestHandler):
    server_version="FormaLocal/0.21"
    def log_message(self,*_):pass
    def safe_host(self):
        return self.headers.get("Host","") in (f"127.0.0.1:{self.server.server_port}",f"localhost:{self.server.server_port}")
    def authorized(self):
        return self.safe_host() and secrets.compare_digest(self.headers.get("X-Forma-Token",""),TOKEN) and self.headers.get("Origin","") in ("",f"http://127.0.0.1:{self.server.server_port}",f"http://localhost:{self.server.server_port}")
    def send_json(self,data,status=200):
        b=json.dumps(data).encode();self.send_response(status);self.send_header("Content-Type","application/json");self.send_header("Content-Length",str(len(b)));self.send_header("Cache-Control","no-store");self.send_header("X-Content-Type-Options","nosniff");self.end_headers();self.wfile.write(b)
    def send_file(self,p,mime):
        self.send_response(200);self.send_header("Content-Type",mime);self.send_header("Content-Length",str(p.stat().st_size));self.send_header("X-Content-Type-Options","nosniff");self.send_header("Cache-Control","no-store");self.end_headers()
        with p.open("rb") as f:shutil.copyfileobj(f,self.wfile,1024*1024)
    def do_GET(self):
        if not self.safe_host():return self.send_json({"error":"Invalid Host"},403)
        path=urllib.parse.urlsplit(self.path).path
        if path=="/api/config":
            if self.headers.get("Sec-Fetch-Site","") not in ("","same-origin","none") or self.headers.get("Origin","") not in ("",f"http://127.0.0.1:{self.server.server_port}",f"http://localhost:{self.server.server_port}"):return self.send_json({"error":"Forbidden"},403)
            return self.send_json({"token":TOKEN,"version":APP_VERSION,"ffmpeg":bool(ffmpeg_exe()),"ai":(ROOT/"AI"/".venv"/("Scripts/python.exe" if os.name=="nt" else "bin/python")).is_file()})
        if path.startswith("/api/"):
            if not self.authorized():return self.send_json({"error":"Forbidden"},403)
            m=re.fullmatch(r"/api/jobs/([a-f0-9]{24})(?:/files/([A-Za-z0-9.]+))?",path)
            if not m:return self.send_json({"error":"Not found"},404)
            with LOCK:j=JOBS.get(m[1]);state=dict(j) if j else None
            if not state:return self.send_json({"error":"Unknown job"},404)
            if m[2]:
                p=state.get("files",{}).get(m[2])
                if state["state"]!="done" or not p or not p.is_file():return self.send_json({"error":"Unknown result"},404)
                return self.send_file(p,"video/mp4" if p.suffix==".mp4" else "audio/wav")
            state["files"]=list(state.get("files",{}));return self.send_json(state)
        name=path.lstrip("/") or "index.html"
        if name not in ASSETS:return self.send_json({"error":"Not found"},404)
        mime="text/html; charset=utf-8" if name.endswith(".html") else "text/css" if name.endswith(".css") else "text/javascript"
        return self.send_file(ROOT/name,mime)
    def do_POST(self):
        if not self.authorized():return self.send_json({"error":"Forbidden"},403)
        u=urllib.parse.urlsplit(self.path); params=urllib.parse.parse_qs(u.query)
        if u.path.startswith("/api/render"):return self.render_post(u,params)
        if u.path!="/api/jobs":return self.send_json({"error":"Not found"},404)
        get=lambda k,d="":params.get(k,[d])[0]
        kind=get("kind")
        if kind not in ("convert","separate"):return self.send_json({"error":"Unknown job kind"},400)
        try:size=int(self.headers.get("Content-Length","0"));fps=int(get("fps","30"))
        except ValueError:return self.send_json({"error":"Invalid request"},400)
        if size<1 or size>MAX_INPUT:return self.send_json({"error":"Input size exceeded"},413)
        codec,encoder=get("codec","h264"),get("encoder","auto")
        if codec not in CODECS or encoder not in ("auto","nvenc","cpu") or fps not in (24,30,60):return self.send_json({"error":"Invalid encode options"},400)
        ext=pathlib.Path(get("filename","source.wav")).suffix.lower()
        if kind=="convert":ext=".webm"
        elif ext not in (".wav",".mp3",".flac",".ogg",".m4a",".aac",".aiff",".aif",".opus",".wma",".webm"):return self.send_json({"error":"Unsupported audio extension"},400)
        prune_jobs()
        if shutil.disk_usage(WORK.name).free<size+256*1024**2:return self.send_json({"error":"Insufficient temporary disk space"},507)
        with LOCK:
            if len(JOBS)>=MAX_JOBS or any(j["state"] in ("upload","receiving","running") for j in JOBS.values()):return self.send_json({"error":"Helper is busy or result jobs need cleanup"},409)
            jid=secrets.token_hex(12);job={"id":jid,"kind":kind,"state":"upload","message":"Receiving bytes","updatedAt":time.time()};JOBS[jid]=job
        directory=pathlib.Path(WORK.name)/jid;directory.mkdir();src=directory/("input"+ext)
        try:
            self.connection.settimeout(45)
            with src.open("wb") as f:
                remaining=size
                while remaining:
                    chunk=self.rfile.read(min(1024**2,remaining))
                    if not chunk:raise IOError("Upload interrupted")
                    f.write(chunk);remaining-=len(chunk)
        except Exception as e:
            with LOCK:JOBS.pop(jid,None)
            shutil.rmtree(directory,ignore_errors=True);return self.send_json({"error":"Upload failed"},400)
        update(job,state="running",message="Starting");threading.Thread(target=do_job,args=(job,src,{"codec":codec,"encoder":encoder,"fps":fps}),daemon=True).start()
        return self.send_json({"id":jid},202)
    def render_post(self,u,params):
        get=lambda k,d="":params.get(k,[d])[0]
        try:size=int(self.headers.get("Content-Length","0"))
        except ValueError:return self.send_json({"error":"Invalid size"},400)
        if u.path=="/api/render":
            try:fps,count,w,h=map(int,[get("fps"),get("count"),get("w"),get("h")])
            except ValueError:return self.send_json({"error":"Invalid dimensions"},400)
            codec,encoder=get("codec"),get("encoder")
            if not ffmpeg_exe() or fps not in (24,30,60) or not 1<=count<=1200*fps or not 2<=w<=3840 or not 2<=h<=3840 or w%2 or h%2 or codec not in CODECS or encoder not in ("auto","nvenc","cpu") or not 44<=size<=512*1024**2:return self.send_json({"error":"Invalid render options"},400)
            prune_jobs()
            if shutil.disk_usage(WORK.name).free<size+256*1024**2:return self.send_json({"error":"Insufficient temporary disk space"},507)
            with LOCK:
                if len(JOBS)>=MAX_JOBS or any(j["state"] in ("upload","receiving","running") for j in JOBS.values()):return self.send_json({"error":"Helper busy"},409)
                jid=secrets.token_hex(12);job={"id":jid,"kind":"render","state":"upload","message":"Receiving audio","updatedAt":time.time(),"fps":fps,"count":count,"w":w,"h":h,"codec":codec,"encoder":encoder,"next":0,"bytes":size};JOBS[jid]=job
            d=pathlib.Path(WORK.name)/jid;d.mkdir()
            try:
                self.connection.settimeout(45)
                with (d/"input.wav").open("wb") as f:
                    remaining=size
                    while remaining:
                        b=self.rfile.read(min(remaining,1024**2))
                        if not b:raise IOError("Audio interrupted")
                        f.write(b);remaining-=len(b)
                with (d/"input.wav").open("rb") as f:
                    head=f.read(12)
                if head[:4]!=b"RIFF" or head[8:]!=b"WAVE":raise IOError("Expected WAV")
            except Exception:
                with LOCK:JOBS.pop(jid,None)
                shutil.rmtree(d,ignore_errors=True);return self.send_json({"error":"Audio upload failed"},400)
            update(job,state="receiving");return self.send_json({"id":jid},202)
        m=re.fullmatch(r"/api/render/([a-f0-9]{24})/(frame|finish)",u.path)
        if not m:return self.send_json({"error":"Not found"},404)
        with LOCK:
            j=JOBS.get(m[1])
            if not j or j["state"]!="receiving":return self.send_json({"error":"Invalid render job"},409)
            d=pathlib.Path(WORK.name)/m[1]
            if m[2]=="finish":
                if j["next"]!=j["count"]:return self.send_json({"error":"Missing frames"},409)
                j.update(state="running",message="Encoding frames",updatedAt=time.time())
                threading.Thread(target=do_job,args=(j,d/"input.wav",j.copy()),daemon=True).start()
                return self.send_json({"ok":True},202)
            try:index=int(get("index"))
            except ValueError:return self.send_json({"error":"Invalid index"},400)
            if index!=j["next"] or index>=j["count"] or not 24<=size<=32*1024**2 or j["bytes"]+size>16*1024**3 or shutil.disk_usage(d).free<size+256*1024**2:return self.send_json({"error":"Frame order or disk limit exceeded"},413)
            try:
                self.connection.settimeout(30);b=self.rfile.read(size)
                if len(b)!=size or b[:8]!=b"\x89PNG\r\n\x1a\n" or b[12:16]!=b"IHDR" or struct.unpack(">II",b[16:24])!=(j["w"],j["h"]):raise ValueError("Invalid PNG")
                (d/f"{index:08d}.png").write_bytes(b)
            except Exception:return self.send_json({"error":"Invalid frame upload"},400)
            j["next"]+=1;j["bytes"]+=size;j["updatedAt"]=time.time()
        return self.send_json({"ok":True})
    def do_DELETE(self):
        if not self.authorized():return self.send_json({"error":"Forbidden"},403)
        m=re.fullmatch(r"/api/jobs/([a-f0-9]{24})",self.path)
        if not m:return self.send_json({"error":"Not found"},404)
        with LOCK:
            j=JOBS.get(m[1])
            if not j or j["state"] not in ("done","error","receiving"):return self.send_json({"error":"Cannot remove job"},409)
            JOBS.pop(m[1])
        shutil.rmtree(pathlib.Path(WORK.name)/m[1],ignore_errors=True);return self.send_json({"ok":True})

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=DEFAULT_PORT,help="Stable loopback port (0 chooses a temporary port)")
    parser.add_argument("--no-browser",action="store_true")
    parser.add_argument("--doctor",action="store_true",help="Check local dependencies without starting the server")
    args=parser.parse_args()
    if args.doctor:
        report=doctor();print(json.dumps(report,indent=2));return 1 if report["missingAssets"] else 0
    if not 0<=args.port<=65535:parser.error("port must be in 0..65535")
    try:server=http.server.ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
    except OSError as e:
        print(f"Cannot start Forma Local Studio on port {args.port}: {e}. Close the other instance or use --port 0 (temporary origin).",flush=True);return 1
    url=f"http://127.0.0.1:{server.server_port}/"
    print("Forma Local Studio:",url,flush=True)
    print("Keep this window open while using MP4 export or AI separation. Ctrl+C to stop.",flush=True)
    if not args.no_browser:webbrowser.open(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
    return 0
if __name__=="__main__":raise SystemExit(main())
