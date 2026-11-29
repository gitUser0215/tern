# Tern Plugin SDK

Tern 插件是扩展和修改 Tern 的 Luau 包。一个插件可以添加区块类型（用 Lua 绘制的原生窗格）、把 shell 命令的输出当作命令透镜来读取、响应窗格的生命周期、添加调色板命令和快捷键、覆盖内置命令、路由文件打开和链接、格式化标签栏、窗口标题与状态行、用 CSS 重新设定应用样式，以及编写窗口布局脚本。

插件是一个文件夹，里面有一个 `plugin.toml` 清单和最多两个 Luau 入口文件。把它放到 `<config>/plugins/` 下（或用 `tern plugin link` 链接到那里），它就会改变那台机器上的 Tern。

```toml
schema = 1
id = "hello"
name = "Hello"
version = "0.1.0"
host = "host.luau"
window = "window.luau"
```

## 两个部分

每个插件最多有两个部分，各自运行在自己的 Luau VM 中：

| 部分 | 入口 | 运行于 | 能做什么 |
| --- | --- | --- | --- |
| **宿主端** | `host = "host.luau"` | 会话守护进程，或没有守护进程而自行运行窗格的窗口 | 区块、命令透镜、窗格钩子、spawn 过滤器、向窗格写入 |
| **窗口端** | `window = "window.luau"` | 每个 Tern 窗口，在其 UI 线程上 | 命令、快捷键、覆盖、路由、chrome 格式化器、文件窗格按钮、CSS、布局、窗口事件 |

宿主端在窗格运行的地方运行，因此它定义的区块就是一个普通的窗格：附着到该会话的每个窗口都会显示它，而且它在窗口退出后依然存在。窗口端只看到一个窗口并改变它。详见[架构](concepts/architecture.md)。

## 选择一条路径

- **原生地读取某条命令的输出：** [命令透镜](guides/lenses.md)用清单里的 glob 认领命令行，并把它们的输出变成表格、树和徽章。
- **添加一种窗格类型：** [区块](guides/blocks.md)在 Lua 中保存状态，用 [`tern.ui`](guides/views.md)渲染视图，并处理按键和点击。
- **改变 Tern 的行为方式：** [命令、按键与覆盖](guides/commands.md)、[路由](guides/routing.md)、[chrome 与样式](guides/chrome.md)和[布局](guides/layout.md)都在窗口端运行。
- **响应 shell 所做的事：** [宿主钩子](guides/hooks.md)能看到命令的开始和结束、目录和标题的变化，并能改写 shell 的启动方式。
- **让任何程序都能原生绘制：** 不是插件的 CLI、TUI 或 agent，只要在其 pty 上使用[界面协议](protocol/index.md)，就能获得同样的原生元素，既可嵌在它的输出流中，也可全屏显示。
- **查找节点种类或样式钩子：** [元素](elements/index.md)记录了视图可以容纳的每一种种类，[样式化视图](styles/index.md)记录了样式表可以使用的每一个类、属性和变量。
- **编写 Tern 脚本：** [脚本](scripts/index.md)逐条命令地驱动窗口或无头运行，从打开窗格到截图。
- **重新着色或重新设定 Tern 的样式：** [自定义主题](guides/themes.md)是覆盖在任意主题之上的 CSS 文件，不需要插件。
- **使用别人写的插件：** 没有官方注册表；[查找和分享插件](guides/distribution.md#finding-and-sharing-plugins)指向社区目录，并展示如何从 GitHub 仓库或其某个文件夹安装插件。

从[快速开始](guides/getting-started.md)读起，然后阅读[示例插件](examples/index.md)：每一个都是完整、贴近实际的插件。

## SDK

SDK 就是 [stencil-hq/tern-sdk](https://github.com/stencil-hq/tern-sdk) 仓库。其中，`plugins/examples/` 存放[示例插件](examples/index.md)，每个都是一个可安装的文件夹，而 `plugins/tern.d.luau` 则存放它们进行类型检查所依据的定义；[界面协议 SDK](protocol/sdks.md)就在旁边。

```sh
git clone https://github.com/stencil-hq/tern-sdk
```

仓库中的 `tern.d.luau` 与这些文档一致；`tern plugin types DIR` 会写出你的 Tern 所附带的那一份。

## 文档约定

代码就是 Tern 运行时的 Luau：`--!strict` 可用，`tern plugin types DIR` 会写出 luau-lsp 所需的 `tern.d.luau` 声明。写作 `<config>` 和 `<state>` 的路径分别是 Tern 的配置目录和状态目录（[包与清单](concepts/packages.md#directories)）。[API 参考](reference/api.md)以运行时附带的 `tern.d.luau` 声明为准；当指南与参考不一致时，以参考为准。

每个页面同时以 Markdown 形式发布在其自身的路径上，用 `.md` 代替 `.html`（`protocol/surfaces.md`、`index.md`），供读取文本的 agent 和其他工具使用。

安装一个插件意味着信任它，就像 Neovim 或 WezTerm 插件一样：`tern` API 能写文件、能启动进程。详见[信任与安全](concepts/security.md)。