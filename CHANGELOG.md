# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres
to [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-06

### Added

- `manimgx-video` fence: a completed code fence whose first line is a
  workspace-relative MP4 path now renders a native `<video>` player inline in
  the reply. The second line is an optional caption. Files are read through
  `workspaceFiles.readBytes`, capped at 32 MiB.
- `manimgx-install` skill: finds an existing binary, installs manimgx with
  `uv`, `pipx`, or a Python 3.13 venv, fixes `PATH`, and verifies a real render.
- Client bundle (`client.js`) with `dsh.client` metadata, so the Web client and
  desktop app can load the player.

### Changed

- The best-practices skill now calls `manimgx` directly, documents the render
  command, and explains the `manimgx-video` fence.
- Rewrote both READMEs around the three remaining pieces: manimgx installation,
  the authoring skill, and inline video preview.
- Bumped the package to 0.2.0 and simplified the plugin row to no configuration.
- Replaced the sparse 720p demo storyboard with a six-frame 1080p Euler's
  formula scene (`examples/euler.py`).
- Redrew the plugin detail preview as a three-frame storyboard with a player
  timeline, and updated the English and Chinese alt text to match it.

### Removed

- **Breaking:** the `render_manim` tool, its `quality`/`resolution`/`fps`
  overrides, and the `manimgxPath` / `outputDir` / `timeoutMs` config keys. The
  agent runs the `manimgx` CLI itself.
- **Breaking:** the `manim-composer` planning skill and its third-party notice.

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
