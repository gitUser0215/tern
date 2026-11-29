# 构建视图

区块和透镜视图是描述原生 UI 节点的普通 Lua 表格树：表格、列表、卡片、图表、代码。`tern.ui` 用
Tern 内置透镜所用的相同函数构建它们，所以插件的表格看起来和表现得像内置的一样。本页涵盖节点模型、
构建器、让节点具有交互性、色调与样式，以及用于读取命令输出的 `tern.parse`。

## 节点

视图是 Tern 的界面协议（TSP）线格式中的节点树：

```lua
type Node = {
	k: string,              -- kind: "text", "col", "table", "badge", …
	p: { [string]: any }?,  -- props
	c: { Node }?,           -- children
}
```

构建器返回这些表格，仅此而已，所以你可以在把树交回之前检查、更改和组合它们返回的内容。文本由
span 组成：`{ t = "text", s = "style tokens", href = "link" }`。一个 span 列表
（`Spans`）是 span 和字符串的列表、单个 span 或单个字符串。

```lua
local ui = tern.ui

local node = ui.card({ ui.span("Build", "strong") }, {
	ui.kv({
		{ "Target", { ui.span("aarch64-apple-darwin", "code") } },
		{ "Took", { ui.span("41.2s", "num") } },
	}),
	ui.progress(0.6, "linking"),
})
-- node = { k = "card", p = { head = { … } }, c = { { k = "kv", … }, { k = "progress", … } } }
```

谁接收树有所不同：

| | 区块 `view` | 透镜 `view` |
| --- | --- | --- |
| 返回 | `{main?, dock?, layer?}`，每个区域一棵树 | 一个节点，原始输出则为 `nil` |
| 区域根 | 仅作为其子节点绘制；使用一个容器 | 节点按原样绘制 |
| 更新 | 按节点 id 与上一个视图进行 diff | 按位置与上一个视图进行 diff |
| 节点 id | `main.<key or index>…`，用 `p.key` 保持稳定 | 由 Tern 根据每个节点的位置分配 |

关于 id 和 key 参见 [区块](blocks.md#regions-node-ids-and-keys)，关于透镜视图参见
[命令透镜](lenses.md#views-while-the-command-runs)。

## 构建器

每个构建器都会检查其参数，在参数错误时抛出 `tern.ui.<builder>:
<argument>: <problem>`。[UI 构建器](../reference/ui.md)
有每个构建器的确切输出。

| 用途 | 构建器 |
| --- | --- |
| Span | `span(t, s?)`、`link(t, href, s?)`、`path(p, cwd?)` |
| 文本 | `text(spans)` |
| 布局 | `col(children)`（有间隙）、`lines(children)`（无间隙）、`row(children)`、`card(head, children, props?)`、`section(head, children)`、`rule(label)` |
| 操作 | `button(text, props?)` |
| 值 | `badge(t, tone)`、`kv({ {key, value}, … })`、`stats({ {label, value, sub?}, … })`、`meter(value, label)`、`progress(value?, label)` |
| 表格 | `table(cols, rows, opts?)`、`meter_cell(value, {warn, bad}?)`、`meter_parts_cell({ {value, token}, … })` |
| 树和列表 | `tree({ {label, icon?, open?, children?}, … })`、`list({ {label, detail?, value?, icon?, tone?}, … })` |
| 文本和代码 | `code(text, lang?, start?)`、`diff(text, path?)`、`md(text)`、`ansi(text)` |
| 图表 | `bars({ {label, value}, … })`、`spark({ {label, value}, … })` |
| 结果 | `diagnostic(d, cwd?)`、`test_summary(passed, failed, skipped, took?)`、`overflow(hidden)` |
| 其他任何东西 | `node(kind, props?, children?)` |

少数需要超出其签名的说明：

- **`table(cols, rows, opts?)`。** 每一列是 `{id, head, align?,
  priority?, grow?, truncate?, mono?}`。`rows[i][j]` 是
  `cols[j]` 的单元格：一个 span 列表、一个 meter 单元格，或一个文本、徽章、按钮或 spark
  单元格；以 `{id, cells, disabled?, menu?, title?}` 给出的行保留其
  id。当窗格太窄时，`priority` 最低的列先隐藏；`grow` 分配多余宽度；`truncate` 说明
  长单元格在哪里截断（`"end"`、`"start"`、`"middle"`）。`opts`
  （`selectable`、`selected`、`empty`）使行可被选择（参见
  [数据](../elements/data.md#table)）。
- **`path(p, cwd?)`。** 链接到文件的路径 span。相对路径
  相对于 `cwd` 解析（在透镜中传 `run.cwd`，在区块中传 `cx.cwd`）；
  没有它时 span 不被链接。
- **`ansi(text)`。** 一个小终端，显示带转义序列的文本，用于你
  不解析的输出。
- **`overflow(hidden)`。** 柔和的"… N more"行。内置透镜
  最多显示 5,000 行并以它结尾；以同样的方式限制你的视图。

`node` 触及界面协议定义的每一种类型，包括没有
构建器覆盖的类型：

```lua
ui.node("spinner", { style = "dots", label = { ui.span("Fetching", "muted") } })
ui.node("kbd", { keys = { "ctrl", "o" } })
ui.node("elapsed", { age = 1500, format = "short" })
```

[元素](../elements/index.md)记录了每种类型、其 props、事件和
样式钩子。

## 每个节点都接受的 props

| Prop | 含义 |
| --- | --- |
| `key` | 在区块视图中同级之间的身份（参见 [区块](blocks.md#regions-node-ids-and-keys)）。本地状态由同一父节点下的此 key 记住，而不是整个界面范围，即使在删除并以新 id 添加该节点之后；没有 key 时，它使用节点的 id |
| `tone` | 节点外观的语义颜色（见下文） |
| `role` | 你自己的一个名称，作为 `data-role` 暴露给 CSS |
| `collapsible` | 在 `card` 和 `section` 上，`true` 启用标题栏的展开控件 |
| `collapsed` | 与 `collapsible = true` 一起使用时，`true` 让 `card` 或 `section` 初始折叠；单独使用时它不折叠内容 |
| `actions` | 指针做什么：`{ click = "name", dblclick = "name", menu = { … } }` |

构建器在节点没有 props 时省略 `p`，且声明类型把
`p` 作为可选项，所以在 `--!strict` 下通过一个局部变量设置 props：

```lua
local ui = tern.ui
local function with(node: Node, props: { [string]: any }): Node
	local p: { [string]: any } = node.p or {}
	for k, v in props do
		p[k] = v
	end
	node.p = p
	return node
end

local retry = with(ui.badge("Retry", "accent"), { actions = { click = "retry" }, key = "retry" })
local details = with(ui.card("Details", { ui.text("Expandable content") }), {
	collapsible = true,
	collapsed = true,
})
return ui.col({ retry, details }) -- lens view; for a block wrap in { main = ... }
```

## 操作与事件

`actions` 把一个指针手势映射到一个操作名称。有些名称是 Tern
自己的，在窗口中运行而不触及你的代码；任何其他名称都是你的，并作为事件到达。

| 操作 | 发生什么 | 事件 |
| --- | --- | --- |
| `toggle` | Tern 打开或关闭可折叠节点 | `{ev = "toggle", id, key, collapsed}` |
| `copy` | Tern 复制节点的文本（有其 `href` 时复制 `href`） | 无 |
| `open` | Tern 打开节点的 `href` 或 `path` | 无 |
| `zoom` | Tern 放大显示一个 `image` 节点 | 无 |
| `select` | 你的代码决定 | `{ev = "select", id, item}` |
| `activate` | 你的代码决定（双击） | `{ev = "activate", id, item}` |
| 任何其他名称 | 你的代码决定 | `{ev = "action", id, act, value?, item?, mods?, checked?}` |

对于 `list` 的某个条目上的 `select` 和 `activate`，`id` 是列表而
`item` 是该条目；对于 `selectable` 表格的一行，`id` 是表格而
`item` 是该行的 `id`；在其他地方两者都是该节点。表格的按钮单元格
和行菜单发送 `action`，`item` 为该行（参见
[数据](../elements/data.md#table)）。一个 [`button`](../elements/input.md#button)
发送 `action`，带其 `actions.click`，没有时 `act = "click"`。

当 `toggle`、`open` 或 `zoom` 没有可操作的东西时（一个不
折叠的节点、没有 `href` 或 `path`、不是 `image`），Tern 会像任何其他名称一样
把它作为 `{ev = "action", id, act}` 发送。

自定义操作的事件由其名称构建：

```lua
p.actions = { click = "sort=name" }
-- a shift-click sends:
-- { ev = "action", id = "main.0.1", act = "sort", value = "name", mods = { "shift" } }
```

- `act` 是名称到其第一个 `=` 之前的部分；`value` 是其余部分，仅
  当名称有 `=` 时存在。把操作的目标放在那里（一个条目
  id、一个列），这样处理程序就不依赖位置。
- `mods` 列出按住的修饰键（`"shift"`、`"ctrl"`、`"alt"`、`"meta"`），
  没有时缺失。
- `id` 是节点的 id：在区块中，是 worker 给它的 id；在透镜中，
  是 Tern 为该视图编造的 id。

`menu` 按顺序列出右键单击提供的内容，后面跟 Tern 的 Copy，
除非列表命名了 `copy`（当菜单有图标、
键或分隔符时，在一个分隔符之后）。一个字符串是一个操作，其标签来自其名称
（`open-file` 读作 Open file），`"-"` 是一个分隔符，`{ header = "…" }` 是一个
暗淡的节标题。条目对象采用 [`menu`](../elements/lists.md#menu) 行的字段：
`id`（操作）、`label`、
`icon`、`keys`（仅显示；你来绑定它们）、`detail`（此处为其工具提示）、
`checked` 用于复选行，`radio` 为单选行命名一个组，
`disabled`（字符串是原因）、`danger`，以及用于子菜单的 `items`。
选择一行会像单击一样运行其 `id`，不带 `mods`；复选或单选行的事件还带有 `checked`，即该行的新状态。

```lua
p.actions = { menu = {
	{ header = "deploy.log" },
	{ id = "open", label = "Open", icon = "file", keys = "enter" },
	{ id = "follow", label = "Follow output", checked = state.follow },
	"-",
	{ id = "sort=name", label = "By name", radio = "sort", checked = state.sort == "name" },
	{ id = "sort=time", label = "By time", radio = "sort", checked = state.sort == "time" },
	"-",
	{ id = "export", label = "Export", icon = "export", items = { "export=json", "export=csv" } },
	{ id = "trash", label = "Move to Trash", icon = "trash", danger = true, disabled = state.locked and "Locked" or false },
} }
-- choosing Follow output while it is checked sends:
-- { ev = "action", id = "main.0.1", act = "follow", checked = false }
```

区块的 `event(state, ev, cx)` 接收 `action`、`select`、`activate`、
`change` 和 `toggle` 事件（以及来自编辑器节点的 `focus`）。透镜的 `event` 以相同方式接收
其视图的事件。在两者中，Tern 在处理程序之后再次渲染：区块运行其渲染循环，透镜运行 `view`。

`toggle` 无需处理：Tern 已经翻转了节点。因为区块的
视图会被 diff，你的视图中保持不变的 `collapsed` prop 不会
撤销用户的选择。仅当你想在重启后保留它时记录 `ev.collapsed`。

## 表单和控件

`tern.ui.el` 绘制普通元素（`div`、`label`、`button`、`form`、……）和
两个控件：`type = "checkbox"` 或 `"radio"` 的 `input`。控件仅支持指针：单击会在窗口中
立即翻转它们，不等待你的代码，并发送 `change` 事件。按键仍属于你。控件在
区块中有效；在透镜视图中它们不会翻转（参见 [HTML 元素](../elements/el.md)）。

```lua
local ui = tern.ui
view = function(state, _cx)
	local function size(v)
		return ui.el("label", { class = "opt" }, {
			ui.el("input", { type = "radio", name = "size", value = v, checked = state.size == v }),
			ui.el("span", { text = v }),
		})
	end
	return { main = ui.col({
		ui.el("form", { class = "order" }, {
			size("small"), size("large"),
			ui.el("label", { class = "opt" }, {
				ui.el("input", { type = "checkbox", name = "gift", checked = state.gift }),
				ui.el("span", { text = "Gift wrap" }),
			}),
			ui.button("Order", { variant = "primary", actions = { click = "order" } }),
		}),
	}) }
end,
event = function(state, ev, _cx)
	if ev.ev == "change" then
		-- { ev = "change", id, name = "size", value = "large", checked = true, values = {…} }
	elseif ev.ev == "action" and ev.act == "order" then
		state.size, state.gift = ev.values.size, ev.values.gift
	end
end,
```

来自 `el` 表单内节点的每个 `action`、`select`、`activate` 和 `change` 事件都带有 `values`：该时刻表单已启用
的具名控件。一个单选组给出其选中的 `value`（没有选中时为 nil），一个孤立的
复选框给出一个布尔值，共享一个名称的多个复选框给出一个数组，包含选中者的
值。所以按钮的处理程序读取整个表单而无需跟踪每个 `change`。[`button`](../elements/input.md#button) 类型
在表单之外也是该操作：Tern 的外观、键帽、`busy` 和 `disabled`
原因，没有 CSS（参见 [设计视图](design.md#buttons)）。单选按钮按其表单内的 `name`
分组。单击 `label` 会翻转其中的第一个控件。在你的视图中设置 `checked`
会覆盖用户的选择；保持不变则保留它。

用清单的 `styles` 配合区块的界面和你
自己的类来设计表单样式；选中的控件匹配 `:checked`，禁用的匹配
`:disabled`：

```css
[data-surface='plugin.shop.order'] .opt {
	padding: 2px 6px;
}

[data-surface='plugin.shop.order'] .opt :checked {
	outline: 1px solid currentColor;
}
```

## 色调和 span 样式

节点的 `tone` 从主题中为其外观着色（徽章的药丸形、卡片的边缘、列表
行）：`neutral`、`accent`、`info`、`success`、`warning`、
`error`、`pending`、`muted`、`user`。

span 的 `s` 是一个空格分隔的 token 列表：

| Token | 效果 |
| --- | --- |
| `accent`、`success`、`warning`、`error`、`info`、`pending`、`muted`、`dim` | 颜色 |
| `strong`、`em` | 粗细、斜体 |
| `title` | 页面在其 head 行中的标题 |
| `code`、`mono` | 代码颜色、等宽字体 |
| `num`、`path`、`key`、`link` | 数字、路径、键和链接的颜色 |
| `ins`、`del` | 添加和删除的文本，如 diff 中那样 |
| `mark` | 高亮，如搜索匹配 |

完整列表，包括 omp 的主题 token 及每个 token 的作用，在
[文本和代码](../elements/text.md)中。

未知 token 被忽略。色调和 token 命名角色，而不是颜色：活动主题提供颜色，
所以视图在浅色和深色主题下都能正确显示，无需你帮忙。

## 用 CSS 设置样式

插件可以通过清单的 `styles` 或 `tern.css` 添加全局 CSS
（参见 [外观与样式](chrome.md#global-css)）。插件样式表在
Tern 自己的之后应用，在机器上的每个窗口中。视图节点的钩子：

| 元素 | 选择器 |
| --- | --- |
| 类型为 `k` 的节点 | `.sf-<k>`：`.sf-table`、`.sf-badge`、`.sf-card`、`.sf-item` |
| 带有 `role` prop 的节点 | `[data-role='<role>']` |
| 带有 `tone` 的节点 | `[data-tone='<tone>']` |
| 一个 span token | `.sf-t-<token>`：`.sf-t-num`、`.sf-t-del` |
| 插件区块的区域 | `.sf-main[data-surface='plugin.<plugin>.<block>']`，同样还有 `.sf-dock` 和 `.sf-layer` |
| 一个透镜区块 | `.sf-block[data-role='lens.plugin.<plugin>.<lens>']` |

区块的类型是其区域元素的 `data-surface` 属性，而不是
`data-role`。区域根节点上的 role 落在区域元素
本身上，所以 `main = ui.col({ … })` 加上 `p.role = "checklist.main"` 样式为
`.sf-main[data-role='checklist.main']`。

在你的插件 id 下为你的节点提供 role 并按它们设置样式；Tern 的
类描述结构，且可能在版本之间变化。

```css
/* checklist.css, listed in plugin.toml as styles = ["checklist.css"] */
.sf-main[data-surface='plugin.checklist.list'] .sf-item .sf-t-del {
	opacity: 0.6;
}

.sf-block[data-role='lens.plugin.disk.du'] .sf-table {
	font-variant-numeric: tabular-nums;
}
```

## 读取命令输出：`tern.parse`

`tern.parse` 持有内置透镜用于许多命令共享的形状的读取器。它们在两个半区中都有效。

| 函数 | 读取 |
| --- | --- |
| `columns(lines) -> {head, rows}?` | 一个空白对齐的表格，其第一个非空行是表头（`docker ps`、`kubectl get`、`ps aux`、`df`）。列在每一行都为空白处分割，所以右对齐的数字和多词表头（`Mounted on`）保持完整。对于散文或不对齐的行返回 `nil` |
| `packed(lines) -> {string}` | `ls` 风格输出的条目，打包到列中 |
| `json_tree(text) -> Node?` | 一个 JSON 文档，或它们的一个流，作为可折叠树；不是 JSON 时为 `nil` |
| `location(s) -> (path?, line?, col?)` | `s` 开头的 `file:line[:col]`，如编译器和 `grep -n` 打印的那样 |
| `size(s) -> number?` | 以字节为单位的人类尺寸：`4.0K` 和 `1.2Gi` 按 1024 计，`1.2GB` 和 `512kB` 按 1000 计，`512` 和 `512B` 是字节 |

`columns` 需要整个表格来找到列边缘，所以在 `line` 中收集行
并在 `view` 中解析。这个透镜把 `df` 显示为一个表格，每个百分比单元格都有一个 meter：

```toml
[[lenses]]
id = "df"
match = ["df", "df *"]
```

```lua
--!strict
local ui = tern.ui

type DfState = { lines: { string } }

local function percent(cell: string): number?
	local n = string.match(cell, "^(%d+)%%$")
	return if n then tonumber(n) else nil
end

local df: LensDef<DfState> = {
	open = function(_run, _cx)
		return { lines = {} }
	end,
	line = function(state, l)
		table.insert(state.lines, l.text)
	end,
	finish = function(_state, _status) end,
	view = function(state)
		local t = tern.parse.columns(state.lines)
		if not t then
			return nil
		end
		local cols: { Col } = {}
		for j, head in t.head do
			cols[j] = { id = "c" .. j, head = head, align = if j > 1 and j < #t.head then "end" else nil }
		end
		local rows: { { Cell } } = {}
		for i, cells in t.rows do
			local row: { Cell } = {}
			for j, cell in cells do
				local pct = percent(cell)
				row[j] = if pct then ui.meter_cell(pct / 100, { 0.8, 0.95 }) else cell
			end
			rows[i] = row
		end
		return ui.table(cols, rows)
	end,
}

tern.lens.define("df", df)
```

表头决定列，所以同一代码读取 macOS 的 `df -h`
（带 `Capacity`、`iused` 和 `%iused`）和 Linux 的（带 `Use%`）。meter 在 80% 时变为警告色，
在 95% 时变为错误色。不构成表格的行会使 `columns` 返回 `nil`，透镜回退到
原始输出。

## 相关页面

- [UI 构建器](../reference/ui.md)：每个构建器的确切输出和
  参数错误。
- [元素](../elements/index.md)：每种节点类型、其 props、事件和
  DOM。
- [为视图设置样式](../styles/index.md)：每个样式钩子、CSS 变量和
  支持的 CSS 特性。
- [区块](blocks.md) 和 [命令透镜](lenses.md)：视图放在哪里。
- [外观与样式](chrome.md)：样式表、级联、状态段。