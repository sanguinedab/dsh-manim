# dsh-manim

Manim animations for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

`dsh-manim` is a DSH bundle that teaches the agent ManimGX authoring practice and lets it render, inspect, and show an animation without leaving the conversation. You ask for a picture; the agent plans the scene, writes ManimGX Python, renders an MP4 locally, and replies with a storyboard plus the video file.

![A rendered storyboard: axes with a sine curve, then a title and a scaling dot](docs/demo-storyboard.png)

The storyboard above was produced automatically by `render_manim` for a 6.7 s scene (1280x720 @ 30 fps, `quality: "standard"`); each tile is a play-end frame annotated with its time and source line.

A looping GIF can be regenerated from the same scene in `examples/welcome.py` with `scripts/make-gif.sh` (needs `manimgx` and `ffmpeg`).

## What it installs

| Resource | Name | Purpose |
| --- | --- | --- |
| Tool | `render_manim` | Renders ManimGX source through the local `manimgx` CLI and returns the MP4, a storyboard contact sheet, the render report, and the layout checker result. |
| Skill | `manimgx-best-practices` | ManimGX authoring rules: imports, Typst text and math, per-frame timing, the always-moving camera, axes, 3D, and the `manimgx render` / `manimgx inspect` workflow. |
| Skill | `manim-composer` | Narrative planning: turns a vague idea into a scene-by-scene plan before any code is written. |

A failed render returns the tail of the compiler or renderer log, so the agent can fix the source and retry inside the same turn.

## Requirements

- DeepSeek Harness 0.2.2-rc.5 or newer (bundle API).
- [`manimgx`](https://manimgx.dev) installed locally, or a path you pass as `manimgxPath`. `manimgx` is the engine; it is not bundled with this package.

## Install

From the plugin manager (Settings → Plugins), install the bundle package:

```sh
dsh plugin install dsh-manim
```

Or with the agent's `plugin_manager` tool:

```json
{ "action": "install_bundle", "target": "dsh-manim" }
```

After installing, enable the bundle row. The two skills appear in the skill catalog and `render_manim` becomes available in the tool list.

For local development you can install a checkout instead of the registry package:

```json
{ "action": "install_bundle", "target": "/path/to/dsh-manim" }
```

A directory install links the checkout, so editing `index.js` and toggling the row reloads the new code without reinstalling.

## Usage

Ask for an animation:

> Make an animation explaining why e^(iπ) = -1.

Or hand the agent code you want rendered:

> Render this ManimGX scene and show me how it ends.

The agent will normally start with `quality: "draft"` (960x540, 30 fps, ultrafast) to check layout in about a second, then re-render with `standard` or `high` once the storyboard looks right.

### `render_manim` parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | string, required | Complete Python source, including `import manimgx as m` and the Scene class. |
| `scene_name` | string | Scene class to render. Omit when the file defines exactly one Scene subclass. |
| `quality` | `draft` \| `standard` \| `high` | Render budget. `draft` = 960x540, 30 fps, ultrafast; `standard` = 1280x720, 30 fps, fast; `high` = 1920x1080, 60 fps, medium. Defaults to `standard`. |
| `resolution` | string | Override resolution as `WIDTHxHEIGHT`. |
| `fps` | integer | Override frame rate (1–120). |
| `timeout_ms` | integer | Render budget in milliseconds. Defaults to the plugin config. |

The tool writes `scene.py`, `video.mp4`, and `video.storyboard.png` into `.dsh-manim/<timestamp>-<Scene>/` in the workspace and returns their absolute and workspace-relative paths. Renders stay local; nothing is uploaded.

On success, the reply shows the storyboard inline and offers the MP4 with the `present` tool, so it appears as a file card.

## Configuration

The bundle row accepts:

| Key | Default | Description |
| --- | --- | --- |
| `manimgxPath` | `""` | Absolute path to the manimgx executable. Empty means auto-detect: `MANIMGX_BIN`, `PATH`, `<workspace>/.tools/uv-tools/manimgx/bin/manimgx`, `~/.local/bin`, `~/.local/share/uv/tools/manimgx/bin`, `~/.cargo/bin`. |
| `outputDir` | `.dsh-manim` | Workspace-relative directory for renders. |
| `timeoutMs` | `300000` | Default per-render budget in milliseconds. |

## Development

```sh
node --check index.js   # syntax
node --test test/       # unit tests (no manimgx required)
```

The test suite checks the bundle manifest, the locale shape, that every packaged skill parses with a kebab-case name and a description, and that the plugin module exports `apply`.

To smoke-test a real render, enable the bundle and ask for any scene; the tool prints the `manimgx` binary it used in its error message if detection fails.

## Credits

- [manim_skill](https://github.com/adithya-s-k/manim_skill) by Adithya S Kolavi (MIT) — origin of the scene-composer planning approach.
- [chalk](https://github.com/sanguinedab/chalk) — the ManimGX authoring rules were distilled while building chalk's renderer.
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) — the host runtime and bundle API.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for license texts.

## Releasing

Bump `version` in `package.json`, move the `CHANGELOG.md` entries from
`[Unreleased]` to the new version, commit, then publish a GitHub release for the
matching tag (`v0.1.0`). The `Publish` workflow runs the tests and publishes to
npm with provenance. It authenticates with the `NPM_TOKEN` repository secret;
after the first publish you can switch to npm trusted publishing (OIDC) and
remove that secret.

## Limitations

- The storyboard is a still contact sheet, not a player. Inline video playback would need a client UI plugin; this version uses the file card.
- Long, high-quality scenes can take minutes. Iterate on `draft` first.
- Layout checking is best-effort (`manimgx inspect`): it catches overlaps and off-screen text, not taste.

## License

MIT. See [LICENSE](LICENSE).
