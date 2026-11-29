# 脚本

Tern 可以由脚本驱动：纯文本的命令文件，用于打开窗格、
向 shell 中输入、单击、按键、把功能置入给定状态并截取
屏幕截图。相同的命令通过其控制端点在运行中的窗口里一次一条地发送。
Tern 自己的屏幕截图和回归场景（`crates/tern/goldens/*.txt`）都是脚本。

```text
# A split with git status beside a listing.
size 1280 800
ready
split right
run "git status"
expect "On branch"
focus left
run "ls"
shot split-status
```

## 运行脚本

| 命令 | 作用 |
| --- | --- |
| `tern shot [SCENARIO...] [--out DIR] [--size WxH[@S]] [--scale S] [--theme light\|dark\|both] [--flat]` | 离屏运行场景，并为每个 `shot` 命令写出一个 PNG 及其布局 JSON，到 `DIR/<scenario>/`（默认 `target/shots/tern`）。`SCENARIO` 是一个 `.txt` 文件、一个它们所在的目录或一个 Tern golden 的名称。 |
| `tern serve [--control EP] [--out DIR]` | 一个在控制端点上的无头窗口，直到 `quit`。 |
| `tern --control EP [ARGS]` | 一个普通窗口，同时监听一个控制端点。 |
| `tern ctl [--control EP] COMMAND...` | 向 `serve` 或一个窗口发送一条命令并打印其 JSON 回复。在 Tern 窗格中，不带 `--control`：发送到显示该窗格的窗口。 |
| `tern ctl [--control EP] --file SCENARIO` | 逐条发送脚本的命令，每条在上一条的回复之后。 |

`EP` 是一个 Unix 域套接字路径或 127.0.0.1 上的一个 TCP 端口（`0`：任何空闲
端口）；`serve` 默认为 `/tmp/tern.sock`（在 Windows 上，临时目录中的
`tern.sock`），在 Tern 窗格之外的 `ctl` 也是如此。`tern help dev`
打印相同的摘要，包含每个命令族。每个回复是一行 JSON：
`{"ok":true,…}` 或 `{"ok":false,"error":"…"}`。

无头运行（`shot`、`serve`）是确定性的：默认设置从不保存、
固定时钟、不恢复会话、没有插件（除非
`plugins fixtures` 加载 Tern 的测试插件），以及使用合成的测试图案
代替真实屏幕。

## 语法

- 每行一条命令。`#` 开始注释；空行被跳过。
- 参数由空格分隔。双引号字符串可以包含空格
  以及转义 `\"`、`\\`、`\n` 和 `\t`。
- 脚本选择器（`click`、`a11y`、`webview`、……）是一个参数：带
  空格的要用引号。
- `ctl` 把它的词连接成一条命令行，所以把脚本解析器
  需要引用的文本放在 shell 引号内：`tern ctl expect '"On branch"'`。

## 时序

每条命令在运行下一条之前稳定下来：动画完成，或命令
等待它启动的工作（一个 shell 提示符、一次 git 读取、一个数据库查询）。
依赖真实工作的等待在 20 秒后放弃并使脚本失败。
`wait MS` 手动推进时间；`freeze-anims` 和 `motion-at MS` 停止它以
捕捉飞行中的动效。

Tern 无法在此平台上运行的命令会跳过并给出警告。有些
命令在前置条件不成立时会停止脚本的其余部分而不使其失败。

## 固件

打开固件的命令（`file fixture`、`sqlite fixture`、`board
fixture`、`run` 中的 `{fixtures}`、……）从 Tern 的源码树中读取它们：
在开发者构建中是 `crates/tern/goldens/fixtures`。发布版 Tern 需要
把 `STENCIL_FIXTURE_ROOT` 设为一个检出的 `crates/tern` 才能使用它们；接受你自己
路径的命令无需它即可工作。

## 状态

`tern ctl state` 以 JSON 打印 Tern 的状态：窗格、标签页、会话、设置
以及每种区块的一个条目（`file_blocks`、`git_blocks`、
`sqlite_blocks`、`carly`、……）。脚本用它来检查一条命令做了什么；下面每个
页面都指明它填充的部分。

## 命令族

一个脚本混合三类命令：harness 的输入和捕获
命令，每个 Stencil 应用都共享；控制命令，只有
控制端点才回答；以及 Tern 自己的命令，按其驱动的 Tern 部分分组。

| 族 | 命令 | 页面 |
| --- | --- | --- |
| Harness | `size`、`wait`、`move`、`down`、`up`、`click`、`dblclick`、`hover`、`key`、`type`、`wheel`、`swipe`、`touch`、`drop`、`shot`、`record`、`freeze-anims`、`motion-at`、`appearance`、`menu`、`a11y`、`dialog`、`webview`、`spelling`、…… | [Harness 命令](harness.md) |
| 控制 | `dump`、`tree`、`pick`、`state`、`stats`、`layers`、`a11y`、`menus`、`system`、`css`、`perf`、`trace`、`resize`、`quit`、`webcall`、`webreports` | [控制命令](control.md) |
| 终端和窗格 | `ready`、`git-read`、`link-read`、`run`、`expect`、`completing`、`split`、`close`、`zoom`、`equalize`、`focus`、`resize`、`tab`、`rename`、`palette`、`find`、`context`、`font`、`ui-font-size`、`font-family`、`font-weight`、`adjust-cell-height`、`adjust-cell-width`、`font-thicken`、`padding`、`ui-font`、`code-font`、`program-icon`、`decorations`、`layout`、`theme`、`themes`、`scroll`、`copy`、`alert`、`inbox`、`peek`、`melt`、`feed`、`surface-play`、`plugins` | [终端和窗格](terminal.md) |
| 标签页和导航 | `tabs`、`filter`、`status-bar`、`pane-headers`、`style`、`interface-style`、`picker`、`goto`、`insert-path`、`running`、`drag-pane`、`move-pane`、`tidy`、`previous-tab`、`cross-session-click` | [标签页和导航](navigation.md) |
| 会话和区块 | `session`、`sessions`、`block`、`agent-command`、`new-blocks`、`confirm-close` | [会话和区块](sessions.md) |
| 远程主机 | `remote` | [远程主机](remote.md) |
| 首选项 | `prefs` | [首选项](prefs.md) |
| 浏览器区块 | `browser` | [浏览器区块](browser.md) |
| 画中画 | `pip` | [画中画](pip.md) |
| 文件窗格 | `files` | [文件窗格](files.md) |
| 文件区块 | `file` | [文件区块](file.md) |
| 任务管理器 | `procs` | [任务管理器](procs.md) |
| 屏幕区块 | `screen` | [屏幕区块](screen.md) |
| Git 区块 | `git` | [Git 区块](git.md) |
| SQLite 区块 | `sqlite` | [SQLite 区块](sqlite.md) |
| 笔记区块 | `notebook` | [笔记区块](notebook.md) |
| 看板区块 | `board` | [看板区块](board.md) |
| 画布区块 | `canvas` | [画布区块](canvas.md) |
| 配置文件区块 | `profile` | [配置文件区块](profile.md) |
| 账户、更新和云 | `account`、`update`、`kickoff` | [账户、更新和 Kickoff](status.md) |
| Carly | `carly` | [Carly](carly.md) |

Git、笔记、Carly 和 kickoff 命令仅在桌面构建上运行。

## 另见

- [调试](../guides/debugging.md#driving-a-window-from-a-script)：从脚本
  测试插件。
- [命令行](../reference/cli.md)：`tern plugin` 命令。