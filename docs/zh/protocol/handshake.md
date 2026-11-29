# 握手

程序通过一次查询就能知道其终端是否支持 TSP，以及支持哪些内容。

## 检测

写入 `hello` 查询，后跟一个 DA1 请求（`ESC [ c`），每个终端都会回答它：

```text
ESC _ tsp;q;{"q":"hello","v":[1],"app":"omp","ver":"14.2.0","features":["edit","undo","send"]} ESC \  ESC [ c
```

一个支持 TSP 的终端会在 DA1 回复之前回答该查询，像任何终端报告一样出现在你的
输入中。在它之前没有 `tsp;r` 的 DA1 回复意味着没有 TSP：保留你自己的渲染器。

| 字段 | 含义 |
| --- | --- |
| `v` | 你所支持的协议版本。Tern 只支持 `1`：列表中没有它的查询完全得不到回复，所以它被读作没有 TSP。 |
| `app` | 你的程序名称。当你的某个界面处于打开并监听状态时，Tern 把该程序显示为窗格的（其图标显示在标签页和面板中），即使在命令启动后才附加的窗口中也是如此。 |
| `ver` | 你的程序版本。Tern 不使用它。 |
| `features` | 你在 v1 之外处理的内容（见下文）。未知名称被忽略。 |

每个 `hello` 都会替换上一个所说的内容：后来的 `hello` 不带
`app` 或 `features` 会清除它们。一旦你的程序消失（shell 的下一个提示符、窗格的进程退出、终端
重置），Tern 就会遗忘两者，并且仅在你的某个界面处于打开并监听状态时应用它们。

程序特性：

| 特性 | 含义 |
| --- | --- |
| `edit` | 你应用 `edit` 事件，所以 Tern 可以在你的编辑器中保留原生选择（[原生编辑](input.md#native-editing)）。 |
| `undo` | 你应用 `undo` 事件，所以 Tern 可以在它们中接管撤销键。 |
| `send` | 你通过 composer 的正常提交通路提交在 `send` 事件中提供的文本。这是一种能力，而不是就绪状态：目标字段还必须报告 `sendable:true`。 |

快照会先重放 hello，所以 `app` 名称和特性在
窗口重启后仍然存在。

### 在 tmux 内部

tmux 从其窗格自己回答 DA1，立即，并且默认把每个
APC 主体当作窗格的标题，所以上面的探测在那里无法工作。Tern 绘制
在 Tern 窗格中运行的普通 tmux 的 TSP 程序，并在这样做时设置 tmux
会话选项 `@tern-tsp`。在 tmux 内部（设置了 `TMUX`）：

1. 运行 `tmux show-options -qv @tern-tsp`。没有输出或失败意味着没有
   TSP：Tern 没有绘制此会话。
2. 在你的第一个 TSP 字节之前运行 `tmux set-option -p -t "$TMUX_PANE" allow-set-title off`。
3. 发送 `hello` 而不带 `ESC [ c`，并最多等待一秒的回复；
   没有则意味着没有 TSP。
4. 每当你停止说 TSP 时（退出时，或没有收到回复时），把
   标题还给窗格：`tmux set-option -pu -t "$TMUX_PANE" allow-set-title`。

## 回复

```json
{"r":"hello","v":1,"term":"tern","ver":"0.4.3",
 "kinds":["col","row","card","section","rule","spacer","text","md","code","diff","ansi","math",
  "image","media","kv","stats","table","tree","json","badge","kbd","icon","spinner","shimmer","elapsed","progress",
  "rate","list","item","tabs","editor","input","button","status","seg","overlay","toast","rows","picker","prefs",
  "tool","checklist","agent","chart","meter","block","effort","select","switch","slider","field","otp",
  "buttons","avatar","avatars","breadcrumb","pager","empty","skeleton","calendar","date","menu","menubar",
  "nav","split","scroll","carousel","message","attachment","trace","stacktrace","suggestions","questions","el"],
 "features":["blobs","settle","adopt","dock","reduce-motion","aside","scroll","styles","flow","font"],
 "apc":65536,"credits":2,
 "cols":120,"cell":{"w":8,"h":17},"dark":true,"reduceMotion":false,"hour12":false}
```

| 字段 | 含义 |
| --- | --- |
| `v` | 终端从你的列表中选择的版本（`1`）。 |
| `term`、`ver` | 终端及其版本：`tern` 以及与 `TERM_PROGRAM_VERSION` 相同的版本。 |
| `kinds` | 它绘制的每种节点类型（[元素](../elements/index.md)）。按类型回退：未列出的类型可以用另一种方式描述，或作为预渲染的 `rows`。 |
| `features` | 单靠类型不能暗示的行为（见下文）。 |
| `apc` | 一条消息中要发送的最大主体（65536 字节）；更大的要 [分块](transport.md#chunking)。 |
| `credits` | 你可以有多少未确认的帧（2；[流量控制](operations.md#flow-control)）。 |
| `cols`、`cell` | 窗格的宽度（以列计）及其单元格大小（以像素计）。你仅需要它们用于 `rows` 回退和 ANSI 宽度决策；`resize` 事件会更新它们。 |
| `dark` | 终端是否显示其深色外观（`theme` 事件会更新它）。 |
| `reduceMotion` | Reduce Motion 是否开启（`motion` 事件会更新它）。此时你可以丢弃仅动效的节点。 |
| `hour12` | 用户的系统读取 12 小时制（`3:05 PM`）而不是 24 小时制（`15:05`）：窗口的区域设置（macOS 的 24-Hour Time、Windows 的短时间格式、GNOME 或 Cinnamon 的时钟格式，否则 Linux 上的 `LC_TIME`），即使你的程序在另一台机器上运行。用它格式化你显示的时间（JavaScript 的 `toLocaleTimeString` 中的 `hour12`）；你自己的进程区域设置可能不知道。 |

终端特性：

| 特性 | 含义 |
| --- | --- |
| `blobs` | `b` 动词和 `blobs` 查询。 |
| `settle` | `settle` 操作是一个有用的提示（[帧操作](documents.md#frame-ops)）。 |
| `adopt` | `o` 带 `adopt:true` 会重新打开已关闭的界面（[界面](surfaces.md#open-and-close)）。 |
| `dock` | `dock` 区域固定在窗格底部（[区域](surfaces.md#regions)）。 |
| `reduce-motion` | 报告 `reduceMotion` 和 `motion` 事件。 |
| `aside` | 内联界面的 `layer` 中的 `prefs` 节点停靠在窗格旁（[区域](surfaces.md#regions)）。 |
| `scroll` | `scroll` 操作（[帧操作](documents.md#frame-ops)）。 |
| `styles` | `s` 动词（[样式表](theme.md#stylesheets)）。 |
| `flow` | `mode:"flow"` 界面（[模式](surfaces.md#modes)）和 `listen:false`（[打开和关闭](surfaces.md#open-and-close)）。 |
| `font` | `o` 接受 `font:"sans"` 以在 UI 字体中绘制界面（[打开和关闭](surfaces.md#open-and-close)）。没有该特性的 Tern 用等宽字体绘制每个界面。 |

## 其他查询

`blobs` 询问 Tern 已经拥有哪些 blob，这样重启的程序只重发
缺失的部分：

```text
→ ESC _ tsp;q;{"q":"blobs","ids":["9f86d0…","2c26b4…"]} ESC \
← ESC _ tsp;r;{"r":"blobs","have":["9f86d0…"]} ESC \
```

`ids` 是 blob id，即每个 blob 字节的小写十六进制 SHA-256
（[Blob](transport.md#blobs)）。`have` 按你询问的顺序
列出 Tern 持有的那些：在内存中，或在其磁盘上的 blob 缓存中，后者它会
加载。询问算作一次使用：当 Tern 逐出
未引用的 blob 时（最近最少使用优先），你刚刚询问的那些排在最后。

Tern 不回答其他查询：未知的 `q` 得不到回复。一个其主体不是有效 JSON 的 `q`（或任何
消息）会得到 `error` 事件，例如
`{"ev":"error","msg":"malformed q body: …"}`。

## 不等待就启动

等待回复会用一次往返延迟首次绘制。当
环境指明 Tern（`TERM_PROGRAM=tern`）且你不在
多路复用器内（包括 tmux）时，你可以立即发送 `o` 和你的第一个 `f`，
基于假设的 v1 能力：每种类型、`apc` 65536 和 `credits` 2、`cols` 来自
终端大小、`reduceMotion` 和 `hour12` 为 false。在查询发出之前把 tty 切换为原始输入，
这样 Tern 的事件不会被熟 tty 回显。回复
到达时仍然起决定作用：其 `kinds`、`apc`、`credits` 和外观
替换假设。如果 DA1 回答但没有回复，或一秒内没有
到达，关闭界面（`x` 带 `keep:false`）并用你自己的渲染器绘制。omp 以这种方式启动。

## 环境与退出选项

- Tern 为每个窗格设置 `TERM_PROGRAM=tern` 和 `TERM_PROGRAM_VERSION`：在
  窗口中、在会话守护进程中，以及通过 `tern remote` 到达的守护进程中。
  环境不会在 ssh 中存活；查询会，所以起作用的是握手。
- Tern 的"Native program surfaces"设置关闭 TSP：Tern 随后从不
  回答 `hello` 并忽略每条 TSP 消息。插件区块和画布
  是 Tern 自己的并继续绘制。
- `TERN_BLOB_DIR` 指定 Tern 的 blob 缓存文件夹，位于你的程序
  运行的机器上，用于不经 pty 移交 blob
  （[通过 Tern 的 blob 缓存](transport.md#through-terns-blob-cache)）。
- screen 和 zellij 吞掉 APC 字符串。在其中一个里面，不要探测。
- 在 tmux 内部，仅当会话的 `@tern-tsp` 选项设置时才探测
  （[在 tmux 内部](#inside-tmux)）。
- 给你的用户一个自己的开关来强制使用你的 ANSI 渲染器（omp 有
  `PI_TUI_NATIVE=0`）。