---
name: manimgx-install
description: |
  Trigger when: manimgx is missing, `manimgx` is not on PATH, a render fails with "command not found", or the user asks how to install ManimGX.

  Install, locate, and verify the local `manimgx` CLI. ManimGX needs Python 3.13+, a working Rust/wgpu runtime, and enough disk space for rendered MP4s. Nothing is uploaded.
---

# Install manimgx

`dsh-manim` does not bundle a renderer or expose a render tool. The agent calls
the `manimgx` CLI directly, so the first job is to make sure that CLI exists.

## 1. Check what is already installed

```bash
command -v manimgx && manimgx --version
```

Also check the usual non-PATH locations before installing anything:

```bash
ls -l ~/.local/bin/manimgx 2>/dev/null
ls -l "$(uv tool dir 2>/dev/null)/manimgx/bin/manimgx" 2>/dev/null
ls -l .tools/uv-tools/manimgx/bin/manimgx 2>/dev/null
```

If a binary exists, use its absolute path and skip to step 3.

## 2. Install it

Python 3.13 or newer is required. Prefer an isolated tool install.

**uv (recommended when available):**

```bash
uv tool install manimgx
```

**pipx:**

```bash
pipx install manimgx
```

**pip in a venv** (only Python 3.13+):

```bash
python3.13 -m venv .tools/manimgx
.tools/manimgx/bin/pip install --upgrade pip manimgx
```

Avoid `sudo pip install`. If no Python 3.13 is available, use `uv python install 3.13`
first, or ask the user before changing system packages.

## 3. Put it on PATH or call it by absolute path

Tool installs usually land in `~/.local/bin`. If `manimgx` is still not found:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

An absolute path is always acceptable, for example:

```bash
~/.local/bin/manimgx --version
```

Do not add a plugin config field for this. Pass the path in the shell command
when the binary is outside `PATH`.

## 4. Verify a real render

```bash
mkdir -p /tmp/manimgx-check
cat > /tmp/manimgx-check/check.py <<'PY'
import manimgx as m

class Check(m.Scene):
    def construct(self) -> None:
        self.play(m.Write(m.Text("manimgx ok")))
        self.wait(0.3)
PY
manimgx render /tmp/manimgx-check/check.py Check -r 640x360 --fps 15 --preset draft
```

A successful run prints the output path and writes `video.mp4` and
`video.storyboard.png`. Report the version and binary path you used.

## Troubleshooting

- `command not found`: use the absolute path from step 1, or fix `PATH`.
- `unsupported Python`: install Python 3.13+; manimgx wheels do not support older interpreters.
- wgpu/GPU errors: retry with `--preset ultrafast`; if it still fails, report the
  full error instead of installing a renderer wrapper.
- Long renders: run the CLI directly with a generous bash timeout; do not invent
  a new tool for it.
