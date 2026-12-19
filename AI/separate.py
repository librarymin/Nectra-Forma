"""Optional local Demucs runner. Does not send audio to a server."""
import argparse
import importlib.util
import subprocess
import sys
from pathlib import Path

def command(audio, output, device):
    return [sys.executable, "-m", "demucs", "-n", "htdemucs", "-d", device,
            "--float32", "-o", str(output), str(audio)]

def main():
    p = argparse.ArgumentParser(description="Separate one track into drums, bass, vocals, other.")
    p.add_argument("audio", type=Path)
    p.add_argument("--output", type=Path, default=Path("Stems"))
    p.add_argument("--device", choices=["auto", "cuda", "cpu"], default="auto")
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args()
    if not args.audio.is_file():
        p.error("Input audio does not exist.")
    device = args.device
    if device == "auto":
        if importlib.util.find_spec("torch"):
            import torch
            device = "cuda" if torch.cuda.is_available() else "cpu"
        else:
            device = "cpu"
    cmd = command(args.audio.resolve(), args.output.resolve(), device)
    if args.dry_run:
        print(subprocess.list2cmdline(cmd))
        return
    if not importlib.util.find_spec("demucs"):
        p.error("Demucs not installed. Run Setup-AI-Windows.bat first.")
    args.output.mkdir(parents=True, exist_ok=True)
    print("Demucs:", device, flush=True)
    subprocess.run(cmd, check=True)
    expected = args.output.resolve() / "htdemucs" / args.audio.stem
    missing = [name for name in ("drums", "bass", "vocals", "other") if not (expected / (name + ".wav")).is_file()]
    if missing:
        raise RuntimeError(f"Missing stems: {missing}; inspect {expected}")
    print(f"Import these four WAV files into Forma: {expected}", flush=True)

if __name__ == "__main__":
    main()
