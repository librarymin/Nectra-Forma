"""Smoke test the actual extracted .NET desktop host (Windows only)."""
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import zipfile

def main():
    archive=Path(sys.argv[1]).resolve()
    with tempfile.TemporaryDirectory(prefix="forma-win-") as d:
        with zipfile.ZipFile(archive) as z:
            z.extractall(d)
        root=Path(d)/"Nectra-Forma"
        exe=root/"Desktop/NectraForma.exe"
        p=subprocess.Popen([str(exe),"--smoke-test"],cwd=root)
        try:
            code=p.wait(timeout=75)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait()
            raise RuntimeError("Windows desktop startup timed out")
        log=Path(os.environ["LOCALAPPDATA"])/"Nectra"/"Forma"/f"startup-smoke-{p.pid}.log"
        result=log.read_text(encoding="utf-8") if log.exists() else ""
        print(result)
        if code!=0 or "Windows WebView2 startup and selection passed" not in result:
            raise RuntimeError(f"Windows desktop smoke failed, exit={code}")
if __name__=="__main__":main()
