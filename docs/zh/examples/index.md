# 示例插件

[SDK](../index.md#the-sdk) 在
[`plugins/examples/`](https://github.com/stencil-hq/tern-sdk/tree/main/plugins/examples) 下附带了七个完整的插件。
每一个都端到端地解决了一个真实问题，并且是针对当前 API 编写的，因此它同时也是各部分如何协同工作的参考。
每一页都先解释设计决策，然后附上完整源码。

## 示例

| 示例 | 作用 | 端 | 演示的界面 |
| --- | --- | --- | --- |
| [Terraform Plans](terraform.md) (`terraform`) | 将 `terraform plan` 和 `tofu plan` 显示为摘要徽章、诊断信息和按操作分组的资源；点击可复制地址 | 宿主端 | 带 `match` glob 匹配的命令透镜、逐行解析、徽章色调、可折叠区块、通过透镜 `event` cx 的点击操作、按角色作用域的清单 CSS |
| [Review Queue](review-queue.md) (`review-queue`) | 列出等待你审查的拉取请求，每两分钟从 `gh` 轮询一次 | 宿主端、窗口端 | 带按键、事件和保存状态的区块；带超时的 `tern.process.run`；`tern.timer` 轮询；错误视图；用 `cx:new_block` 打开该区块的调色板命令和快捷键 |
| [JSON Explorer](jsonx.md) (`jsonx`) | 将 JSON 文件作为可折叠树浏览，并复制 jq 路径 | 宿主端、窗口端 | 由 `files` glob 和启动参数驱动的文件支持区块；带大小检查的 `tern.fs.read`；列表选择和滚动；保存状态；带保存在 `tern.kv` 中的开关的 `tern.route.open` |
| [Long-Running Commands](longrun.md) (`longrun`) | 在缓慢命令完成时弹出提示，并保留其历史 | 宿主端、窗口端 | `command_started`/`command_finished` 宿主钩子、提示、带实时时钟的历史区块、状态段、由两个端共享的模块 |
| [Directory Variables](dirvars.md) (`dirvars`) | 将 `.tern-env` 文件加载到每个新 shell 的环境中 | 宿主端 | `spawn` 过滤器及其时间限制、在文件变化时给出提示的 `cwd` 钩子、解析器模块 |
| [Project Workspaces](workspaces.md) (`workspaces`) | 打开项目在 `.tern/workspace.json` 中描述的标签页和分屏 | 窗口端 | `cx.layout:tab` 布局、`window_start`、`new_tab` 覆盖、状态段、清单 CSS |
| [Canvas Dashboard](../reference/api-window.md#canvas-cx) (`canvas-demo`) | 保持一个带 Refresh 操作的持久仪表盘 | 窗口端 | `cx.canvas` 所有权、副本读取、键控补丁和仅所有者可用的 `canvas_action` 处理器 |

## 该读哪个示例

| 你想要…… | 从这里开始 |
| --- | --- |
| 把命令的输出变成原生视图 | [Terraform Plans](terraform.md) |
| 构建一个带按键和保存状态的交互式区块 | [JSON Explorer](jsonx.md)，然后是 [Review Queue](review-queue.md) |
| 在没有宿主端工作进程的情况下显示持久内容 | [Canvas Dashboard](../reference/api-window.md#canvas-cx) |
| 在后台运行程序并保持视图刷新 | [Review Queue](review-queue.md) |
| 接管某类文件的打开方式 | [JSON Explorer](jsonx.md) |
| 对每个窗格中的命令作出反应 | [Long-Running Commands](longrun.md) |
| 改变新 shell 启动时的环境 | [Directory Variables](dirvars.md) |
| 安排标签页和窗格，或替换内置命令 | [Project Workspaces](workspaces.md) |

## 试用其中一个

每个示例都是一个插件文件夹，包含一个 `plugin.toml`、它的 Luau 文件和一个
`README.md`。直接从 [SDK](../index.md#the-sdk) 安装一份副本：

```sh
tern plugin install github.com/stencil-hq/tern-sdk/plugins/examples/jsonx
```

或者克隆 SDK 并链接该文件夹，这样每当你在其中保存文件时 Tern 都会重新加载插件：

```sh
git clone https://github.com/stencil-hq/tern-sdk
tern plugin link tern-sdk/plugins/examples/jsonx
```

`tern plugin list` 显示它是否已加载，`tern plugin unlink jsonx`
或 `tern plugin remove jsonx` 会再次将其移除。每个示例都以 `--!strict` 开头，
并针对 `tern plugin types DIR` 所写的定义文件进行类型检查；luau-lsp 的设置参见
[入门指南](../guides/getting-started.md)。

在 SDK 之外编写的插件以同样的方式从其自己的仓库安装；
社区目录参见
[查找和分享插件](../guides/distribution.md#finding-and-sharing-plugins)。