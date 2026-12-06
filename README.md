# bradikinin-vector-studio

Bradikinin Vector Studio (v7) — Procedural 2D SVG nighttime survival horror briefings using OpenMontage conventions, Remotion, Fish Audio (`s3-pro-free` Deep Voice), CC0-first Freesound API v2 foley, 2-pass linear `-14 LUFS` spatial audio mastering, and 4-way parallel sharded GitHub Actions CI.

## Episode 01: `the-two-lights-rule`
- **Title:** *If Your Bedroom Door Is Cracked Open at 2:47 A.M.*
- **Runtime:** 5:16 (`316.10s`, 9,483 frames @ 30fps, 1920x1080 H.264)
- **Visual Style:** Flat Minimalist with Heavy Lighting (LIMBO/INSIDE inspired), 2-bone analytical IK, C1 Cubic Hermite splines, 2.5D perspective floors, 3-layer volumetric cones, 4-plane cinema depth parallax, bundled Inter Light (300) captions.
- **Audio:** Fish Audio `s3-pro-free` (Deep Voice, act-modulated speed `0.92–0.95`, 1.5x vocal boost) + evolving D-minor sub-drone + CC0-first Freesound house foley with `-15ms` pre-roll, stereo panning, shared hallway reverb, and `-14.0 LUFS` 2-pass linear mastering with sample-accurate dead-air mute gates.

## Workflows
Run `.github/workflows/render.yml` via `workflow_dispatch`:
- `preview_only`: ~90s Gate A/B audit, labeled contact sheets (`S01..S15`), and 15-second peak-scene preview sample.
- `full_render`: ~3–4m 4-way parallel sharded render, lossless concat, `-14 LUFS` master, Gate C QA, A/B thumbnails, 35s 9:16 vertical teaser short, metadata/credits, and GitHub Release.
