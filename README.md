# dsh-manim

**English** | [简体中文](README.zh.md)

Manim animations for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Two skills plan and write [ManimGX](https://manimgx.academa.ai) scenes; the `render_manim` tool renders them to MP4 locally and returns a storyboard.

![Six play endings from an Euler's formula animation, rendered by render_manim](docs/demo-storyboard.png)

## Requirements

- DeepSeek Harness 0.2.2-rc.5 or newer.
- `manimgx` (Python 3.13+), installed separately:

  ```sh
  pip install manimgx
  # or
  uv tool install manimgx
  ```

## Install

1. Open **Plugins** in the DSH sidebar, then choose **Add plugin**.
2. Enter one of:
   - `https://github.com/sanguinedab/dsh-manim` — GitHub repository
   - the absolute path to a local checkout
   - `dsh-manim` — npm package, once published
3. Choose **Install**, then enable the bundle row.
4. If `manimgx` is not on `PATH`, set `manimgxPath` in the row configuration.

An agent can install it the same way:

```json
{ "action": "install_bundle", "target": "https://github.com/sanguinedab/dsh-manim" }
```

A local directory install is linked, so edits to `index.js` apply when you toggle the bundle row.

## Use

Ask for a scene:

> Make an animation explaining why e^(iπ) = -1.

The agent plans the scene, writes ManimGX Python, renders it locally, and replies with the storyboard and the MP4 as a file. It starts with `quality: "draft"` for a fast layout check, then re-renders at `standard` or `high`.

To render code you already have, paste the scene and say "render this".

Each render is written to `.dsh-manim/<timestamp>-<Scene>/` and contains `scene.py`, `video.mp4`, and `video.storyboard.png`.

### `render_manim` parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | string, required | Complete Python source, including `import manimgx as m` and the Scene class. |
| `scene_name` | string | Scene class to render. Inferred when the file defines exactly one. |
| `quality` | `draft` \| `standard` \| `high` | Render budget: 960x540/30/ultrafast, 1280x720/30/fast, or 1920x1080/60/medium. Defaults to `standard`. |
| `resolution` | string | Override resolution as `WIDTHxHEIGHT`. |
| `fps` | integer | Override frame rate (1–120). |
| `timeout_ms` | integer | Render budget in milliseconds. Defaults to the plugin config. |

## Configuration

| Key | Default | Description |
| --- | --- | --- |
| `manimgxPath` | auto-detect | Path to the `manimgx` executable. Empty means `MANIMGX_BIN`, `PATH`, then common uv and cargo locations. |
| `outputDir` | `.dsh-manim` | Workspace-relative output directory. |
| `timeoutMs` | `300000` | Default render timeout in milliseconds. |

## Development

```sh
node --check index.js
node --test
```

The tests do not need `manimgx`.

## Notes

- The storyboard is a still contact sheet; inline video playback needs a client UI plugin.
- Start long scenes at `draft`. Layout checks can flag overlaps and off-screen text, not taste.

## Credits

- [manim_skill](https://github.com/adithya-s-k/manim_skill) by Adithya S Kolavi (MIT) — origin of the scene-composer planning approach.
- [chalk](https://github.com/sanguinedab/chalk) — the ManimGX authoring rules were distilled while building chalk's renderer.
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) — the host runtime.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for license texts.

## License

MIT. See [LICENSE](LICENSE).
