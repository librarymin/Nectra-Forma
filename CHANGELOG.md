## v0.22.1 — final experimental preview

- Preserve v0.22 visuals and project format.
- Render first frame before deferred thumbnails; keep thumbnail work out of playback.
- Report startup/render failures and recover the render loop.
- Self-contained Win64 package and startup watchdog; test extracted archives in CI.
- End active feature development.

## v0.22.0 — Air Studio

- White/pastel workspace redesign.
- Original CPU material renderer with smooth per-pixel depth-tested shading, thin silk filaments and motion.
- Progressive thumbnail rendering, default low-cost Studio startup and opt-in legacy GPU mode.
- Updated collection artwork, preserved project format 9.

# v0.21 · Studio Lighting

- Four per-layer studio lighting rigs (Classic + Daylight, Pearl, Noir).
- Studio backdrop and four curated 4:5 original collections.
- Lighting persistence, legacy defaults, actual render examples and lighting shader tests.

# Changelog

## 0.20.0 — Public Preview candidate
- Browser-local project draft recovery with previous-draft protection, enable/disable, manual checkpoint, restore and clear.
- Canonical v1–v9 migration with validated defaults, unknown-field stripping and imported stem settings isolated from loaded media.
- Stable loopback port 18765, explicit browser launcher, local prerequisite doctor, sanitized browser diagnostics.
- Stale local-helper job cleanup and temporary disk headroom checks.
- Portable source packaging, pinned test dependencies, regression runner and Linux/Windows CI configuration.
- Existing 87 looks, 18 effects, 25 collections and v9 scene schema retained.

## 0.19.0 — Professional Art Workspace
- Dedicated searchable, favorite-filtered collection gallery with 25 actual-render thumbnails.
- Pause-to-edit canvas Move / Scale / Rotate, snapping, centering, keyboard nudges, keyframe pose updates and cancel.
- Editor-only safe margin, thirds grid, selected layer bounds and origin.
- Scene-only 40-step undo/redo for tracked editing commands, continuous sliders and gestures.
- Theme state synchronization; existing art engine, project format and export retained.

## 0.18.0 — High-Fidelity Rendering
- Native / Studio / Master export profiles, resolution-bounded whole-scene supersampling and high-quality resize; text stays at final resolution.
- 8-sample Material mode, linear-light premultiplied accumulation, resolution-sensitive trace threshold.
- 30/60 fps preview target, adaptive preview raster with hysteresis, restore full-quality when paused.
- Real-time recording reuses the output frame for preview; offline renderer retains highest quality.
- Existing 87 generators, 18 effects and 25 templates remain.

## 0.17.0 — Art Editions
- Six original artwork directions across square, portrait and reel compositions; 25 curated templates total.
- Three title layouts with text fitting and independent metadata; four background modes with persistent settings.
- Existing v9 scenes default to solid backgrounds. Gradient scenes use Canvas composition.
- Existing 87 generators and 18 effects retained.

## 0.16.0 — Advanced Composition Engine
- 4 mask types: radial, ring, linear and previous visible pass alpha matte; feather, offset, size, angle, invert.
- 13 blend modes, independent palette override and soft shadow per layer.
- 4 curated multilayer art directions; 19 total. 87 looks and 18 effects retained.
- Scene validation, layer duplicate isolation, optional v9 migration and mask/shadow-aware echo.
- Actual composed gallery and 9:16 clip using original analyzed demo and real shader pixels.

## 0.15.0 — Choreography Engine
- Four new per-layer Material motion profiles and Legacy option; depth and inertia.
- Time-addressed FFT energy and spectral-flux envelope, decaying transients, actual SDF warp and lighting response.
- File seek/export deterministic; live capture uses timestamped recent history.
- v9 optional-field migration retains legacy appearance for old projects; motion presets on new scenes.
- 87 looks and 18 effects retained. Original analyzed demo drives Full HD 24fps sample.

## 0.14.0 — Material Engine
- Separate SDF ray-marched renderer, analytic studio lights, Fresnel, approximate internal refraction and absorption, filmic mapping, dither and 4-sample AA.
- Five materials, five art directions, Material 3D filter and adjustable preview resolution. 87 total looks.
- Prior 82 looks and 18 effects retained; project schema v9 retained.
- Actual Full HD animation and 4K still; Mesa shader validation and Canvas regression. No hardware performance claim.

## 0.13.0 — Organic Art Engine
- 4 new audio-reactive GLSL organic materials and 2 Canvas flow looks; 82 total.
- 4 additional curated art compositions (10 total), with editable sample projects.
- Deterministic analytic velocity fields, midpoint integration, pigment and cellular patterns; no physical fluid solver.
- Existing effects, motion/artwork, audio/MIDI, stems and export retained.
- 20 shader variants tested in Mesa, 82 look regression and Canvas contrast/motion checks.

## 0.12.0 — Optical Engine
- WebGL2 ping-pong effect chain, automatic Canvas fallback and backend status.
- 18 GPU passes, six new effect types and four finish recipes.
- RGB channel sampling, multi-radius bright bloom, continuous warp, paper grain, alpha-aware edge handling.
- All 76 motion/artwork looks and previous project schema retained.
- EGL shader tests and actual rendered sample, no hardware performance claims.

## 0.11.0 — Art Engine
- Modular generator registry, six original art generators and six style filters. 76 looks total.
- Six curated collection templates, with palette, layout, typography and master effects.
- 12 ordered Canvas effect passes; separate master and per-layer chains, pass bypass, reorder and audio modulation.
- Project schema v9 with v1–v8 migration. All prior looks, MIDI, stems, timeline and exports retained.
- GPU effect pipeline is planned for 0.12; the reference implementation is Canvas.

## 0.10.0 — Studio Materials
- 70 looks total: 40 Motion, 30 Artwork. Four new looks: Opaline Pearl, Porcelain Chrysalis, Tidal Threads, Kinetic Stones.
- Rebuilt all six existing GLSL looks with studio lighting, surface shading, flowing silk and layered particle fields; legacy shaders remain selectable.
- Redesigned ten Canvas vector motion looks; classic renderer retained.
- Audio envelope interpolation and weighted temporal smoothing for Studio shaders; supersampled shader thumbnails.
- Default new scene is Opaline Pearl. All v0.9 project, stem, MIDI and export features retained.

## 0.9.0 — Preview
- Generalized instrument stem import; arbitrary filenames, distinct IDs, up to 32 tracks.
- Accept varying durations; start-aligned by default, manual offset, individual audition and monitoring volume.
- Per-file outcomes, custom names, per-track removal, saved configuration.
- Timeline keyframe drag; project schema v8, migration from v1–v7.
- Prismatic Glass and Particle Veil: 66 looks, six GLSL materials.
- English README, Korean guide, sample clip and Git hygiene.

## 0.8
Studio workspace, searchable library, waveform timeline, per-layer audio response, Silk Current.

## 0.7
GLSL materials, animation keyframes, post-processing.

## 0.6
Expressive graphics and optional offline MP4 render pipeline.

## 0.5
Local helper, format conversion and system audio experiments.

## 0.1–0.4.1
Core renderer, analysis, compositions, MIDI, optional stems and metadata controls.
