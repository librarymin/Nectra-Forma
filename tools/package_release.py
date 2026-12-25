#!/usr/bin/env python3
"""Package the checked-out commit and, optionally, its Windows publish output."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "Nectra-Forma/"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--kind", required=True, choices=("browser", "win64"))
    parser.add_argument("--desktop", type=Path, default=ROOT / "Desktop")
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?", version):
        raise ValueError(f"Unsupported package version: {version}")
    if os.environ.get("GITHUB_REF_TYPE") == "tag" and os.environ.get("GITHUB_REF_NAME") != f"v{version}":
        raise ValueError("Release tag must be v + package.json version.")
    desktop = args.desktop.resolve()
    if args.kind == "win64":
        for required in ("NectraForma.exe", "NectraForma.dll", "NectraForma.runtimeconfig.json",
                         "NectraForma.deps.json", "assets/index.html"):
            if not (desktop / required).is_file():
                raise FileNotFoundError(f"Windows publish output missing: {required}")
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    label = "Browser" if args.kind == "browser" else "Win64"
    dest = out / f"Nectra-Forma-v{version}-{label}-Portable.zip"
    temporary = dest.with_suffix(".tmp")
    try:
        # Export tracked committed files only; not .git, locally generated files,
        # node_modules, Python environments or untracked personal media.
        subprocess.run(["git", "archive", "--format=zip", f"--prefix={PREFIX}",
                        f"--output={temporary}", "HEAD"], cwd=ROOT, check=True)
        with zipfile.ZipFile(temporary, "a", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            names = set(archive.namelist())
            if any(n.startswith(PREFIX + "Desktop/") for n in names):
                raise ValueError("Desktop/ must not be committed; publish output is packaged separately.")
            if args.kind == "win64":
                for path in sorted(desktop.rglob("*")):
                    if path.is_file():
                        archive.write(path, PREFIX + "Desktop/" + path.relative_to(desktop).as_posix())
            readme = (
                f"Nectra Forma v{version} - {label} Portable\n\n"
                "Extract the entire ZIP before starting.\n"
                "Windows: Start-Browser.bat opens the browser core.\n"
                "Linux/macOS: open index.html in a supported desktop browser.\n"
                "Optional local MP4/AI features need Python, FFmpeg and separate dependencies.\n"
            )
            if args.kind == "win64":
                readme += (
                    "\nWindows x64 desktop launch: Start-Windows.bat\n"
                    "Requires Microsoft .NET 8 Desktop Runtime (x64) and Edge WebView2 Runtime.\n"
                    "No .NET SDK is needed to launch the packaged executable.\n"
                    "Unsigned preview; the actual Windows GUI/GPU runtime is not exercised by CI.\n"
                )
            archive.writestr(PREFIX + "PORTABLE-START.txt", readme)
        with zipfile.ZipFile(temporary) as archive:
            bad = archive.testzip()
            if bad:
                raise ValueError(f"Corrupt ZIP entry: {bad}")
            names = set(archive.namelist())
            required = ["LICENSE", "index.html", "studio.css", "forma.js", "composition.js",
                        "Start-Browser.bat", "Start-Windows.bat", "local_studio.py", "PORTABLE-START.txt"]
            required += re.findall(r'<script[^>]+src="([^"]+)"', archive.read(PREFIX + "index.html").decode("utf-8"))
            if args.kind == "win64":
                required += ["Desktop/NectraForma.exe", "Desktop/assets/index.html"]
                required += ["Desktop/assets/" + name for name in required if name.endswith(".js") and not name.startswith("Desktop/")]
            absent = [n for n in required if PREFIX + n not in names]
            if absent:
                raise ValueError(f"Package missing required files: {absent}")
        temporary.replace(dest)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"Verified package: {dest} ({dest.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
