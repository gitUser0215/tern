# 窗口 API

窗口上下文在本机的每个 Tern 窗口中运行 `window.luau`，每个窗口为每个插件
各有一个 VM，运行在该窗口的 UI 线程上。它掌管调色板命令、快捷键绑定、
内置命令的覆盖、文件打开与链接点击的路由、界面外壳格式化器、全局 CSS、
窗口事件和布局脚本。由于它与 UI 线程共享，其预算很短：每次调用 50 ms
（包括加载时运行入口），界面外壳格式化器和 `available` 检查为 4 ms。参见
[运行时、预算与 JIT](../concepts/runtime.md)。

Web 客户端不运行任何 Lua，因此那里不存在窗口端。iOS 以解释方式运行它们。

## Carly 的 Lua 工具

在桌面上，Carly 使用一个独立的、对话本地的 Luau VM，`cx` 与窗口相同。
`lua` 调用中的全局变量会一直保留到 `/new` 或每日轮换；插件重新加载不会
重置它们。窗口注册 API 和 `tern.secrets` 不存在；`loadstring` 以及普通的
环境/文件系统/进程/网络/窗口 API 可用。
使用 `help("cx.session")` 或 `help("tern.process")` 来发现共享声明。

```lua
local pane = cx.session:focused()
cx:run(pane, "pwd\r")
return await(cx.session:settle(pane, 30000))
```

`cx.session:settle(pane, ms?) -> Awaitable<string>` 等待 shell 完成
（OSC 133）或其截止时间，并返回最后的输出行。默认 30000 ms，上限 120000；
关闭窗格会使其失败。插件用 `:next(function(text, err, cx) … end)` 消费
同一个可等待对象，该回调会获得一个新的上下文。Carly 使用 `await` 或
`await_all({a, b})`。她的 `cx` 及其 session、layout、canvas 和 browser
对象在被抢占和等待期间保持有效；存储的引用会针对当前活动调用解析。
在活动调用之外使用它们会引发错误。插件上下文在其实处理函数返回时仍然
会过期。

打印内容和返回值会成为 Carly 的工具答案；`_` 和 `_out` 保留完整的第一个
返回值和打印文本。保存的工作区 `snippets/*.luau` 模块需用
`require("name")` 显式加载，绝不自动加载。无头 `carly lua "<code>"` 将
原始答案存储在 `state.carly.last_tool` 中；其卡片将其显示为围栏代码块，
以保留打印内容和回溯的换行。面向模型的工具答案仍然是纯文本。
Carly 具有普通的窗口插件 API 能力：读取环境、读写文件系统、运行进程、
发起网络请求、向任意指定窗格输入以及操作窗口。相对文件路径使用她的 VM
的工作目录，而不是写入边界。参数校验、操作错误、截止时间和资源预算
仍然适用。

## Carly 导出与请求上下文

`tern.carly` 安装在桌面窗口插件 VM 中（不在宿主端、Web 或 iOS）。
有关能力和示例，参见 [扩展 Carly](../guides/carly.md)。

| 注册 | 约定 |
| --- | --- |
| `tern.carly.export(name, {sig, doc}, fn)` | 注册/替换一个带文档的导出；名称 `[a-z][a-z0-9_]{0,23}`，最多 16 个，sig/doc 各 1–1024 字节 |
| `tern.carly.context(fn)` | 替换请求提供者；`fn(cx) -> string?`，4 ms，每个插件 400 字符，总计 1600 |

每个已加载的本地窗口插件所注册的导出和上下文默认对 Carly 可用。`help()`
列出这些导出，`help("plugins.<id>")` 显示其签名和文档。

Carly 调用 `await(plugins[id][name](...))`。参数以 JSON 值传递；函数接收
这些位置参数，随后是一个新的普通窗口插件 `cx` 和一个 `ExportCall`。
它具有正常的 50 ms 插件预算。同步返回会立即解析可等待对象；多个返回值
会变成一个数组。既不返回也不回复是立即错误。

`ExportCall` 在定时器/进程/获取回调中保持有效：

- `call:reply(value) -> boolean`：用一个 JSON 安全的值回答一次。
- `call:fail(message) -> boolean`：失败一次。
- `return call:wait(ms?)`：等待一个回调，默认 30000 ms，上限 120000。
- `call.cancelled`：在完成、取消、过期或重新加载后为 true。

迟到的回复返回 false。参数和答案以编码后的 JSON 计，上限 1 MiB：字符串
答案（一个回复或单个返回值）超过上限时会在 UTF-8 边界处截断以适配，并以
`[… N bytes cut]` 结尾，N 为被省略的字节数；任何其他超过上限的值都会
失败。`call:fail` 的消息上限为 16 KiB。函数、userdata、线程、循环引用和
非有限数值会连同违规路径一起失败。重新加载会使挂起的调用以
`plugin <id> reloaded before answering` 失败。缓存的 Carly 侧导出函数会
在调用时查找新的实现。

上下文会附加一个 **插件** 小节，并公布每个已加载本地窗口插件注册的导出。
出错或超预算的提供者绝不会阻止提问。导出处理函数及其后续回调具有普通的
插件 API 能力。

## 注册

每个注册成员（`tern.command`、`tern.bind`、`tern.override`、
`tern.route.*`、`tern.chrome.*`、`tern.files.button`、`tern.css`、`tern.on`、
`tern.carly.export`、`tern.carly.context`）都可以在入口加载时或之后、
从任何处理函数中调用。在一次调用期间所做的注册在该调用返回时生效：
调色板行、键映射的插件层、文件窗格按钮和格式化器会被重新读取，新样式表
会被安装。重新加载会随 VM 一起丢弃它们全部，并重新运行入口。

插件按 id 排序。下文中的"插件顺序"指该顺序，而在单个插件内部则是注册
顺序。

## 窗格与标签页 id

窗格和标签页 id 是 Lua 数字。本机的 id 就是 `tern ls` 显示的那些。远程
主机上的窗格带有一个主机标签，Tern 将其与 id 一起打包在 Lua 的 2^53
以下，因此 id 在 double 中保持精确。请原样传回 id，与从 `cx.session`、
负载和 `cx.layout` 结果中接收时一致；不要用它们做计算，也不要跨窗口
比较它们。

## `tern.command`

```lua
tern.command: (def: CommandDef) -> ()

type CommandDef = {
	id: string,
	title: string,
	icon: string?,
	group: string?,
	keys: { string }?,
	available: ((cx: WindowCx) -> boolean)?,
	run: (cx: WindowCx) -> (),
}
```

添加一个调色板行和动作 `plugin.<plugin>.<id>`，快捷键绑定
（`tern.bind`、`settings.json` 中的 `keybinds`）和状态段都可以引用它。

| 字段 | 必需 | 含义 |
| --- | --- | --- |
| `id` | 是 | ASCII 字母、数字、`_` 和 `-`；不能是 `bind` |
| `title` | 是 | 调色板标签 |
| `icon` | 否 | 一个 Tern 图标名称；未知或缺失则显示 `puzzle` |
| `group` | 否 | 调色板分组（默认：插件的 `name`） |
| `keys` | 否 | 默认按键组合，每个都像 `tern.bind` 那样绑定到该动作（`"cmd+shift+h"`，序列 `"ctrl+a>c"`） |
| `available` | 否 | 每次调色板列出各行时调用；假值结果会隐藏该行。4 ms 预算，钩子 `available plugin.<plugin>.<id>`；错误会隐藏该行 |
| `run` | 是 | 运行该命令，钩子 `command <id>`，50 ms |

引发 ``tern.command: bad id `<id>` (letters, digits, `_` and `-`; not
`bind`)``，以及当 `title` 不是字符串或 `run` 不是函数时的转换错误。

再次注册某个 `id` 会替换该行；其 `keys` 会添加到已注册的绑定中。

```lua
tern.command({
	id = "scratch",
	title = "Open scratch file",
	icon = "file",
	keys = { "cmd+alt+j" },
	run = function(cx)
		cx:open(tern.plugin.data .. "/scratch.md", "beside")
	end,
})
```
## `tern.bind`

```lua
tern.bind: (chord: string, action: string | ((cx: WindowCx) -> ())) -> ()
```

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `chord` | `string` | 键的写法与 `settings.json` 的 `keybinds` 相同：`+` 连接的修饰键（`ctrl`、`alt`/`opt`、`shift`、`cmd`/`super`）加一个键，序列用 `>` 连接 |
| `action` | `string` 或函数 | 一个动作名称（[内置动作](actions.md)），或一个函数 |

函数会获得动作名 `plugin.<plugin>.bind.<n>`，其中 `n` 按注册顺序从 0 开始
计数该插件的函数绑定；它以一个新的 `cx` 作为钩子 `bind <n>` 运行。

引发 `tern.bind: the action is a name or a function`。调用时不检查其他任何
内容：键映射在重建时读取该绑定，并在按键组合或动作名无法解析时、或在
Tern 的默认值或键盘预设已经绑定了该按键组合、以它开头的序列、或它作为
前缀的序列时，将其排除，并记录 `plugin bind left out`。用户为相同按键
设置的 `keybinds` 条目会替换插件的设置。

键映射层，从低到高：Tern 的默认值和键盘预设、插件的绑定、用户的
`keybinds`。参见
[命令、按键与覆盖](../guides/commands.md#keymap-layering)。

```lua
tern.bind("ctrl+alt+shift+h", "plugin.hello.say_hi")
tern.bind("ctrl+alt+shift+t", function(cx)
	local pane = cx.session:focused()
	if pane then
		cx:run(pane, "cargo test\r")
	end
end)
```

## `tern.override`

```lua
tern.override: (command_id: string, fn: (cx: WindowCx) -> boolean?) -> ()
```

在每次运行内置命令 `command_id` 之前运行 `fn`，无论是从调色板、按键、
菜单还是 Tern 的其他部分触发。覆盖按插件顺序运行；第一个返回真值的会
停止其余并跳过内置命令。引发错误的处理函数视为 `false`。钩子名
`override <command_id>`。

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `command_id` | `string` | 一个内置命令 id（[内置动作](actions.md#commands)） |
| `fn` | 函数 | 返回 `true` 以替换内置命令 |

引发 ``tern.override: unknown command `<id>` ``。只有调色板命令可以被覆盖；
其他动作名称（`palette`、`goto_tab:N`、`edit.*`、…）不是命令。

当任何插件处理函数运行时，窗口的插件处于不可触及的状态：从处理函数
触达的内置命令（`cx:command`、`cx:open`、`cx.layout:new_tab`）会运行
Tern 自身的行为，不带覆盖也不带路由。因此覆盖可以调用它自己的命令而
不会递归：

```lua
tern.override("new_tab", function(cx)
	cx:toast("info", "New tab")
	cx:command("new_tab")
	return true
end)
```

## `tern.route.open`

```lua
tern.route.open: (fn: (req: OpenRequest, cx: WindowCx) -> RouteDecision?) -> ()

type OpenRequest = {
	path: string,
	line: number?,
	col: number?,
	host: string,
	how: How,
	origin: Origin,
}

type How = "default" | "beside" | "below" | "split" | "tab" | "replace" | "over" | "preview"
type Origin = "palette" | "files" | "drop" | "link" | "system" | "cli" | "carly"
```

为用户请求的文件打开注册一个处理函数。处理函数按插件顺序运行，直到某个
返回决策；若都没有，Tern 自己打开该文件。钩子名 `route.open`。

| 字段 | 含义 |
| --- | --- |
| `path` | 绝对路径；存在时为规范路径（解析符号链接和 `..`） |
| `line`、`col` | 要显示的位置，从 1 开始，当请求指定了位置时 |
| `host` | 文件所在主机的名称 |
| `how` | 原本将在何处打开：`default`、`beside`、`below`、`split`、`tab`、`replace`（取代获得焦点的区块）、`over`（在获得焦点的窗格的槽位中，直到它关闭）、`preview` |
| `origin` | 发起者：`palette`、`files`（文件窗格）、`drop`、`link`（窗格或文件区块中的文件链接）、`system`（访达的"打开方式"、程序坞）、`cli`（`tern open`）、`carly`（Carly 的窗口上下文） |

守护进程窗格中的 `tern open` 会被转交给一个接受打开请求的窗口，路由在
那里运行。Tern 自己发起的打开（恢复状态、git 和看板视图、文件预览）
不走路由。

```lua
tern.route.open(function(req, _cx)
	if req.path:sub(-5) == ".json" and req.how ~= "replace" then
		return { block = "jsonx.viewer", args = { req.path } }
	end
	return nil
end)
```

## `tern.route.link`

```lua
tern.route.link: (fn: (link: LinkRequest, cx: WindowCx) -> RouteDecision?) -> ()

type LinkRequest = {
	url: string,
	pane: number?,
	mods: { cmd: boolean, alt: boolean, shift: boolean, ctrl: boolean },
}
```

为窗格中的链接点击、链接菜单的"打开链接"项、宿主端插件和界面请求的
打开，以及系统交给 Tern 的 URL 注册一个处理函数。它在任何内置处理之前
运行，因此可以认领自定义协议和并不存在的路径。钩子名 `route.link`。

| 字段 | 含义 |
| --- | --- |
| `url` | 被点击的链接原样（`https://…`、`file://…`、一个路径、一个自定义协议） |
| `pane` | 链接所在的窗格；没有时为 `nil`（声明中写的是 `number`） |
| `mods` | 按住的修饰键：`cmd`（⌘，PC 上为 Super）、`alt`、`shift`、`ctrl` |

```lua
tern.route.link(function(link, cx)
	local ticket = link.url:match("^jira://(%u+%-%d+)$")
	if ticket then
		cx:open("https://example.atlassian.net/browse/" .. ticket)
		return { handled = true }
	end
	return nil
end)
```

## 路由决策

```lua
type RouteDecision = {
	block: string?,
	args: { string }?,
	url: string?,
	path: string?,
	how: How?,
	handled: boolean?,
}
```

处理函数返回 `nil` 表示放行，或返回一个表。出现的第一个字段按下文顺序
决定，其余被忽略。

| 决策 | 来自 `route.open` | 来自 `route.link` |
| --- | --- | --- |
| `nil` | 下一个处理函数，然后是内置打开 | 下一个处理函数，然后是内置处理 |
| `{ block = "<plugin>.<id>", args = {…} }` | 在文件所在主机（`req.host`）、文件所在目录中打开该插件区块并带上 `args`，由请求的 `how` 放置 | 在被点击窗格的主机上、该窗格的目录中打开该区块，按住 ⌥ 时开在窗格旁 |
| `{ url = "…" }` | 将该 URL 视为被点击的链接：链接路由看到它一次，然后进行内置处理 | 对该 URL 的内置链接处理（路由不会再次运行） |
| `{ path = "…", how = … }` | 替换路径（以及设置 `how` 时的放置方式），然后进行内置打开 | 在窗格的主机上以文件区块打开该路径，由 `how` 放置（默认：按住 ⌥ 时在旁边，否则 `default`） |
| `{ handled = true }` | 不再运行其他任何内容 | 不再运行其他任何内容 |

某个路由的 `block` 指定了该主机上没有任何 Ready 插件定义的 kind 时，
不会打开任何内容，并弹出错误提示条："Could not open the block"，下方
为 `No plugin on <host> defines block type <kind>`（同时记录为
`no plugin block type for a route decision`）。该决策仍然算数：内置打开
不会运行。

坏结果会作为该路由钩子的失败报告，并视为 `nil`：

- `a route returns a decision table or nil`；
- ``a route decision has an unknown how `<how>` ``；
- `a route decision sets block, url, path or handled = true`。

## 界面外壳格式化器

对小输入表进行纯函数式处理的函数：没有 `cx`，4 ms 预算，钩子名
`tab_title`、`window_title` 和 `status`。每个插件每种各有一个格式化器
（后一次调用会替换它）。结果按不同的输入缓存（每种最多 256 个输入，
之后缓存重新开始），并在某个插件的注册变化或某个插件调用
[`tern.chrome.refresh`](#ternchromerefresh) 时清除缓存，因此除此之外，
格式化器只在其输入变化时再次运行。失败会在窗口下一次轮询时以提示条
报告；运行超过 4 ms 的格式化器会被暂停（5 秒，若持续触发则更长）。

### `tern.chrome.tab_title`

```lua
tern.chrome.tab_title: (fn: (tab: TabInfo) -> string?) -> ()

type TabInfo = {
	id: number,
	name: string?,
	cwd: string?,
	program: string,
	title: string,
	panes: number,
	busy: boolean,
}
```

标签页标题取自第一个返回非空字符串的插件的格式化器；`nil` 或 `""` 保持
Tern 自身的。

| 字段 | 含义 |
| --- | --- |
| `id` | 标签页 id |
| `name` | 用户为该标签页指定的名称，如果有 |
| `cwd` | 获得焦点的窗格的工作目录（未知时为 `""`） |
| `program` | 获得焦点的窗格的程序 |
| `title` | 获得焦点的窗格的标题 |
| `panes` | 标签页中的窗格数量 |
| `busy` | 其中是否有命令正在运行 |

返回字符串或 `nil` 以外的任何内容会以 `a title
formatter returns a string or nil` 失败。

### `tern.chrome.window_title`

```lua
tern.chrome.window_title: (fn: (win: WindowInfo) -> string?) -> ()

type WindowInfo = { [string]: any }
```

窗口标题取自第一个返回非空字符串的插件的格式化器。运行时会传入这些
字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `space` | `string` | 当前会话的名称 |
| `tab` | `string?` | 活动标签页的标题 |
| `pane` | `number?` | 获得焦点的窗格 |
| `cwd` | `string?` | 获得焦点的窗格的工作目录 |
| `tabs` | `number` | 当前会话中的标签页数量 |

### `tern.chrome.status`

```lua
tern.chrome.status: (fn: (pane: StatusPaneInfo) -> { StatusSegment }?) -> ()

type StatusPaneInfo = {
	pane: number,
	cwd: string?,
	program: string,
	title: string,
	busy: boolean,
}

type StatusSegment = {
	text: string,
	icon: string?,
	tone: string?,
	command: string?,
}
```

为获得焦点的窗格提供状态栏段。每个插件的段都会显示，按插件顺序；`nil`
不添加任何段。声明将 `cwd` 标为可选；窗口总会设置它，目录未知时为 `""`。

`busy` 在 shell 集成报告命令正在运行时为 true，在命令完成或窗格程序
退出后为 false。它是格式化器缓存键的一部分；它不会为没有 shell 集成的
程序推断活动状态。

| 段字段 | 含义 |
| --- | --- |
| `text` | 其文本（必需） |
| `icon` | 一个 Tern 图标名称，显示在文本之前 |
| `tone` | 设置 `data-tone`（`"accent"`、`"muted"`、`"error"`、…） |
| `command` | 任意动作名称（[内置动作](actions.md)），点击时运行 |

段在状态栏内渲染为 `<span class="sl-plugin" data-plugin="<id>">`，设置时
带有 `data-tone`，可点击时带有类 `on` 和 `role="button"`。无法解析的
`command` 在点击时弹出提示条 "A status segment's
command is unknown"。不是列表或 `nil` 的结果会以
`a status formatter returns a list of segments or nil` 失败。

```lua
tern.chrome.status(function(pane)
	if pane.program == "kubectl" then
		return { { text = "k8s", icon = "box", tone = "accent", command = "plugin.k8s.contexts" } }
	end
	return nil
end)
```

### `tern.chrome.program_icon`

```lua
tern.chrome.program_icon: (program: string, icon: string?) -> ()
```

为 `program` 选择标签页、调色板的窗格行、停靠卡片以及其他显示窗格程序
图标的地方所佩戴的图标，以替代 Tern 自身的图标。它是一个注册，而非
格式化器：它在做出该调用的调用返回时被读取，就像命令或绑定一样。

| 参数 | 含义 |
| --- | --- |
| `program` | 一个程序键，按图标的 `data-program` 属性所拼写的方式（`codex`、`claude`、Vim 和 Neovim 为 `vim`、`node`、`shell`、`other`；[界面外壳与样式](../guides/chrome.md#program-icons) 列出了它们），或一个命令的名称（`nvim`、`npm`、`aider`：即 `TabInfo.program` 给出的内容）。匹配时忽略大小写。 |
| `icon` | 一个 Tern 图标名称（[图标名称](../elements/data.md#icon-names)）：`provider-openai`、`provider:openai`（模型提供者的标志）、`sparkle`、应用磁贴如 `tile-omp`。`nil` 会收回本插件对 `program` 的选择。 |

一个窗格的图标，从先到后为：其会话自己的图标（omp 会话设置的那个），
然后是第一个插件（插件按 id 顺序）针对该窗格命令名称的选择，再是针对
其程序键的选择，然后是 `program_icons` 设置针对命令名称的选择，再是
针对键的选择，最后是 Tern 的。应用磁贴（`tile-*`）会按原样替换标签页
的卡片；任何其他图标会绘制在空白卡片上。仅文本标签页会以其文本颜色
平铺绘制它。

对没有任何图标拥有的名称引发 ``tern.chrome.program_icon: unknown icon `<name>` ``，
对空程序引发 `tern.chrome.program_icon: empty program`。

```lua
-- Codex tabs wear OpenAI's mark instead of Codex's tile.
tern.chrome.program_icon("codex", "provider-openai")
```

### `tern.chrome.refresh`

```lua
tern.chrome.refresh: () -> ()
```

丢弃此窗口所有格式化器的缓存结果并唤醒窗口，窗口会在下一帧重绘其标签页、
状态栏和标题：每个格式化器都会用当前输入再次运行。当格式化器在其输入
之外读取的数据变化时（由定时器、进程或事件提供的 upvalue）调用它。
其他窗口保留自己的缓存；每个窗口运行自己的窗口端。

从格式化器内部调用时引发 `tern.chrome.refresh: not from a formatter`。
滴答的段仅在有事可计数时才从定时器刷新：

```lua
local started: { [number]: number } = {}
local tick: TimerHandle? = nil

local function schedule()
	if tick == nil and next(started) ~= nil then
		tick = tern.timer(1000, function()
			tick = nil
			tern.chrome.refresh()
			schedule()
		end)
	end
end

tern.on("command_started", function(ev, _cx)
	started[ev.pane] = tern.now()
	schedule()
end)
tern.on("command_finished", function(ev, _cx)
	started[ev.pane] = nil
	tern.chrome.refresh()
end)

tern.chrome.status(function(pane)
	local since = started[pane.pane]
	if since == nil then
		return nil
	end
	return { { text = string.format("%ds", (tern.now() - since) // 1000), icon = "clock" } }
end)
```

## `tern.files.button`

```lua
tern.files.button: (def: FilesButtonDef) -> ()

type FilesButtonDef = {
	id: string,
	title: string,
	icon: string?,
	run: (files: FilesInfo, cx: WindowCx) -> (),
}

type FilesInfo = {
	root: string?,
	host: string,
	selection: { string },
	tab: "files" | "changes" | "refs",
}
```

在文件窗格的标题栏中添加一个按钮，位于"更多"之前
（[界面外壳与样式](../guides/chrome.md#files-pane-buttons)）。
每个插件的按钮都会显示，按插件顺序。与标题栏自带的工具一样，它们在
指针位于窗格上方时淡入，并在拥有键盘焦点时显示一个。与那些工具不同，
它们在"更改"和"引用"标签页上以及在狭窄的窗格中仍然保留。

| 字段 | 必需 | 含义 |
| --- | --- | --- |
| `id` | 是 | ASCII 字母、数字、`_` 和 `-` |
| `title` | 是 | 工具提示和无障碍名称 |
| `icon` | 否 | 一个 Tern 图标名称；未知或缺失则显示 `puzzle` |
| `run` | 是 | 点击时以该窗格和一个新的 `cx` 运行，钩子 `files button <id>`，50 ms |

| `files` 字段 | 含义 |
| --- | --- |
| `root` | 窗格显示的文件夹，在其主机上为绝对路径；未显示任何文件夹时为 `nil` |
| `host` | 该文件夹的主机名称；没有文件夹时为 `""` |
| `selection` | 选中行的绝对路径，其中选中的文件夹代表其选中的后代；没有选择时，为光标所在行的路径；可能为空 |
| `tab` | 窗格显示的标签页 |

引发 ``tern.files.button: bad id `<id>` (letters, digits, `_` and `-`)``，
以及当 `title` 不是字符串或 `run` 不是函数时的转换错误。再次注册某个
`id` 会就地替换该按钮。处理函数错误会像任何其他钩子一样以提示条报告。

按钮在标题栏的 `.ft-tools` 中的 `.ft-plugins` 内渲染为
`<button class="icon-btn ft-hb ft-rv ft-plugin"
data-plugin="<plugin>" data-id="<id>">`，因此 `tern.css` 可以为某个按钮
添加样式。

```lua
tern.files.button({
	id = "butler",
	title = "Open in Butler",
	icon = "sparkle",
	run = function(files, cx)
		local target = files.selection[1] or files.root
		if target then
			cx:open(target, "beside")
		end
	end,
})
```

## `tern.css`

```lua
tern.css: (name: string, source: string) -> ()
```

将 `source` 安装为全局样式表 `plugin:local:<plugin>:<name>`，位于 Tern
自己的样式表之后，或替换同名样式表。清单中的 `styles` 是样式表
`plugin:local:<plugin>:styles`。

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `name` | `string` | ASCII 字母、数字、`_` 和 `-`；不能是 `styles` |
| `source` | `string` | CSS |

引发 ``tern.css: bad name `<name>` (letters, digits, `_` and `-`; not
`styles`)``。CSS 解析错误不会引发错误；它们会被记录为 `plugin style
sheet has errors`。重新加载会移除每个插件样式表并再次安装它们。
（`tern.d.luau` 将样式表命名为 `plugin:<plugin>:<name>`；运行时使用此处
所示的 `local` 段。）Web 标签页不运行窗口入口，因此 `tern.css` 样式表
永远不会到达它；它会从其守护进程 Ready 插件的目录中安装清单 `styles`。

插件区块的区域元素（`.sf-main`、`.sf-dock`、`.sf-layer`）带有
`data-surface="plugin.<plugin>.<id>"`；透镜区块带有
`.sf-block[data-role="lens.plugin.<plugin>.<id>"]`。参见
[界面外壳与样式](../guides/chrome.md)。

```lua
tern.css("status", [[
#statusline .sl-plugin[data-plugin="k8s"] { color: var(--accent); }
]])
```

## `tern.on`

```lua
tern.on: (name: string, fn: (...any) -> ...any) -> ()
```

将 `fn` 订阅到窗口事件 `name`。处理函数接收负载和一个新的 `cx`，但
`window_start` 只接收 `cx`。

| 事件 | 处理函数 |
| --- | --- |
| `window_start` | `(cx)` |
| `focus` | `({pane, tab}, cx)` |
| `pane_created`、`pane_closed` | `({pane}, cx)` |
| `tab_created`、`tab_closed` | `({tab}, cx)` |
| `command_started` | `({pane, line}, cx)` |
| `command_finished` | `({pane, line, status, took_ms}, cx)` |
| `cwd` | `({pane, path}, cx)` |
| `title` | `({pane, title}, cx)` |
| `agent_state` | `({pane, old, new}, cx)`：某个 agent 的状态，如 `cx.agents:list()` 给出的那样（`working`、`waiting_input`、`idle`、`exited`），发生了变化；`old` 对于上次查看以来新出现的 agent 为 `nil` |
| `agent_finished` | `({pane, result}, cx)`：某个 agent 的回合结束（`result` 为其报告的 `done` 或 `failed`），或该 agent 本身结束（`exited`，或随其区块 `closed`） |
| `float_moved` | `({pane, tab, over, corner?, stashed?, docked?}, cx)`：用户松开了拖动或甩出的浮窗；它吸附到 `over` 的 `corner`，从 `stashed` 边缘滑出，或停靠到 `over` 的 `docked` 侧 |
| `session_ended` | `({session, name, shown}, cx)`：一个会话消失了（在此处、别处关闭，或由 `tern kill session` 关闭，或由以 0 退出的 `--end-on-success` 区块结束）；当它是当前显示的那个（`shown`）时，窗口已经显示它先前显示的会话 |
| `budget` | `({hook, state, ms?, paused_ms?}, cx)`：本插件自己的某个钩子因超预算而被暂停（`state = "paused"`，其预算 `ms`，暂停时长 `paused_ms`）或已恢复（`state = "resumed"`） |
| `canvas_action` | `(ev: CanvasAction, cx) -> boolean?`，仅适用于本插件拥有的画布 |

引发 ``tern.on: unknown window event `<name>` ``。钩子名就是事件名。
[事件](events.md#window-events) 介绍每个事件何时触发以及顺序如何。

## `tern.secrets`

```lua
tern.secrets.get: (name: string) -> Awaitable<string?>
tern.secrets.set: (name: string, value: string?) -> Awaitable<nil>
```

将插件的凭据（API 密钥、OAuth 令牌）保存在系统的安全存储中，而不是
纯文本文件：macOS 上的登录钥匙串、Windows 上的凭据管理器、Linux 上的
Secret Service，当系统的存储失败时回退到 Tern 状态目录下仅属主可访问的
文件。开发构建仅将它们保存在这些文件中，无头会话
（`tern shot`、`serve`、测试）则保存在内存中，每次启动都是全新的。

| 函数 | 行为 |
| --- | --- |
| `get(name)` | 解析为存储在 `name` 下的机密（任意字节），或 `nil` |
| `set(name, value)` | 将 `value`（任意字节，最多 64 KiB）存储在 `name` 下，替换原有的任何值，并解析为 `nil`；`nil` 值会删除它 |

每个机密都存储在其所属插件 id 和 `name` 构成的账户下，因此插件只读写
自己的机密。名称匹配 `[a-z0-9][a-z0-9._-]{0,63}`。

当系统要求解锁钥匙串时，存储可能阻塞，因此两次调用都在 UI 线程之外
运行并返回可等待对象：插件使用
`:next(function(value, err, cx) … end)`。无效名称、超过 64 KiB 的值
（在触及存储之前检查）以及存储失败会使可等待对象以
`tern.secrets.get: <reason>` 或 `tern.secrets.set: <reason>` 失败；
除了非字符串参数外，调用时不会引发任何错误。如果某个机密所在的钥匙串
一直处于锁定状态（用户取消了解锁提示），`get` 会失败而不是解析为
`nil`：它就在那里，只是够不着。

仅限窗口插件端：宿主端和 Carly 自己的 Lua VM 没有 `tern.secrets`。
Carly 只能通过插件的导出来触达插件的凭据。

```lua
tern.secrets.get("api.token"):next(function(token, err, cx)
	if err then
		cx:toast("error", "Keychain", err)
	elseif not token then
		cx:toast("info", "Sign in first")
	else
		tern.fetch("https://api.example.com/me", {
			headers = { Authorization = "Bearer " .. token },
		}, function(result, cx) … end)
	end
end)
```

## 窗口 cx

Carly 使用与已加载窗口插件相同的窗口方法和能力：向任意指定窗格输入、
提示条和剪贴板效果、布局更改、创建、聚焦、显示、关闭以及每个命令或动作。
聚焦和显示使用普通的插件默认值；关闭窗格使用原始的会话操作，而不是
Carly 专属的确认保护。参数校验、未知目标和底层操作失败仍然适用。

插件的打开仍然不走路由。Carly 的文件打开使用来源 `carly`；她的 URL
打开会查询链接路由。

```lua
declare extern type WindowCx with
	session: SessionCx
	layout: LayoutCx
	canvas: CanvasCx
	docs: DocsCx
	board: BoardCx
	browser: BrowserCx
	db: DbCx
	settings: SettingsCx
	git: GitCx
	notebook: NotebookCx
	actions: ActionsCx
	agents: AgentsCx
	procs: ProcsCx
	screen: ScreenCx
	function run(self, pane: number, text: string): ()
	function open(self, target: string, how: How?, reveal: Reveal?): ()
	function new_block(self, kind: string, args: { string }?, how: How?, opts: BlockOpts?): number?
	function command(self, id: string): ()
	function action(self, name: string): ()
	function ask_carly(self, text: string): ()
	function pick(self, opts: PickOptions): Awaitable<PickItem?>
	function prompt(self, opts: PromptOptions?): Awaitable<string?>
	function toast(self, level: ToastLevel, text: string, sub: string?): ()
	function copy(self, text: string): ()
	function window_key(self): string
end

type ToastLevel = "success" | "info" | "error"
type BlockOpts = { focus: boolean?, target: number?, dir: Dir?, ratio: number? }
```

执行动作的窗口处理函数会获得一个 `cx`：命令、绑定、覆盖、路由、
`available` 检查、窗口事件，以及窗口的定时器、进程和获取回调。`cx`
仅在接收它的那次调用期间有效；之后使用存储的 `cx` 会引发错误。定时器、
进程和获取回调会获得一个新的 `cx`。当通过某个 `cx` 发出的另一次调用
仍在运行时，再次通过它发出调用会引发 `cx is already in use`。

| 成员 | 行为 | 引发 |
| --- | --- | --- |
| `cx.session` | [会话 cx](#session-cx) | |
| `cx.sessions` | 会话的列出/当前/创建/切换/重命名/关闭/锁定/解锁 | 未知会话或空名称 |
| `cx.hosts` | 主机的列出/当前/添加/切换/信任/断开/终端 | 未知或已断开的主机；指纹不匹配 |
| `cx.board` | [看板 cx](#board-cx)（桌面） | 未知/过期的卡片或泳道；无效元数据；磁盘错误 |
| `cx.browser` | [浏览器 cx](#browser-cx) | |
| `cx.db` | [数据库 cx](#database-cx)（桌面） | |
| `cx.settings` | [设置 cx](#settings-cx) | 未知的键/类型/枚举或无效的快捷键绑定 |
| `cx.git` | [Git cx](#git-cx) | 桌面 |
| `cx.notebook` | [笔记本 cx](#notebook-cx) | |
| `cx.actions` | [动作 cx](#actions-cx) | |
| `cx.agents` | [Agent cx](#agent-cx) | |
| `cx.procs` | [进程 cx](#processes-cx)，仅本地桌面 | |
| `cx.layout` | [布局 cx](#layout-cx) | |
| `cx.canvas` | [画布 cx](#canvas-cx) | |
| `cx.whiteboard` | [白板 cx](#whiteboard-cx)（桌面） | |
| `cx.docs` | [文档 cx](#documents-cx)（桌面） | |
| `cx:run(pane, text)` | 将 `text` 作为键入内容写入窗格的程序；以 `"\r"` 结尾以运行 shell 命令 | `no program runs in that pane` |
| `cx:open(target, how?)` | Tern 自身的打开（路由不会运行）。指定 `how` 时，路径（绝对路径、`file://`，或相对于获得焦点的窗格的目录）在由 `how` 放置的文件区块中打开。没有 `how`，或目标不是路径时，`target` 作为在获得焦点的窗格中被点击的链接打开：文件在文件区块中，文件夹在文件窗格中，网页链接在浏览器区块或浏览器中，其他一切通过系统 | ``unknown how `<how>` `` |
| `cx:new_block(kind, args?, how?, opts?)` | 在窗口的当前主机上以 `args` 打开一个 `kind`（`"<plugin>.<id>"`）的插件区块，由 `how` 放置（默认 `default`），并聚焦它（`opts.focus = false` 保持当前显示焦点）。`opts.target`、`opts.dir` 和 `opts.ratio` 像 `cx.canvas:open` 那样[放置并调整其大小](#opening-at-a-saved-size)。返回其窗格，或在该主机上没有 Ready 插件定义 `kind` 时返回 `nil`（不弹提示条：由调用者决定） | ``unknown how `<how>` ``；错误的 `target`、`dir` 或 `ratio` |
| `cx:command(id)` | 运行内置命令 `id`；覆盖不会运行 | ``unknown command `<id>` `` |
| `cx:action(name)` | 运行任意键映射动作，包括 `plugin.<id>.<command>`，Carly 也具备普通窗口插件的能力 | 未知动作或插件处理函数 |
| `cx:ask_carly(text)` | 从任意窗口插件上下文（包括回调、导出和 Carly 本身）打开 Carly 并询问一个显示的问题 | 空问题 |
| `cx:pick(opts)` | [询问用户](#asking-the-user)在获得焦点的窗格上方的选择器中选择 `opts.items` 中的一项；解析为所选项，取消时解析为 `nil` | `cx:pick: items is missing`、`cx:pick: items is empty`、`cx:pick: item <n> is not a table`、`cx:pick: item <n> has no label` |
| `cx:prompt(opts?)` | [询问用户](#asking-the-user)在获得焦点的窗格上方的字段中输入一行；解析为文本，取消时解析为 `nil` | |
| `cx:toast(level, text, sub?)` | 在此窗口中显示一个提示条；`sub` 是第二行 | ``unknown toast level `<level>` (success, info or error)`` |
| `cx:copy(text)` | 将 `text` 放入剪贴板 | |
| `cx:window_key()` | 此窗口的键：即 `tern … --window KEY` 所接受、`tern inspect` 在每个客户端的 `conn` 旁列出的内容（第一个窗口为 `""`，其他为 `"2"`、`"3"`、…）。从窗口上下文用 `tern.process.run` 启动的进程会以 `TERN_WINDOW_KEY` 获得它，因此它们运行的 `tern …` 命令无需 `--window` 即可到达此窗口 | |

`how` 取值：`default`、`beside`、`split`（与 `beside` 相同）、`below`、
`tab`、`replace`（取代获得焦点的区块；没有焦点时为 `default`）、
`over`（见下文）、`preview`。`replace` 和 `preview` 用于放置文件：
`cx:new_block` 对除 `below`、`tab` 和 `over` 之外的每个值都在获得焦点的
区块旁打开其插件区块，且只有 `over` 会占据另一个区块的位置。

`over` 在获得焦点的窗格的槽位中（当 `cx:new_block` 的 `opts` 或
`cx.canvas:open` 的 spec 给出了一个时，在 `target` 的槽位中）打开一个
任意种类的新区块，就像在该窗格中运行的程序会接管它一样。该窗格离开
视野，停靠在它所在会话的牌堆中，其程序仍在运行。当新区块关闭时
（`cx:exit`、⌘W、其程序退出），该窗格回到同一个槽位，使用自己的 id，
并获得焦点。没有焦点时，`over` 就是 `default`；在浮窗上方时，它会开在
该浮窗所覆盖的那个窗格旁边。在此期间从牌堆发出去的窗格留在它被发到的
位置，区块就直接关闭；此后被停靠或浮起的区块也是如此。只有打开该区块
的窗口会把窗格放回去：在该窗口重启之后，或当区块在会话的另一个窗口中
关闭时，窗格留在牌堆中。

布局和会话更改会复制到会话的其他窗口；焦点保持为本窗口自己的。

### 询问用户

`cx:pick` 和 `cx:prompt` 在 Tern 自带的选择器中向窗口前的人提问，绘制在
获得焦点的窗格上方，而不使窗口其余部分变暗（没有窗格显示时，居中于变暗
的窗口上）。它们立即返回一个[可等待对象](api-shared.md#awaitables-and-ternsleep)；
答案在 `:next(function(answer, err, cx) … end)` 中随一个新的 `cx` 到达，
或在 Carly 的 Lua 中通过 `await` 到达。

```lua
type PickItem = {
	label: string, detail: string?, group: string?, icon: string?, current: boolean?,
	[string]: any,
}
type PickOptions = { items: { PickItem }, placeholder: string?, icon: string?, action: string? }
type PromptOptions = { value: string?, placeholder: string?, icon: string?, action: string? }
```

| 选项 | 含义 |
| --- | --- |
| `items` | 仅 `cx:pick`，必需：各行，按此顺序。键入时会按 `label` 筛选；前 200 个匹配显示 |
| `value` | 仅 `cx:prompt`：字段起始的文本，已选中，因此键入会替换它 |
| `placeholder` | 空字段的提示，也是选择器的无障碍名称 |
| `icon` | 字段的 Tern 图标；未知或缺失则显示 `puzzle` |
| `action` | ↵ 的作用，显示在按键图例中：默认为 `select`（选择器）或 `confirm`（输入框） |

| 项字段 | 含义 |
| --- | --- |
| `label` | 行所显示的内容 |
| `detail` | 标签之后的淡化文本 |
| `group` | 在一段具有相同分组的连续项上方的标题 |
| `icon` | 该行的 Tern 图标（默认：字段的图标） |
| `current` | 显示一个对勾，标记当前选择 |

↑/↓ 移动，↵ 回答，Esc 或点击选择器外部会取消它。
`cx:pick` 解析为所选项：就是传入的那个表，因此它携带的任何其他字段
（路径、id）都会一起返回。`cx:prompt` 解析为键入的文本，可能为空。当
用户取消选择器，或另一个选择器、调色板或其他插件的问题取代了它时，
两者都解析为 `nil`：一次只显示一个问题。该可等待对象永不失败。

```lua
local function quote(s: string): string
	return "'" .. s:gsub("'", "'\\''") .. "'"
end

tern.command({
	id = "branch",
	title = "New branch…",
	icon = "branch",
	run = function(cx)
		local pane = cx.session:focused()
		cx:prompt({ placeholder = "Branch name", icon = "branch", action = "create branch" })
			:next(function(name, _err, cx)
				if name and name ~= "" and pane and cx then
					cx:run(pane, "git switch -c " .. quote(name) .. "\r")
				end
			end)
	end,
})

tern.command({
	id = "deploy",
	title = "Deploy to…",
	run = function(cx)
		cx:pick({
			placeholder = "Deploy to…",
			action = "deploy",
			items = {
				{ label = "staging", detail = "eu-west-1", group = "Pre-production", url = "https://staging.example.com" },
				{ label = "production", detail = "eu-west-1", group = "Live", url = "https://example.com" },
			},
		}):next(function(target, _err, cx)
			if target and cx then
				cx:toast("info", "Deploying to " .. target.label, target.url)
			end
		end)
	end,
})
```

### 文档 cx

桌面 `cx.docs` 在文档层面工作，而非编辑器控件层面。`open(path,
{how?, line?})` 返回一个窗格；`new_note(title, markdown)` 通过 Tern 的
种子笔记路径创建一个会话拥有的笔记，以 `# title` 开头，后跟 Markdown 正文。

所有其他方法都返回可等待对象，在 Carly 中用 `await` 消费，在插件中用
`:next` 消费：

| 方法 | 结果 |
| --- | --- |
| `read(path, {from?, lines?})` | 精确文本，包括未保存的缓冲区编辑；默认为整个文档 |
| `outline(path)` | 解析出的 Markdown 标题 `{title, level, line}`（不包括代码围栏内的标题） |
| `search(path, query)` | 区分大小写的字面匹配 `{line, column, text}` |
| `write(path, text)` | 整体替换；当其父目录存在时创建缺失的文件 |
| `edit(path, {find, replace, all?})` | 替换第一个匹配，或所有不重叠的匹配 |
| `edit(path, {line, insert})` | 在一行（从 1 开始）之前插入精确文本；EOF 接受下一行 |
| `edit(path, {heading, append})` | 在指定章节的末尾追加，位于其子章节之后 |
| `append(path, text)` | 在 EOF 处追加精确文本 |
| `save(path)` | 一旦确认缓冲区保存则为 true；已关闭的现有文件无需保存 |

编辑返回 `{from, to}`，即包含端点的、从 1 开始的变化行范围。标题名称是
渲染后/纯文本的名称；缺失或重复的标题会失败且不做编辑。缺失的查找
字符串也会失败。行号和 Unicode 字符列从 1 开始。相对路径相对于获得
焦点的窗格的目录解析。

已打开的文档使用其共享缓冲区、撤销、脏状态和自动保存。已关闭的文件
使用同目录的原子写入，保留编码和权限。针对在此期间已变化的缓冲区准备
的编辑会安全地失败；请针对新文本重试。操作在 30 秒后超时。

```lua
local pane = cx.docs:open("/tmp/plan.md", {how = "beside"})
await(cx.docs:edit("/tmp/plan.md", {heading = "Next", append = "- Ship\n"}))
return await(cx.docs:outline("/tmp/plan.md"))
```

### 画布 cx

画布是原生区块种类 `tern.canvas`：持久、复制的内容由窗口 Lua 提供，无需
宿主端入口。包 id `tern` 是保留的。其界面角色是 `plugin.tern.canvas`。
它显示 UI 节点且没有图形：白板（画布区块，kind 为 `canvas`）属于
[`cx.whiteboard`](#whiteboard-cx)，对白板调用 `set` 会引发错误并说明这一点。

```lua
declare extern type CanvasCx with
	function open(self, spec: CanvasSpec): (number?, string?)
	function set(self, pane: number, change: CanvasChange): ()
	function get(self, pane: number): CanvasInfo?
	function list(self): { CanvasInfo }
end

type CanvasSpec = {
	title: string, about: string?, view: Node?, md: string?, dock: Node?,
	how: How?, focus: boolean?, target: number?, dir: Dir?, ratio: number?,
}
type CanvasChange = {
	title: string?, about: string?, view: Node?, md: string?, dock: Node?,
	set: { [string]: Node | false }?,
}
type CanvasInfo = {
	pane: number, owner: string, title: string, about: string,
	view: Node?, dock: Node?,
}
type CanvasAction = {
	pane: number, owner: string, act: string, node: string,
	value: string?, mods: { string }?,
	text: string?, title: string?, about: string?,
}
```

`open` 接受用 `tern.ui` 构建的 `view` 树，或 Markdown `md`，不能两者
兼有。它默认 `"beside"`，为插件和 Carly 聚焦新窗格；`target`、`dir` 和
`ratio` [以保存的尺寸打开它](#opening-at-a-saved-size)。不支持画布的
主机会返回 `nil, err`。视图的根会被绘制；`dock` 固定在底部。
视图根键 `__canvas` 保留给隐藏的元数据，会同步引发错误。其他键会被
保留，包括根键 `"0"`。`get` 读取此窗口的副本，对非画布或状态尚未到达
的画布返回 `nil`。`list` 省略 view/dock 树。

`set` 替换提供的字段。其 `set` 映射修补视图根下的路径：有键的子节点
使用其键，无键的子节点使用其从 0 开始的索引（`"jobs.build"` 或 `"0"`）。
`false` 会移除一个节点。新键会追加到已有父节点之下；未知的父节点会
引发错误。插件的更新以自己的 id 命名；Carly 可以更新任何画布。创建者的
插件 id 或 `"carly"` 会保持存储。任何调用者都可以读取画布。

限制为每次编码变化 256 KiB、2000 个节点、深度 32、标题 80 个字符、
`about` 2000 个字符。无效的树和路径会在发送前引发错误，表中未声明的
字段（包括 `owner`）以及没有字段的 `set` 同样如此。输入/编辑器节点会被
拒绝（画布不接受按键），图像也会被拒绝（没有二进制传输）。状态在守护
进程重启后仍然保留；重新加载插件不会重置其画布。

只有 `action` 事件会在点击的窗口中到达所有者。在插件中注册
`tern.on("canvas_action", function(ev, cx) ... end)`。第一个真值返回值
消费该点击；没有处理函数或所有返回值都为假时，会弹出提示条
`Nothing handles “<act>” here`。切换和选择是本地行为。
`cx.session:event(pane, {ev = "action", id = node, act = name})` 在调用
处理函数返回后，在没有指针的情况下投递相同的动作，例如来自测试命令。

Carly 在她的对话 VM 中注册 `tern.carly.on_canvas(fn)`，负载相同，并带有
一个具备普通能力的新上下文和 50 ms 预算。在处理函数内部使用异步
`:next` 续延，而不是仅限根部的 `await`。处理函数在对话重置时消失。
未处理的点击会变成一个显示出来的 agent 回合，引用该动作、节点文本、
标题和持久化的 `about`，作为描述按钮用途的 JSON 数据。她的回复使用
正常的 chip/卡片行为，卡片关闭时有一个提示条。iOS 没有 Carly 回退；
Web 没有窗口 Lua。

```lua
tern.on("canvas_action", function(ev, cx)
	if ev.act ~= "refresh" then return false end
	cx.canvas:set(ev.pane, { md = "Refreshed" })
	return true
end)
```

[SDK](../index.md#the-sdk) 中完整的仅窗口 Canvas Dashboard 包有一个
调色板命令，可在重新加载后找到已有的自有画布，还有一个带键的状态更新
处理函数。用以下命令安装：

```sh
tern plugin install github.com/stencil-hq/tern-sdk/plugins/examples/canvas
```

对于无头检查，`carly last` 显示最后的工具结果或排队的画布 Action 提示；
`carly last "<contains>"` 还会断言答案包含给定文本。同一文本位于
`state.carly.last_tool.text`。

#### 以保存的尺寸打开

`target`、`dir` 和 `ratio`（在 `CanvasSpec` 上，或在 `cx:new_block` 的
`opts` 中）在同一次调用中放置新区块并调整其大小，因此它的第一帧就已经
具有最终宽度：不会先出现默认一半大小的帧然后再调整。

- `target` 是要拆分的窗格（默认：获得焦点的窗格），`dir` 是区块占据它
  的哪一侧：`right`（默认）、`down`、`left` 或 `up`。任一都会使放置成为
  对该窗格的拆分，因此它们与 `how` 的 `default`、`beside` 或 `split`
  搭配；与 `tab` 或 `below` 搭配时会引发错误，正如指定不在任何标签页中
  的 `target` 一样。
- `ratio` 是新区块在其打开的拆分中所占的份额，介于 0 和 1 之间
  （不含端点），保持在最小窗格尺寸之上，就像拖动分隔条那样。没有
  `target` 或 `dir` 时，它调整 `how` 所做拆分的大小；当区块在自己的
  标签页中打开时会被忽略。

要按用户留下的宽度重新打开侧边栏，请在关闭之前从
`cx.session:layout(tab)` 读取其份额：`TabTree` 拆分中的 `ratio` 是其
第一个子节点的份额，因此左侧边栏的份额是其拆分的 `ratio`，右侧的则是
`1 - ratio`。旁边的窗格仍会以通常的拆分动画让位，`reduce_motion` 会
关闭该动画。

```lua
local pane, err = cx.canvas:open({
	title = "Outline", md = outline, focus = false,
	target = terminal, dir = "left", ratio = saved_share or 0.25,
})
```

### 白板 cx

白板是画布区块（kind `canvas`）：在一个无尽页面上有形状、箭头、文本和
墨迹，用户也在其上绘制。`cx.whiteboard` 像 Carly 的 `canvas_read` 和
`canvas_edit` 工具那样读取和编辑它们，以页面单位（100% 时一个视图
像素）计，形状以其 16 位十六进制 id 命名。仅限桌面。

```lua
declare extern type WhiteboardCx with
	function open(self, opts: { how: How?, focus: boolean? }?): Awaitable<number>
	function read(self, pane: (number | string)?, query: WhiteboardQuery?): WhiteboardState
	function edit(self, pane: (number | string)?, edits: { WhiteboardEdit }): WhiteboardResult
end
```

`open` 放置一个空白白板（`how` 默认为 `"beside"`），并一旦可读可编辑
就解析为其窗格；如果区块始终没有显示，它会在 10 秒后失败。`pane` 为
nil 时指获得焦点的白板，否则指唯一打开的那个；指定一个 `cx.canvas`
面板或其他区块种类会引发错误。

`read` 从后到前列出形状，每个组在其内部内容之前，包含 `id`、`type`、
其边框的页面框（`x`、`y`、`w`、`h`）、文本和样式（省略默认值），外加
`view`：用户当前看到的页面区域及其 `zoom`。使用 `ids`（连同其中的内容）、
`area`（`{x, y, w, h}`）和 `max_shapes`（默认 200，至多 2000）筛选。

`edit` 按顺序应用其编辑，作为一个用户可撤销的撤销步骤。每个编辑都有一个
`op`，且仅包含该 op 接受的字段：任何其他字段都会引发错误（并指明该编辑），
且不会有任何内容生效。`add` 以画布当前样式创建一个 `type`（`rect`、
`ellipse`、`diamond`、`triangle`、`hexagon`、`parallelogram`、`star`、
`cylinder`、`pill`、`bracket`、`brace`、`text`、`arrow`、`line`、`polygon`、
`curve`、`ink`、`highlight`、`image`），一个 `ref` 为它命名，供同一次
调用中后续编辑使用。`bracket`（`[`）或 `brace`（`{`）向右开口，不接受
文本也不接受箭头；`rotate` 和 `flip` 可以转动它。其他 op 包括 `move`、
`resize`、`rotate`、`text`、`style`、`delete`、`lock`、`unlock`、`group`、
`ungroup`、`duplicate`、`order`、`align`、`distribute`、`layout`、`flip`、
`look`、`paper` 和 `show`；Carly 的 VM 中 `help('WhiteboardEdit')` 会列出
它们的字段。

`layout` 无需算术即可放置形状：`ids`（各自单独）或 `groups`（id 列表，
每个作为一个整体移动），相隔 `gap`（默认 40），从左上角 `x`、`y` 开始
（默认：它们起始的位置）。`axis` 使一行或一列沿该轴在 `edge` 处对齐
（默认中间）；`cols` 逐行填充网格，每个形状在其单元格中居中。带 `gap`
的 `distribute` 沿轴向保持第一个形状，并将其他形状恰好相隔 `gap` 放置。
答案包含 refs、被触及的形状、被移除的形状以及 `notes`，后者标记两个
形状相接触的箭头（它们绘制得偏短或根本不绘制）。

```lua
local pane = await(cx.whiteboard:open())
local edits = {}
local function box(name)
	table.insert(edits, {op = 'add', type = 'rect', x = 0, y = 0, w = 160, h = 60, text = name, ref = name})
end
local services = {'Auth', 'Orders', 'Search'}
box('CDN')
for _, name in services do box(name) end
-- The services in a row, then the CDN centered 100 above it.
table.insert(edits, {op = 'layout', ids = services, axis = 'horizontal', gap = 60})
table.insert(edits, {op = 'layout', groups = {{'CDN'}, services}, axis = 'vertical', gap = 100})
for _, name in services do
	table.insert(edits, {op = 'add', type = 'arrow', from_shape = 'CDN', to_shape = name})
end
cx.whiteboard:edit(pane, edits)
return cx.whiteboard:read(pane).view
```

### 会话 cx

```lua
declare extern type SessionCx with
	function sessions(self): { SessionInfo }
	function layout(self, tab: number): TabLayout?
	function find_tab(self, spec: string, session: number?): number?
	function find_session(self, spec: string): number?
	function tab_of(self, pane: number): number?
	function pane(self, pane: number | string): PaneInfo?
	function read(self, pane: number | string, opts: ReadOpts?): (BlockRead | string)?
	function selection(self, pane: (number | string)?, opts: { max_chars: number? }?): BlockSelection?
	function surface(self, pane: number | string, opts: SurfaceOpts?): (SurfaceTree | string)?
	function view(self, pane: number | string, opts: SurfaceOpts?): (ViewNode | string)?
	function event(self, pane: number | string, ev: { [string]: any }): ()
	function panes(self): { PaneInfo }
	function tabs(self): { TabInfo }
	function focused(self): number?
	function resolve(self, spec: string): number?
	function block_types(self): { BlockTypeInfo }
end
```

| 方法 | 返回 |
| --- | --- |
| `panes()` | 窗口的每个窗格，无论在标签页中还是已停靠，形式为 [`PaneInfo`](#ternchromestatus)（此处 `cwd` 始终是字符串） |
| `tabs()` | 窗口的每个标签页，在每个会话中，形式为 [`TabInfo`](#ternchrometab_title) |
| `focused()` | 获得焦点的窗格的 id，或 `nil` |
| `resolve(spec)` | `spec` 指定的窗格，或 `nil`：`"@focused"`、窗格 id、精确标题、任意大小写的标题，然后程序名，包括已停靠的窗格；在多个匹配中，优先活动标签页中的，其次任意标签页中的，最后是已停靠的 |
| `block_types()` | 此窗口在其当前主机上可以打开的区块类型，形式为 `{kind, title, icon, palette}`：原生画布，然后是那里每个 Ready 插件的每个区块（`kind` 为 `"<plugin>.<block>"`；`palette` 表示调色板是否提供它） |

```lua
local pane = cx.session:resolve("nvim")
if pane then
	cx.layout:focus(pane)
end
```

#### 会话与拆分树

`sessions()` 为每个会话返回 `{id, name, current, locked, tabs}`。
`find_session` 先匹配 id，再匹配精确名称，然后忽略大小写匹配名称。
`find_tab` 在给定会话内（默认当前会话）匹配从 1 开始的位置或标题词；
`tab_of` 包含浮动区块。未知匹配返回 `nil`。`TabInfo` 额外包含
`session`、`color`、从 1 开始的 `position` 和获得焦点的 `pane`；这四项
都参与界面外壳缓存失效。

`layout(tab)` 返回 `{tab, root, floats, zoomed, focus}` 或 `nil`。
`TabTree` 叶子是 `{pane}`；拆分是
`{split = "right"|"down", ratio, [1] = left_or_top, [2] = right_or_bottom}`。
每个浮窗是 `{pane, over, corner = "tl"|"tr"|"bl"|"br"}`。这些是拆分树，
不是 `surface` 返回的 TSP 树。

#### 窗格读取与树

`pane` 和 `panes` 包含仅窗口的 kind/tab/focused/floating/parked/busy/at_prompt、
当前的 `running = {line, ms}`、`last = {line, status, took_ms}`、exited/error/alert、
浏览器 URL、原生路径和插件区块种类。宿主端 `tern.pane.list` 保持不变。
检查仅对 `kind = "terminal" | "agent"` 提供 `program`、`busy`、`at_prompt`、
`running`、`last` 和 `exited`；对其他每种 kind 都缺失，包括原生区块和
插件区块。`tern.chrome.status` 保持其现有的 `StatusPaneInfo` 负载，包括
所有 kind 的支持 `program` 和 `busy`。

`read` 使用每个区块的实际模型返回 `{kind, info, ...}`：终端行
（包括 TSP 界面）、插件文本、浏览器 URL/标题/加载状态/历史、文件文本
和未保存编辑、git 状态/提交、SQLite 模式/行/SQL、笔记本单元格/输出、
看板泳道/卡片、进程、profile 函数或屏幕事实。它绝不会运行浏览器
JavaScript 或夺取焦点。未加载的状态会如实报告。

`ReadOpts` 接受 `as = "table" | "text"`（默认 table）、`lines`（60，
最大 2000）、`rows`（25，最大 500）、`max_chars`（8000，最大 64000）、
终端 `scrollback`（true），以及文件的 `from`（从 1 开始，默认跟随视图）。

| `kind` | 除 `kind` 和 `info` 之外的表字段 |
| --- | --- |
| `terminal`、`agent` | `lines`、`more`、`surface` |
| `plugin` | `title`、`text`（主区域、停靠区和层） |
| `browser` | `url`、`title`、`loading`、`progress`、`error`、`back`、`forward`、`driven` |
| `file` | `path`、`host`、`file_kind`、`mode`、`dirty`、`load`、`first`、`total`、`lines`、`caret`、`selection`；媒体/十六进制：`size`、`image`、`hex` |
| `git` | `root`、`ready`、`provisional`、`head`、`upstream`、`operation`、`staged`、`unstaged`、`conflicts`、`selection`、`open`、`commits`、`stashes`、`running` |
| `database` | `path`、`memory`、`phase`、`read_only`、`dirty`、`area`、`schema`、`browse`、`execute`；缓存查询行保留 SQL NULL 并标记未加载的行 |
| `notebook` | `path`、`phase`、`kernel`、`dirty`、`active`、`cells`，包含源、输出、标签、索引、kind、执行计数和状态 |
| `board` | `path`、`phase`、`view`、`filter`、`hide_done`、`lanes`，包含标题、完成/折叠状态以及卡片中的文本、完成、标签、截止、子任务和光标 |
| `canvas` | `canvas`、`phase`、`shapes`、`selected`、`tool`、`look`、`paper`；失败时的 `error` |
| `procs` | `sampled`、`totals`、`sort`、`descending`、`tree`、`filter`、`rows`、`selected` |
| `profile` | `process`、`pid`、`take`（当宿主会话的守护进程在采样时，录制具有 `hosted = true`）、`show`、`samples`、`functions`，含 name/self/total、`focus`、`thread`、`query` |
| `screen` | `host`、`display`、`phase`、`failure`、`control`、`frame = {w, h}`；像素不是文本 |

行式列表在上限截断时带有 `more`（或 `<list>_more`）；在支持的地方，
`first`/`total` 描述选中的窗口。`as = "text"` 在省略标记中写明限制。
此构建上不可用的按 kind 字段会缺失。SQL NULL 单元格和未缓存的整行槽位
是 `tern.json.null`；已加载的行始终是表，即使其所有单元格都是 NULL。
空数组保持数组标记。

`selection(pane?, {max_chars?})` 返回用户在区块中选中的文本，形式为
`{pane, kind, text, chars_clipped?}`，或者当那里没有任何选择时返回
`nil`。该文本就是复制所取的内容：终端的选中单元格，否则当窗口的选择
起始于区块内部时（TSP 界面，例如 omp 的转录、Carly、区块 UI），则为
窗口的选择，保留 Markdown 列表标记和段落分隔。`kind` 是区块的 `read`
kind。没有 `pane` 时，它读取获得焦点的窗格，然后是第一个持有选择的
其他窗格。`max_chars` 默认 8000（最大 64000）；`chars_clipped = true`
标记被截断。文件区块将其选择报告为 `read` 范围。它绝不会聚焦或滚动
任何内容。

```lua
local sel = cx.session:selection()
if sel then
	return ("%s %d:\n> %s"):format(sel.kind, sel.pane, (sel.text:gsub("\n", "\n> ")))
end
```

`surface` 返回 `{surface = {id, title?, role?, mode}, main?, dock?, layer?, more?}`。
它选择活动的界面，否则选择最新的保留内联界面。整个被省略的区域会计入
顶层 `more` 计数。节点使用 TSP 线格式 `{id, k, p?, c?, more?}`；`more`
统计被省略的后代。`SurfaceOpts` 接受 `as`、`root`（节点 id）、`nodes`
（500，最大 5000）、`depth`（默认全部，最大 64）和 `max_chars`。`view`
接受相同的上限并返回 Tern 的无障碍子树
`{role, name?, value?, states?, children?, more?}`，不含 id 或边界；
隐藏或未装载的区块返回 `nil`。`event` 为插件和 Carly 向窗格的程序发送
TSP 事件。画布没有程序：在那里它只接受 `action` 事件（其他任何事件都会
引发错误），并在调用处理函数返回后将每个事件作为对节点 `id` 的点击
投递（[画布 cx](#canvas-cx)）。

```lua
return cx.session:read("@focused", {as = "text", rows = 10})
```

### 屏幕 cx

`cx.screen:displays()` 返回本地显示器的可等待列表，含 `id`、`name`、
`width`、`height`、`scale` 和 `primary`。用
`cx.screen:share(id, {how = "view"})` 共享其中一个；`"control"` 会转发
键盘/指针输入，nil 或 `"main"` 选择主显示器。返回的窗格 id 可用于
`status(pane)`（阶段、主机、显示器、控制、帧、失败）和 `stop(pane)`
（关闭共享）。两者也接受会话解析规范。

### 进程 cx

`cx.procs` 始终针对本地桌面机器，而不是获得焦点的远程主机。
`list(options?)`、`find(name_or_pid)` 和 `children(pid)` 返回基于与
Carly 的 `processes`/`inspect processes` 相同的后台采样器的可等待对象。
Carly 使用 `await(...)`；插件使用 `:next(function(result, err, cx) ... end)`。

`list` 返回 `{local, sample, total, more, processes}`。选项有 `sort`
（`name`、`pid`、`user`、`cpu`、`memory`、`gpu`、`threads`、`disk`）、
`descending`、`name`、`user`、`cwd`、`limit`（默认 100，1–5000）和
`tree`（默认 false）。文本筛选以 AND 组合，匹配不区分大小写的子串。
名称、PID 和用户默认升序；用量列降序。树输出是前序列表，带有 `depth`
和 `context`（为提供上下文而保留的不匹配祖先）。详情包括命令、可执行
文件、父进程、cwd、用户、状态和用量；cwd 和其他未知的操作系统详情为
nil。`find` 返回最繁忙的匹配名称或精确 PID，不存在则返回 nil。
`children` 返回直接子进程，至多 5000 个。端口和端口筛选被省略：采样器
不收集套接字，而将套接字映射到所有者需要一次单独的机器级操作系统扫描。

`signal(pid, signal)` 接受 `terminate`、`kill`、`interrupt`、`hangup`、
`stop` 和 `continue`；成功返回 `{pid, signal, signaled=true}`。它直接向
一个正的本地 PID 发信号；错误会引发共享的机器可读
`{kind, message, pid, signal}` 信封。

`open()` 返回当前窗格旁一个获得焦点的进程区块的窗格 id（为空时则为新
标签页）。`profile(pid, {seconds=20})` 打开一个 profile 区块，并在采样
和符号化完成后返回
`{pane, pid, process, samples, functions, ...}` 的可等待对象。时长是
1–3600 秒。前 25 个函数包含 `name`、`self` 和 `total` 样本计数；
操作系统分析器失败会拒绝该可等待对象。关闭 profile 区块也会拒绝它。

```lua
local rows = await(cx.procs:list({name = "rust", sort = "memory", tree = true}))
local p = await(cx.procs:find("rustc"))
if p then
	local report = await(cx.procs:profile(p.pid, {seconds = 2}))
	print(report.pane, report.functions)
end
```

## 动作 cx

`cx.actions:list(query?)` 返回内置和插件调色板动作，含 `id`、`label`、
`group`、`keys`（有效的拼写按键组合）、`available` 以及可选的 `plugin`
id。不可用的命令仍然可被发现。查询词匹配 id、标签和分组。
`describe(id)` 返回一个精确的 id，或报错。`keys()` 将有效按键组合映射到
动作 id 数组，保留焦点解析优先级。

`cx.actions:run(id_or_exact_label)` 返回与 Carly 的 `actions` 工具相同的
成功消息；未知和有歧义的标签会报错。`cx:action(name)` 是同一分派路径的
快捷方式。关闭是非交互式的，就像 Carly 的工具一样。

### 笔记本 cx

`cx.notebook` 使用与笔记本区块相同的已加载单元格、撤销历史和 Python
内核。笔记本 id 即窗格 id。单元格 id 是来自 `cells` 的稳定数字键，
而不是行索引；重新加载笔记本会替换这些键。

| 方法 | 结果 |
| --- | --- |
| `open(path)` | 在获得焦点的窗格旁打开并返回其笔记本窗格 id |
| `cells(nb)` | 按文档顺序的所有单元格，包括完整源和输出 |
| `run(nb, {cell = id})` 或 `run(nb, {all = true})` | `Awaitable<{NotebookCell}>`，按运行顺序的输出快照 |
| `add(nb, {kind, source, after?})` | 新单元格 id；可撤销；默认追加，`after = 0` 时前插 |
| `edit(nb, cell, source)` | 可撤销的源替换，保留输出 |
| `kernel_status(nb)` | `NotebookKernel`、当前解释器以及执行/输入/失败详情 |
| `kernel_restart(nb)` | `Awaitable<NotebookKernel>`，在未确认的重启后新内核处于空闲 |

单元格 kind 为 `"code"`、`"markdown"` 和 `"raw"`。每个 `NotebookCell`
包含 `id`、`nbformat_id`、`kind`、`source`、`count`、`state`（`idle`、
`queued`、`running`）以及 `outputs`。输出保留流文本、以 MIME 为键的
`data` 和 `metadata`、执行结果 `count`、显示 id 以及完整的错误回溯。
Python 异常是普通的错误输出，而不是等待失败。可空的返回值使用
`tern.json.null`。

内核状态包括 `status`（`not_started`、`starting`、`idle`、`busy`、
`dead`）、`label`、`python`、`version`、`implementation`、`env`、`pid`、
`waiting`、`running`、`input = {prompt, password}` 以及 `dead`
（失败消息）。执行和解释器启动在 UI 线程之外运行。等待没有执行超时；
交互式输入使用笔记本 UI。已排队或正在运行的目标单元格无法通过此 API
运行或替换。内核丢失、笔记本关闭或等待中的单元格被替换/移除会使等待
失败；重置 Lua VM 会取消等待，而不停止用户的内核。

```lua
local nb = cx.notebook:open("/tmp/analysis.ipynb")
local id = cx.notebook:add(nb, {kind = "code", source = "print(6 * 7)"})
cx.notebook:run(nb, {cell = id}):next(function(cells, err, cx)
	if err then error(err) end
	cx:toast("success", cells[1].outputs[1].text)
end)
```

Carly 使用 `await(cx.notebook:run(nb, {all = true}))` 而不是 `:next`。
对正在加载或已失败的笔记本的操作会引发真实的加载/文件错误。

### Agent cx

`cx.agents:list()` 返回跨每个会话的 agent：agent 区块，以及在提示符处
键入运行的 omp shell（其 `command` 为 `tern.json.null`），两者的 `kind`
都是 `"agent"`：`{pane, command, model, cwd, state, last_message}`。未知
元数据为 `tern.json.null`。目标接受窗格 id 或解析规范，例如
`"@focused"` 和 agent 标题。

- `start({prompt, cwd, command?, how?}) -> pane`：像"新建 agent 区块"
  那样打开；省略的 command 和放置方式使用设置。`how` 为 `"split"`、
  `"tab"` 或 `"replace_if_alone"`。窗口在输入就绪后提交提示，即使启动它
  的 VM 已重置。
- `ask(agent, text)`：粘贴一个提示并按 Enter；要求输入就绪。
- 桌面 `wait(agent, {timeout?}) -> Awaitable<string?>`：等待直到空闲，
  返回最后的助手文本。超时为毫秒（默认 30000）。agent 消失/退出以及
  超时都会拒绝。已排队/已提交的输入不会过早地算作空闲。
- `transcript(agent, {last?})`：来自 omp TSP 聊天的按时间顺序的
  `{role, text, tools}`。角色为 `"user"`/`"assistant"`；思考/界面外壳
  内容被排除，工具调用元数据/输出被保留。默认 last=50，最大 1000；
  零表示空。非 omp agent 没有结构化转录。
- `interrupt(agent)`：Ctrl-C，保留该区块。
- `stop(agent)`：关闭区块并结束其程序，无需确认。

工作/空闲来自进度 OSC 9;4；暂停的进度或询问浮层为 `waiting_input`。
插件使用 `:next(function(message, err, cx) ... end)` 进行等待；
Carly 使用 `await(...)`：

```lua
local pane = cx.agents:start({prompt = "Explain the failing tests", cwd = "/work/app"})
local answer = await(cx.agents:wait(pane, {timeout = 120000}))
return {answer = answer, messages = cx.agents:transcript(pane, {last = 4})}
```

### Git cx

`cx.git` 通过与 git 区块相同的已配置引擎操作本地仓库。目标是
`repo` 返回的描述符、路径、本地窗格 id，或 `cx.session:resolve` 风格的
规范如 `"@focused"`。所有方法都返回可等待对象：Carly 使用 `await(...)`；
插件使用 `:next(function(result, err, cx) ... end)`。失败会以 git 的
错误拒绝；重置 VM 会丢弃迟到的答案。

| 方法 | 结果 / 含义 |
| --- | --- |
| `repo(target)` | 根、分支、HEAD、上游、领先/落后以及进行中的操作 |
| `status(repo)` | 已暂存、未暂存和冲突文件列表，含重命名来源和行数 |
| `log(repo, {limit?, path?})` | 跨引用的 Git 图历史；默认 50，最大 100000；path 跟随 HEAD 的文件重命名 |
| `diff(repo, {path?, staged?, rev?})` | 统一文本；默认未暂存、已暂存索引，或单个修订的提交补丁 |
| `stage(repo, paths)` / `unstage(repo, paths)` | 仅更改索引；字面的仓库相对路径，空列表不做任何更改 |
| `commit(repo, message, {amend?})` | 用完整消息提交索引，可选修改 HEAD |
| `branches(repo)` | 本地和远程分支目标、跟踪和当前状态 |
| `checkout(repo, name, {detached?})` | 切换分支、创建本地跟踪分支，或在某个修订处分离 |
| `create_branch(repo, name, {at?})` | 在 HEAD 或指定修订处创建并检出分支 |
| `stash_push(repo, {message?})` | 暂存已跟踪和未跟踪的更改 |
| `stash_pop(repo, {index?})` | 应用并丢弃一个 stash，最新的在前，索引从 0 开始（默认 0） |
| `open(repo, {how?})` | Git 窗格 id；原生放置词汇，默认复用标签页中的一个区块 |

`diff` 不能同时组合 `staged = true` 和 `rev`。变更共享 git 区块的串行
工作线程、撤销日志以及对根上每个已打开区块的刷新。

```lua
local repo = await(cx.git:repo("@focused"))
local changes = await(cx.git:status(repo))
await(cx.git:stage(repo, {"src/main.rs"}))
local patch = await(cx.git:diff(repo, {staged = true}))
local pane = await(cx.git:open(repo, {how = "tab"}))
```

### 设置 cx

`settings.json` 可以保存的每一项偏好都可通过 `cx.settings` 获得，包括
默认值（文件只保留已更改的项）。根字段名是规范的；`terminal.font_size`
是 `font_size` 的别名。点分路径命名嵌套字段（`carly.model`、
`sqlite.drop.quoted`）；`get` 也可以读取整个子树。

| 方法 | 结果 |
| --- | --- |
| `get(key)` | 当前值或子树 |
| `set(key, value)` | 经过正常钳制并保存后的有效值 |
| `set_many(table)` | 原子地应用点分键或嵌套补丁；返回所有叶子值 |
| `list(prefix?)` | 映射到当前值的点分叶子键 |
| `describe(key)` | 从设置派生的 `{type, enum, range, default, nullable, doc}` |
| `themes()` | 已安装的主题名称 |
| `keybinds()` | 用户的快捷键绑定覆盖，而非有效键映射 |
| `bind(chord, action_or_actions)` | 绑定一个动作或按优先级排序的动作数组 |
| `unbind(chord)` | 写入一个空覆盖，将按键留给程序 |

未知键、无效的类型/枚举和重叠的路径会失败且不更改偏好。嵌套对象补丁
会合并；`keybinds` 替换整个覆盖映射。在存储类型范围内的数值会经过现有
的设置钳制。Null/nil 会清除可选偏好；`get` 对它们返回 nil。`list` 将
未设置的键保留为 `tern.json.null`。无头会话保持临时性。要从替换的
`keybinds` 映射中移除某个按键组合以恢复其默认绑定；
`cx.actions:keys()` 显示有效绑定。

```lua
cx.settings:set_many({["carly.model"] = "@smol", notebook = {start_on_open = true}})
cx.settings:bind("cmd+shift+h", "new_tab")
local font = cx.settings:describe("terminal.font_size")
```

## 会话与主机 cx

`cx.sessions:list()` 返回每个命名会话（`id`、`name`、`host`、`current`、
`locked`、`note`、标签页数）。`:current()` 返回当前显示的那个。
`:create({name?, cwd?})` 在当前主机上创建并显示一个会话，在 `cwd` 中
启动其第一个标签页。`:switch(spec?)`、`:rename(spec, name)`、
`:close(spec?)`、`:lock(spec?)` 和 `:unlock(spec?)` 接受精确名称或 id；
nil 和 `"@current"` 选择当前显示的会话。空名称会报错。关闭会结束程序，
不经交互式确认或锁定保护；关闭最后一个会话会使其保持打开且为空。

`cx.hosts:list()` 和 `:current()` 返回机器，含身份链、连接状态和详情、
测得的 `rtt_ms`（不可用时为 null）以及会话/窗格 id。id 原样传给会话和
布局命名空间。主机规范接受槽位、不区分大小写的名称、地址、`"local"`
或 `"@current"`。

桌面 `:add(address)` 返回 `Awaitable<ManagedHost>`；Carly 使用 `await`，
插件使用 `:next(function(host, err, cx) ... end)`。它在连接时解析，若
连接失败或主机断开则失败。首次接触仍使用 Tern 的普通密钥验证：检查
`detail.fingerprint`，独立验证它，然后调用
`:trust(host, fingerprint)` 或使用主机对话框。指纹不匹配会报错，而不是
接受密钥。

`:switch(host)` 显示已连接主机的最后一个会话。`:terminal(host,
{cwd?, command?})` 在那里打开并聚焦一个 shell 标签页，返回其窗格 id。
`:disconnect(host)` 断开并遗忘一台远程机器；其程序仍在那里继续运行。
本地主机无法断开。

```lua
local session = cx.sessions:create({name = "Build", cwd = "/tmp"})
local pane = cx.hosts:terminal("local", {cwd = "/tmp", command = "printf hello"})
cx.sessions:switch(session.id)
```

### 看板 cx

桌面 `cx.board` 在卡片/泳道级别编辑 Markdown 任务看板。
`open(path, {how = "beside"})` 返回一个看板窗格；所有其他方法返回可等待
对象（Carly：`await(...)`；插件：`:next(function(result, err, cx) ... end)`）。
看板参数接受本地路径或看板窗格 id；相对路径使用获得焦点的本地窗格的
cwd。`how` 也接受 `default`、`below`、`tab`、`pip` 和 `preview`。

| 方法 | 行为 |
| --- | --- |
| `boards()` | 本地窗格 cwd 和检出根中已打开的看板以及任务/看板 Markdown 文件 |
| `read(board, {rows?, from?, max_chars?})` | 通用区块读取器的泳道/卡片；默认 25 行，最大 500；`from` 是第一个从 1 开始的泳道；`more` 报告被省略的数据 |
| `add(board, {lane, text, tags?, due?, subtasks?})` | 添加一张卡片；返回其不透明 id；子任务是字符串或 `{text, done?}` |
| `move(card, lane, {position?})` | 按卡片 id 移动到泳道标题/id；从 1 开始的位置，不含该卡片，默认追加 |
| `check(card, done)` | 使用看板引擎的完成泳道移动来勾选/重新打开 |
| `edit(card, {text?, tags?, due?})` | 仅替换提供的字段；`tags={}`/`due=false` 清除这些字段；保留笔记/子任务 |
| `remove(card)` | 移除卡片及其笔记和子任务 |
| `add_lane(board, {title, position?})` | 插入一个泳道，默认追加；返回其不透明 id |
| `rename_lane(board, lane, title)` | 按精确标题或 id 重命名泳道 |
| `remove_lane(board, lane)` | 移除该泳道及其所有卡片 |

标签省略 `#`；日期使用 `YYYY-MM-DD`。卡片/泳道使用 `read`（或插入）给出
的 `id`，而不是行位置。它们的 id 在模型编辑和撤销期间保持稳定，但外部
文件重新加载和重新打开会使它们失效；之后请重新读取。重复的泳道标题
需要 id。移入"完成"会勾选卡片；移出会重新打开它。已打开的看板共享
活动模型、撤销、渲染和自动保存。已关闭文件的操作在磁盘未变时保留模型
身份，并使用相同的引擎加上在窗口线程之外的原子写入。自动保存失败会
拒绝，同时保留已打开看板的内存编辑和撤销。

```lua
local pane = cx.board:open("/repo/TODO.md")
local card = await(cx.board:add(pane, {lane = "Doing", text = "Write docs",
	tags = {"docs"}, subtasks = {"Draft", "Review"}}))
await(cx.board:check(card, true))
local board = await(cx.board:read(pane, {rows = 500}))
```

### 数据库 cx

桌面 `cx.db` 打开现有的本地 SQLite 数据库，不创建窗格。每个操作都在
引擎的有序工作线程上运行并返回可等待对象；插件使用
`:next(function(result, err, cx) ... end)`，Carly 使用 `await`。

| 方法 | 等待的结果 |
| --- | --- |
| `open(path, {read_only = true}?)` | 不透明的数字连接 id，由此 Lua VM 拥有 |
| `tables(db)` | 主数据库的用户表和视图名称，已排序 |
| `schema(db, table)` | 存储的 CREATE SQL；未知名称会失败 |
| `query(db, sql, {limit = 1000}?)` | `{columns = {string}, rows = {{DbCell}}}` |
| `exec(db, sql)` | 成功时返回 `tern.json.null` |

相对路径相对于获得焦点的窗格的 cwd 解析，没有窗格时相对于主目录。
连接一直存在，直到其 Lua VM 被丢弃。默认使用 SQLite 实际的只读打开
标志。只有 `open(path, {read_only = false})` 允许 `exec`；除非 SQL
显式开始事务，写入会自动提交。`query` 即使在可写句柄上也要求一条产生
行的只读语句。它不会重写 SQL。`limit` 限制返回的行数；零只返回列。

行保留位置：SQL NULL 是 `tern.json.null`；文本和有限的数值是普通的
字符串/数字。Blob 是 `{blob = {byte, ...}}`，超出 Luau 精确数值范围的
整数是 `{integer = decimal_string}`，非有限实数是 `{real = "inf" | "-inf"}`。
空数组保持为数组。SQLite 失败会使可等待对象失败；没有权限门来分隔插件
和 Carly。

```lua
cx.db:open("/tmp/catalog.sqlite"):next(function(db, err, cx)
	if err then error(err) end
	cx.db:query(db, "SELECT * FROM products", {limit = 20}):next(function(result, err, cx)
		if err then error(err) end
		cx:toast("success", tostring(#result.rows) .. " rows")
	end)
end)
```

### 浏览器 cx

`cx.browser:call(op) -> Awaitable<BrowserResult>` 运行 `tern browser` 的
操作词汇。插件使用 `:next(function(result, err, cx) ... end)`；Carly 使用
`await`。答案是 `{ok = answer}` 或 `{error = {kind, message}}`。
重置对话会丢弃未完成的 Carly 答案。浏览器区块可在 macOS、Linux 和
Windows 上被驱动。

`blocks` 列出窗口的每个浏览器区块，包括用户的，形式为
`{block, url, title, owner, shown, driven}`：`owner` 是画中画浮在谁上方
（停靠时为 `nil`），`shown` 表示它是否在屏幕上，`driven` 表示脚本是否
在驱动它。每个接受 `block` 的操作都接受其中任意一个。被驱动的页面在
视野之外时仍以其页面尺寸保持活动；`release` 将区块交还给用户（脚本
设置使其页面重置，区块保留）。

`open` 接受 `owner`（浮在其上方的区块）、可选的 `url`
（`about:blank`）、`corner = "tl" | "tr" | "bl" | "br"`（`"br"`）、
`width` 和 `height`（页面尺寸，以 CSS px 计，默认 1280 × 800）、
`profile`（网站数据存储名称，默认 `"agent"`，默认存储为
`tern.json.null`）以及 `show`（`true`），或 `how = "beside" | "below" | "over"`
以按 `owner` 停靠区块而不是使其浮动：在其右侧或下方的拆分，或 `over`
在其位置（所有者被停靠，其程序仍在运行），直到页面关闭。停靠的区块
获得焦点并按其自身尺寸布局其页面；`how` 与 `corner` 或 `show = false`
一起使用时回答 `invalid`。一旦页面接受调用，它回答 `{block, url}`。
`show = false` 时，区块打开为停靠状态，在会话的牌堆中，而不是浮动：
它从不出现在屏幕上或获得焦点，其页面以 `width` × `height` 运行，每个
操作都像对已显示的区块一样对它有效（`state` 报告该尺寸，`viewport`
更改它，`shown` 保持 `false`）。发出它的卡片会显示它。

`snapshot` 接受 `block`、可选的 `root`（ref 或 CSS 选择器）、`depth`、
`nodes`（400，最大 3000）、`mode = "outline" | "text"` 以及
`format = "tree" | "text"`。它返回 URL/标题、树或文本、被省略的节点和
iframe 元数据。交互式元素获得稳定的隔离世界 ref；密码值被遮蔽，隐藏
节点被省略。它绝不为 Tern 的受驱动页面/对话框策略布防，但求值原生
页面会安装平台的驱动委托。

`act` 接受 `block`、`ref`、`action = "click" | "fill" | "press" | "select" |
"check" | "uncheck" | "hover" | "scroll"`，可选的 `text`、`keys`（按键
组合字符串或数组）、`dx` 和 `dy`。它尽可能使用可信输入；过期的 ref 会
以 `not_found` 失败。Carly 可以以普通窗口插件能力使用每个浏览器操作。

`pick` 接受 `block` 并将其页面置为元素选择模式：指针下的元素被勾画，
点击会选中它（页面看不到该点击），Escape 取消。它回答
`{picked, url, title}`，`picked` 为
`{ref, selector, tag, role, name?, text?, value?, box = {x, y, width, height}}`
（`box` 以视口 CSS px 计，密码值被遮蔽），或 `{cancelled = true,
url, title}`。`ref` 是快照 ref，因此 `act` 可以接受它。页面上更新的
`pick` 会取消正在等待的那个；导航会以 `failed` 结束它。与 `snapshot`
一样，它绝不会使区块变为受驱动状态。无头快照会以
`failed: a headless session shows no pages` 失败；同步 `session:read`
仍然提供 URL/标题。

```lua
local page = await(cx.browser:call({op = "snapshot", block = pane}))
if page.error then error(page.error.message) end
return page.ok
```

### 布局 cx

```lua
declare extern type LayoutCx with
	function new_tab(self, launch: Launch?, reveal: Reveal?): number?
	function split(self, target: number, dir: Dir, launch: Launch?, reveal: Reveal?): number?
	function focus(self, pane: number): ()
	function close(self, pane: number): ()
	function move(self, pane: number, target: number, dir: Dir | "swap", reveal: Reveal?): boolean
	function resize(self, pane: number, dir: Dir, cells: number): boolean
	function tab(self, spec: TabSpec, reveal: Reveal?): (number?, string?)
	function move_to_tab(self, pane: number, tab: number, reveal: Reveal?): (boolean, string?)
	function move_to_new_tab(self, pane: number, session: number?, reveal: Reveal?): (number?, string?)
	function float(self, pane: number, over: number?, corner: Corner?, opts: FloatOpts?): (boolean, string?)
	function dock(self, pane: number, target: number?, dir: Dir?, reveal: Reveal?): (boolean, string?)
	function park(self, pane: number): (boolean, string?)
	function unpark(self, pane: number, reveal: Reveal?): (boolean, string?)
	function even(self, tab: number): ()
	function name_tab(self, tab: number, name: string?): ()
	function color_tab(self, tab: number, color: TabColor?): ()
	function order_tab(self, tab: number, position: number): ()
	function rename_session(self, session: number, name: string): (boolean, string?)
	function snapshot(self): LayoutSnapshot
	function restore(self, snap: LayoutSnapshot): (boolean, string?)
	function arrange(self, spec: Arrange): ({ TabArrangement }?, string?)
end

type Dir = "right" | "down" | "left" | "up"
type Corner = "tl" | "tr" | "bl" | "br"
type TabColor = "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink"
type Reveal = { focus: boolean? }
type FloatOpts = { focus: boolean?, size: { number }? }
```

| 方法 | 行为 | 返回 |
| --- | --- | --- |
| `new_tab(launch?)` | 在当前会话中打开一个运行 `launch` 的标签页，使其成为活动页 | 新窗格，或当 `launch.block` 指定了主机没有的类型时为 `nil` |
| `split(target, dir, launch?)` | 用 `dir` 侧的新窗格拆分窗格 `target`，位于 `target` 的主机、`target` 的目录（除非设置了 `launch.cwd`）；新窗格获得其标签页的焦点 | 新窗格，或当 `target` 不在任何标签页中或区块类型缺失时为 `nil` |
| `focus(pane)` | 聚焦该窗格（在此窗口中） | 无 |
| `close(pane)` | 为插件和 Carly 执行原始会话关闭 | 无 |
| `move(pane, target, dir, reveal?)` | 将窗格移动到 target 的边缘，或为 `"swap"` 时交换；默认对插件和 Carly 显示 | 移动了则为 `true`，被拒绝则为 `false` |
| `resize(pane, dir, cells)` | 将窗格最近的分隔条向 dir 移动约 cells；负值则向另一方向移动 | 分隔条移动了则为 `true`，没有则为 `false` |
| `tab(spec)` | 构建一个工作区标签页并命名它 | 标签页 id（其第一个窗格无法启动时为 `nil`），然后是任何窗格无法启动时的错误字符串（[工作区](#workspaces)） |

`split`、`move` 和 `resize` 会引发 ``unknown direction `<dir>` (right, down,
left or up)``。`move` 拒绝（返回 `false`）将窗格移动到另一台主机。

`Reveal` 是 `{focus = boolean}`。插件和 Carly 共享相同的默认值：
创建会像以前一样显示，`move` 聚焦被移动的区块，默认的 `split` 将其
目标标签页的焦点交给新区块，而不切换标签页。显式 true 会显示结果；
false 保持当前显示的焦点。

`move_to_tab` 将区块放在目标标签页获得焦点的叶节点旁；
`move_to_new_tab` 在该区块自己的或指定的会话中创建最后一个标签页。
跨主机移动会拒绝。`float` 默认由叶节点接管旧区域及其最近的角；已存在
的浮窗可以重新放置。`dock` 默认使用原始拆分（当仍有效时），否则在
所有者旁。

`float` 的选项是 `Reveal` 加上 `size = {w, h}`，即浮窗在其掠过时的
尺寸（聚焦它仍会使其增长，如同任何浮窗）。每个不超过 1 的值是其浮动
所在的帧的该份额（`{0.4, 0.3}`）；大于 1 时约为该数量的终端单元格
（`{80, 24}`：列宽，浮窗头栏下的行高）。两者可以混用。尺寸以调用时
窗口的实际状态计算，像用户拖动的尺寸一样保留，并受布局钳制：至少
240 × 150 px，至多帧的一定份额。浮窗仍然吸附到某个角；没有自由位置。
不是两个正数的尺寸会引发 ``size must be {w, h}: …``。当浮窗落位但其
尺寸尚无法计算时（窗口尚未布局，或没有终端测量出其单元格），`float`
返回 `true` 以及尺寸未应用的原因。对浮窗调用
`float(pane, nil, nil, {size = …})` 会就地调整其大小。
[`float_moved`](events.md#float_moved) 事件说明用户将他们拖动的浮窗
放在哪里。

`park` 将区块从其标签页取出，放入其会话的停靠窗格牌堆，如同
**停靠窗格**（⌃⇧↓）所做的那样，其程序仍在运行：其拆分折叠，或者当它
是该标签页唯一的区块时该标签页关闭。对未知或已停靠的区块返回
`false, why`。`unpark` 将已停靠的区块发到当前标签页中其获得焦点的区块
旁，如同 **已停靠的窗格** 所做的那样，并对未停靠的区块返回 `false, why`。
要将已停靠的区块放到别处，`move`、`move_to_tab`、`move_to_new_tab`、
带 `over` 的 `float`、`arrange` 和 `focus` 都可以直接从牌堆中取用它。
已停靠的区块具有 `parked = true` 且没有 `tab`。

`even` 按标签页 id 均衡拆分。`name_tab` 对 nil/空白清除显式标题；
`color_tab` 对 nil 清除；`order_tab` 使用从 1 开始的会话位置。
`rename_session` 拒绝空名称或未知会话。
`snapshot` 捕获树、浮窗、名称、颜色、顺序和已停靠的窗格，而不是程序。
如果区块在此期间打开/关闭或某个已保存的会话消失，`restore` 返回
`false, why`；否则在不夺取当前显示焦点的情况下恢复。

Carly 在一个回合中的第一次变更会捕获一个快照。排列发生变化时，会在
回合边界提供一个带 **撤销** 的 **Carly 重新排列了你的工作区** 提示条。
如果其区块不再匹配，撤销会安全地拒绝。恢复的标签页标题和选中的填充
会立即出现，没有新标签页的进入动画。

#### 单次调用分组

`arrange` 原子地重新分组一个会话：

```lua
local tabs, err = cx.layout:arrange({
	tabs = {
		{name = "Build", color = "teal", blocks = {"cargo"}, split = "rows"},
		{tab = "2", name = "Logs", blocks = {}}, -- rename-only
	},
	rest = "keep",
})
```

`session` 可以是 id 或名称（默认当前）。`tab` 可以是 id 或 `find_tab`
规范；`blocks` 接受 id 或 `resolve` 规范，例如 `"@focused"`。缺失的
标签页复用持有该组大部分区块的标签页（并列时取第一个），否则创建
一个。空 `blocks` 不会把任何内容移入该标签页，从而允许仅重命名的
调用。各组按提供的顺序排在标签页列表最前；未触及的标签页保持其相对
顺序。省略 `split` 会保留目标树，追加传入的区块；`columns`、`rows` 或
均衡的 `grid` 会重建它。未提到的区块留在原处（`rest = "keep"`），或
集中到一个末尾的 **其他** 标签页（`"last"`）；组中命名的已停靠区块会
离开其牌堆进入该组的标签页。空标签页关闭但不结束程序。
校验会在更改任何内容之前拒绝未知、重复或跨主机的区块。结果包含每个
结果会话标签页的 `{id, position, name, blocks}`。焦点保持在同一个区块
上并跟随其标签页。

直接的 Carly `arrange` 工具接受等效的 JSON，并以与每个请求的上下文相同
的有上限窗口大纲作答，包括拆分树。Carly 使用该大纲进行定位，并使用
共享的 Lua API 进行聚焦、切换标签页、打开文件/URL 和创建终端。

### `Launch`

```lua
type Launch = {
	cwd: string?,
	command: string?,
	block: string?,
	args: { string }?,
}
```

| 字段 | 含义 |
| --- | --- |
| `cwd` | 工作目录（默认：新标签页或拆分启动的位置） |
| `command` | 窗格的登录 shell 代替交互式 shell 运行的命令行 |
| `block` | 一个插件区块种类 `"<plugin>.<id>"`；窗格改为运行该区块（且 `command` 不被使用） |
| `args` | 该区块的启动参数 |

没有 `launch`（或为空）会运行一个 shell。

Carly 的 `new_tab`、`split` 和工作区 `tab` 启动使用锚点区块的机器和
目录，忽略新标签页的"主目录"偏好；`split` 锚定到其目标。`~` 和 `~/…`
在该机器上展开。由 OSC 7 报告的 SSH 跳转目录必须属于一个已连接的主机，
否则启动会在更改窗口之前失败。当该目录的主机与拆分目标的主机不同时，
Carly 会在该主机上打开一个标签页，而不是在本地复用远程路径。普通的
插件启动默认值不变。

### 工作区

```lua
type TabSpec = {
	cwd: string?,
	name: string?,
	split: Dir?,
	ratio: number?,
	launch: Launch?,
	[number]: TabSpec,
}
```

`cx.layout:tab(spec)` 从一棵树构建一个标签页。具有 `[1]` 和 `[2]` 的
节点是它们之间沿 `split`（默认 `"right"`）的拆分，`ratio` 设置第一个
侧的份额（默认一半）；没有它们的节点是运行其 `launch` 的叶节点。
`cwd` 向下继承，直到某个节点指定自己的，而叶节点的 `launch.cwd` 优先
于两者。根上的 `name` 为标签页命名，无论构建结束时它是否为活动页。
具有子节点的节点上的 `launch` 会被忽略。

最左的叶节点打开该标签页；然后通过拆分填充树，每一层先 `[1]` 后 `[2]`。
`tab` 返回两个值：标签页 id，以及某个窗格无法启动时的错误字符串
（全部成功时为 `nil`）。

- 当最左的叶节点无法启动时（其 `launch.block` 指定了主机上没有 Ready
  插件定义的 kind），不会打开标签页：``nil, "could not start
  block `<kind>`"``。
- 当某个拆分的新侧无法启动时，该侧及其下的一切都被略去，树的其余部分
  仍然构建，标签页仍被命名：
  ``<id>, "could not start block `<kind>`"``。多个会以逗号分隔列出；
  `command` 叶节点显示为 `` `<command>` ``。

不会为你弹出任何提示条；以你的插件应有的方式报告错误：

```lua
local tab, err = cx.layout:tab(spec)
if err then
	cx:toast("error", if tab then "Workspace opened incomplete" else "Workspace not opened", err)
end
```

```lua
tern.on("window_start", function(cx)
	cx.layout:tab({
		name = "stencil",
		cwd = (tern.getenv("HOME") or "") .. "/work/stencil",
		split = "right",
		{ launch = { command = "nvim" } },
		{
			split = "down",
			{ launch = { command = "cargo watch -x check" } },
			{},
		},
	})
end)
```

## 相关页面

- [命令、按键与覆盖](../guides/commands.md)、
  [路由打开与链接](../guides/routing.md)、
  [界面外壳与样式](../guides/chrome.md)、[布局与工作区](../guides/layout.md)。
- [内置动作](actions.md) 了解命令 id 和动作名称。
- [事件](events.md) 了解窗口事件负载和顺序。
