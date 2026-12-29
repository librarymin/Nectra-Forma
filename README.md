# Nectra Forma

**Generative Visual Art Studio** — transform music into procedural artwork, layered motion graphics, and animated cover art.

![Studio Lighting artwork rendered by Forma](Samples/Lighting-Works/Lighting-Gallery.jpg)

Local-first · Windows-first · Experimental public preview · MIT

[한국어 사용 가이드](docs/README.ko.md) · [Changelog](CHANGELOG.md) · [Development history](docs/DEVELOPMENT-HISTORY.md) · [Test results](docs/TEST-RESULTS.md)

## Overview

Nectra Forma is an independent generative art studio driven by audio and MIDI analysis. It emphasizes artistic composition, material shading, lighting and typography rather than traditional frequency-meter displays. It runs locally in a modern browser, with an optional Windows desktop wrapper and local export helper.

## Features

| Area | Capabilities |
| --- | --- |
| Visual engine | 87 procedural visuals (56 Motion, 31 Artwork), 29 curated collections |
| Material & lighting | Five Material 3D shaders, four lighting rigs, WebGL2 with approximate Canvas fallback |
| Compositing | Up to 8 layers, 13 blend modes, 4 mask types, layer palette and shadow, 18 ordered effects |
| Motion | Audio modulation, keyframed transforms, visual timeline, waveform editing |
| Audio | 48-band FFT, estimated tempo/key, MIDI visualization, up to 32 aligned stems |
| Design | 7 UI themes, 15 artwork palettes, editable typography and aspect ratios |
| Projects | .forma scene files, undo/redo, local settings recovery (media stored separately) |
| Export | PNG, raster PDF, WebM; optional local FFmpeg MP4 |

## Air Studio · v0.22.0

A restyled workspace, five redesigned material looks, progressive thumbnail rendering and refreshed collection previews. The CPU renderer is intentionally the default; the previous GLSL appearance remains available through the experimental GPU launcher. The renderer caps internal raster resolution at 2400 pixels for bounded memory and does not provide equivalent lighting controls to the old GLSL implementation.

## Studio Lighting · v0.21.0 (historical renders)

Classic, Daylight, Pearl and Noir provide distinct analytic studio lighting environments for the five Material 3D looks. The four new collections are Frostlight, Rose Veil, Quiet Tide and After Dark.

![Same artwork with Classic and Daylight lighting](Samples/Lighting-Works/Lighting-Comparison.jpg)

[View motion sample](Samples/Lighting-Works/Frostlight.mp4) · [Editable artwork projects](Samples/Lighting-Works)

The gallery and comparison are actual engine renders, not UI mockups. Still samples use the app's GLSL shader via Mesa EGL and its Canvas composition pipeline; the short video uses original synthetic demo audio.

## Quick start

1. Download and extract the complete release ZIP.
2. Double-click `Start-Browser.bat` (Windows) or open `index.html` in a modern browser such as Chrome or Edge.
3. Import audio or select the built-in demo. Choose a collection and press Play.
4. Open an editable project from `Samples/Lighting-Works/` or `Samples/ArtCollections/`.
5. Adjust layers, palettes and effects, then export.

The browser core needs no npm, Python, FFmpeg or model downloads. The default Studio renderer uses a smooth-shaded software mesh and Canvas 2D for reliable startup. The original WebGL renderer is opt-in using Start-GPU-Browser.bat (experimental).

### Optional local features

- **Offline MP4 export:** install Python 3 and FFmpeg, then run `Start-Local-Studio.bat`. Default address: `http://127.0.0.1:18765/`.
- **Windows desktop build:** run `Build-Windows-App.bat` with .NET 8 SDK and WebView2 installed. No prebuilt EXE is included in the source/browser package. The separate Win64 ZIP includes the .NET runtime and requires Edge WebView2.
- **AI stem separation:** optional Demucs setup with `Setup-AI-Windows.bat`; models and dependencies are installed separately.
- **Prerequisites check:** run `Check-Local-Studio.bat` for diagnostics.

## Architecture

- JavaScript / HTML / CSS — local editing workspace and audio analysis
- Web Audio API — playback and frequency analysis
- WebGL2 / GLSL — material and shader visuals
- Canvas 2D — vector visuals, layer composition and typography
- Python / FFmpeg — optional local render encoding and stem separation
- C# / .NET / WebView2 — optional Windows desktop host

## Verification and status

This is an experimental **v0.22.1 final experimental preview**, not a stable 1.0 release.

For v0.21.0, the Linux regression suite passed 15/15 tests, including Mesa EGL shader rendering and software FFmpeg encoding. v0.22.1 ends active feature development. See [test results](docs/TEST-RESULTS.md) and [known limits](docs/RELEASE.md).

The v0.22.1 workflow gates packaging on extracted Chromium and Windows WebView2 startup checks. Local verification does not exercise Windows, NVIDIA hardware or hosted CI. High-resolution output is subject to texture and supersampling limits; Canvas fallback may look different. Source media are not embedded in project files or drafts.

## Nectra projects

- [Nectra Prism](https://github.com/librarymin/Nectra-Prism) — Audio restoration and noise suppression
- [Nectra Spectrum Studio](https://github.com/librarymin/Nectra-Spectrum) — Professional Audio Visualizer
- **Nectra Forma** — Generative Visual Art Studio

## License

[MIT License](LICENSE). See [licensing notes](LICENSE-NOTES.md) for optional dependency and imported media considerations.
