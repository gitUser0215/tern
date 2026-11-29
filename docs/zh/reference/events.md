# 事件

`tern.on(name, fn)` 把一个处理器订阅到某个事件。两个上下文有各自独立的事件集：
宿主事件描述一台机器上运行的窗格，由该机器上的宿主端接收；窗口事件描述一个 Tern
窗口所显示的内容，由该窗口中的窗口端接收。本页列出每个事件及其载荷、触发时机
以及顺序。

关于注册调用本身，见[宿主 API](api-host.md#ternon)和
[窗口 API](api-window.md#ternon)。

## 选择哪一侧

有几个事件在两个上下文中以相同的名称存在。它们从不同位置描述同一件事：

| | 宿主事件 | 窗口事件 |
| --- | --- | --- |
| 接收者 | 运行该窗格的机器上的宿主端 | 每个显示该窗格的窗口中的窗口端 |
| 覆盖的窗格 | 该宿主上的每个窗格，无论哪个窗口显示它，或没有窗口显示 | 该窗口会话中的每个窗格，无论在哪台主机上 |
| 无窗口打开时是否触发 | 是（守护进程持续运行） | 否 |
| 运行于 | 插件的工作线程，2 秒预算 | 窗口的 UI 线程，50 毫秒预算 |
| `cx` | [效果 cx](api-host.md#effect-cx)：为该窗格的窗口提供 toast、open、copy | [窗口 cx](api-window.md#window-cx)：会话、布局、命令 |
| 窗格 id | 宿主的自有 id，与 `tern.pane.write` 接受的一致 | 窗口的 id，远程主机带标签（[窗格与标签页 id](api-window.md#pane-and-tab-ids)） |

与机器相关的工作使用宿主事件（记录命令历史、写入窗格、运行本地工具）；与用户所见
相关的工作使用窗口事件（重排窗格、改标题、仅在此窗口弹 toast）。打开了两个窗口的
窗口端，每个窗口的窗口事件会按窗口各收到一次。

## 宿主事件

| 事件 | 处理器 | 载荷 |
| --- | --- | --- |
| `command_started` | `(ev, cx)` | `{pane: number, line: string, cwd: string?}` |
| `command_finished` | `(ev, cx)` | `{pane: number, line: string, status: number, took_ms: number}` |
| `cwd` | `(ev, cx)` | `{pane: number, path: string}` |
| `title` | `(ev, cx)` | `{pane: number, title: string}` |
| `pane_exited` | `(ev, cx)` | `{pane: number, status: number}` |
| `spawn` | `(spec) -> spec?` | 见 [spawn 过滤器](#the-spawn-filter) |

任何其他名称会抛出 `tern.on: unknown host event "<name>" (spawn,
command_started, command_finished, cwd, title, pane_exited)`。

### `command_started`

此主机上某个窗格中的 shell 开始运行一条命令行：shell 的集成报告了 OSC 133;C。
没有 shell 集成的窗格永远不会触发它。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该窗格 |
| `line` | shell 所报告的命令行 |
| `cwd` | 该时刻窗格的工作目录，来自其最后一次 OSC 7 报告；shell 从未报告时为 `nil` |

### `command_finished`

命令行结束（OSC 133;D）。它只在同一窗格中先有 `command_started` 之后触发；没有
开始的结束会被忽略。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该窗格 |
| `line` | 命令行，与 `command_started` 中相同 |
| `status` | shell 所报告的退出状态 |
| `took_ms` | 从开始报告到结束报告的毫秒数，由宿主测量 |

### `cwd`

窗格的 shell 报告了新的工作目录（OSC 7）。重复报告同一目录不会触发它；没有可用
路径的报告也不会。运行某条命令的窗格若其 shell 不报告（智能体区块），则跟随其
程序：Tern 每隔几秒以及程序设置标题时读取程序的工作位置，并在其移动时触发 `cwd`
（macOS 和 Linux）。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该窗格 |
| `path` | 新目录，为绝对路径 |

### `title`

窗格的程序设置了标题（OSC 0 或 2），或其图标标题（OSC 1）。再次设置相同的标题
不会触发它。仅图标标题变化时，触发时 `title` 不变。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该窗格 |
| `title` | 变化后窗格的标题（可能为 `""`） |

### `pane_exited`

此主机上某个窗格的程序退出了：一个 shell、窗格运行的命令，或一个结束的插件区块。
它每个窗格触发一次，在宿主注意到退出时。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该窗格 |
| `status` | 退出状态（插件区块的 `cx:exit` 代码，失败时为 `1`） |

### 投递与顺序

- 宿主把每个事件发送给每个插件的工作线程；没有对应处理器的插件会忽略它。每个工作
  线程按顺序处理其队列，因此插件看到某个窗格的事件按它们发生的顺序排列。
- 工作线程并行运行。不同插件的处理器并发运行，彼此之间没有定义的顺序。
- 在一个插件内，某个事件的处理器按注册顺序运行。它们收到同一个载荷表和同一个
  `cx`：一个处理器修改的字段对下一个可见。
- 抛出异常的处理器会在显示该窗格的窗口中被报告为“Plugin *name*: *event* failed”，
  下一个处理器仍会运行。超出其预算的处理器会禁用该插件中该事件的所有处理器，直到
  下一次重载（[运行时](../concepts/runtime.md#a-tripped-budget)）。
- 事件在工作线程的其他请求之间被处理：区块的按键和之前排队的 `command_finished`
  按到达顺序处理。
- 窗格在哪里运行决定了由谁发出：会话守护进程为其窗格发出它们；没有守护进程而自行
  运行窗格的窗口自己为其本地窗格发出它们。iOS 不运行宿主端，因此那里不会触发任何
  宿主事件。

## spawn 过滤器

```lua
tern.on("spawn", function(spec)
	spec.env.EDITOR = "nvim"
	return spec
end)
```

`spawn` 不是通知：它是对此主机即将启动的每个进程窗格（shell，以及用命令启动的
窗格）的同步过滤器。插件区块不会被过滤。处理器收到一个 `SpawnSpec`，并返回一个
要改用的 spec，或返回 `nil` 保持原样。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `program` | `string` | 要运行的程序 |
| `args` | `{ string }` | 它的参数 |
| `cwd` | `string?` | 工作目录 |
| `env` | `{ [string]: string }` | Tern 在继承环境之上设置的变量 |

返回的表按字段逐个读取：
| 返回的字段 | 效果 |
| --- | --- |
| `program`、`args` | 替换旧值；缺省则保留 |
| `cwd` | 当它指定一个存在的目录时替换该目录（开头的 `~` 会被展开）；缺省或不是目录时，保留窗格的目录 |
| `env` | 完整的变量集合：其中缺失的名称会被移除，已存在的名称保持其位置，新名称按排序追加。缺省则移除所有变量 |

修改并返回你收到的那个表，而不是构建一个残缺的表。

语义：

- 只有注册了 `spawn` 处理器的插件会被询问。插件按 id 顺序运行；每一个看到前一个
  返回的 spec。
- 在一个插件内，它的 `spawn` 处理器按注册顺序运行，每一个收到前一个处理器的结果。
- 窗格为每个插件的回答最多等待 50 毫秒。请求排在该插件工作线程已在做的事情之后，
  因此繁忙的工作线程可能错过这个窗口。迟到的回答被丢弃，spec 保持该插件之前的
  样子，宿主记录日志 `plugin spawn filter took over 50 ms; skipped`。处理器本身仍会
  在 2 秒预算下运行至完成。
- 处理器返回表或 `nil` 以外的任何东西时，会被报告为
  `spawn must return a spec table or nil, got <type>`；字段类型错误的表会以转换错误
  报告。两种情况下该处理器的结果都被忽略。`spawn` 失败会在宿主的每个窗口中弹 toast。

见[宿主钩子与 spawn 过滤器](../guides/hooks.md)。

## 窗口事件

| 事件 | 处理器 | 载荷 |
| --- | --- | --- |
| `window_start` | `(cx)` | 无 |
| `focus` | `(ev, cx)` | `{pane: number, tab: number}` |
| `pane_created` | `(ev, cx)` | `{pane: number}` |
| `pane_closed` | `(ev, cx)` | `{pane: number}` |
| `tab_created` | `(ev, cx)` | `{tab: number}` |
| `tab_closed` | `(ev, cx)` | `{tab: number}` |
| `command_started` | `(ev, cx)` | `{pane: number, line: string}` |
| `command_finished` | `(ev, cx)` | `{pane: number, line: string, status: number, took_ms: number}` |
| `cwd` | `(ev, cx)` | `{pane: number, path: string}` |
| `title` | `(ev, cx)` | `{pane: number, title: string}` |
| `agent_state` | `(ev, cx)` | `{pane: number, old: string?, new: string}` |
| `agent_finished` | `(ev, cx)` | `{pane: number, result: "done" \| "failed" \| "exited" \| "closed"}` |
| `float_moved` | `(ev, cx)` | `{pane: number, tab: number, over: number, corner: string?, stashed: string?, docked: string?}` |
| `session_ended` | `(ev, cx)` | `{session: number, name: string, shown: boolean}` |
| `budget` | `(ev, cx)` | `{hook: string, state: "paused" \| "resumed", ms: number?, paused_ms: number?}` |
| `canvas_action` | `(ev, cx) -> boolean?` | `CanvasAction`：`{pane, owner, act, node, value?, mods?, text?, title?, about?}` |

任何其他名称会抛出 ``tern.on: unknown window event `<name>` ``。

### `window_start`

每个窗口每个插件运行一次，在该窗口的会话稳定之后：已保存的标签页被恢复，或首个
标签页已启动。它是进行必须看到自己所添加标签页的工作区设置的地方。对于已在此
窗口运行过它的插件，重载不会再运行它；自那以后安装或启用的插件则会运行。它只
收到 `cx`。见[布局与工作区](../guides/layout.md#a-workspace-at-launch)。

### `focus`

窗口活动标签页的聚焦窗格发生了变化：一次点击、一个按键、一次标签页或会话切换、
一次拆分、一次关闭。它按窗格去重：只有当该窗格与上一次 `focus` 所指的窗格不同时
才触发，因此再次聚焦已聚焦的窗格，或把它移到另一个标签页并保持焦点，都不会触发
（不比较 `tab`）。窗口失去活动标签页时不触发任何东西；下一个聚焦窗格会再次触发，
即使它正是上次所指的那个。

| 字段 | 含义 |
| --- | --- |
| `pane` | 新聚焦的窗格 |
| `tab` | 它所在的标签页 |

窗口获得或失去系统焦点不是 `focus` 事件。

### `pane_created`、`pane_closed`

`pane_created` 在此窗口添加任何类型的窗格时触发：一个新标签页、一次拆分、从命令
面板启动的窗格、一个插件区块、来自 `cx.layout` 的窗格，以及每个原生区块（浏览器，
包括 `tern browser` 打开的画中画图片；文件、git、数据库、笔记、看板、画布、进程、
屏幕、配置文件和 Carly 区块）。`pane_closed` 为此窗口关闭的每个窗格触发，包括关闭
标签页的每个窗格。从守护进程到达的窗格和标签页（窗口连接时恢复的，或同一会话上
另一个窗口创建的）不会触发 `pane_created` 或 `tab_created`。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该窗格 |

### `tab_created`、`tab_closed`

此窗口打开或消失了一个标签页，包括把一个窗格移到它自己的标签页中而产生的新标签页，
以及因其唯一的窗格移出而消失的标签页。关闭标签页时，`tab_closed` 在其窗格的
`pane_closed` 之前触发。

| 字段 | 含义 |
| --- | --- |
| `tab` | 该标签页 |

### `command_started`、`command_finished`

与同名的宿主事件相同，但作用于此窗口会话中的每个窗格，本地或远程，且
`command_started` 中没有 `cwd`。需要时用 `cx.session:panes()` 读取窗格的目录。
`took_ms` 由窗口测量，从它看到的开始报告到结束报告。

### `cwd`、`title`

与同名的宿主事件相同，但作用于此窗口会话中的每个窗格。远程窗格的 `path` 是其
主机上的路径。

### `agent_state`

智能体区块的状态发生了变化，正如 `cx.agents:list()` 所报告的：`working`、
`waiting_input`（一个问题或权限提示在等待，或提示无法送达）、`idle` 或 `exited`。
它每次变化触发一次，作用于该窗口每个会话中的智能体。窗口在每次渲染之后比较状态，
最多每 250 毫秒一次，且仅当有插件在监听时：加载后的第一次比较只了解状态，而在
一次观察之内就回退的变化不会触发任何东西。自上次观察以来出现的智能体触发时
`old` 为 nil。已关闭的智能体改为触发 `agent_finished`。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该智能体的窗格 |
| `old` | 它在上次观察时的状态（`nil`：新出现的） |
| `new` | 它现在的状态 |

### `agent_finished`

智能体区块的一轮结束了，或智能体本身结束了。在提示等待智能体时结束的一轮不会被
报告。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该智能体的窗格 |
| `result` | 智能体所报告的 `"done"` 或 `"failed"`；其程序退出时为 `"exited"`；程序运行期间其区块关闭时为 `"closed"` |

### `float_moved`

用户松开了拖动或甩出的浮动区块（画中画），无论它是否移动：每次释放触发一次，在
Tern 把它吸附到位之后。浮动区块总是落在它所悬浮的区块的某个角落，作为边缘标签页
滑出边缘，或停靠进拆分树。用键盘、菜单或 `cx.layout:float` 移动浮动区块不会触发
它，用其抓手调整大小也不会。

| 字段 | 含义 |
| --- | --- |
| `pane` | 该浮动区块 |
| `tab` | 它所在的标签页 |
| `over` | 它现在悬浮于其上的区块，或它停靠在旁边的区块 |
| `corner` | 它吸附到的 `over` 的角落：`"tl"`、`"tr"`、`"bl"` 或 `"br"`；停靠时为 `nil` |
| `stashed` | 当它滑出该边缘时为 `"left"` 或 `"right"`（它保留 `corner` 以便回来）；否则为 `nil` |
| `docked` | 当它停靠进树中 `over` 的那一侧且不再浮动时为 `"left"`、`"right"`、`"up"` 或 `"down"`；否则为 `nil` |

### `session_ended`

此窗口的一个会话消失了：在此窗口关闭（Close session、`cx.sessions:close`）、由以
`--end-on-success` 启动且程序以状态 0 退出的区块结束，或被同一会话上的另一个窗口
或 `tern kill session` 关闭。当是本窗口关闭它时，它在其所容纳内容的 `tab_closed`
和 `pane_closed` 之后触发。关闭会话的最后一个标签页会让该会话留在那里，空的，不
触发任何东西；关闭窗口唯一的会话也是如此，而主机断开连接也不会结束它的会话。

当被结束的会话正是窗口所显示的那个时，窗口显示它之前显示的那个会话（仍然在那里的
最近的会话），否则显示列表中的下一个；处理器运行时 `cx.sessions:current()` 已经
指向它。

| 字段 | 含义 |
| --- | --- |
| `session` | 会话的 id，与 `cx.session:sessions()` 给出的相同 |
| `name` | 它的名称 |
| `shown` | 它结束时窗口是否显示它 |

### `budget`

此插件自己的某个钩子运行超出其预算并被暂停，或它的暂停结束了
（[运行时、预算与 JIT](../concepts/runtime.md#a-tripped-budget)）。只有其钩子所属的插件
会听到它，在它超出的那个窗口中。宿主端的暂停不会在这里投递；`tern plugin list`
会显示它们。

| 字段 | 含义 |
| --- | --- |
| `hook` | 该钩子（`timer`、`command <id>`、`status`，…） |
| `state` | `"paused"` 或 `"resumed"` |
| `ms` | 它超出时所对的预算（仅 `paused`） |
| `paused_ms` | 它被暂停多久（仅 `paused`） |

### `canvas_action`

在此插件所拥有的画布中，点击一个带自定义 `actions` 名称的节点
（[画布 cx](api-window.md#canvas-cx)），仅在点击的那个窗口中。只有拥有者的处理器
运行，按注册顺序，第一个为真的返回值消费该点击；若都没有，窗口弹出 toast
`Nothing handles “<act>” here`。
`cx.session:event(pane, {ev = "action", id = node, act = name})` 在调用处理器返回
之后，无需指针即可投递相同的操作；`id` 是点击所报告的节点 id，`text`、`title` 和
`about` 在调用离开画布时的状态读取，包括刚刚在调用前做的更新。切换、选择和 Tern
自己的操作（`copy`、`open`、`zoom`）从不到达，除非一个 `toggle`、`open` 或 `zoom`
没有可折叠、打开或缩放的东西，那时它作为自定义操作到达。

| 字段 | 含义 |
| --- | --- |
| `pane` | 画布窗格 |
| `owner` | 打开它的插件 id |
| `act`、`value` | 到第一个 `=` 为止的操作名，以及其余部分 |
| `node` | 被点击节点的 id |
| `mods` | 按住的修饰键，若有 |
| `text` | 被点击节点的文本 |
| `title`、`about` | 画布的标题与用途 |

### 投递与顺序

- 会话在事件发生时将其排队。每次渲染之后，窗口把队列交给插件：对每个事件按顺序，
  每个插件按 id 顺序，插件内每个处理器按注册顺序。每个处理器获得新的 `cx`。
- 由处理器导致的事件（通过 `cx.layout` 做的拆分、通过 `cx:command` 关闭的标签页）
  会被排队，并在当前批次之后的下一轮投递；处理器绝不会从处理器内部被重入。
- 窗口没有已加载的窗口端时发生的事件会被丢弃，不会留待以后。
- 抛出异常的处理器在此窗口弹出 toast “Plugin *name*: *event* failed”；下一个处理器
  仍会运行。超出 50 毫秒预算会暂停该插件中该事件在此窗口的处理器（5 秒，若持续
  超出则更长）；暂停期间的事件被跳过。
- 网页客户端不运行 Lua；它的窗口什么也听不到。

## 相关页面

- [宿主钩子与 spawn 过滤器](../guides/hooks.md)提供了宿主侧的实例。
- [布局与工作区](../guides/layout.md#window-events)提供了窗口侧的实例。
- [限制](limits.md)：预算与等待。
