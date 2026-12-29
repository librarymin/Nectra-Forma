# Nectra Forma 0.22.1 — Final experimental preview

## What to distribute

The ZIP is a source-based portable preview, not a signed installer or prebuilt executable. Extract the entire directory first. Keep `index.html`, all scripts, and CSS together. The browser core does not require npm, Python, FFmpeg or AI weights.

- `Start-Windows.bat`: Win64 build only; use Start-Browser.bat if absent.
- `Start-Browser.bat`: explicitly open the browser core.
- `Start-Local-Studio.bat`: Python loopback service for offline MP4 and optional AI. Default port 18765; if in use, stop the other instance or pass `--port 0` (separate browser storage origin).
- `Check-Local-Studio.bat`: dependency check without opening the server.
- `Build-Windows-App.bat`: optional .NET 8 Windows x64 WebView2 build, needs SDK and WebView2. Win64 publishes self-contained.

## Verification commands

```sh
npm install --no-audit --no-fund
python -m pip install -r requirements-test.txt
python tests/run_suite.py --core
# Linux with libEGL/libGLES Mesa, FFmpeg and FFprobe:
python tests/run_suite.py --jobs 2 --report test-report.json
python local_studio.py --doctor
```

The regression runner records test-level pass/fail and elapsed time. Canvas rendering checks do not assert actual Windows graphics-driver performance. Mesa EGL runs actual shaders using a software renderer.

## Before a public GitHub release

- [x] Owner selected MIT. See LICENSE and LICENSE-NOTES.md.
- [ ] Confirm rights to any user-added songs, screenshots, artwork and optional redistributed binaries.
- [ ] Perform a clean Windows extraction and start Browser and Local Studio modes.
- [ ] Test Windows WebView2 build and launch; verify required .NET and WebView2 runtime on a fresh machine.
- [ ] Load a normal MP3, a large WAV and MIDI-only input; validate STEM loading and removal.
- [ ] Save/reopen .forma, restart Local Studio at the same URL, restore and discard a draft.
- [ ] Test multilevel Undo/Redo and direct canvas transform, including keyframed layers.
- [ ] Export PNG and PDF, real-time WebM and offline 1080p MP4; verify audio sync.
- [ ] Measure actual 30/60 FPS preview and 4K export on target GPU; check CUDA/NVENC availability and fallback.
- [ ] Run GitHub CI (workflow configuration is included but not yet executed remotely).
- [ ] Capture genuine Windows screenshots; mark as experimental preview.
- [ ] Publish repository and v0.22.1 tag/release only after owner approval.

## Known limits

- 8K output is still limited by shader and supersampling budgets; do not claim all layers are native 8K.
- WebGL2 may fall back to Canvas; appearance can differ.
- The recovery draft stores settings, not source media or undo history, and is tied to the browser origin.
- Offline video may use substantial temporary disk space; job maximums remain enforced.
- AI separation is optional and requires its own environment and model weights; environment detection does not imply inference validation.
- No Windows installer, digital signature, actual hardware benchmark or automatic upload is included.
