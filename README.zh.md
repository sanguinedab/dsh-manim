# dsh-manim

[English](README.md) | **简体中文**

给 DeepSeek Harness 用的 ManimGX 插件：安装本地渲染器、编写 ManimGX 场景，并在回复里直接预览渲染出的 MP4。

![ManimGX 渲染的欧拉公式动画六帧分镜](docs/demo-storyboard.png)

## 功能

- **`manimgx-install` 技能** — 检查、安装并验证 `manimgx` 命令行工具。
- **`manimgx-best-practices` 技能** — ManimGX 场景编写、Typst 数学公式、相机、3D、渲染与检查规则。
- **回复内视频预览** — 完整的 `manimgx-video` 围栏会读取工作区中的 MP4，并用原生控件播放。

插件不再封装渲染工具；Agent 直接通过 shell 调用 `manimgx`，插件只负责技能和播放器。

## 环境要求

- DeepSeek Harness `0.2.2-rc.5` 或更新版本。
- Python 3.13+ 和 `manimgx` 命令行工具：

```bash
uv tool install manimgx
# 或：pipx install manimgx
# 或：python3.13 -m pip install --user manimgx
manimgx --version
```

如果本机没有 `manimgx`，直接让 DSH 渲染动画即可，安装技能会负责查找和配置。

## 安装

1. 在 DSH 侧边栏打开 **插件**，点击 **添加插件**。
2. 粘贴仓库地址：
   `https://github.com/sanguinedab/dsh-manim`
3. 安装，然后启用 **ManimGX 动画**。

npm 包发布后，直接填 `dsh-manim` 也可以；本地目录路径同样支持。没有任何配置项。

## 使用

直接描述想要的动画，例如：

> 用复平面上的旋转向量演示欧拉公式，最后显示 e^(iπ) + 1 = 0。

Agent 会写出 `scene.py`，用下面的命令渲染：

```bash
manimgx render scene.py Euler -r 1920x1080 --fps 60 --preset medium
```

然后把结果放进回复：

````markdown
```manimgx-video
.dsh-manim/20261206-120000-Euler/video.mp4
欧拉公式，由 ManimGX 渲染
```
````

- 第一行是相对工作区的 MP4 路径，可选的第二行是说明文字。
- 文件必须位于工作区内，且不超过 32 MiB。
- 更大的文件或工作区外的路径，请改用 `present` 工具。

## 开发

```bash
node --check index.js && node --check client.js
node --test
```

上图对应的场景是 `examples/euler.py`。

## 说明

- 渲染全部在本机完成，不会上传。
- 回复内播放器运行在 Web 客户端，桌面应用同样可用。
- 0.2.0 已移除 `render_manim`，Agent 直接调用 `manimgx`。

## 致谢

ManimGX 由 [ManimGX 项目](https://manimgx.academa.ai) 开发。最佳实践技能改编自 chalk 的 ManimGX 技能（MIT）。详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 许可证

MIT
