"""Loopback release checks without downloading optional dependencies."""
import json, pathlib, sys, threading, time, urllib.request, urllib.error
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import local_studio as h
from http.server import ThreadingHTTPServer
assert h.doctor()["missingAssets"]==[]
assert h.DEFAULT_PORT==18765
server=ThreadingHTTPServer(("127.0.0.1",0),h.Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}"
def req(path,headers=None,method="GET",data=None):
    with urllib.request.urlopen(urllib.request.Request(url+path,headers=headers or {},method=method,data=data),timeout=5) as r:return r.read()
def fail(path,headers,code):
    try:req(path,headers)
    except urllib.error.HTTPError as e:assert e.code==code,(e.code,code)
    else:raise AssertionError("expected error")
try:
    c=json.loads(req("/api/config"));assert c["version"]=="0.21.0" and c["token"]==h.TOKEN
    fail("/api/config",{"Origin":"https://example.invalid"},403)
    fail("/api/config",{"Sec-Fetch-Site":"cross-site"},403)
    fail("/api/config",{"Host":"example.invalid"},403)
    fail("/api/jobs/"+"0"*24,{},403)
    fail("/../README.md",{},404)
    for name in h.ASSETS:assert req("/"+name)
    now=time.time()
    for jid,state,seconds in [("a"*24,"receiving",1900),("b"*24,"done",3700),("c"*24,"running",10000),("d"*24,"receiving",20)]:
        h.JOBS[jid]={"state":state,"updatedAt":now-seconds}
        (pathlib.Path(h.WORK.name)/jid).mkdir()
    assert set(h.prune_jobs(now))=={"a"*24,"b"*24}
    assert set(h.JOBS)=={"c"*24,"d"*24}
    assert not (pathlib.Path(h.WORK.name)/("a"*24)).exists()
    print("Assets, version, host/origin/token, stale-job cleanup and active-job retention passed")
finally:server.shutdown();server.server_close()
