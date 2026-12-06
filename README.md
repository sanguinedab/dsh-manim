# dsh-manim

**English** | [简体中文](README.zh.md)

ManimGX for DeepSeek Harness: install the local renderer, write ManimGX scenes, and preview the MP4 right in the reply.

![Six frames from an Euler's formula animation rendered with ManimGX](docs/demo-storyboard.png)

## What you get

- **`manimgx-install` skill** — checks, installs, and verifies the `manimgx` CLI.
- **`manimgx-best-practices` skill** — ManimGX scene authoring, Typst math, camera, 3D, rendering, and inspection rules.
- **Inline video preview** — a completed `manimgx-video` fence loads the workspace MP4 and plays it with native controls.

There is no wrapper tool. The agent calls `manimgx` directly through the shell, and the plugin only supplies the skills and the player.

## Requirements

- DeepSeek Harness `0.2.2-rc.5` or newer.
- Python 3.13+ and the `manimgx` CLI:

```bash
uv tool install manimgx
# or: pipx install manimgx
# or: python3.13 -m pip install --user manimgx
manimgx --version
```

If `manimgx` is missing, just ask DSH to render an animation — the install skill handles discovery and setup.

## Install

1. Open **Plugins** in the DSH sidebar and choose **Add plugin**.
2. Paste the repository URL:
   `https://github.com/sanguinedab/dsh-manim`
3. Install, then enable **ManimGX videos**.

The npm name `dsh-manim` will work the same way once the package is published. A local checkout path also works. There is nothing to configure.

## Use

Ask for an animation, for example:

> Animate Euler's formula with a rotating vector on the complex plane, then reveal e^(iπ) + 1 = 0.

The agent will write `scene.py`, render it with:

```bash
manimgx render scene.py Euler -r 1920x1080 --fps 60 --preset medium
```

and put the result in the reply as a `manimgx-video` fence:

````markdown
```manimgx-video
.dsh-manim/20261206-120000-Euler/video.mp4
Euler's formula, rendered with ManimGX
```
````

- The first line is a workspace-relative path to the MP4; the optional second line is the caption.
- The file must stay inside the workspace and be at most 32 MiB.
- For larger files or paths outside the workspace, use the `present` tool instead.

## Development

```bash
node --check index.js && node --check client.js
node --test
```

`examples/euler.py` is the scene behind the image above.

## Notes

- Rendering happens locally; nothing is uploaded.
- The inline player runs in the Web client, including the desktop app.
- `render_manim` was removed in 0.2.0 — the agent uses `manimgx` directly.

## Credits

ManimGX is by the [ManimGX project](https://manimgx.academa.ai). The best-practices skill is adapted from the chalk ManimGX skill (MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

MIT
