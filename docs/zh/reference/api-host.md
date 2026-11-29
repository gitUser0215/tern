# 宿主 API

宿主上下文在每个插件一个工作线程上运行 `host.luau`，也就是机器的窗格运行的地方：在会话守护进程内，或在没有守护进程服务其窗格时的窗口内。它拥有插件区块、命令透镜、带 spawn 过滤器的宿主事件，以及写入窗格。每次进入它的调用都有 2 秒预算。工作线程所在位置见[架构](../concepts/architecture.md)，重载对运行中的区块和透镜有何影响见[生命周期与重载](../concepts/lifecycle.md)。

处理程序通过 `cx`（渲染、保存、退出、帧、blob、toast、打开、复制）以及通过 `tern.pane.write` 发出的请求都会被排队，并在处理程序返回之后应用，因此没有处理程序会在另一个处理程序内部运行。

## `tern.block.define`

```lua
tern.block.define: (id: string, def: BlockDef<any>) -> ()
```

实现区块类型 `id`，`plugin.toml` 必须在 `[[blocks]]` 表中声明它。区块的类型为 `<plugin>.<id>`；其界面角色为 `plugin.<plugin>.<id>`。

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `id` | `string` | 本插件的一个 `[[blocks]]` `id` |
| `def` | `BlockDef<S>` | 下面的处理程序 |

抛出：

- `tern.block.define: block "<id>" is not declared in plugin.toml`；
- ``tern.block.define: <id>: `init` must be a function``（`view` 同理）；
- `tern.block.define: <id>: unknown feature "<name>" (edit, undo)`。
- `tern.block.define: <id>: unknown font "<x>" (mono, sans)`。

用同一 `id` 再次调用它会替换此后启动的区块的定义。在清单中声明、但在入口结束时仍未定义的区块会使插件失败：`block <id> is declared in plugin.toml but not defined with tern.block.define`。

### `BlockDef`

```lua
type BlockDef<S> = {
	init: (cx: BlockCx, args: { string }, saved: any) -> S,
	view: (state: S, cx: BlockCx) -> BlockView,
	title: ((state: S) -> string?)?,
	key: ((state: S, key: Key, cx: BlockCx) -> boolean?)?,
	event: ((state: S, ev: UiEvent, cx: BlockCx) -> ())?,
	features: { "edit" | "undo" }?,
	font: ("sans" | "mono")?,
	resize: ((state: S, cols: number, rows: number, cx: BlockCx) -> ())?,
	save: ((state: S) -> any)?,
}

type BlockView = {
	main: Node?,
	dock: Node?,
	layer: Node?,
}
```

| 字段 | 必需 | 调用时机 | 钩子名称 |
| --- | --- | --- | --- |
| `init(cx, args, saved)` | 是 | 区块启动时、重载之后以及守护进程重启之后 | `<id>.init` |
| `view(state, cx)` | 是 | 每个处理程序之后以及每次 `cx:render()` 之后 | `<id>.view` |
| `title(state)` | 否 | 每次 `view` 之后 | `<id>.title` |
| `key(state, key, cx)` | 否 | 每次按键和粘贴时；对未改变任何内容的按键精确返回 `false` | `<id>.key` |
| `event(state, ev, cx)` | 否 | 来自视图节点的每个用户事件 | `<id>.event` |
| `resize(state, cols, rows, cx)` | 否 | 窗格以单元格计的尺寸改变时（没有它，区块仍会重新渲染） | `<id>.resize` |
| `save(state)` | 否 | 每个处理程序之后（返回 `false` 的 `key` 之后除外），以及 `cx:save()` 时 | `<id>.save` |

`features` 不是处理程序：它列出区块所应用的界面协议功能，其 hello 会宣告这些功能。`"edit"` 会在区块的 `editor` 和 `input` 字段中开启[原生编辑](../elements/input.md#native-editing-edit-and-undo)（当设置 › 终端 › 原生输入框编辑 开启时）：点击放置光标插入符，拖拽或 ⇧ 加方向键进行选择，更改以 `edit` 事件到达 `event`。`"undo"` 将 ⌃Z（macOS 上 ⌘Z）作为 `undo` 事件而非按键发送。没有 `features` 时，每个按键到达 `key`，而在获得焦点的字段中点击什么也不做。

`font` 也不是处理程序：`"sans"` 以 UI 字体绘制区块的各区域（`"mono"`，默认，为终端字体），如同 TSP 界面的 [`font`](../protocol/surfaces.md#open-and-close)。应用应使用它；见[设计视图](../guides/design.md#typography)。

`init` 接收：

- `args`：启动参数，字符串数组（来自路由决策、`cx:new_block`、`launch` 表，或用某文件“打开方式”，后者传递路径）；
- `saved`：`save` 返回的最后一个值，从 JSON 解码，新区块为 `nil`。

`init` 的返回值是区块的状态，传递给每个其他处理程序。就地修改它；除 `init` 外的处理程序不返回任何会被保留的内容（`key` 的返回值只决定是否随后渲染）。

抛出异常的 `init` 会结束区块：其错误文本（含回溯）打印在窗格中，窗格以状态 1 退出，失败会以 toast 提示。

**每个处理程序之后**（`init`、未精确返回 `false` 的 `key`、`event`、`resize` 以及一次 `cx:render()`），工作线程：

1. 调用 `view` 并将其结果与上次发送的视图做差异比较；
2. 若有任何更改，发送一帧更改；
3. 调用 `title`，当它返回与上次发送不同的字符串时发送标题（`nil` 保持当前标题；在任何标题之前，窗格显示清单的 `title`）；
4. 调用 `save`，仅当其 JSON 与上次存储的值不同时，才将结果与窗格一起存储。

抛出异常的处理程序会被报告，并且只丢失那一次调用：其后的渲染和保存仍会运行。

没有 `resize` 处理程序的区块调整大小会运行步骤 1 到 3（`cx.cols` 和 `cx.rows` 已改变，因此 `view` 可能以不同方式布局）；没有任何东西改变状态，因此 `save` 不运行。有处理程序时，先运行处理程序，然后运行全部四个步骤。

当按键未改变任何内容时，`key` 精确返回 `false`：工作线程跳过渲染和保存。任何其他返回（`true`、`nil`、无返回）都会渲染并保存。改变状态却返回 `false` 的 `key` 会让视图保持陈旧直到下一次渲染，因此仅对区块不使用的按键返回 `false`。返回值不决定按键路由：按键到达区块的方式与到达任何窗格程序的方式相同，窗口的键盘映射先接管它绑定的按键，所有其他按键无论 `key` 是否处理都会到达区块。

### 视图模型

`view` 每次都返回每个区域的整棵树：`main`（区块的区域）、`dock`（其下方的条带）和 `layer`（其上方）。返回 `nil` 或省略某个区域则那里什么也不显示。

区域的根节点是容器，不是绘制的节点：只显示它的 `role` prop（作为 `data-role` 设置在区域元素上）及其子节点。为每个区域提供一个 `tern.ui.col` 或 `tern.ui.row` 根；`main = tern.ui.text(…)` 什么也不显示，`main = tern.ui.col({ tern.ui.text(…) })` 显示该文本。

工作线程为每个节点分配 id：顶部为区域名，然后是 `<parent id>.<key>`，其中 `key` 是节点的 `p.key`（字符串或数字），否则是它在兄弟节点中的索引（从 0 开始）。带 key 的节点保留其 id，Tern 在重排序中保留它们的视图状态（滚动位置、焦点、折叠状态）。无 key 的节点按位置匹配。

| 两个视图之间的变化 | 发送的操作 |
| --- | --- |
| 相同 id 和类型，prop 不同 | 更改的 prop 的 `set`；移除的 prop 作为 `null` |
| 文本类型（`text`、`md`、`code`、`ansi`、`math`、`editor`、`input`、`shimmer`）其 `text` 按后缀增长 | 用新后缀的 `text … append` |
| 文本类型其 `text` 以其他方式改变 | `text … replace` |
| 相同 id，不同类型 | `del` 然后 `add` |
| 子节点消失、新增或重排序 | `del`、在其下一个兄弟之前的 `add`、按 id 移动 |

大于 64 KiB 的帧会被拆分为数据块。

无法读取的视图会被报告为 `<id>.view` 的失败，且上一个视图留在屏幕上：

| 问题 | 消息 |
| --- | --- |
| 不是表或 `nil` | `view: expected {main?, dock?, layer?}, got …` |
| 三个区域之外的键 | `view: unknown region "<k>" (main, dock or layer)` |
| 不是表的节点 | `<id>: a node must be a table, got …` |
| 没有字符串 `k` 的节点 | ``<id>: a node needs a string `k` `` |
| `p` 不是表 | ``<id>: `p` must be a table, got …`` |
| `c` 不是列表 | ``<id>: `c` must be a list, got …`` |
| 两个具有相同 key 的兄弟节点 | `<id>: duplicate child key "<key>"` |

用 [`tern.ui`](ui.md) 构建节点。见[构建视图](../guides/views.md)。

### `Key`

```lua
type Key = {
	name: string,
	text: string?,
	ctrl: boolean,
	alt: boolean,
	shift: boolean,
	meta: boolean,
}
```

| 字段 | 含义 |
| --- | --- |
| `name` | 按键：一个小写字符（`"a"`、`"+"`、`"é"`）、`"space"`，或下面的命名键 |
| `text` | 该键键入的内容（若它键入某物）（Shift+A 为 `"A"`，Space 为 `" "`）；命名键和大多数组合键没有 |
| `ctrl`、`alt`、`shift`、`meta` | 按住的修饰键；`meta` 在 macOS 上为 Cmd，其他地方为 Super |

命名键：`enter`、`tab`、`backspace`、`escape`、`space`、`up`、`down`、`left`、`right`、`home`、`end`、`begin`、`page_up`、`page_down`、`insert`、`delete`、`menu`、`f1` … `f35`、`caps_lock`、`scroll_lock`、`num_lock`、`print_screen`、`pause`。小键盘键报告它们所代表的字符。

粘贴作为一个按键到达，`name = "paste"`，`text` 设为粘贴的文本，且没有修饰键。按键释放、单独按下的修饰键和媒体键不会被传递。

### `UiEvent`

```lua
type UiEvent = {
	ev: string,
	[string]: any,
}
```

来自区块节点的用户事件。只有这些 `ev` 值会到达 `event`；其余界面协议通信（ack、调整大小、主题和可见性变化）不会：

| `ev` | 发送时机 | 字段 |
| --- | --- | --- |
| `action` | 一个自定义名称的指针动作运行（`p.actions = { click = "inc" }`）、一个 `button` 被点击，或表格的按钮单元格或行菜单条目被挑选 | `id`、`act`、`value`、`item`（表格行）、`mods` |
| `select` | 节点的 `select` 动作运行 | `id`、`item` |
| `activate` | 节点的 `activate` 动作运行（双击、Enter） | `id`、`item` |
| `toggle` | 可折叠节点被打开或关闭（Tern 在本地翻转它） | `id`、`key`、`collapsed` |
| `focus` | 点击在 `editor` 或 `input` 中要求接管按键 | `id` |
| `edit` | 编辑器中的原生编辑 | `id`、`from`、`to`、`text`、`cursor`、`len` |
| `undo` | 原生编辑下的 ⌃Z（macOS 上 ⌘Z） | `id` |

`id` 是工作线程分配的节点 id（`main.0.2`，或对键为 `rows` 的子节点为 `main.rows`；见[视图模型](#view-model)）。载荷是界面协议的那些（[输入与事件](../protocol/input.md#events)）。Tern 仅将 `edit` 发送给其 hello 列出 `edit` 功能的程序，仅将 `undo` 发送给列出 `undo` 的程序：区块只有在其 `BlockDef` 中有 `features = { "edit", "undo" }` 时才会得到它们。

### 示例

```lua
tern.block.define("counter", {
	init = function(_cx, args, saved)
		return { count = if saved then saved.count else tonumber(args[1]) or 0 }
	end,
	title = function(state)
		return "Counter " .. state.count
	end,
	view = function(state, _cx)
		local plus = tern.ui.badge("+", "accent")
		local p: { [string]: any } = plus.p or {}
		p.actions = { click = "inc" }
		plus.p = p
		return { main = tern.ui.col({
			tern.ui.text({ tern.ui.span("Count: ", "muted"), tern.ui.span(tostring(state.count), "strong") }),
			plus,
		}) }
	end,
	key = function(state, key, _cx)
		if key.text == "+" then
			state.count += 1
		end
		return nil
	end,
	event = function(state, ev, _cx)
		if ev.ev == "action" and ev.act == "inc" then
			state.count += 1
		end
	end,
	save = function(state)
		return { count = state.count }
	end,
})
```

```toml
[[blocks]]
id = "counter"
title = "Counter"
```

## 区块 cx

```lua
declare extern type BlockCx extends EffectCx with
	pane: number
	cwd: string?
	cols: number
	rows: number
	function render(self): ()
	function save(self): ()
	function exit(self, code: number): ()
	function frame(self, ops: { any }): ()
	function blob(self, bytes: string, mime: string): string
end
```

每个运行中的区块一个 `cx`，传递给 `init`、`view`、`key`、`event` 和 `resize`。计时器和进程回调可以保留它，但保留它不会让区块保持存活，也不会在区块结束时取消异步工作。

区块结束之后，如果该窗格中没有区块在运行，区块绑定的请求（`render`、`save`、`exit`、`frame` 和 `blob`）在应用时会被忽略。`blob` 仍会计算并返回其 id；它不会为已结束的区块存储该 blob。这些检查基于窗格，而不是针对被保留上下文的生命期令牌。

效果不同：`toast`、`open` 和 `copy` 在区块结束后仍可转发给显示该窗格的窗口。它们不受区块存活性保护。尽可能取消异步生产者，并在对其回调采取行动之前检查存活性，尤其是在效果之前。没有区块关闭回调；有关 `tern.pane.list()` 检查，见[在后台更新](../guides/blocks.md#updating-in-the-background)。当你自己的代码调用 `cx:exit()` 时，也保留一个本地停止标志，因为请求只有在处理程序返回后才应用。

| 成员 | 行为 |
| --- | --- |
| `cx.pane` | 窗格在其宿主上的 id |
| `cx.cwd` | 区块启动时窗格的工作目录，或 `nil` |
| `cx.cols`、`cx.rows` | 窗格当前以单元格计的尺寸（在 `resize` 运行之前更新） |
| `cx:render()` | 排队一次渲染：`view`、标题、`save`，如同处理程序之后。在从计时器、进程或 fetch 回调更改状态之后使用它 |
| `cx:save()` | 排队 `save`，若结果改变则立即存储 |
| `cx:exit(code?)` | 以退出状态 `code`（默认 `0`）结束区块：其界面关闭，窗格的程序已退出 |
| `cx:frame(ops)` | 将 `ops`（原始界面协议帧操作的列表）作为一帧发送。抛出 `cx:frame: ops must be a list` |
| `cx:blob(bytes, mime)` | 将 `bytes` 作为类型 `mime` 的 blob 发送，并返回其 id（字节的 SHA-256，小写十六进制），供 `image` 节点的 `blob` prop 使用。当 Tern 的 blob 缓存保留这些字节时，该 id 在你的其他区块中以及重启之后（保存的状态持有它）仍有效，因此区块无需再次发送它们 |
| `cx:toast`、`cx:open`、`cx:copy` | 同[效果 cx](#effect-cx)，针对显示此窗格的窗口 |

请求在当前处理程序返回后按顺序应用。排队另一次渲染的渲染在每个处理程序中至多重复 8 轮；超过则其余的被丢弃，并记录日志消息 `plugin keeps re-rendering; requests dropped`。

`cx:frame` 绕过视图差异：下一次渲染仍与上一个 `view` 结果做差异比较，而不是与原始操作所更改的内容做差异比较。

```lua
init = function(cx, _args, _saved)
	local state = { lines = {} }
	tern.process.run({ "uptime" }, function(r)
		local live = false
		for _, pane in tern.pane.list() do
			if pane.pane == cx.pane then
				live = true
				break
			end
		end
		if not live then
			return
		end
		table.insert(state.lines, r.stdout)
		cx:render()
	end)
	return state
end,
```

## `tern.lens.define`

```lua
tern.lens.define: (id: string, def: LensDef<any>) -> ()
```

实现命令透镜 `id`，`plugin.toml` 必须在 `[[lenses]]` 表中连同其 `match` glob 声明它。透镜 id 为 `plugin.<plugin>.<id>`，其区块的角色为 `lens.plugin.<plugin>.<id>`。

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `id` | `string` | 本插件的一个 `[[lenses]]` `id` |
| `def` | `LensDef<S>` | 下面的处理程序 |

抛出：

- `tern.lens.define: lens "<id>" is not declared in plugin.toml`；
- ``tern.lens.define: <id>: `open` must be a function``（`line`、`finish`、`view` 同理）。

在入口结束时仍未定义的已声明透镜会使插件失败：`lens <id> is declared in plugin.toml but not defined with tern.lens.define`。

### `LensDef`

```lua
type LensDef<S> = {
	open: (run: LensRun, cx: EffectCx) -> S,
	line: (state: S, l: LensLine) -> (),
	finish: (state: S, status: number) -> (),
	view: (state: S) -> Node?,
	event: ((state: S, ev: UiEvent, cx: EffectCx) -> ())?,
}
```

| 字段 | 必需 | 调用时机 | 钩子名称 |
| --- | --- | --- | --- |
| `open(run, cx)` | 是 | 被认领的命令启动时；返回状态 | `<id>.open` |
| `line(state, l)` | 是 | 对每行输出 | `<id>.line` |
| `finish(state, status)` | 是 | 命令完成时，携带其退出状态 | `<id>.finish` |
| `view(state)` | 是 | 输出到达时（已合并）、完成时、每次 `event` 之后 | `<id>.view` |
| `event(state, ev, cx)` | 否 | 来自透镜区块视图的用户事件 | `<id>.event` |

命令是否得到此透镜仅由清单的 `match` glob 决定，在任何 Lua 运行之前，因此 `open` 无法拒绝：模式匹配时区块即存在。应改为收窄 `match`。认领顺序见[命令透镜](../guides/lenses.md)和[清单参考](manifest.md#lenses)。

`view` 返回 `nil` 会让区块显示命令的原始输出；节点则用原生视图替换它。命令运行期间，`view` 每个区块至多每 250 ms 运行一次（仅在自上次视图以来有行到达时），然后在完成时运行一次。若 `open` 抛出异常，捕获没有状态，区块保持其原始输出。

`finish` 总是接收数字退出状态。未完成即结束的捕获（中止、窗格关闭）不会得到 `finish`；其状态被丢弃。

### `LensRun`

```lua
type LensRun = {
	line: string,
	typed: string,
	cwd: string?,
	program: string,
	args: { string },
}
```

| 字段 | 含义 |
| --- | --- |
| `line` | shell 报告的命令行（别名已展开），否则为键入的内容 |
| `typed` | 键入的那一行 |
| `cwd` | shell 的工作目录（当已知时） |
| `program` | 不带目录的程序名，位于包装器（`sudo`、`doas`、`exec`、`time`、`nice`、`nohup`、`env`、`command`、`builtin`、`caffeinate`、`npx`、`bunx`、`pnpx`、`uvx`、`pipx`）和 `VAR=value` 前缀之后 |
| `args` | 其参数，已去引号，重定向已移除 |

### `LensLine`

```lua
type LensLine = {
	text: string,
	links: { LensLink },
}

type LensLink = {
	from: number,
	to: number,
	href: string,
}
```

| 字段 | 含义 |
| --- | --- |
| `text` | 该行的文本，不含转义序列 |
| `links` | 终端在该行上找到的链接 |
| `links[i].from`、`links[i].to` | 链接在 `text` 中的首字节和末字节，基于 1 且包含端点（`string.sub(l.text, link.from, link.to)`） |
| `links[i].href` | 链接目标 |

### 透镜状态与重新水合

工作线程每个插件保留最后 256 次捕获的状态；超过后先丢弃已完成的捕获，最近最少使用的先丢。状态已消失（被丢弃，或因重载或守护进程重启而丢失）的透镜区块上的用户事件会重建它：工作线程将区块保存的命令行与插件当前的 `match` glob 匹配，调用 `open`，将保存的原始输出通过 `line` 送入（按其捕获时的宽度重新分行），在命令已完成时调用 `finish`，然后运行 `event`。若当前 glob 不再认领该行，该事件被丢弃。

### 示例

```lua
tern.lens.define("grep", {
	open = function(run, _cx)
		return { cwd = run.cwd, rows = {} }
	end,
	line = function(state, l)
		local path, line = tern.parse.location(l.text)
		if path and line then
			table.insert(state.rows, {
				{ tern.ui.path(path, state.cwd), tern.ui.span(":" .. line) },
				{ tern.ui.span(l.text) },
			})
		end
	end,
	finish = function(_state, _status) end,
	view = function(state)
		if #state.rows == 0 then
			return nil
		end
		return tern.ui.table({
			{ id = "at", head = "Where" },
			{ id = "text", head = "Line", grow = 1 },
		}, state.rows)
	end,
})
```

```toml
[[lenses]]
id = "grep"
match = ["rg TODO*", "grep * TODO *"]
```

## 效果 cx

```lua
declare extern type EffectCx with
	function toast(self, level: ToastLevel, text: string, sub: string?): ()
	function open(self, target: string): ()
	function copy(self, text: string): ()
end
```

透镜 `open` 和 `event` 以及宿主事件处理程序的 `cx`。其请求发往相关窗格所在的窗口：该窗格窗口键的每个窗口（实际上，是显示其会话的每个窗口）。`cx` 只持有其目标，因此可以保留并在之后使用。

| 方法 | 行为 |
| --- | --- |
| `cx:toast(level, text, sub?)` | 显示一个 toast。`"success"` 为成功；`"error"`、`"warn"` 和 `"warning"` 显示为错误；任何其他级别显示为信息 |
| `cx:open(target)` | 在每个接收窗口中打开一个路径或 URL，如同在窗格中点击链接会打开的那样，因此该窗口的 `tern.route.link` 和 `tern.route.open` 处理程序会生效 |
| `cx:copy(text)` | 将 `text` 放到每个接收窗口的剪贴板 |

它们都不抛出异常。没有窗口连接时，请求被丢弃。

## `tern.on`

```lua
tern.on: (name: string, fn: (...any) -> ...any) -> ()
```

将 `fn` 订阅到宿主事件 `name`。同一插件的处理程序按注册顺序运行；每个插件的工作线程运行自己的处理程序，因此不同插件的处理程序并发运行且没有定义的顺序。

| 事件 | 处理程序 | 载荷 |
| --- | --- | --- |
| `spawn` | `(spec: SpawnSpec) -> SpawnSpec?` | 见下文 |
| `command_started` | `(ev, cx: EffectCx)` | `{pane, line, cwd?}` |
| `command_finished` | `(ev, cx: EffectCx)` | `{pane, line, status, took_ms}` |
| `cwd` | `(ev, cx: EffectCx)` | `{pane, path}` |
| `title` | `(ev, cx: EffectCx)` | `{pane, title}` |
| `pane_exited` | `(ev, cx: EffectCx)` | `{pane, status}` |

抛出 `tern.on: unknown host event "<name>" (spawn, command_started, command_finished, cwd, title, pane_exited)`。

每个处理程序的钩子名称就是事件名称。[事件](events.md#host-events)给出每个事件的字段及其触发时机。

### spawn 过滤器

```lua
type SpawnSpec = {
	program: string,
	args: { string },
	cwd: string?,
	env: { [string]: string },
}
```

`spawn` 处理程序在此宿主上每个 shell 窗格启动之前同步运行（从不用于插件区块）。它接收 spec 并返回一个要改用 spec，或返回 `nil` 保持不变。

| 字段 | 含义 |
| --- | --- |
| `program` | 要运行的程序 |
| `args` | 其参数 |
| `cwd` | 工作目录 |
| `env` | Tern 在继承环境之上设置的变量 |

返回的表逐字段替换 spec：

- `program` 或 `args` 缺失：保留先前的值；
- `cwd` 缺失：不从过滤器设置目录，窗格在其本会启动的位置启动；不是目录的 `cwd` 被忽略（守护进程会展开开头的 `~`）；
- `env`：结果的 `env` 是完整的变量集。其中缺失的键会被移除；先前不存在的键会被添加（按名称排序）。没有 `env` 的结果会移除它们全部。

返回你收到的 spec 的修改版，而不是一个新的部分表。

插件按 id 顺序运行，每个插件看到上一个插件的结果。窗格对每个插件至多等待 50 ms；较慢插件的结果被丢弃（窗格照常启动），并记录日志消息 `plugin spawn filter took over 50 ms; skipped`。一个插件中的多个 `spawn` 处理程序在该插件的 50 ms 内按注册顺序运行。

返回非表或非 `nil` 的 `spawn` 处理程序会被报告：`spawn must return a spec table or nil, got <type>`。其失败会以 toast 提示到每个窗口。

```lua
tern.on("spawn", function(spec)
	spec.env.EDITOR = "nvim"
	return spec
end)
```

## `tern.pane`

### `tern.pane.write`

```lua
tern.pane.write: (pane: number, text: string) -> ()
```

将 `text` 写入窗格 `pane` 的 pty，如同键入。以 `"\r"` 结尾以运行 shell 命令。写入被排队并在处理程序返回后应用；未知窗格被忽略。窗格缺失不会抛出任何异常。

```lua
tern.on("cwd", function(ev, _cx)
	if ev.path:match("/node_modules$") then
		tern.pane.write(ev.pane, "cd ..\r")
	end
end)
```

### `tern.pane.list`

```lua
tern.pane.list: () -> { PaneInfo }

type PaneInfo = {
	pane: number,
	cwd: string?,
	program: string,
	title: string,
	busy: boolean,
}
```

此宿主上程序尚未退出的每个窗格，按所有者最后报告的状态。区块自己的窗格在其 `init` 运行之前列出。

| 字段 | 含义 |
| --- | --- |
| `pane` | 此宿主上的窗格 id（`tern.pane.write` 和事件载荷使用的 id） |
| `cwd` | 其工作目录 |
| `program` | 其程序名，或插件区块的区块类型 |
| `title` | 其标题 |
| `busy` | shell 集成是否报告有命令正在运行；退出后为 `false` |

## 相关页面

- [区块](../guides/blocks.md)和[命令透镜](../guides/lenses.md)的演练。
- [宿主钩子与 spawn 过滤器](../guides/hooks.md)。
- [事件](events.md)和[限制](limits.md)。