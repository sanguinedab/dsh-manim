# dsh-manim

[English](README.md) | **简体中文**

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 添加 Manim 动画能力。内置两个技能，负责规划并编写 [ManimGX](https://manimgx.academa.ai) 场景；`render_manim` 工具在本机把场景渲染成 MP4，并返回分镜图。

![render_manim 生成的六帧分镜：欧拉公式动画](docs/demo-storyboard.png)

## 环境要求

- DeepSeek Harness 0.2.2-rc.5 或更新版本。
- `manimgx`（需要 Python 3.13+），单独安装：

  ```sh
  pip install manimgx
  # 或
  uv tool install manimgx
  ```

## 安装

1. 打开 DSH 侧边栏的 **插件（Plugins）** 页面，点 **添加插件**。
2. 填入以下任意一项：
   - `https://github.com/sanguinedab/dsh-manim` — GitHub 仓库地址
   - 本地仓库的绝对路径
   - `dsh-manim` — npm 包名（发布后可用）
3. 点 **安装**，然后启用新增的插件条目。
4. 如果 `manimgx` 不在 `PATH` 中，在这一行的配置里填写 `manimgxPath`。

也可以让 agent 安装：

```json
{ "action": "install_bundle", "target": "https://github.com/sanguinedab/dsh-manim" }
```

本地目录安装采用链接方式，修改 `index.js` 后重新切换插件开关即可生效。

## 使用

直接提出需求：

> 做一个解释 e^(iπ) = -1 的动画。

agent 会规划分镜、编写 ManimGX Python、在本机渲染，然后把分镜图和 MP4 文件一起回复。它会先用 `quality: "draft"` 快速检查布局，确认后再用 `standard` 或 `high` 重新渲染。

已有代码可以直接贴进来，然后说“渲染这个场景”。

每次渲染输出到 `.dsh-manim/<timestamp>-<Scene>/`，包含 `scene.py`、`video.mp4` 和 `video.storyboard.png`。

### `render_manim` 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `code` | string，必填 | 完整的 Python 源码，包含 `import manimgx as m` 和 Scene 类。 |
| `scene_name` | string | 要渲染的 Scene 类。文件里只有一个 Scene 时可省略。 |
| `quality` | `draft` \| `standard` \| `high` | 渲染档位：960x540/30/ultrafast、1280x720/30/fast、1920x1080/60/medium。默认 `standard`。 |
| `resolution` | string | 覆盖分辨率，格式为 `WIDTHxHEIGHT`。 |
| `fps` | integer | 覆盖帧率（1–120）。 |
| `timeout_ms` | integer | 渲染超时（毫秒），默认使用插件配置。 |

## 配置

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `manimgxPath` | 自动检测 | `manimgx` 可执行文件的路径。留空时依次查找 `MANIMGX_BIN`、`PATH`，以及常见的 uv、cargo 安装位置。 |
| `outputDir` | `.dsh-manim` | 相对于工作区的输出目录。 |
| `timeoutMs` | `300000` | 默认渲染超时（毫秒）。 |

## 开发

```sh
node --check index.js
node --test
```

测试不需要安装 `manimgx`。

## 说明

- 分镜图是静态拼图，不是播放器；想在聊天里内嵌播放视频，需要额外的客户端 UI 插件。
- 长场景先用 `draft`。布局检查只能发现元素重叠和超出画面的文字，不判断审美。

## 致谢

- [manim_skill](https://github.com/adithya-s-k/manim_skill)，作者 Adithya S Kolavi（MIT）— 分镜规划方法的来源。
- [chalk](https://github.com/sanguinedab/chalk) — ManimGX 编写规则在构建 chalk 渲染器时整理而成。
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) — 宿主运行时。

许可证文本见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 许可证

MIT，见 [LICENSE](LICENSE)。
