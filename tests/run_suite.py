"""Run release tests with isolated output paths and explicit pass/fail reporting."""
import argparse, concurrent.futures, json, os, pathlib, subprocess, sys, tempfile, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
CORE=["startup_safe.cjs","core.cjs","composition_checks.cjs","edition_checks.cjs","quality_checks.cjs","workspace_checks.cjs","release_checks.cjs","organic_checks.cjs"]
FULL=["art_collection.cjs","material_motion.cjs","local_helper.py","offline_helper.py","shader_egl.py","material_egl.py","effects_egl.py"]
def main():
    p=argparse.ArgumentParser();p.add_argument("--core",action="store_true");p.add_argument("--jobs",type=int,default=2);p.add_argument("--report",type=pathlib.Path);a=p.parse_args()
    cases=CORE+["release_helper.py"]+([] if a.core else FULL)
    if sys.platform!="linux" and not a.core:
        p.error("Full suite includes Linux EGL tests; use --core on Windows")
    with tempfile.TemporaryDirectory(prefix="forma-tests-") as work:
        def run(name):
            dst=pathlib.Path(work)/name;dst.mkdir()
            env=os.environ.copy();env.update({"FORMA_COLLECTION":str(dst/"collection"),"FORMA_MOTION_OUT":str(dst/"motion"),"FORMA_SHADER_OUT":str(dst/"shader"),"FORMA_MATERIAL_SIZE":"320,400","FORMA_SAMPLES":"8"})
            cmd=["node",str(ROOT/"tests"/name)] if name.endswith(".cjs") else [sys.executable,str(ROOT/"tests"/name)]
            start=time.monotonic()
            try:
                r=subprocess.run(cmd,cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,errors="replace",timeout=600)
                return {"test":name,"passed":r.returncode==0,"seconds":round(time.monotonic()-start,2),"output":r.stdout}
            except (subprocess.TimeoutExpired,OSError) as e:return {"test":name,"passed":False,"seconds":round(time.monotonic()-start,2),"output":str(e)}
        rows=[]
        with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,min(a.jobs,4))) as pool:
            for future in concurrent.futures.as_completed([pool.submit(run,n) for n in cases]):
                r=future.result();rows.append(r);print(("PASS" if r["passed"] else "FAIL"),r["test"],r["seconds"],"s",flush=True)
                if not r["passed"]:print(r["output"][-5000:],flush=True)
        rows.sort(key=lambda x:cases.index(x["test"]));passed=sum(r["passed"] for r in rows)
        print(f"{passed}/{len(rows)} suites passed",flush=True)
        if a.report:a.report.write_text(json.dumps({"passed":passed,"total":len(rows),"suites":rows},indent=2),encoding="utf-8")
        return 0 if passed==len(rows) else 1
if __name__=="__main__":raise SystemExit(main())
