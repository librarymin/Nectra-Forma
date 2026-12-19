# Nectra Forma

**Music-driven generative visuals, motion graphics and artwork.**

Forma is an independent, local-first experimental audio visualization and composition studio. It combines audio and MIDI analysis with layered procedural graphics, visual timelines and offline export.

**Version:** 0.21.0 Studio Lighting preview · Windows-first · Experimental

![Art collection browser — rendered thumbnail index](../Samples/Workspace-Collections.jpg)

![High-fidelity comparison](../Samples/Quality-Comparison.jpg)

![Art Editions — actual renders](../Samples/Edition-Gallery.jpg)

[한국어 사용 가이드](README.ko.md) · [Changelog](../CHANGELOG.md) · [Release checklist](RELEASE.md)

## Features

- 87 original visual presets: 56 Motion and 31 Artwork
- Studio/Organic GLSL effects, five Material 3D shaders with optical lighting, vector motion looks and Canvas 2D alternatives
- Modular visual generator registry, seven art categories and 29 curated artwork collections
- Ordered 18-effect library, up to eight passes per layer and master; individual audio modulation
- Eight composition layers, 13 blend modes, four mask types, per-layer palette/shadow, keyframes, and four legacy post-processing effects
- Audio-reactive frequency controls, 48-band FFT, estimated tempo/key, and MIDI visualization
- Arbitrary instrument stems (up to 32), per-track alignment and audition controls
- Seven interface themes and fifteen visual palettes
- Waveform timeline, keyframe drag editing, and project settings in JSON (.forma)
- PNG, raster PDF, WebM, and optional local FFmpeg MP4 output

## Quick start · Windows

1. Extract the complete release archive.
2. Run `Start-Windows.bat` to open the studio in your browser. Use Edge or Chrome.
3. Open an audio file or try the built-in demo. Pick a Motion or Artwork preset and press Play.
4. Open `Samples/Silk-Studies.forma` after loading the demo to try a layered composition.

No installation is required for the browser-based core. `Build-Windows-App.bat` is an optional .NET 8 / WebView2 build path; the preview archive does **not** contain a prebuilt executable.

For offline MP4 encoding and AI separation, install Python 3 and use `Start-Local-Studio.bat`. The default URL is http://127.0.0.1:18765/; keeping the same origin makes draft recovery available between sessions. `Start-Browser.bat` explicitly opens the core without the desktop wrapper; `Check-Local-Studio.bat` prints local prerequisites without starting the server. Install FFmpeg in PATH or put its executable in `Tools/`. Optional Demucs separation requires the separate AI setup script and model downloads. Core audio analysis is local; the helper binds to loopback.

## Studio Lighting (0.21)

- Material 3D layers: independently selectable Classic (unchanged), Daylight (cool broad softbox), Pearl (warm pastel bounce), Noir (low-key cinematic) analytic linear-light studio environments. They change reflection/transmission and opaque material shading without changing shape, transparency, or animation timing.
- Studio backdrop: subtle directional, palette-derived photographic falloff; remains transparent when transparent output is selected.
- Four original 4:5 collections: Frostlight, Rose Veil, Quiet Tide, After Dark. Real engine renders and editable .forma projects under Samples/Lighting-Works.
- Layer lighting is saved in .forma and recovery/history. Older files default to Classic. Project format remains v9; new Studio backdrop and lighting settings need v0.21 for faithful rendering. CPU material fallback remains approximate and does not emulate the new GLSL light rigs.
- New rig controls appear only on Material 3D layers, and are available for all five such visuals.

## Public Preview candidate (0.20)
- Local draft recovery: checks for changed project settings every eight seconds and on page exit. A previous valid recovery draft is not overwritten until Restore or Discard is chosen. The Export panel contains a manual draft checkpoint, clear and enable/disable controls. Only the scene/settings and stem settings are persisted; no PCM, MIDI contents, or raw media files. Browser storage is origin-specific and may be disabled or cleared. Local Studio's stable port is recommended. Recovery is not a replacement for saving a .forma file.
- Canonical project migration: versions 1–9 are validated and normalized to v9, with deterministic defaults for older schemas and unknown fields removed. The audio buffers stay outside project JSON.
- Local helper: stable loopback port, prerequisite diagnostic mode, stale receiving/result cleanup and temporary disk headroom checks. The browser diagnostics export omits track names, local paths and helper tokens. The AI flag checks environment presence, not successful model inference.
- Release checks: portable source distribution and GitHub CI config for Linux regression tests and Windows .NET build. No Windows executable is bundled; the workflow is not yet run on GitHub. See the release checklist for actual verification limits.

## Professional Art Workspace (0.19)
- Collections / Visuals / Sources navigation. The 25 artwork collections have an actual-render thumbnail browser, searchable by name, family or aspect ratio. Favorites persist locally. Material thumbnails show the material itself; other thumbnails show example layouts, not a guarantee of the current music's frame.
- Select Move, Scale or Rotate above the canvas, then drag the selected visible layer while paused. Move uses normalized position, Scale uses drag distance, Rotate uses horizontal drag. Snap aligns position near center and rotation to 15° steps; the Center button and arrow keys aid positioning. Keyframed layers write the pose at the current playback time (32-key cap). Pointer cancellation restores the original pose.
- Guide grid and 5% safe margin plus transform outline are editor-only. They never enter PNG/PDF/video exports. The outline represents the layer's canvas, not the exact contour of a material.
- Bounded 40-entry scene-only Undo/Redo (Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y outside text inputs). Continuous sliders and pointer gestures are grouped. History tracks layer, effect, palette, template and artwork settings; not imported audio, audio playback, or export settings. A new project load clears history. No source files or PCM are stored in history.
- Existing high-fidelity renderer, v9 project format, 87 generators, 18 effects and 25 templates remain.

## High-Fidelity Rendering (0.18)
- Export profiles: Native (1×), Studio (up to 1.5×), Master (up to 2× internal resolution). Scene graphics, masks and effects are rendered at the internal size and downsampled; text is drawn at final output resolution. Output dimensions stay unchanged.
- Supersampling is capped at 12 megapixels and 6144 pixels on the long side (native output above the cap is still supported). Shader textures respect GPU limits and the same pixel budget. 8K PNG may contain upscaled shader layers and is not claimed to be fully native 8K.
- Material shader: linear-light premultiplied sample averaging, 1/4/8 sampling, resolution-dependent hit tolerance. Auto uses 1 sample during preview playback, 4 on paused preview, 4 Studio / 8 Master; explicit Material setting overrides Auto. Live recording renders at native size (1/4 samples max); use offline MP4 for full quality.
- Preview: 30/60 FPS target; optional adaptive 55–100% scene raster during playback based on measured render time. Paused preview returns to full resolution. Does not affect exported resolution or timeline. Real-time recording reuses the captured frame instead of composing the same scene twice.
- The high-fidelity comparison uses the same Blue Hour scene, timestamp and original analyzed demo audio. Native v0.17 vs. Master v0.18, 1080 × 1350 final output. Software EGL/GLES and Canvas tested; real Windows GPU throughput not measured.

## Art Editions (0.17)
Six original cover and motion-art directions: Blue Hour, Paper Moon, Mistral, Afterimage, Lumen and Daybreak. Select one from the rendered thumbnail gallery or the Editions 0.17 menu; titles and subtitles use your music metadata or custom text. Three new typography layouts fit the title within the composition; four background modes (including Solid) are saved with the scene. Soft backgrounds use the Canvas composition pass while material shaders still use WebGL when supported.

## Advanced Composition Engine (0.16)

Each layer now has a procedural alpha mask (radial, ring, linear, or previous-layer alpha matte), inversion, local mask center, size/boundary, feather, and linear direction. Local masks apply after the layer effect chain and before the layer pose. Previous alpha is scene-space clipping to the immediately preceding visible rendered pass, including its pose/opacity but excluding its shadow. Inverted previous alpha subtracts that pass; with no previous pass normal matte is empty and inverted matte is unchanged. During automatic scene crossfade the previous pass may be a fade pass of the same layer. These are 2D alpha masks, not a 3D depth buffer.

13 blend modes (the prior five plus eight), per-layer palette selection (global or any of 15 named palettes), and soft 2D drop shadow control. Layer palette overrides generator colors only; global background, typography and global effects remain unchanged. Previous alpha, shadows and non-Normal blends use the Canvas compositor even if experimental GPU compositing is enabled; local masks also work with Normal GPU compositing. Historical echo respects advanced masks/shadows. Optional v9 fields migrate old projects to unmasked, global palette, no shadow; opening projects that use advanced blends in older releases is not supported.

Four curated multi-layer art directions are available in Composition 0.16: Azure / Orbit (4:5), Lilac / Reverie (4:5), Mercury / Nocturne (9:16) and Porcelain / Imprint (1:1). Existing 87 visual generators, 18 effects and 15 prior art collections remain. The editable samples are in Samples/ArtCollections. The gallery and vertical 1080×1920 / 24 fps clip use the actual app composition pipeline with exact WebGL shader inputs from analyzed original demo audio, transparent shader pixels rendered via Linux Mesa EGL and composited with the real JS/Canvas pipeline in Node. Gallery shader samples use 4x AA; video uses 1x. Native Windows/browser GPU behavior and real-time throughput still require testing.

## Choreography Engine (0.15)

Material 3D now offers four motion profiles (Drift, Elastic, Ripple and Cinematic) plus Legacy 0.14. Controls are per layer: profile, deformation depth (0–150%) and inertia (0–100%). Profiles use a finite historical window of interpolated FFT-band features, energy and spectral-flux onsets. Fast/slow envelopes and a decaying peak drive the actual SDF geometry (nonuniform warping, lift, twist, squeeze), material reflections and color accents rather than simply transforming a 2D layer. Inertia controls the window and decay; it is not physical dynamics. File motion is deterministic at arbitrary playheads, including manual seeking and offline rendering. Live capture uses time-stamped recent features; it is not a recording/replay guarantee. Existing layer frequency filters and stem selection feed the motion sampler. Depth zero disables new deformation, not ambient movement or the original smoothed audio response. Legacy restores 0.14 behavior.

New projects and the five Material art directions use the new motion profiles. v9 projects without these optional fields migrate to Legacy; the three fields are persisted, bounded, independently copied with layers, and older settings remain readable. Existing 87 looks and 18 effects are retained.

The 8-second 1920×1080 / 24fps sample was rendered from the actual JavaScript audio analysis of the original Signal Bloom synthesized demo, not a manually generated beat clock. The two shots use Aero Glass / Elastic and Satin Loop / Ripple. The 4-sample contact sheet shows the same time-addressed motion. Run `node tests/material_motion.cjs` to generate the motion inputs and test transient decay, gain/depth, source isolation, seek determinism, duplicates and project migration. The five GLSL materials are also independently tested for geometry-only motion response. Actual Windows WebView2 and hardware real-time performance remain untested.

## Material Engine (0.14)

This release introduces a separate WebGL2 signed-distance-field ray-marched renderer, with five new materials: Aero Glass, Porcelain Bloom, Satin Loop, Opal Veil and Mercury Fold. The previous 82 looks and 18 effects remain unchanged. Material 3D has its own art-style filter and five editable single-sculpture art directions. Aero Glass is the initial scene. Shapes are deterministic and react to smoothed music envelopes.

The new shader performs surface tracing, normal estimation, analytic softbox reflection, approximate transmission through the object, Beer–Lambert-style absorption, Fresnel reflections, approximate local occlusion, filmic tone mapping, 8-bit dithering and optional four-sample subpixel antialiasing. These are physically inspired calculations, not a path-tracing renderer, external HDRI, actual scene-backdrop refraction or a full physically based material system. Tone mapping is inside the shader; the application does not output HDR video. Quality controls offer 960/1440/1920-pixel preview sizes and Auto/Preview/Fine sampling. Auto uses four samples at 1800 px or above; Fine always uses four. Preview and export cost depends on GPU and scene; real-time 4K is not guaranteed. WebGL2 unavailable uses visibly labeled Legacy approximation.

Samples: actual GLSL render five materials, 1920×1080 at 24fps (five seconds, synthetic demo audio); 3840×2160 four-sample Aero Glass still; gallery uses curated palettes with actual 1080-square four-sample GLSL output. Mesa software OpenGL ES 3 tested deterministic frames, alpha and audio response. Windows WebView2, browser interaction and actual hardware GPU performance are unverified in this environment. Project schema v9 is retained; new look IDs require 0.14. Quality and preview resolution are session controls, not project fields.

## Organic Art Engine (0.13)

Four new shader materials — Mineral Current, Ink Diffusion, Cellular Garden and Dye Plume — trace an analytic velocity field backwards using midpoint integration, combined with procedural pigment and cellular patterns. Streamweave and Flux Flock use Canvas flow trajectories with deterministic seeded sampling. The latter uses up to 24,000 particle candidates at maximum density. The effects are stylized procedural art, not a physical fluid/diffusion simulation or GPU particle simulation. All six looks are time-addressed and music-reactive; shader fallbacks are approximate. Four additional curated compositions appear under Art collections, with editable project examples in Samples/ArtCollections. Project schema v9 is retained; the new look IDs require 0.13.

[Actual GLSL animation sample](../Samples/Organic-Sample.mp4): four new shader styles, synthetic demo modulation/audio, 640×360 at 30fps, eight seconds. Mesa software OpenGL ES 3 validates shader output; Windows WebView2 and hardware GPU performance have not been tested here. `node tests/organic_checks.cjs` tests Canvas visual contrast, motion and determinism.

## Art Engine (0.11)

Select an art collection from the layout menu: Azure Studies, Pigment Journal, Silver Current, Nocturne, Edition / No. 01 or Porcelain Lines. Each sets the palette, composition, aspect ratio, typography and master effects. Existing audio and stem sources are retained. Use the style inspector to add, disable, reorder and remove effects. Choose Selected layer or Full composition, then choose a pass, its strength and optional audio modulation. Music depth adds a bounded amount of response from bass, mid, high, energy or hit. Projects use schema v9; v1–v8 migrate with empty effect chains. The six new original generators are deterministic Canvas vector/point generators; the 0.10 WebGL2 engine and all legacy looks remain available. In v0.12 the effect chain runs in WebGL2 when available, using two reusable framebuffer textures. The Canvas compatibility renderer remains selectable and automatically takes over if WebGL2 fails. The visual results are intentionally approximate rather than pixel-identical between backends. Mirror blends a mirrored image, spatial echo is not a true feedback trail, and chromatic split / pigment are stylized approximations.

## Optical Engine (0.12)

In Style → Effect chain choose Auto (WebGL2) or Canvas compatibility. The status reports GPU / Canvas fallback. The chain runs one input upload and two alternating framebuffer textures per invocation, with a final copy back into the Canvas composition. This is not a fully GPU-native compositor: Canvas generators, layer composition and export still involve copies. Eighteen effects are available, including six new passes: kaleidoscope, lens curvature, duotone, print dither, halation, and paper texture. Bloom uses multi-radius bright samples, chromatic split samples separate RGB offsets, warp is continuous, and opaque composition edges clamp while transparent layers retain alpha. Four finish recipes replace the selected target's effect chain when Apply is pressed. Existing projects still load; the visual result of existing effects may change when Auto GPU is active. Canvas compatibility restores the previous twelve reference implementations. The extra effect IDs require v0.12 or newer.

The GPU demo was rendered using the actual Canvas generator source frames and the actual GLSL effects through EGL/GLES3 (software Mesa), not a simulated effect screenshot. `tests/effects_egl.py` tests every pass, 8-pass ordering, opacity and no-op behavior. This does not measure Windows or NVIDIA GPU performance; the browser WebGL JS path still requires device testing.

## Stems (0.9)

Load the original song first, then open **Sources → Stem files**. Any instrument filename is accepted. Each imported track can be renamed, auditioned, adjusted in time, and deleted individually. Short tracks are silent outside their available interval, and longer tracks are viewed within the original song's timeline. Positive offset delays the track; negative offset advances it. There is no automatic beat matching or time stretching yet.

Import up to 32 tracks, with a 1 GiB decoded PCM budget for stems and a 1 GiB single-file limit. Actual decoding depends on the browser and available memory. A 90 MB WAV is not rejected solely for its size. Audition volume changes monitoring only, not the final master audio or visual response.

Assign the desired stem to a layer under **Layer → Audio source**. The project records arrangement, track labels, offset, monitoring volume and source IDs, but does not embed audio. Reload audio and stems when reopening a project; for identical filenames use the same import order.

## Development and verification

The app uses browser JavaScript, Canvas, WebGL2, Web Audio and a Python loopback helper. Windows desktop host source is in `Windows/`.

- `node tests/core.cjs` — install `@napi-rs/canvas` locally for the tests. Tests include 82 unique legacy renders, five Material compatibility renders, audio/MIDI and scene regression, stem import using a mocked decoder, alignment and project recovery.
- `node tests/composition_checks.cjs` — pixel-level radial/ring/linear alpha, previous matte, inversion, blend modes, layer palette/shadow, independent duplication and v9 migration.
- `python tests/shader_egl.py` — Linux EGL/GLES + Pillow; compiles and runs the actual GLSL materials.
- `python tests/local_helper.py` / `python tests/offline_helper.py` — requires FFmpeg and FFprobe.

Sample: `Samples/Art-Collections.jpg` and `Samples/Art-Sample.mp4`, actual composition renderer with the original synthesized demo track. `tests/art_collection.cjs` validates collection restore, independent effect chains, all eighteen effects, render determinism, ordering and v8 migration.

### Known limitations

This is a preview, not a production-grade application. Native Windows builds and browser layout, actual large WAV decoding on Windows, RTX hardware acceleration and real 4K60 performance need device testing. Studio objects use signed-distance ray marching with procedural lighting and stylized glass; fabric and particles use analytic shading. These are not physically based optical transmission, ray tracing of a full scene, or a physics simulation. System audio capture is browser-dependent; native WASAPI capture is not included. AI source separation is optional and requires external dependencies.

## Repository and license

Historical pre-publication note: the original preview had not been published. The v0.21.0 public-preview source package now includes the owner-selected MIT license. See [LICENSE-NOTES.md](../LICENSE-NOTES.md) for details.
