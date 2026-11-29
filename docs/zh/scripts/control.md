# 控制命令

控制命令通过 `tern ctl` 检查并驱动正在运行的 Tern 窗口或无头服务器。用它们来检查插件 UI、查看应用状态、无需重建即可重新设置窗口样式，或测量渲染。与普通场景命令不同，大多数检查会立即回复，而不是等动画安定。

## 连接与回复

| 命令 | 作用 |
| --- | --- |
| `tern serve [--control <endpoint>] [--out <dir>]` | 启动一个无头控制服务器。 |
| `tern --control <endpoint> [ARGS]` | 打开一个带控制端点的桌面窗口。 |
| `tern ctl [--control <endpoint>] <command...>` | 发送一行并打印其 JSON 回复。 |
| `tern ctl [--control <endpoint>] --file <scenario>` | 通过一个连接发送每一行非空、非注释的行，在发送下一行之前等待其回复。 |

端点是套接字路径或 `127.0.0.1` 上的数字 TCP 端口。端口 `0` 要求服务器选择一个空闲端口。默认值在 Unix 上为 `/tmp/tern.sock`，在 Windows 上为用户临时目录中的 `tern.sock`。Windows 套接字端点要求 Windows 10 1803 或更高版本。可以连接多个客户端；命令一次运行一条。

在 Tern 窗格中，不带 `--control` 的 `tern ctl` 不需要端点：会话守护进程将每一行转发给本机上显示该窗格的 Tern 窗口，该窗口在自身上运行它（包括 `state`、world 命令和 `quit`）并像端点那样回复。若没有这样的窗口（该窗格仅由另一台机器上的窗口显示，或其窗口已关闭），回复为 `{"ok":false,"error":"…"}`。窗格中的 `tern ctl --control <endpoint>` 仍会发往该端点。

线上协议是一行命令后跟一行 JSON 回复：

- 无结果：`{"ok":true}`。
- 对象结果：其字段合并进 `{"ok":true,...}`。
- 其他任何结果：`{"ok":true,"value":...}`。
- 失败：`{"ok":false,"error":"..."}`。

`--file` 会打印每条命令及其回复的最多 400 个字符，并在第一个不成功的回复处停止。底层回复不会被截断。Harness 等待和应用命令的安定会为文件提供节奏；检查命令不会添加等待。仅限控制的命令不被 `tern shot` 接受。

控制语法不同于[场景语法](index.md#syntax)：`dump`、`tree` 和 `webreports` 将整行剩余部分作为选择器，不剥离引号。`webcall` 将第一个 `{` 之前的所有内容作为其选择器，并将剩余部分解析为 JSON。`css` 将第一个词作为工作表名称，将行中其余部分作为路径，该路径可以包含空格。不要为这些参数添加脚本引号或尾随注释。

## 检查窗口

| 命令 | 作用 |
| --- | --- |
| `dump [<selector>]` | 返回截图布局 JSON：元素路径、盒子和计算出的几何信息；选择器将其限制为具有几何信息的匹配项。 |
| `tree [<selector>]` | 返回可见元素树，或带有文本、值、焦点和 Web 视图地址/标题的可见匹配项。 |
| `pick <x> <y>` | 返回视口某点处的元素及其几何信息和相关样式。 |
| `state` | 返回 Tern 的应用状态。 |
| `stats` | 返回时钟、帧、文档大小、视口/缩放、指针、解析后的光标、动画、光标插入符、下一个计时器、进行中的拖拽和 Web 视图。 |
| `layers` | 按绘制顺序返回 `count` 和 `layers`，包含深度、边界、不透明度、变换、裁剪、蒙版、滤镜和背景效果。 |
| `a11y` | 返回以窗口为根的无障碍树。 |
| `menus` | 返回原生菜单栏、Dock、托盘和打开的上下文菜单行。 |
| `system` | 返回系统集成状态和最近的一次性请求。 |

坐标和无障碍边界使用视口 CSS 像素。`pick` 恰好接受两个数字。无效选择器会使回复失败。裸命令拒绝参数；带参数的 `a11y` 则执行一个 harness 无障碍动作，记录于 [Harness 命令](harness.md)。

无障碍节点具有 `id`、`role`，以及可选的 `name`、`description`、`value`、`placeholder`、`states`、`level`、`posinset`、`setsize`、`bounds`、`actions` 和 `children`。空字段和文本字段的文本运行会被省略。菜单动作包括 id、标签、启用/选中状态和快捷键；子菜单包含 `items`。`system` 包括对话框、通知、徽章、进度、标题、已编辑/代表的文档、最近文档、快捷键、睡眠、安全输入、强调色、显示器、密钥和请求日志。无头系统集成是模拟的；检查它们不会回答对话框。

这些快照描述 UI 和宿主状态，而不是单独的 Tern `state` 字段。例如，使用 `stats` 查看指针或进行中的拖拽，使用 `menus` 查看原生菜单，使用 `system` 查看待处理的对话框。

### Tern 状态字段

`state` 将这些顶层字段合并进成功的回复。已关闭或非活动的功能可能为 `null` 或空。

| 字段 | 描述 |
| --- | --- |
| `tabs`、`focused`、`panes`、`sessions`、`decks`、`tabs_out` | 标签页、获得焦点的终端、窗格网格尺寸和会话/导航布局。 |
| `palette`、`palette_scope`、`find`、`menu`、`picker`、`pane_drag`、`focused_element` | 打开的导航 UI、搜索和元素焦点。 |
| `theme_dark`、`theme_light`、`theme_preview`、`theme` | 选中的主题和预览。 |
| `layout`、`tab_orientation`、`tab_badges`、`status_bar`、`pane_headers` | 窗格和标签页的呈现。 |
| `material`、`opacity`、`blur`、`glass_hud`、`density`、`viewport`、`csd` | 窗口外观、视口和装饰。 |
| `font`、`ui_font`、`font_family`、`face`、`faces` | 终端和界面字号、请求的字体系列和按样式解析出的字体面。 |
| `inbox`、`hosts`、`prefs`、`peek`、`pips`、`pip_commits`、`files` | 功能特定的状态。 |
| `file_blocks`、`task_manager_blocks`、`screen_blocks`、`sqlite_blocks`、`board_blocks`、`profile_blocks` | 区块特定的状态。 |
| `quicklook`、`lightbox`、`term_link`、`gate`、`melt` | 预览、链接、账户门限和屏幕效果状态。 |
| `git_blocks`、`notebook_blocks`、`carly` | 仅桌面的区块和助手状态；在 Web 和 iOS 上不存在。 |
| `update` | 更新状态；在 iOS 上不存在。 |

`focused` 包括窗格 id、标签、工作目录、Git 状态、正在运行的命令、忙碌状态、最后一条命令/状态、退出/错误状态、提示符就绪情况和选中的终端文本。`viewport` 反映调整大小；CSS 补丁、性能分析和 Web 调用没有专门的 Tern 状态字段。

## CSS 补丁

| 命令 | 作用 |
| --- | --- |
| `css` | 按级联顺序列出带有 `name` 和 `rules` 的 `sheets`。 |
| `css <name> <path>` | 读取一个 CSS 文件并替换具名工作表，或追加一个新补丁。 |
| `css <name>` | 丢弃所有该名称的工作表，包括内置的。 |
| `css reload [<dir>]` | 再次读取每个工作表的文件，并替换那些已更改的。 |

`tern ctl` 发送绝对路径，相对于其运行的目录解析；在原始连接上，相对路径相对于正在运行的应用的工作目录解析。`css reload` 会从 `<dir>` 或其父目录中查找内置工作表的文件（其路径在 Tern 的源码树中，只有开发者构建会记录），因此在检出目录中运行 `tern ctl css reload`。它回复 `reloaded`（每个工作表及其 `errors`）、`failed`（无法读取的文件）和 `unchanged` 计数。

替换工作表会保留其级联位置；新工作表排在最后，并胜过同等特异性的较早规则。加载回复 `sheet`、`rules` 和 `errors`（`file`、`line`、`column`、`message`）。无效的 CSS 规则会被丢弃，但其余规则生效：解析错误不会使回复不成功。无法读取的文件会。丢弃时回复 `dropped`。成功的补丁会安排一个实时帧或绘制一个无头帧；它不会等待动画结束。检查 `css` 或 `dump`，而不是 `state`，来验证补丁。

## 测量帧与跟踪

| 命令 | 作用 |
| --- | --- |
| `perf` | 返回自上次重置以来的帧计时。 |
| `perf on` | 开始一次新的采集，在可用时包含 GPU 时间戳。 |
| `perf off` | 停止无头计时；桌面窗口保留 CPU 计时。 |
| `perf reset` | 重新开始现有的采集。 |
| `perf mark` | 开始为 `perf since` 计数后续帧。 |
| `perf since` | 返回自标记以来的计时，包括 `settled`。 |
| `trace` | 返回 `recording`、跟踪路径或 `null`。 |
| `trace start [<directives>]` | 启动进程范围的 Chrome 跟踪并返回 `path`。 |
| `trace stop` | 结束跟踪并返回 `path`、`events` 和 `bytes`。 |

无头计时必须先通过 `perf on` 启用，然后才能使用 `perf`、`perf mark` 或 `perf since`；`perf reset` 不会启用它。实时的 `on`、`off` 和 `reset` 会重置采集并回复 `gpuTiming`；`off` 禁用 GPU 计时。`perf since` 在没有标记时会失败。其 `settled` 在某一帧请求不再有更多帧之前为 `null`，之后报告到该帧为止累积的帧计数、时间和工作量。它观察安定；它不等待安定。

跟踪指令过滤记录的 span/事件；没有它们时，默认记录 Stencil span、粗粒度 Git span 和依赖警告。例如 `trace start stencil_ui=trace,warn`。在 `ui.perfetto.dev` 中打开生成的跟踪。在已在记录时启动、无效指令和文件错误会失败；在没有记录时停止会失败。这些测量是单独的回复，而不是 Tern 状态。

## 视口与生命周期

| 命令 | 作用 |
| --- | --- |
| `resize <width> <height>` | 设置无头视口或实时窗口内容尺寸，不安定。 |
| `thaw` | 恢复被 `freeze-anims` 或 `motion-at` 停止的文档时间线。 |
| `quit` | 停止无头服务器或关闭实时应用。 |

`resize` 恰好要求两个数字，均至少为 1 CSS 像素。无头调整大小会保留设备缩放并绘制一帧。在控制端点处，它指窗口调整大小，而不是 Tern 的窗格调整大小命令。`thaw` 是 harness 命令，不是仅限控制的检查；它不接受参数。使用 `stats` 查看时间线/帧活动，使用 `state.viewport` 查看视口尺寸。

这个序列对应 bell-ripple golden；用 `ctl --file` 发送它以截取一个保持的效果及其静止帧：

```text
ready
freeze-anims
feed "goldens/fixtures/bell.txt"
motion-at 120
shot bell-held
thaw
wait 1300
shot bell-rest
stats
```

## 驱动 Web 页面

| 命令 | 作用 |
| --- | --- |
| `webcall <selector> <json>` | 在嵌入 Web 视图的第一个匹配元素中调用页面；回复其答案。 |
| `webreports <selector>` | 在 `reports` 中返回最近的被驱动页面报告，最旧的在前。 |

两者都需要实时窗口；无头会话以“a headless session shows no pages”失败。缺少页面或无效选择器会失败。`webcall` 实时等待原生页面的答案，使用 Tern 的 20 秒条件超时；其答案只发给控制客户端。`webreports` 仅保留跨页面的最后几百条报告。报告包括消息、帧、对话框、选择器、下载、响应、已提交/已加载的导航和被阻止的请求。使用这些回复，而不是 `state`，来检查调用。

JSON 对象要求 `op`。可选字段可以缺失或为 `null`，除非另有说明。未知操作、无效名称、缺少必需字段或字段类型错误会失败。以下列出每个接受的操作；括号中的字段名是可选的。

| 命令 | 作用 |
| --- | --- |
| `webcall <selector> {"op":"eval","function":<string>}` | 求值一个函数表达式；可选 `args` 数组（默认 `[]`）、`world`（`page\|isolated`，默认 `page`）和 `frame` 字符串。回复 `value`，或对 JavaScript `undefined` 无值。 |
| `webcall <selector> {"op":"capture"}` | 截取图像；可选 `rect`（`x`、`y`、`width`、`height`）、`full`（false）、`scale`（1）、`format`（`png\|jpeg\|jpg`，默认 `png`）和 `quality`（80）。JPEG 质量会取整并限制在 1–100。回复 base64 `data`、`mime`、`width`、`height`。 |
| `webcall <selector> {"op":"pdf"}` | 回复 base64 `data` 和 `mime`。 |
| `webcall <selector> {"op":"input","events":<array>}` | 使用下面的事件形式注入页面输入。 |
| `webcall <selector> {"op":"edit","action":<copy\|cut\|paste\|selectAll\|undo\|redo>}` | 执行一个页面编辑动作。 |
| `webcall <selector> {"op":"cookies"}` | 回复一个 `cookies` 数组。 |
| `webcall <selector> {"op":"setCookie","cookie":<object>}` | 设置一个 cookie，要求 `name`、`value`、`domain`；可选 `path`（`/`）、`expires`（Unix 秒）、`httpOnly`（false）、`secure`（false）、`sameSite` 字符串。 |
| `webcall <selector> {"op":"deleteCookie","name":<string>,"domain":<string>}` | 删除一个 cookie；可选 `path` 默认为 `/`。 |
| `webcall <selector> {"op":"scripts","scripts":<array>}` | 替换注入的脚本：每个要求 `source`；可选 `world`（`page\|isolated`，默认 `page`）、`frames`（`main\|all`，默认 `main`）、`at`（`start\|end`，默认 `start`）。 |
| `webcall <selector> {"op":"agent"[,"value":<string\|null>]}` | 覆盖用户代理，或清除该覆盖。 |
| `webcall <selector> {"op":"media"[,"value":<string\|null>]}` | 覆盖媒体，或清除该覆盖。 |
| `webcall <selector> {"op":"appearance"[,"value":<dark\|light\|null>]}` | 覆盖页面外观，或清除该覆盖。 |
| `webcall <selector> {"op":"dialogs","report":<bool>}` | 启用或禁用对话框报告。 |
| `webcall <selector> {"op":"dialog","accept":<bool>}` | 回答一个页面对话框；可选 `text` 提供提示文本。 |
| `webcall <selector> {"op":"files"[,"paths":<array\|null>]}` | 提供选择器路径，或取消。 |
| `webcall <selector> {"op":"downloads"[,"dir":<string\|null>]}` | 设置或清除下载目录。 |
| `webcall <selector> {"op":"allow"[,"hosts":<array\|null>]}` | 设置或清除允许的主机列表。 |
| `webcall <selector> {"op":"credentials"[,"username":<string>,"password":<string>]}` | 设置认证凭据；两者都缺失/null 会清除它们，只提供一个会失败。 |
| `webcall <selector> {"op":"insecure","value":<bool>}` | 更改不安全连接的权限。 |

没有列出结果的操作只返回成功。页面输入接受：

- `{"type":"mouse","action":"move|down|up","x":N,"y":N}`；可选 `button` 为 `left|right|middle`（默认 `left`），`clicks` 对 move 默认为 0，否则为 1，并会被限制/截断到 0–16。
- `{"type":"wheel","x":N,"y":N}`，带可选 `dx`、`dy`（均为 0）。
- `{"type":"key","action":"down|up","key":"..."}`，带可选 `code` 和 `text` 字符串。
- `{"type":"text","text":"..."}`。

鼠标、滚轮和按键事件接受 `mods`，一个由 `shift`、`ctrl|control`、`alt|option` 和 `meta|cmd|command` 组成的数组（默认空）。原生页面能力因平台而异；解析一次调用并不保证宿主支持它。页面在 macOS、Linux 和 Windows 上被驱动。在 Windows（WebView2）上，由另一个进程渲染的帧（如跨站帧）无法触及：对其 `frame` 使用 `eval` 会失败，其消息也不会被报告；`credentials` 仅回答 HTTP 基本认证。Tern 浏览器操作如 `snapshot` 和 `act` 在此不被接受；请使用 [浏览器区块](browser.md)。

## 另见

- [脚本](index.md)：运行、fixture 和计时。
- [Harness 命令](harness.md)：输入、截图和时间线控制。
- [浏览器区块](browser.md)：Tern 的浏览器专用驱动。
- [调试](../guides/debugging.md#driving-a-window-from-a-script)：插件 UI 工作流。