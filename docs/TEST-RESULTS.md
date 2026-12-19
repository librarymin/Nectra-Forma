# v0.21 automated test results

15 of 15 suites passed on Linux. Final shader recheck: five material shaders, four lighting rigs, deterministic alpha and animated geometry. GPU shaders were tested via Mesa/EGL; FFmpeg tests use available software encoders. Windows desktop runtime, NVIDIA hardware acceleration and hosted CI execution were not tested.

| Suite | Result | Seconds |
|---|---|---:|
| core.cjs | PASS | 44.96 |
| composition_checks.cjs | PASS | 10.84 |
| edition_checks.cjs | PASS | 41.9 |
| quality_checks.cjs | PASS | 5.44 |
| workspace_checks.cjs | PASS | 32.67 |
| release_checks.cjs | PASS | 33.06 |
| organic_checks.cjs | PASS | 3.08 |
| release_helper.py | PASS | 0.6 |
| art_collection.cjs | PASS | 79.19 |
| material_motion.cjs | PASS | 9.36 |
| local_helper.py | PASS | 2.92 |
| offline_helper.py | PASS | 0.95 |
| shader_egl.py | PASS | 6.1 |
| material_egl.py | PASS | 4.05 |
| effects_egl.py | PASS | 5.55 |

See Test-Report.json.
