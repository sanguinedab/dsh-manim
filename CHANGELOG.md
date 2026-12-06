# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres
to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Rewrote the README around install and first use, and added a Simplified
  Chinese translation in `README.zh.md`.
- Pointed manimgx links at its documentation (`manimgx.academa.ai`) and listed
  the supported install methods: npm, GitHub repository, or local directory.
- Replaced the sparse 720p demo storyboard with a six-frame 1080p Euler's
  formula scene (`examples/euler.py`); every play ending now carries content.
- Redrew the plugin detail preview as a three-frame storyboard with a player
  timeline, and updated the English and Chinese alt text to match it.

## [0.1.0] - 2026-12-06

### Added

- `render_manim` tool: renders a ManimGX scene through the local `manimgx` CLI,
  with `draft` (960x540/30/ultrafast), `standard` (1280x720/30/fast) and `high`
  (1920x1080/60/medium) presets, per-call `resolution` / `fps` overrides, timeout
  and abort handling, and a log tail in the error response so the agent can fix a
  scene and retry in the same turn. Writes `scene.py`, `video.mp4` and
  `video.storyboard.png` under `.dsh-manim/<timestamp>-<Scene>/`.
- `manimgx-best-practices` skill: 14 authoring rules plus examples and templates,
  adapted from the ManimGX skill built for chalk (MIT).
- `manim-composer` skill: scene-by-scene planning before code, adapted from
  [manim_skill](https://github.com/adithya-s-k/manim_skill) by Adithya S Kolavi (MIT).
- Plugin detail page: icon, localized `meta.title`/`meta.description`, and a
  one-image `docs/DETAIL.md` (English) with `docs/DETAIL.zh.md` for Chinese.
- Configuration keys `manimgxPath` (auto-detected when empty), `outputDir`,
  `timeoutMs`; local installs are linked so edits reload with the plugin row.
- Unit tests (`node --test`), a CI matrix (Node 20/22/24) and a
  trusted-publishing workflow for npm releases with provenance.
- `examples/welcome.py` and `scripts/make-gif.sh` for regenerating the demo media.
