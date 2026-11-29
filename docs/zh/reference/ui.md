# UI 构建器

`tern.ui` 构建插件视图所用的节点，`tern.parse` 把命令输出读成这些构建器所接受的形状。
两者在两个上下文中都存在，并且与 Tern 内置透镜所用的代码相同，所以插件的表格看起来与
内置的完全一样。区块从 `view` 按区域返回节点；透镜从 `view` 返回一个节点。参见
[构建视图](../guides/views.md)。

## 节点与 span

每个构建器都返回一个普通 Lua 表，你可以在返回之前检查和修改它。

```lua
type Node = {
	k: string,               -- kind: "text", "col", "table", …
	p: { [string]: any }?,   -- props (absent when empty)
	c: { Node }?,            -- children (absent when empty)
}

type Span = {
	t: string,               -- text
	s: string?,              -- space-separated style tokens
	href: string?,           -- link target
	fx: string?,             -- effect: "shimmer", "pulse" or "none"
}

type Spans = { Span | string } | string
```

每个节点都接受的属性：

| 属性 | 含义 |
| --- | --- |
| `key` | 在其同级中的身份：在重排序中保持节点的 id。本地状态按此键记在其父节点下，而不是整个界面，并且在同一个父节点下删除并以新 id 加入一个同键节点后仍然保留。没有 key 时，本地状态使用节点的 id。同级之间不得共享 key；另一个父节点下的同一个 key 具有独立的状态 |
| `tone` | 语义颜色：`accent`、`success`、`warning`、`error`、`info`、`muted` 等 |
| `role` | 一个角色字符串，作为 `data-role` 暴露给 CSS |
| `collapsible` | 在 `card` 和 `section` 上，`true` 启用头部的展开控件 |
| `collapsed` | 配合 `collapsible = true`，`true` 使 `card` 或 `section` 初始为折叠；单独使用不会折叠内容 |
| `actions` | 指针动作，例如 `{ click = "name" }`；自定义名称会以事件 `{ ev = "action", act = "name" }` 到达（区块和透镜） |

通过 `p` 设置属性，当构建器没有给出它时创建它：

```lua
local node = tern.ui.badge("Retry", "accent")
local p: { [string]: any } = node.p or {}
p.actions = { click = "retry" }
p.key = "retry"
node.p = p
```

要让卡片初始折叠并允许用户展开它，请同时设置两个属性（`section` 也同理）：

```lua
local ui = tern.ui
local details = ui.card("Details", { ui.text("Expandable content") })
local p: { [string]: any } = details.p or {}
p.collapsible = true
p.collapsed = true
details.p = p
return details -- lens view; for a block use { main = ui.col({ details }) }
```

### 参数转换

构建器会检查其参数，并抛出 `tern.ui.<builder>: <argument>: <problem>`，同时指出参数
路径（`cols[2].align`、`rows[3][1]`、`items[1].label`）。常见问题：

| 消息结尾 | 原因 |
| --- | --- |
| `expected a string, got <type>` | 该处需要文本，却给了非字符串（数字会被接受并转换） |
| `expected a number, got <type>` | |
| `expected an integer in <min>..=<max>, got <n>` | 计数、行号或列号为小数或超出范围 |
| `expected a boolean, got <type>` | |
| `expected a list, got <type>` | 列表参数不是表（`nil` 视为空列表） |
| `expected a table, got <type>` | |
| `expected a {a, b} pair, got <type>` | 成对参数（`kv` 条目、序列点）不是表 |
| ``expected a span (a table with a string `t`)`` | span 列表中的表没有 `t` |
| `expected a span or a string, got <type>` | |
| `expected a list of nodes, got one node (wrap it in {})` | 子节点处给了一个单独的节点 |
| ``expected a node (a table with a string `k`)`` | |
| `expected a table of props, got <type>` | `node` 的属性不是映射 |

span 列表（`Spans`）是按顺序排列的 span 和字符串的列表、单个 span 表，或单个字符串；
`nil` 为空。字符串会变成无样式的 span。

## Span

### `span`

```lua
tern.ui.span: (t: string, s: string?) -> Span
```

一个 `t` 的 span。`s` 是以空格分隔的样式 token（`"muted"`、`"strong error"`、`"num"`、
`"code"`、`"path"`）；缺失或 `""` 表示普通。输出：`{ t = t, s = s }`（普通时没有 `s`）。

### `link`

```lua
tern.ui.link: (t: string, href: string, s: string?) -> Span
```

一个 `t` 的 span，链接到 `href`。输出：`{ t, s?, href }`。点击会经过窗口的链接处理，
包括 `tern.route.link`。

### `path`

```lua
tern.ui.path: (p: string, cwd: string?) -> Span
```

一个带 `path` 样式的 span，显示 `p` 并链接到其绝对的 `file://` URL。相对的 `p` 基于
`cwd` 解析；没有 `cwd` 时，或对于 `~` 路径，该 span 不带链接。输出：
`{ t = p, s = "path", href = "file:///…" }`。

```lua
tern.ui.text({ tern.ui.span("see "), tern.ui.path("src/main.rs", run.cwd) })
```

## 布局

| 构建器 | 签名 | 输出 |
| --- | --- | --- |
| `text` | `(spans: Spans) -> Node` | `{k = "text", p = {spans}}` |
| `col` | `(children: { Node }) -> Node` | `{k = "col", p = {gap = "sm"}, c}`：小间距的垂直堆叠 |
| `lines` | `(children: { Node }) -> Node` | `{k = "col", p = {gap = "none"}, c}`：同一文本流的各行，无间距 |
| `row` | `(children: { Node }) -> Node` | `{k = "row", p = {gap = "sm"}, c}`：水平的一行 |
| `card` | `(head: Spans, children: { Node }, props: CardProps?) -> Node` | `{k = "card", p = {head, …props}, c}`；`props` 接受 `icon`、`meta`、`end` 以及任何通用属性 |
| `section` | `(head: Spans, children: { Node }) -> Node` | `{k = "section", p = {head}, c}`：更轻量的展开分组 |
| `rule` | `(label: Spans) -> Node` | `{k = "rule", p = {label?}}`：分隔线，当 `label` 非空时带标签（`rule()` 为无标签） |

`gap` 属性会覆盖 `col` 和 `row` 的间距：`none`、`xs`、`sm`、`md`、`lg`。

```lua
tern.ui.card({ tern.ui.span("Build", "strong"), tern.ui.span(" "), tern.ui.span("3 warnings", "warning") }, {
	tern.ui.lines({ tern.ui.text("first line"), tern.ui.text("second line") }),
})
```

一个头部带图标、元信息和控件的面板（`end` 按 id 指定一个子节点；见
[`card`](../elements/layout.md#card)）：

```lua
tern.ui.card("Services", {
	tern.ui.button("Refresh", { key = "end", icon = "repeat", keys = { "r" }, actions = { click = "refresh" } }),
	services_table,
}, { key = "services", icon = "server", meta = "24 · 2 degraded", ["end"] = "main.services.end" })
```

## 值

### `badge`

```lua
tern.ui.badge: (t: string, tone: string) -> Node
```

一个胶囊形的标签块。输出 `{k = "badge", p = {text = t, tone}}`。运行时接受缺失的
`tone`（普通徽章）。

### `button`

```lua
tern.ui.button: (text: string?, props: ButtonProps?) -> Node

type ButtonProps = {
	icon: string?,
	keys: { string }?,
	variant: ("default" | "primary" | "quiet" | "danger")?,
	size: ("sm" | "md")?,
	on: boolean?,
	disabled: (boolean | string)?,
	busy: boolean?,
	-- and any common prop: key, actions, title, aria, tone, …
}
```

一个按钮。输出 `{k = "button", p = {text, …props}}`。错误的属性会带路径抛出（
`tern.ui.button: props.variant: expected one of default, primary, quiet, danger, got
"big"`）。参见 [`button`](../elements/input.md#button)。

```lua
tern.ui.button("Deploy", { variant = "primary", keys = { "cmd", "enter" }, actions = { click = "deploy" } })
```

### `kv`

```lua
tern.ui.kv: (items: { { Spans } }) -> Node
```

一个对齐的键/值列表。每个条目是一对 `{ keySpans, valueSpans }`。输出
`{k = "kv", p = {items = {{k = spans, v = spans}, …}}}`。

```lua
tern.ui.kv({ { "context", tern.ui.span("prod", "error strong") }, { "namespace", "default" } })
```

### `stats`

```lua
tern.ui.stats: (items: { StatItem }) -> Node

type StatItem = { label: Spans, value: Spans, sub: Spans?, tone: string?, title: string? }
```

一条扁平的统计瓦片带，直接放在页面的头部行下方（绝不放在卡片中）。输出
`{k = "stats", p = {items}}`。参见 [`stats`](../elements/data.md#stats)。

```lua
tern.ui.stats({
	{ label = "Error rate", value = "0.42%", tone = "warning", sub = "last 15 min" },
	{ label = "p95 latency", value = "182 ms" },
})
```

### `meter`

```lua
tern.ui.meter: (value: number, label: Spans) -> Node
```

位于 `value` 的仪表，钳制在 0–1，标签为 `label`。输出
`{k = "meter", p = {value, label}}`。

### `progress`

```lua
tern.ui.progress: (value: number?, label: Spans) -> Node
```

位于 `value` 的进度条（钳制在 0–1）；`nil` 表示不确定。输出
`{k = "progress", p = {value, label}}`。

### `bars`、`spark`

```lua
tern.ui.bars: (series: { { any } }) -> Node
tern.ui.spark: (series: { { any } }) -> Node
```

由 `{ label, value }` 对组成的柱状图或迷你折线图（`label` 为字符串或数字，`value` 为
数字）。输出 `{k = "chart", p = {kind = "bars" | "spark", series = {{value = value, label = label}, …}}}`。

```lua
local series: { { any } } = {}
for i, ms in timings do
	series[i] = { tostring(i), ms }
end
return tern.ui.spark(series)
```

### `test_summary`

```lua
tern.ui.test_summary: (passed: number, failed: number, skipped: number, took: string?) -> Node
```

一行带堆叠的通过/失败/跳过仪表和计数（`3 passed · 1 failed · 1.2s`），当
`failed > 0` 时色调为 `error`，否则为 `success`。计数是非负整数。

### `overflow`

```lua
tern.ui.overflow: (hidden: number) -> Node
```

一行弱化的文本 `… N more (Raw shows everything)`。当透镜只显示长输出的一部分时使用它。

## 表格

### `table`

```lua
tern.ui.table: (cols: { Col }, rows: { { Cell } | TableRow }, opts: TableOpts?) -> Node

type Col = {
	id: string,
	head: string,
	align: ("start" | "center" | "end")?,
	priority: number?,
	grow: number?,
	truncate: ("end" | "start" | "middle")?,
	mono: boolean?,
}

type TableRow = {
	id: string,
	cells: { Cell },
	disabled: (boolean | string)?,
	menu: { string }?,
	title: string?,
}

type TableOpts = { selectable: boolean?, selected: string?, empty: Spans? }

type Cell = Spans | TextCell | BadgeCell | ButtonCell | SparkCell | MeterCell
type TextCell = { text: Spans, icon: string?, dot: string?, tone: string?, title: string? }
type BadgeCell = { badge: { text: string, tone: string?, title: string? } }
type ButtonCell = {
	button: { text: string, act: string, icon: string?, keys: { string }?, variant: string?, disabled: (boolean | string)? },
}
type SparkCell = { spark: { values: { number }, tone: string?, min: number?, max: number?, title: string? } }
```

一行是一组单元格的列表，或一个带自身 `id` 的 `TableRow`（可选中表格需要如此）。两种
方式下，`cells[j]` 都是 `cols[j]` 的单元格；多余的单元格被忽略，缺失的为空。单元格表
按原样传递；关于每种单元格绘制什么，以及可选中行、按钮单元格和行菜单发送的事件，见
[`table`](../elements/data.md#table)。

| 列字段 | 默认值 | 含义 |
| --- | --- | --- |
| `id` | 必需 | 行的单元格以此键索引；后面同 id 的列胜出 |
| `head` | 必需 | 表头文本 |
| `align` | `"start"` | 单元格对齐；数字用 `"end"`。其他值抛出 ``unknown align "<v>" (start\|center\|end)`` |
| `priority` | `0` | 表格变窄时优先级最低的列先隐藏（整数） |
| `grow` | `0` | 该列分得的剩余宽度份额 |
| `truncate` | `"end"` | 放不下的单元格从哪里截断：`"end"` 保留开头（`abcd…`），`"start"` 保留结尾（`…wxyz`），`"middle"` 保留两端（路径先丢弃目录）。其他值抛出 ``unknown truncate "<v>" (end\|start\|middle)`` |
| `mono` | `false` | 在无衬线区域中以等宽字体显示单元格（id、版本、大小、时间） |

输出：`{k = "table", p = {cols = {{id, head, align, truncate, priority, grow, mono}, …},
rows = {{id = "r0", cells = {[colId] = cell}}, …}, selectable?, selected?, empty?}}`。
以单元格列表给出的行按位置得到 id `r0`、`r1`……；`TableRow` 保留其 `id`、`disabled`、
`menu` 和 `title`。

```lua
tern.ui.table({
	{ id = "name", head = "Pod", grow = 1, truncate = "middle" },
	{ id = "cpu", head = "CPU", align = "end", priority = 1 },
	{ id = "mem", head = "Memory", priority = 2 },
}, {
	{ "api-7d9f", "120m", tern.ui.meter_cell(0.42, { 0.7, 0.9 }) },
	{ tern.ui.span("worker-1", "muted"), "15m", tern.ui.meter_cell(0.91, { 0.7, 0.9 }) },
})
```

一个具有稳定行 id 和丰富单元格的可选中表格：

```lua
tern.ui.table({
	{ id = "name", head = "Service", grow = 1 },
	{ id = "state", head = "State" },
	{ id = "p95", head = "p95", align = "end", mono = true },
	{ id = "act", head = "", align = "end" },
}, {
	{ id = "api", cells = { { text = "api", dot = "success" }, { badge = { text = "live", tone = "success" } }, "182 ms", "" } },
	{ id = "search", menu = { "logs" }, cells = {
		{ text = "search", dot = "pending" },
		{ badge = { text = "waiting", tone = "pending" } },
		"96 ms",
		{ button = { text = "Promote", act = "promote" } },
	} },
}, { selectable = true, selected = state.selected, empty = "No services" })
```

### `meter_cell`

```lua
tern.ui.meter_cell: (value: number, thresholds: { number }?) -> MeterCell
```

一个位于 `value` 的细条单元格（钳制在 0–1）。`thresholds` 是一对 `{ warn, bad }`：在
达到或超过第一个值时填充染为 `warn`，达到或超过第二个值时染为 `bad`。

### `meter_parts_cell`

```lua
tern.ui.meter_parts_cell: (parts: { { any } }) -> MeterCell
```

一个从左起堆叠各部分的细条单元格；每个部分是 `{ value, themeToken }`，`value` 钳制
在 0–1，`themeToken` 是一个主题颜色 token（`"success"`、`"error"`、`"toolDiffAdded"` 等）。

```lua
type MeterCell = {
	meter: {
		value: number?,
		thresholds: { warn: number, bad: number }?,
		parts: { { value: number, token: string, label: string?, hatch: boolean? } }?,
		tone: string?,
		title: string?,
	},
}
```

两者都返回这种形状（`meter_cell` 用 `value` 和 `thresholds`，`meter_parts_cell` 用
`parts`）。设置 `cell.meter.tone` 可给单元格着色。只要表格单元格是一个带 `meter` 字段
的表，就会被当作仪表单元格读取，所以手工构建的 `{ meter = { … } }` 也能用。

## 树与列表

### `tree`

```lua
tern.ui.tree: (nodes: { TreeNode }) -> Node

type TreeNode = {
	label: Spans,
	icon: string?,
	open: boolean?,
	children: { TreeNode }?,
}
```

一棵展开树。`open`（默认 `false`）表示节点的子节点是否显示；它只对有子节点的节点发出。
输出 `{k = "tree", p = {nodes = {{id = "t0", label, icon?, open?, children?}, …}}}`；
id `t0`、`t1`…… 按深度优先分配，在树中唯一。

```lua
tern.ui.tree({
	{ label = "src", icon = "folder", open = true, children = {
		{ label = "main.rs", icon = "file" },
	} },
})
```

### `list`

```lua
tern.ui.list: (items: { Item }) -> Node

type Item = {
	label: Spans,
	detail: Spans?,
	value: Spans?,
	icon: string?,
	tone: string?,
}
```

一组行：`label`、其后的次级 `detail`、右对齐的 `value`、命名的 `icon`，以及行的
`tone`。输出 `{k = "list", c = {{k = "item", p = {label, detail?, value?, icon?, tone?}}, …}}`。

```lua
tern.ui.list({
	{ label = "main", detail = "origin/main", value = tern.ui.span("↑2", "num"), icon = "git-branch" },
	{ label = "fix-login", tone = "warning" },
})
```

## 文本与代码

| 构建器 | 签名 | 输出 |
| --- | --- | --- |
| `code` | `(text: string, lang: string?, start: number?) -> Node` | `{k = "code", p = {text, lang?, start?, numbers?}}`：在 `lang`（文件扩展名或语言名）中高亮的代码；带 `start` 时从该行起显示行号 |
| `diff` | `(text: string, path: string?) -> Node` | `{k = "diff", p = {text, path?}}`：一个 unified diff，`path` 用于选择语法 |
| `md` | `(text: string) -> Node` | `{k = "md", p = {text}}`：Markdown |
| `ansi` | `(text: string) -> Node` | `{k = "ansi", p = {text}}`：渲染 ANSI 转义序列的迷你终端 |

`text`、`md`、`code` 和 `ansi` 是文本类型，`math`、`editor`、`input`、`shimmer` 和
`el` 也是（见[元素](../elements/index.md#every-kind)）：在区块中，通过后缀增长的 `text`
属性会作为追加发送。参见[宿主 API](api-host.md#view-model)。

## 诊断

### `diagnostic`

```lua
tern.ui.diagnostic: (d: Diag, cwd: string?) -> Node

type Diag = {
	severity: ("error" | "warning" | "note" | "help")?,
	code: string?,
	message: string,
	path: string?,
	line: number?,
	col: number?,
	snippet: { any }?,
	notes: { string }?,
	suggestions: { { any } }?,
}
```

一个编译器或 linter 诊断，以卡片呈现。

| 字段 | 默认值 | 含义 |
| --- | --- | --- |
| `severity` | `"error"` | 色调：`error` → error，`warning` → warning，`note` → info，`help` → muted。其他值抛出 ``unknown severity "<v>" (error\|warning\|note\|help)`` |
| `code` | 无 | Lint 或错误代码，以代码 span 显示（`E0308`） |
| `message` | 必需 | 消息 |
| `path` | 无 | 如所打印的文件；位置链接到它，相对路径基于 `cwd` 解析 |
| `line`、`col` | 无 | 从 1 开始的位置，显示为 `:line:col` 并加入链接（`#L12C4`） |
| `snippet` | 无 | `{ firstLine, source }`：从 `firstLine` 起带行号的片段，诊断所在行以其色调标出 |
| `notes` | 无 | 片段下方的弱化行 |
| `suggestions` | 无 | `{ { message, firstLine, code }, … }`：每个都是一条弱化消息位于代码片段之上 |

卡片按严重程度着色，并以 `path:line:col:code` 为键，因此诊断列表在多次更新之间保持
身份。高亮使用 `path` 的扩展名。

```lua
tern.ui.diagnostic({
	severity = "warning",
	code = "unused_variables",
	message = "unused variable: `x`",
	path = "src/lib.rs",
	line = 4,
	col = 9,
	snippet = { 3, "fn f() {\n    let x = 1;\n}" },
	notes = { "if this is intentional, prefix it with an underscore: `_x`" },
}, run.cwd)
```

## 任意节点

### `node`

```lua
tern.ui.node: (kind: string, props: { [string]: any }?, children: { Node }?) -> Node
```

任意 surface 协议节点类型：`{k = kind, p = props, c = children}`，为空时省略 `p` 和
`c`。用于没有构建器的类型（带来自 `cx:blob` 的 `blob` 属性的 `image`、`spacer` 等）。
[元素](../elements/index.md)记录了每种类型及其属性；未知类型会在节点显示时被 Tern
拒绝，而不是被构建器拒绝。

```lua
local id = cx:blob(tern.fs.read("chart.png"), "image/png")
return { main = tern.ui.col({ tern.ui.node("image", { blob = id, alt = "Chart" }) }) }
```

### `el`

```lua
tern.ui.el: (tag: string, props: { [string]: any }?, children: { Node }?) -> Node
```

一个通用元素：`{k = "el", p = {tag = tag, …props}, c = children}`。可用的标签有
`div span p section header footer nav aside main article figure blockquote ul ol li dl
dt dd h1 h2 h3 h4 pre code kbd strong em b i del mark hr table thead tbody tr th td
label button form input`。`form` 绘制为 `div`，并将其中的控件分组。其他任何标签都
绘制为 `div`，Tern 会将其作为一次 `error` 事件报告（`unknown el tag <tag>`）。

| 属性 | 含义 |
| --- | --- |
| `class` | 供你的 CSS 使用的、以空格分隔的类名 |
| `attrs` | `data-*`、`aria-*`、`role`、`colspan`、`rowspan` 属性（字符串、数字或布尔值）；其他被忽略 |
| `text` | 绘制在子节点之前的纯文本 |

通用属性（`role`、`key`、`actions`、`hidden`、`title` 等）如任何节点一样适用。
`input` 和 `hr` 不接受子节点。

`input` 是仅指针操作的控件，`type` 为 `"checkbox"` 或 `"radio"`（其他任何类型都算作
未知标签），另有 `name`、`value`（默认 `"on"`）、`checked` 和 `disabled`。点击会翻转它
并发送 `{ev = "change", id, name?, value, checked, values?}`；见
[表单与控件](../guides/views.md#forms-and-controls)。

```lua
tern.ui.el("label", {}, {
	tern.ui.el("input", { type = "checkbox", name = "all", checked = true }),
	tern.ui.el("span", { text = "Show all" }),
})
```

## 解析器

对错误参数，`tern.parse` 抛出 `tern.parse.<f>: lines: expected a list of strings, got
<type>`、`tern.parse.<f>: lines[<i>]: expected a string, got <type>` 或
`tern.parse.<f>: <arg>: expected a string, got <type>`。与 `tern.ui` 不同，它不接受
数字代替字符串。

### `parse.columns`

```lua
tern.parse.columns: (lines: { string }) -> Columns?

type Columns = {
	head: { string },
	rows: { { string } },
}
```

读取按空白对齐的输出（`ps`、`df`、`kubectl get`、`docker ps`）：空行被跳过，第一行是
表头。只在每一行都为空的显示列处切分，所以右对齐的列会连同其表头之前的间隙一起被取走，
多词表头（`CONTAINER ID`、`Mounted on`）保持完整。单元格会被修剪。当剩余列少于两列，或
没有两个表头词相隔两个空白时（散文），返回 `nil`。

```lua
local t = tern.parse.columns(state.lines)
if t then
	local cols = {}
	for i, h in t.head do
		cols[i] = { id = tostring(i), head = h }
	end
	return tern.ui.table(cols, t.rows)
end
return nil
```

### `parse.packed`

```lua
tern.parse.packed: (lines: { string }) -> { string }
```

紧凑多列列表（`ls`、git 的 `column.ui`）的条目，先沿每列向下读，再横向读。没有列时，
每一行是一个条目。包含空格的条目保持完整，除非每一行都在该处断行。

### `parse.json_tree`

```lua
tern.parse.json_tree: (text: string) -> Node?
```

一个 JSON 文档作为可折叠的树节点，对象和数组展开到深度 2；文档流（`jq '.[]'`）为每个
文档显示一个节点。键色调为 `info`，字符串为 `success`，数字为 `num`，布尔值和 null 为
`accent`；超过 5000 个节点后其余被概括。当 `text` 不是 JSON，或只是标量流时返回 `nil`。

### `parse.location`

```lua
tern.parse.location: (s: string) -> (string?, number?, number?)
```

`s` 开头的 `file:line[:col]`：返回路径、行和列（缺失时列为 `nil`），或单个 `nil`。

```lua
local path, line, col = tern.parse.location("src/main.rs:12:5: error: x")
-- "src/main.rs", 12, 5
```

### `parse.size`

```lua
tern.parse.size: (s: string) -> number?
```

以字节表示的人类可读大小，或 `nil`。裸的单位字母（`4.0K`、`1.2G`，如 `ls`、`du` 和
`df` 打印的那样）以及 `Ki`/`KiB` 是 1024 的幂；带 `B` 的单位（`kB`、`MB`、`1.2GB`，如
`docker` 和 `pip` 打印的那样）是十进制。`"4.0K"` 是 4096；`"1.2GB"` 是 1200000000；
`"-"` 和 `""` 是 `nil`。

## 相关页面

- 关于布局模式，见[构建视图](../guides/views.md)。
- 关于区块和透镜视图如何发送，见[宿主 API](api-host.md)。
