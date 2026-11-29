# 列表、菜单与导航

用户指向、由你的代码选定的行，承载应用命令的菜单，以及在视图之间移动的控件。用 `list` 搭配 `item` 子节点做一列可选的行；用 `menu` 做打开命令下拉的按钮；用 `menubar` 做应用的一排菜单；用 `tabs` 做切换所显示内容的标签条；用 `nav` 做应用的各个版块及其子页面；用 `breadcrumb` 做回溯层级的路径；用 `pager` 放在一次显示一页的表格或列表下方；当你需要从数据绘制完整的模态面板（搜索、作用域、事实列、预览、操作栏）时，用 `picker`。

| 种类 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`list`](#list) | `tern.ui.list(items)` 或 `tern.ui.node("list", …)` | 由 `item` 行组成的列表框，带你的选中态、过滤高亮和一行空态文本 |
| [`item`](#item) | 位于 `tern.ui.list` 内，或 `tern.ui.node("item", …)` | 一行：图标、标签、详情、值、键提示 |
| [`menu`](#menu) | `tern.ui.node("menu", …)` | 打开命令下拉的按钮：图标、按键、勾选、单选组、子菜单、丰富的两行行 |
| [`menubar`](#menubar) | `tern.ui.node("menubar", …)` | 一排菜单标题，每个在下方打开一个菜单：安静的条带或悬浮的玻璃胶囊 |
| [`tabs`](#tabs) | `tern.ui.node("tabs", …)` | 带下划线激活标签的标签条，或分段控件 |
| [`nav`](#nav) | `tern.ui.node("nav", …)` | 导航胶囊或链接；带子项的项会打开菜单或丰富面板 |
| [`breadcrumb`](#breadcrumb) | `tern.ui.node("breadcrumb", …)` | 从根到用户当前位置的路径；每个面包屑都会把用户带回该层 |
| [`pager`](#pager) | `tern.ui.node("pager", …)` | 分页：带箭头的范围、编号页码或显示更多行 |
| [`picker`](#picker) | `tern.ui.node("picker", …)` | 模态玻璃面板：搜索头部、作用域、标签、虚拟行、预览、操作栏 |

它们都把选中态交给你的代码。单击或双击会发送一个事件；你更新自己的状态，并在下一次视图中把新的 `selected`（或 `active`、`open`、`page`、`tab`）发回去。`list`、`tabs` 和 `picker` 只有在此时才会改变；`menu`、`menubar`、`nav`、`breadcrumb` 和 `pager` 会立即显示点击结果，并保持到你发回的值与上一次不同为止。它们都不获取焦点，所以按键在这里永远不会变成事件：它们会到达你区块的 `key` 处理器，由它以同样的方式移动选中态。

## `list`

由 `item` 子节点组成的竖向列表框。它会绘制：

- 选中的项（你的 `selected` 属性），带强调色着色和 2px 前导竖条，其余项带悬停着色；
- 每个项标签中 `filter` 查询的 `<mark>` 高亮；
- 没有项时的 `empty` 行。

列表本身不过滤、不排序、也不移动选中态。`filter` 只做标记：传入你希望显示、已经过滤好的项，以及产生它们的查询。

**过滤标记。** 查询会被裁剪空白，并与标签的纯文本做不区分大小写的匹配。整个查询的第一个连续出现会被标记；若没有，则套件（kit）的模糊子序列匹配会标记其命中字符，相邻命中合并为连续段。无匹配则不做标记。标签中的 span 样式会在切割处保留。例如，`LIFE` 会在 `Session Lifecycle` 中标记 `Life`；`sl` 会标记 `session-lifecycle` 中的 `s` 和 `l`。

**高度与滚动。** 没有 `max` 时，列表高度等于其行高，并随周围区域一起滚动。有 `max` 时，它限制自身高度并在内部滚动（`.sf-list-scroll.max`、细滚动条、阻止滚动溢出传递）。每行是一行终端字体加上 6px。

**保持选中项可见。** 当 `selected` 改变时，列表会滚动自己的滚动容器（仅在设置了 `max` 时）以显示该项，用所需的最小距离。针对列表中某一项的协议 `reveal` 请求会以同样方式滚动列表自己的滚动容器，并按起始、结束或最近对齐；没有 `max` 的列表把滚动交给区域。插件没有发送 `reveal` 的调用；改变 `selected` 就是插件把某一项带入视野的方式。随 `main` 一起滚动的列表中，选中的项不会被列表滚动到。

**虚拟列表。** 超过 200 个全为 `item` 的子节点时，或设置 `virtual = true` 时，项不会被挂载为节点。所有行共享同一高度（一行加 6px，或当你的样式表让行更高时为最高绘制行），只有视图附近的行绘制在 `.sf-list-slot` 内（其他行的空间以 padding 保留）。若长列表的子女中包含其他种类（标题、链接），则保持挂载。项的内容只在对应行被绘制时读取。点击仍会发送 `select` 和 `activate`，携带该项的节点 id。在虚拟列表中，项自身的 `actions` 及其链接不会绑定：行只发送 select 和 activate。

**构建：** `tern.ui.list(items)` 会从 `{label, detail?, value?, icon?, tone?}` 表构建由 `item` 子节点组成的 `list`（见 [UI 构建器](../reference/ui.md#list)）。在返回节点的 `p` 上设置 `selected`、`filter`、`empty`、`max` 或 `virtual`，或使用 `tern.ui.node("list", { … }, items)`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `selected` | `string` | 无 | 选中项的节点 id。绘制为选中（`.sel`、`aria-selected="true"`），并在其改变时保持可见。不是子节点的 id 不会绘制任何选中项 |
| `filter` | `string` | `""` | 其匹配会在每个项标签中以 `mark.sf-mark` 标记的查询。仅标记；不隐藏任何内容 |
| `empty` | Spans | 无 | 列表没有子节点时显示的行。未设置时不显示任何内容 |
| `max` | `{lines = n}` 或 `number` | 无 | 高度上限。`{lines = n}`：`n` 个 `--sf-row` 的行高（一行加 6px；样式表可在非虚拟列表上提高该值）。数字：窗口高度的该比例（`0.5` = `50vh`）。非正值或其他值会被忽略。有上限时列表自行滚动 |
| `virtual` | `boolean` | `false` | 即使不足 200 项也虚拟化行 |

[通用属性](index.md) 同样适用（`key`、`role`、`tone`、`actions`）。

**子节点：** `item` 节点，按顺序绘制在 `.sf-list-slot` 内。其他种类也会被放置，但没有行行为。在虚拟列表中，子节点不会被挂载：每个子节点的 item 属性会被读入一个绘制的行。

**事件：** 自身没有事件。其项会发送 `select` 和 `activate`，并指明该列表（见 [`item`](#item)）。

**样式：**

```html
<div class="sf sf-list" data-id="main.items" role="listbox">
	<div class="sf-list-scroll max">            <!-- .max only with `max` -->
		<div class="sf-list-slot">
			<div class="sf sf-item sel" data-id="main.items.i1" role="option" aria-selected="true">…</div>
			<!-- virtual: <div class="sf sf-item" role="option" data-item="main.items.i1">…</div> -->
		</div>
	</div>
	<div class="sf-list-empty sf-hidden">No results</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-list`、`.sf-list[data-id=…]`、`.sf-list[data-role=…]` |
| 虚拟列表 | `.sf-list.virtual` |
| 其滚动容器 | `.sf-list-scroll`（内部，可能变化）；有上限时为 `.sf-list-scroll.max` |
| 已挂载的项 | `.sf-list-slot`（内部，可能变化） |
| 虚拟行 | `.sf-list.virtual .sf-item[data-item=…]`（内部，可能变化） |
| 空态行 | `.sf-list-empty`（内部，可能变化） |
| 选中项 | `.sf-list .sf-item.sel`、`[aria-selected='true']` |
| 过滤命中 | `.sf-list mark.sf-mark` |

`.sf-hidden` 会隐藏没有内容可显示的部分（有项时的空态行、无项时的滚动容器）。选中着色在你设置时为 `var(--sf-sel)`，否则为强调色的 10%（浅色）或 16%（深色）；竖条为 `inset 2px 0 0 var(--accent)`。悬停使用 `--l1`。在 `overlay` 卡片（`.sf-ov-card`）内部，选中态改为中性色 `--l2` 填充加 `--grad` 边缘。行使用 `--sf-lh` 作为高度。见 [变量](../styles/variables.md)。

稳定钩子是 `.sf-list`、`.sf-item`、`[data-id]`、`[data-role]`、`[data-tone]` 以及 ARIA 属性；`sf-list-*` 和 `sf-item-*` 部分是 Tern 的结构。

```lua
local ui = tern.ui

-- view: state.visible holds the branches matching state.query ("log"),
-- state.sel the selected branch name ("fix-login")
local rows = {}
for _, b in state.visible do
	local row = ui.list({ {
		label = b.name,
		detail = b.upstream or "no upstream",
		value = b.drift, -- "↑2", "↓5" or nil
		icon = "git-branch",
		tone = b.behind and "warning" or nil,
	} }).c[1]
	row.p.key = b.name
	row.p.disabled = b.upstream == nil
	table.insert(rows, row)
end
return {
	main = ui.col({
		ui.node("list", {
			key = "branches",
			selected = state.sel and ("main.branches." .. state.sel) or nil,
			filter = state.query,
			empty = { ui.span("No branches match", "muted") },
			max = { lines = 12 },
		}, rows),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-list.light.png" srcset="/figures/elements-lists-list.light.png 2x" alt="四行分支的列表，按 log 过滤：选中的 fix-login 行带强调色着色和前导竖条，每个标签都标记了 log，一行警告带琥珀色图标，没有上游的分支呈暗色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-list.dark.png" srcset="/figures/elements-lists-list.dark.png 2x" alt="四行分支的列表，按 log 过滤：选中的 fix-login 行带强调色着色和前导竖条，每个标签都标记了 log，一行警告带琥珀色图标，没有上游的分支呈暗色">
<figcaption>选中态、<code>filter</code> 标记、<code>warning</code> 色调和一行禁用行。</figcaption>
</figure>

## `item`

一行：一个图标、标签、占满剩余空间并截断的暗色详情、右对齐的值，以及键帽。在 `list` 内它是列表框的 `option`；单独使用时它是带有相同部件的普通行。文本从不换行；标签、详情和值以省略号截断。

**构建：** 作为 `tern.ui.list(items)` 的元素（见 [UI 构建器](../reference/ui.md#list)），它涵盖 `label`、`detail`、`value`、`icon` 和 `tone`。`hint` 和 `disabled` 需要用 `tern.ui.node("item", { … })` 或在构建出的子节点的 `p` 上设置。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `label` | Spans | `""` | 行的文本。过滤命中会在其中标记 |
| `detail` | Spans | `""` | 标签后的暗色文本；弹性伸缩并首先截断 |
| `value` | Spans | `""` | 右对齐文本（表列数字，最多占行的 40%）。为空时隐藏 |
| `icon` | `string` | 无 | 图标名称（见 [`icon`](data.md#icon)）；未知名称不显示图标 |
| `hint` | `{ string }` | `{}` | 在末尾以键帽绘制的键名，例如 `{ "cmd", "enter" }`。仅显示：不绑定任何东西 |
| `disabled` | `boolean` | `false` | 使行变暗（`.off`、`aria-disabled="true"`），不接受指针事件，也不发送 `select` 或 `activate` |
| `tone` | 色调名称 | 无 | 设置 `data-tone`；为图标着色。取值为 `neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted`、`user` 之一；其他名称被忽略 |

**子节点：** 无（忽略）。

**事件：**

| 手势 | 事件 |
| --- | --- |
| 单击 | `{ev = "select", id = <list id>, item = <item id>}` |
| 双击 | `{ev = "activate", id = <list id>, item = <item id>}` |

双击也会发送其第一次单击的 `select`。在列表之外，`id` 和 `item` 都是该项自身的 id。禁用的项两者都不发送。单击项中的链接 span 会用 ⌘ 打开链接，而不是选中。当项有自己的 `actions.click` 时，该操作会取代 `select`；它自己的 `actions.dblclick` 会取代 `activate`。事件会送到你区块的 `event(state, ev, cx)`；在你视图发回新的 `selected` 之前，屏幕上不会有任何变化。

按键（方向键、Enter）不由列表处理：它们会到达你区块的 `key` 处理器。在那里移动你的选中态并返回新视图。

**样式：**

```html
<div class="sf sf-item sel" data-id="main.items.i1" data-tone="warning"
		role="option" aria-selected="true">
	<span class="sf-item-ic"><!-- icon --></span>
	<span class="sf-item-label">fix-<mark class="sf-mark">log</mark>in</span>
	<span class="sf-item-detail">origin/fix-login</span>
	<span class="sf-item-value">↑2</span>
	<span class="sf-item-hint kbds"><!-- keycaps (.kbd) --></span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-item`、`.sf-item[data-id=…]` |
| 选中 | `.sf-item.sel` |
| 禁用 | `.sf-item.off`、`[aria-disabled='true']` |
| 带色调 | `.sf-item[data-tone='warning']` |
| 图标 | `.sf-item-ic`（内部，可能变化） |
| 标签 | `.sf-item-label`（内部，可能变化） |
| 详情 | `.sf-item-detail`（内部，可能变化） |
| 值 | `.sf-item-value`（内部，可能变化） |
| 键提示 | `.sf-item-hint`、`.sf-item-hint .kbd`（内部，可能变化） |
| 过滤命中 | `.sf-item mark.sf-mark` |

空的图标、值和提示部件带有 `.sf-hidden`。当设置了 `data-tone` 时，图标取 `--tc`（色调颜色）（`neutral` 时用 `--t3`，无色调的选中行上用 `--accent-ink`）。详情和值为 `--t3`，禁用行为 `--t4`。在减少动态效果下（`.sf-still` 或 `prefers-reduced-motion`），悬停和选中过渡会关闭。

```lua
local ui = tern.ui

ui.node("item", {
	key = "deploy",
	label = "Deploy",
	detail = "production",
	icon = "jobs",
	hint = { "cmd", "enter" },
	tone = "accent",
})
```

## `menu`

一个打开命令下拉的按钮，采用 Tern 自己的菜单外观（Tern 菜单所用的磨砂面板）。当节点的命令多到不适合都做成按钮时（一个“…”按钮）、需要一个带单选和勾选组的排序或视图菜单时，或需要几个分量较重、每个都值得配一句话的选择（提升、回滚）时，就用它。该节点 *就是* 它的触发器：它绘制得像一个 [`button`](input.md#button)，其菜单悬挂在它下方。

行就是数据：一个带有 `icon` 的动作、绘制在右侧的快捷键 `keys`、标签下方的 `detail` 行（丰富的两行行）、一个勾选（`checked`）或单选点（`radio` 指明其组）、子菜单（`items`）、`disabled` 原因、`danger` 色调；`"-"` 是分隔线，`{ header = "…" }` 是分区标题。同样的行在任何节点的右键菜单中也可用（下文中的 [`actions.menu`](#right-click-menus-actionsmenu)）。

两种外观：`default` 是套件菜单，32px 行；`dense` 为冗长的排序和过滤菜单压缩出 24px 行、12.5px 文本。带 `detail` 的行在两种外观中都绘制为丰富行：其图标位于柔和的方块中，标签在详情之上。

它和 [`el`](el.md) 控件一样仅支持指针：从不获取焦点，所以按键仍归你掌控。单击会立即打开它；用 `open` 和 `active` 从键盘驱动它。

**构建：** `tern.ui.node("menu", { text = …, items = { … } })`。没有专用构建器。

```lua
local ui = tern.ui

ui.row({
	ui.node("menu", {
		key = "more",
		title = "Deployment actions",
		items = {
			{ header = "Deployment" },
			{ id = "logs", label = "Open logs", icon = "list", keys = { "cmd", "L" } },
			{ id = "follow", label = "Follow output", checked = state.follow },
			"-",
			{ id = "export", label = "Export", icon = "download", items = {
				{ id = "json", label = "JSON" },
				{ id = "csv", label = "CSV" },
			} },
			"-",
			{ id = "delete", label = "Delete…", icon = "trash", danger = true },
		},
	}),
	ui.node("menu", {
		key = "sort",
		text = "Sort",
		icon = "list",
		variant = "dense",
		items = {
			{ header = "Sort by" },
			{ id = "name", label = "Name", radio = "sort", checked = state.sort == "name" },
			{ id = "deploy", label = "Last deploy", radio = "sort", checked = state.sort == "deploy" },
		},
	}),
})

-- event(state, ev, cx)
-- ev.ev == "action" and ev.act == "follow" -> state.follow = ev.checked
-- ev.ev == "action" and ev.id == "main.sort" -> state.sort = ev.act
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menu.light.png" srcset="/figures/elements-lists-menu.light.png 2x" alt="两个打开的菜单。左侧，… 按钮下的默认外观：Deployment 标题，带图标以及右侧 ⌘L 和 ⌘⇧C 的 Open logs 与 Copy URL，已勾选的 Follow output，变暗的 Pin to sidebar，高亮的 Export 及其旁边以文本打开的 JSON、CSV 和 Logs 子菜单，以及红色的 Delete…。右侧，dense 的 Sort 菜单：Sort by 下的 Name、Last deploy（单选点，D）、高亮的 Size，然后是 Show 下已勾选的 Hidden services（⇧H）和 Archived">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menu.dark.png" srcset="/figures/elements-lists-menu.dark.png 2x" alt="两个打开的菜单。左侧，… 按钮下的默认外观：Deployment 标题，带图标以及右侧 ⌘L 和 ⌘⇧C 的 Open logs 与 Copy URL，已勾选的 Follow output，变暗的 Pin to sidebar，高亮的 Export 及其旁边以文本打开的 JSON、CSV 和 Logs 子菜单，以及红色的 Delete…。右侧，dense 的 Sort 菜单：Sort by 下的 Name、Last deploy（单选点，D）、高亮的 Size，然后是 Show 下已勾选的 Hidden services（⇧H）和 Archived">
<figcaption><code>default</code> 展示了每种行类型和一个打开的子菜单，<code>dense</code> 则展示了单选组和勾选组。</figcaption>
</figure>

带有标签的触发器下的几个分量较重的选择，每个都配一句话：

```lua
ui.node("menu", {
	key = "release",
	text = "Release",
	icon = "rocket",
	caret = true,
	items = {
		{ id = "promote", label = "Promote", icon = "rocket", detail = "Copy staging to production" },
		{ id = "rollback", label = "Roll back", icon = "undo", detail = "Restore the previous release" },
	},
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menu-rich.light.png" srcset="/figures/elements-lists-menu-rich.light.png 2x" alt="丰富行。带插入符的 Release 按钮打开 Promote（Copy staging to production，高亮）、Roll back（Restore the previous release）和 Pause rollout（Hold at 25% of hosts），每个图标都在柔和的方块中。主按钮 Run 打开 dense 丰富菜单：Run now（On this machine，⌘↩）、Schedule（Every night at 02:00）和红色的 Cancel queued（3 runs waiting）">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menu-rich.dark.png" srcset="/figures/elements-lists-menu-rich.dark.png 2x" alt="丰富行。带插入符的 Release 按钮打开 Promote（Copy staging to production，高亮）、Roll back（Restore the previous release）和 Pause rollout（Hold at 25% of hosts），每个图标都在柔和的方块中。主按钮 Run 打开 dense 丰富菜单：Run now（On this machine，⌘↩）、Schedule（Every night at 02:00）和红色的 Cancel queued（3 runs waiting）">
<figcaption>带 <code>detail</code> 的行绘制为丰富的两行行，在 <code>default</code> 和 <code>dense</code> 中皆然；<code>caret</code> 和 <code>trigger</code> 为按钮设置样式。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menu-context.light.png" srcset="/figures/elements-lists-menu-context.light.png 2x" alt="一个文件的菜单：Open（↩）、Reveal in Finder（⌘⌥R，高亮）、Share link、分隔线、Rename…（F2）、Copy（⌘C）、分隔线以及红色的 Move to Trash（⌘⌫），每项都带图标">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menu-context.dark.png" srcset="/figures/elements-lists-menu-context.dark.png 2x" alt="一个文件的菜单：Open（↩）、Reveal in Finder（⌘⌥R，高亮）、Share link、分隔线、Rename…（F2）、Copy（⌘C）、分隔线以及红色的 Move to Trash（⌘⌫），每项都带图标">
<figcaption>右键菜单可接受的各类行：图标、按键、分隔线和危险行（此处位于 <code>quiet</code> 触发器下）。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ item }` | `{}` | 按顺序排列的行（见 *项*） |
| `text` | `string` | 无 | 触发器的标签。没有 `text` 和 `icon` 时，触发器是一个方形 … 按钮 |
| `icon` | `string` | 无 | 触发器的前导图标（图标名称，同 `button`） |
| `trigger` | `"default"` \| `"quiet"` \| `"primary"` | `"default"` | 触发器的外观：同名 `button` 变体 |
| `caret` | `boolean` | `false` | 标签后的一个下箭头，打开时翻转 |
| `size` | `"md"` \| `"sm"` | `"md"` | 触发器的大小（28px 或 22px），同 `button` |
| `variant` | `"default"` \| `"dense"` | `"default"` | 菜单的外观（见下）。其他值按 `default` 处理 |
| `open` | `boolean` | `false` | 菜单是否显示。`open` 的变化优先于用户本地的打开或关闭 |
| `active` | `string` | 无 | 高亮行的 `id`（你的键盘光标）。包含它的子菜单会打开；带子菜单的高亮行也会打开自己的子菜单 |
| `align` | `"start"` \| `"end"` | `"start"` | 菜单与触发器哪条边缘对齐；位于行右侧的触发器用 `end` |
| `disabled` | `boolean` \| `string` | `false` | 触发器变暗且不打开；字符串为原因，显示为工具提示 |
| `title` | `string` | 无 | 触发器的工具提示，以及在没有 `text` 时的无障碍名称（默认“Menu”） |

[通用属性](index.md#props-every-node-takes) 同样可用：`key`（本地状态按节点保存）、`tone` 以及弹性布局属性。

**项。** `items`（以及 `actions.menu`）的每个条目是以下之一：

| 条目 | 含义 |
| --- | --- |
| `"-"` | 一条分隔线 |
| `{ header = "…" }` | 暗色的分区标题 |
| `"<id>"` | 以其 id 为标签的动作（`open-file` → “Open file”） |
| `{ id, … }` | 一个项，字段见下 |

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `id` | `string` | 必填 | `action` 事件作为 `act` 发送的内容 |
| `label` | `string` | 由 `id` 派生 | 行的文本 |
| `icon` | `string` | 无 | 前导图标 |
| `keys` | `string` \| `{ string }` | 无 | 快捷键，以等宽字形绘制在右侧（`{"cmd","shift","C"}` → ⌘⇧C）。仅显示：由你的程序绑定它们 |
| `detail` | `string` | 无 | 标签下方的第二行；该行绘制为丰富行（图标在方块中） |
| `checked` | `boolean` | 无 | 使该行成为勾选行（`menuitemcheckbox`），在 `true` 时显示勾选 |
| `radio` | `string` | 无 | 使该行成为此组的单选行（`menuitemradio`）：在 `checked` 时显示圆点；选择它会关闭组内其他项 |
| `disabled` | `boolean` \| `string` | `false` | 变暗、不可选择；字符串为原因，显示为该行的工具提示 |
| `danger` | `boolean` | `false` | 破坏性操作，以 `--bad` 绘制 |
| `items` | `{ item }` | 无 | 子菜单，在悬停或单击时于行旁打开；该行本身不发送任何内容 |

同时具有 `icon` 和 `checked` 的行在关闭时显示图标，在开启时显示勾选。

**变体：**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `default` | 套件菜单：12px 磨砂面板，8px 胶囊上的 32px 行，13px 文本，16px 图标列，右侧等宽按键，子菜单用 › | 操作、“…”菜单、右键菜单 |
| `dense` | 6px 胶囊上的 24px 行，12.5px 文本，10px 面板 | 冗长的排序、过滤和视图菜单 |
| 带 `detail` 的行 | 图标位于 32px 方块中（`dense` 中为 24px），中等字重的标签位于柔和线条之上 | 几个需要各配一句话的分量较重选择 |

菜单会从触发器处以 `--out`、0.2 秒淡入并缩放；标记在开启时弹出。在减少动态效果、`.sf-still` 和 `.sf-paused` 下动画停止。

**子节点：** 无（忽略）。

**事件：** 选择一个行会发送

```lua
{ ev = "action", id = "<the menu's id>", act = "<the row's id>" }
{ ev = "action", id = "…", act = "follow", checked = true }  -- a check or radio row: its new state
```

然后关闭菜单。用指针打开或关闭它（触发器、外部按下、选中）会发送

```lua
{ ev = "toggle", id = "<the menu's id>", open = true }
```

菜单会立即打开或关闭，勾选和单选也会立即翻转；菜单会保持该状态，直到你的程序发来的 `open`（或某个项的 `checked`）与上次绘制不同，此时以新值优先。把这些事件镜像到 `open` 和 `checked`，你就始终是所有者。禁用的行、子菜单行、标题和分隔线不发送任何内容；禁用的触发器不会打开。在已关闭的界面上，或以 `listen = false` 打开的界面上，不会打开、翻转或发送任何内容。

**键盘：** 自身没有。你的程序拥有按键：设置 `open` 显示菜单，用方向键移动 `active`（通过指明子菜单中某个行的名称进入子菜单），并在 Enter 时由你自己运行 `active` 行。

### 右键菜单：`actions.menu`

每个节点的 `actions.menu`（见 [操作与事件](../guides/views.md#actions-and-events)）接受相同的条目，因此右键菜单可以有图标、按键、勾选、单选组、分隔线、标题、禁用行和危险行以及子菜单。普通字符串照旧可用。Tern 绘制该菜单（它自己的原生菜单），并在末尾加上 Copy；若菜单中有图标、按键或分隔线，则加在分隔线之后。选择一行会发送 `action`，带 `act`，对勾选行和单选行还带 `checked`（新状态）；行的 `detail` 在那里显示为工具提示。

```lua
local file = tern.ui.text("deploy.log")
file.p.actions = { menu = {
	{ id = "open", label = "Open", icon = "file", keys = "enter" },
	{ id = "reveal", label = "Reveal in Finder", icon = "folder-open", keys = { "cmd", "alt", "R" } },
	"-",
	{ id = "trash", label = "Move to Trash", icon = "trash", danger = true },
} }
```

**样式：**

```html
<div class="sf sf-menu open" data-id="main.more">
	<button class="sf-menu-trigger sf-button" data-variant="default" data-size="md"
		aria-haspopup="menu" aria-expanded="true">
		<span class="sf-btn-ic" aria-hidden="true"><svg class="ico">…</svg></span>
		<span class="sf-btn-label">Release</span>
		<span class="sf-menu-caret" aria-hidden="true"><svg class="ico">…</svg></span>
	</button>
	<div class="sf-menu-pop marks" role="menu" data-variant="default" data-align="start">
		<div class="sf-menu-head" role="presentation">Deployment</div>
		<div class="sf-menu-item active" role="menuitem" data-act="logs">
			<span class="sf-menu-lead" aria-hidden="true"><svg class="ico">…</svg></span>
			<span class="sf-menu-text"><span class="sf-menu-label">Open logs</span>
				<span class="sf-menu-detail">…</span></span>
			<span class="sf-menu-keys" aria-hidden="true">⌘L</span>
		</div>
		<div class="sf-menu-item on" role="menuitemcheckbox" aria-checked="true" data-act="follow">
			<span class="sf-menu-lead" aria-hidden="true"><i class="sf-menu-check"><svg class="ico">…</svg></i></span>…
		</div>
		<div class="sf-menu-sep" role="separator"></div>
		<div class="sf-menu-item sub open" role="menuitem" aria-haspopup="menu" aria-expanded="true" data-act="export">
			…<span class="sf-menu-more" aria-hidden="true"><svg class="ico">…</svg></span>
			<div class="sf-menu-pop sf-menu-subpop" role="menu">…</div>
		</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 / 打开 | `.sf-menu`、`.sf-menu.open` |
| 触发器 | `.sf-menu-trigger`（一个 `.sf-button`），插入符 `.sf-menu-caret` |
| 菜单 / 变体 | `.sf-menu-pop`、`.sf-menu-pop[data-variant='dense']`、`[data-align='end']` |
| 子菜单 | `.sf-menu-subpop`；其行 `.sf-menu-item.sub`，打开 `.sf-menu-item.open` |
| 行 | `.sf-menu-item`；`.active`、`.on`（已勾选）、`.dis`、`.danger`、`.rich` |
| 行部件 | `.sf-menu-lead`（图标或标记：`.sf-menu-check`、`.sf-menu-dot`）、`.sf-menu-label`、`.sf-menu-detail`、`.sf-menu-keys`、`.sf-menu-more` |
| 分隔线 / 标题 | `.sf-menu-sep`、`.sf-menu-head` |

## `menubar`

一排菜单标题，每个在下方打开一个命令菜单，就像 Mac 应用的菜单栏那样。当全屏应用的命令多到工具栏放不下，且它们天然分组时（File、Edit、View、Go、Help，或 Deploys、Services、Logs），就用它：标题保持简短可见，而每条命令都在其菜单中展示按键。对于单独一组命令，一个 [`menu`](#menu) 按钮就够了。

这些菜单就是 [`menu`](#menu) 的弹出层：同样的行（图标、按键、勾选标记、单选组、子菜单、分隔线、标题、丰富两行行、禁用行和危险行），同样的磨砂面板。

用指针操作时，它的行为像菜单栏：单击标题会打开其菜单；当某个菜单已打开时，将指针停在另一个标题上会切换到该菜单；单击已打开菜单的标题，或在已打开菜单外的任意位置按下，会关闭它；选择一行也会关闭它。所有这些都会立即显示，并作为 `toggle` 事件报告给你。按键仍归你的程序：从你的按键处理器驱动 `open`（以及 `active`，即高亮行）。

两种外观，由 `variant` 决定：

- `strip`（默认）：安静的文本条带，带一条细边线，高 30px，宽度与容器相同，用于应用的头部行或停靠栏。打开的标题位于柔和的灰色胶囊上。在停靠栏中，菜单向上打开。
- `pill`：悬浮的玻璃胶囊，高 40px，宽度仅与其标题相同，前导为应用的标志（`icon`，用强调色）。打开的标题以强调色着色。

**构建：** `tern.ui.node("menubar", { menus = { … } })`。没有专用构建器。

```lua
local ui = tern.ui

ui.node("menubar", {
	key = "bar",
	open = state.menu,
	active = state.row,
	menus = {
		{ id = "file", label = "File", items = {
			{ id = "new", label = "New window", keys = { "cmd", "N" } },
			{ id = "open", label = "Open…", keys = { "cmd", "O" } },
			"-",
			{ id = "close", label = "Close", keys = { "cmd", "W" } },
		} },
		{ id = "view", label = "View", items = {
			{ id = "zoom-in", label = "Zoom in", keys = { "cmd", "+" } },
			{ id = "zoom-out", label = "Zoom out", keys = { "cmd", "-" } },
			"-",
			{ id = "sidebar", label = "Sidebar", checked = state.sidebar },
		} },
		{ id = "help", label = "Help", items = { { id = "docs", label = "Documentation" } } },
	},
})

-- event(state, ev, cx)
if ev.id == "main.bar" then
	if ev.ev == "toggle" then
		state.menu = ev.open and ev.item or nil
	elseif ev.ev == "action" then
		state.menu = nil
		run(ev.item, ev.act, ev.checked)
	end
end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menubar.light.png" srcset="/figures/elements-lists-menubar.light.png 2x" alt="一条细线条带，包含菜单标题 File、Edit、View、Go 和 Help；View 位于灰色胶囊上，其菜单悬挂于下方：带按键的 Zoom in、Zoom out（高亮）和 Actual size，一条分隔线，然后是带强调色勾选标记的 Sidebar 和 Status bar">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menubar.dark.png" srcset="/figures/elements-lists-menubar.dark.png 2x" alt="一条细线条带，包含菜单标题 File、Edit、View、Go 和 Help；View 位于灰色胶囊上，其菜单悬挂于下方：带按键的 Zoom in、Zoom out（高亮）和 Actual size，一条分隔线，然后是带强调色勾选标记的 Sidebar 和 Status bar">
<figcaption>该条带，<code>open = "view"</code> 且 <code>active = "zoom-out"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menubar-pill.light.png" srcset="/figures/elements-lists-menubar-pill.light.png 2x" alt="一个悬浮玻璃胶囊，前导为着色圆盘上的强调色闪电标志，包含 Deploys、Services、Logs 和 Settings；Services 以强调色着色，其下方菜单列出带图标的 All services、Degraded 和 Paused，一条分隔线，以及带按键 N 的 New service…">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menubar-pill.dark.png" srcset="/figures/elements-lists-menubar-pill.dark.png 2x" alt="一个悬浮玻璃胶囊，前导为着色圆盘上的强调色闪电标志，包含 Deploys、Services、Logs 和 Settings；Services 以强调色着色，其下方菜单列出带图标的 All services、Degraded 和 Paused，一条分隔线，以及带按键 N 的 New service…">
<figcaption><code>variant = "pill"</code>，<code>icon = "bolt"</code> 且 <code>open = "services"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menubar-closed.light.png" srcset="/figures/elements-lists-menubar-closed.light.png 2x" alt="两个关闭的菜单栏：带 File、Edit、View、Go 和 Help 的细线条带，其下是带闪电标志、Deploys、Services、Logs 和 Settings 的玻璃胶囊">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menubar-closed.dark.png" srcset="/figures/elements-lists-menubar-closed.dark.png 2x" alt="两个关闭的菜单栏：带 File、Edit、View、Go 和 Help 的细线条带，其下是带闪电标志、Deploys、Services、Logs 和 Settings 的玻璃胶囊">
<figcaption>两种外观都已关闭。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-menubar-dock.light.png" srcset="/figures/elements-lists-menubar-dock.light.png 2x" alt="底部停靠栏中的条带，File 已打开；其菜单在记录上方向上打开：New window、Open…（高亮）、一条分隔线和 Close，每项都带按键">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-menubar-dock.dark.png" srcset="/figures/elements-lists-menubar-dock.dark.png 2x" alt="底部停靠栏中的条带，File 已打开；其菜单在记录上方向上打开：New window、Open…（高亮）、一条分隔线和 Close，每项都带按键">
<figcaption>在停靠栏中，菜单向上打开。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `menus` | `{ {id: string, label?: string, items: { item }} }` | `{}` | 按顺序排列的菜单。`id` 在事件和 `open` 中指明该菜单；没有 `id` 的条目会被跳过。`label` 是其标题（默认：`id`）。`items` 是 [`menu`](#menu) 条目：项对象、`"-"` 表示分隔线、`{header}` 表示分区标题 |
| `variant` | `"strip"` \| `"pill"` | `"strip"` | 外观（`data-variant`）；其他值按 `"strip"` 处理 |
| `icon` | `string` | 无 | 绘制在标题之前作为应用标志的图标名称（`.sf-mb-mark`，装饰性）。在 `pill` 下为强调色、位于强调色着色的 30px 圆盘上；在 `strip` 下为裸露的 `--t2`。未知名称不绘制任何内容 |
| `open` | `string` | 无 | 显示为打开的菜单的 `id`。其变化优先于指针所做的；当它保持不变时，指针的打开和关闭结果成立。没有菜单拥有的 `id`（或 `""`）不打开任何内容 |
| `active` | `string` | 无 | 打开菜单中高亮行的 `id`（你的键盘光标）；沿途保持其打开的子菜单 |

**子节点：** 无（忽略）。

| 变体 | 外观 | 位置 |
| --- | --- | --- |
| `strip` | 30px 细线条带，全宽，24px 标题；打开的标题位于 `--l2` 胶囊上 | 应用的头部行、停靠栏（在那里菜单向上打开） |
| `pill` | 40px 磨砂胶囊，宽度仅与标题相同，30px 胶囊状标题，一个强调色标志；打开的标题以强调色着色 | 悬浮在应用之上，在 `justify = "center"` 的 `row` 中居中 |

**事件：**

| 事件 | 载荷 | 何时 |
| --- | --- | --- |
| `toggle` | `{ev = "toggle", id, item = <menu id>, open = true}` | 单击已关闭的标题会打开其菜单，或当菜单已打开时指针停在另一个标题上（一个事件：打开一个菜单会关闭另一个） |
| `toggle` | `{ev = "toggle", id, item = <menu id>, open = false}` | 单击已打开菜单的标题、在已打开菜单外按下，或选择，会关闭它 |
| `action` | `{ev = "action", id, act = <row id>, item = <menu id>, checked?}` | 单击启用的行；对勾选行 `checked` 是该行的新状态（已翻转），对单选行为 `true`（其组内其他项关闭）。随后是菜单的 `toggle`，`open = false` |

禁用的行、标题和分隔线不发送任何内容；带子菜单的行会打开它。在已关闭或以 `listen = false` 打开的界面上，该栏会绘制（包括 `open` 指定的菜单）但指针不打开、不关闭、不选择任何内容，也不发送任何内容。

**键盘：** 该栏从不获取焦点。典型模型：某个键（F10，或像 macOS 那样的 ⌃F2）把 `open` 设为第一个菜单；←/→ 在菜单间移动 `open`；↑/↓ 在打开菜单的各行间移动 `active`；Enter 运行 `active`（给自己发送命令并清除 `open`）；Escape 清除 `open`。把 `toggle` 镜像到 `open`，使指针与按键保持一致。

**样式：**

```html
<div class="sf sf-menubar open" data-id="main.bar" data-variant="strip" role="menubar">
	<span class="sf-mb-mark" aria-hidden="true"><svg class="ico">…</svg></span>
	<span class="sf-mb-menu sf-menu-anchor" data-menu="file">
		<span class="sf-mb-title" role="menuitem" aria-haspopup="menu" aria-expanded="false">File</span>
		<div class="sf-menu-pop" role="menu" data-variant="default" data-align="start">…</div>
	</span>
	<span class="sf-mb-menu sf-menu-anchor open" data-menu="view">
		<span class="sf-mb-title" role="menuitem" aria-haspopup="menu" aria-expanded="true">View</span>
		<div class="sf-menu-pop" role="menu" data-variant="default" data-align="start">…</div>
	</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-menubar`、`.sf-menubar[data-variant='pill']` |
| 有菜单打开 | `.sf-menubar.open` |
| 应用标志 | `.sf-mb-mark` |
| 标题及其菜单 | `.sf-mb-menu`、`.sf-mb-menu[data-menu='view']` |
| 打开的那个 | `.sf-mb-menu.open` |
| 一个标题 | `.sf-mb-title`、`.sf-mb-title[aria-expanded='true']` |
| 一个菜单 | `.sf-mb-menu > .sf-menu-pop`（其行：见 [`menu`](#menu)） |

标题使用 `400 13px` 无衬线字体（在等宽区域中也一样），颜色 `--t1`；悬停增加 `--l1`，按下增加 `--l2`。条带中的标题高 24px、圆角 6px，位于高 30px、圆角 8px 且带 `--l2` 细边线的条带中；打开的标题位于 `--l2` 上。胶囊是 `--pop-bg` 磨砂玻璃，带 `--l2` 边框和柔和阴影，其标题为 30px 的胶囊；打开的标题为强调色 12% 上的 `--accent-ink`。每个菜单都会被绘制，但只显示打开的那个（否则 `display: none`），位于条带下方 7px 处（胶囊下方 10px），带弹出层的出现动画。在减少动态效果、`.sf-still` 和 `.sf-paused` 下，过渡和出现动画关闭。

## `tabs`

一排位于细线上的标签；激活的标签以强调色加下划线。条带不滚动：超出其宽度的标签会被裁剪。激活标签归你：单击会发送 `select`，只有当你发来新的 `active` 时条带才改变。

带下划线的条带是页面的导航：在拥有两个以上面板的应用中，在头部行和统计下方放一条条带，每个视图一个标签（以名称显示，在有用处附上柔和的计数），其下只渲染激活视图，占满全宽。在 `select` 时切换视图，并从你的按键处理器响应 Tab/⇧Tab（或 `[`/`]`），并在键图例中说明（见 [设计视图](../guides/design.md#page-structure)）。

使用 `variant = "segmented"` 时，条带变为分段控件：一个小凹槽承载各标签作为分段，激活的那个凸起在卡片表面上。它按标签尺寸调整而非拉伸。它从视图的工具栏行（左侧一条柔和说明，右侧控件）或卡片头部（其 [`end`](layout.md#card)）过滤或切换单个视图显示的内容；绝不要用作第二条导航条带（见 [设计视图](../guides/design.md#a-view-table-and-detail)）。

**构建：** `tern.ui.node("tabs", { items = { … }, active = "…" })`。没有专用构建器。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ {id: string, label: Spans} }` | `{}` | 按顺序排列的标签。没有 `id` 的条目会被跳过 |
| `active` | `string` | 无 | 激活标签的 `id`（`.on`、`aria-selected="true"`） |
| `variant` | `"underline"` \| `"segmented"` | `"underline"` | 外观。`"segmented"` 添加类 `seg`；其他值按 `"underline"` 处理 |

**子节点：** 无（忽略）。

**事件：** 单击标签会发送 `{ev = "select", id = <tabs node id>,
item = <tab id>}`。`item` 是来自 `items` 的标签 `id`，不是节点 id。

**样式：**

```html
<div class="sf sf-tabs" data-id="main.tabs" role="tablist">
	<div class="sf-tab on" role="tab" aria-selected="true" data-tab="files">Files</div>
	<div class="sf-tab" role="tab" aria-selected="false" data-tab="commits">Commits</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-tabs` |
| 一个标签 | `.sf-tab`、`.sf-tab[data-tab='files']` |
| 激活标签 | `.sf-tab.on`、`.sf-tab[aria-selected='true']` |
| 分段条带 | `.sf-tabs.seg` |

条带以 12px 使用 `--sans`；未激活标签为 `--t3`，悬停增加 `--l1`，激活下划线为 `--accent`，细线为 `--l2`。在减少动态效果下过渡关闭。

分段条带高 28px，内边距 2px，圆角 9px，背景 `--l1`，带 `--l1` 细边线。每个标签高 24px，`padding: 0 10px`，圆角 7px，`500 12.5px` 无衬线字体，颜色 `--t3`；激活标签为 `--card`（深色下为 `--raise`）上的 `--t1`，带柔和阴影和 `--l1` 边框。每个标签都显示手形指针。

```lua
local ui = tern.ui

ui.node("tabs", {
	key = "tabs",
	active = state.tab,
	items = {
		{ id = "files", label = "Files" },
		{ id = "commits", label = { ui.span("Commits "), ui.span("12", "muted") } },
		{ id = "checks", label = "Checks" },
	},
})

-- event(state, ev, cx): render only the active view
-- if ev.ev == "select" and ev.id == "main.tabs" then state.tab = ev.item end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-tabs.light.png" srcset="/figures/elements-lists-tabs.light.png 2x" alt="一条标签条带，Files 激活并以强调色加下划线，Commits 12 和 Checks 柔和的位于细线之上">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-tabs.dark.png" srcset="/figures/elements-lists-tabs.dark.png 2x" alt="一条标签条带，Files 激活并以强调色加下划线，Commits 12 和 Checks 柔和的位于细线之上">
<figcaption>该条带，<code>active = "files"</code>。</figcaption>
</figure>

视图工具栏行中的分段过滤器，位于它所过滤的表格上方：

```lua
ui.node("col", { key = "jobs" }, {
	ui.node("row", { key = "bar", justify = "between", align = "center" }, {
		ui.text({ ui.span(#shown(state) .. " of " .. #state.jobs .. " jobs", "muted") }),
		ui.node("tabs", {
			key = "filter",
			variant = "segmented",
			active = state.filter,
			items = {
				{ id = "all", label = "All" },
				{ id = "failed", label = "Failed" },
				{ id = "running", label = "Running" },
			},
		}),
	}),
	jobs_table(state),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-tabs-segmented.light.png" srcset="/figures/elements-lists-tabs-segmented.light.png 2x" alt="一行工具栏，左侧是柔和的 2 of 14 jobs 文字，右侧是分段控件（灰色凹槽中的 All、Failed 和 Running，Failed 凸起在白色分段上），下方是包含两个失败作业、带红点和等宽时间的表格">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-tabs-segmented.dark.png" srcset="/figures/elements-lists-tabs-segmented.dark.png 2x" alt="一行工具栏，左侧是柔和的 2 of 14 jobs 文字，右侧是分段控件（灰色凹槽中的 All、Failed 和 Running，Failed 凸起在白色分段上），下方是包含两个失败作业、带红点和等宽时间的表格">
<figcaption><code>variant = "segmented"</code> 且 <code>active = "failed"</code>，位于它所过滤的表格上方的工具栏行中。</figcaption>
</figure>

## `nav`

一个导航栏：应用的各个版块，激活的那个被标记，带有子页面的项会打开其子页面菜单。当某个版块是一组内容（Deploys → Production、Previews、History）而不是单个视图时，就用它；一排平铺的视图应使用 [`tabs`](#tabs)。

两种外观：

- `variant = "pills"`（默认）：各项位于一个小凹槽中，激活的那个凸起在卡片表面上，像分段标签那样。带子项的项显示一个下箭头，并在其下方打开紧凑菜单（[`menu`](#menu) 种类的行：图标、标签、右侧柔和的等宽详情）。它按项尺寸调整；把它放在工具栏行或页面头部。
- `variant = "links"`：细线上的文本链接，激活项下方有一条强调色下划线，会滑动到下一个激活链接。带子项的项会打开一个两栏的丰富条目面板：图标方块、标题和一行描述。它横跨容器宽度；在头部行下方用作页面导航。

激活项归你：单击没有子项的项，或单击子项，会立即标记它并发送 `select`；你在 `active` 中回传它。单击带子项的项会在本地打开其菜单（或再次关闭），不发送任何内容。当 `active` 是子项的 id 时，其父项显示为激活，且该子项在打开的菜单中被标记。

当程序把 `active` 或 `open` 改成与上次发送的不同的值时，它的值优先于用户本地的选择或打开/关闭；再次发送相同的值会保留用户的选择。在以 `listen = false` 打开（或已关闭）的界面上，导航会绘制但单击既不翻转也不发送。

**构建：** `tern.ui.node("nav", { items = { … }, active = "…" })`。没有专用构建器。

```lua
local ui = tern.ui

ui.node("nav", {
	key = "nav",
	variant = "links",
	active = state.page,
	open = state.menu, -- the item whose panel shows, driven by your keys
	items = {
		{ id = "overview", label = "Overview" },
		{ id = "deploys", label = "Deploys", items = {
			{ id = "production", label = "Production", detail = "Live releases, by region", icon = "rocket" },
			{ id = "history", label = "History", detail = "Every release, rollbacks", icon = "history" },
			{ id = "previews", label = "Previews", detail = "One per open pull request", icon = "eye" },
			{ id = "hooks", label = "Hooks", detail = "Run checks before a promote", icon = "bolt" },
		} },
		{ id = "usage", label = "Usage" },
		{ id = "issues", label = "Issues", count = 3 },
	},
})

-- event(state, ev, cx)
-- if ev.ev == "select" and ev.id == "main.nav" then state.page = ev.item end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-nav.light.png" srcset="/figures/elements-lists-nav.light.png 2x" alt="灰色凹槽中的胶囊：Overview、带下箭头并凸起在白色表面上的 Deploys、Usage，以及带计数 3 的 Issues；Deploys 下方一个紧凑菜单列出 Production（已标记）、带柔和 12 的 Previews 和 History，每项都带图标">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-nav.dark.png" srcset="/figures/elements-lists-nav.dark.png 2x" alt="灰色凹槽中的胶囊：Overview、带下箭头并凸起在白色表面上的 Deploys、Usage，以及带计数 3 的 Issues；Deploys 下方一个紧凑菜单列出 Production（已标记）、带柔和 12 的 Previews 和 History，每项都带图标">
<figcaption>默认的 <code>pills</code>，<code>open</code> 在 Deploys 上，且激活子项被标记。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-nav-links.light.png" srcset="/figures/elements-lists-nav-links.light.png 2x" alt="细线上的文本链接 Overview、Deploys、Usage、Issues 3 和 Settings，Deploys 以强调色加下划线且其下箭头朝上；其下方是一个包含四个条目的两栏面板，每个都是一个带标题和柔和描述的图标方块：Production、History、Previews 和 Hooks">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-nav-links.dark.png" srcset="/figures/elements-lists-nav-links.dark.png 2x" alt="细线上的文本链接 Overview、Deploys、Usage、Issues 3 和 Settings，Deploys 以强调色加下划线且其下箭头朝上；其下方是一个包含四个条目的两栏面板，每个都是一个带标题和柔和描述的图标方块：Production、History、Previews 和 Hooks">
<figcaption><code>variant = "links"</code>，其丰富条目面板已打开。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-nav-closed.light.png" srcset="/figures/elements-lists-nav-closed.light.png 2x" alt="两个关闭的导航：胶囊中 Usage 凸起、Issues 计数 128；带图标的链接，Issues 激活并带强调色计数和下划线">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-nav-closed.dark.png" srcset="/figures/elements-lists-nav-closed.dark.png 2x" alt="两个关闭的导航：胶囊中 Usage 凸起、Issues 计数 128；带图标的链接，Issues 激活并带强调色计数和下划线">
<figcaption>两种外观都已关闭，带图标和计数。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ {id: string, label?: string, icon?: string, count?: string \| number, items?: { {id: string, label?: string, detail?: string \| number, icon?: string} }} }` | `{}` | 按顺序排列的项。没有 `id` 的条目会被跳过；`label` 默认为 `id`。`icon` 是 Tern 图标名称（同 [`icon`](data.md#icon) 种类）。`count` 显示为标签后的小等宽胶囊（激活项上为强调色着色）。`items` 非空的项有子项：它显示下箭头并打开菜单，而不是被选中。子项的 `detail` 在 `pills` 菜单中是右对齐的柔和注释，在 `links` 面板中是描述行；其 `icon` 引导菜单行，或填充面板条目的方块 |
| `active` | `string` | 无 | 激活项或子项的 `id`。子项的 id 也会把其父项标记为激活 |
| `open` | `string` | 无 | 显示其菜单或面板的项（带子项）的 `id`。其他值不显示任何内容 |
| `variant` | `"pills"` \| `"links"` | `"pills"` | 外观；其他值按 `"pills"` 处理 |

**子节点：** 无（忽略）。

| 变体 | 外观 | 子项打开方式 |
| --- | --- | --- |
| `pills` | 凹槽中的胶囊，激活的那个凸起 | 项下方的紧凑菜单（`menu` 种类的行） |
| `links` | 细线上的文本链接，激活项下方有滑动的强调色下划线 | 两栏条目面板：图标方块、标题、描述 |

**事件：**

| 事件 | 载荷 | 何时 |
| --- | --- | --- |
| `select` | `{ev = "select", id = <nav node id>, item = <item or sub-item id>}` | 单击没有子项的项，或单击子项。界面不监听时不发送 |

打开或关闭菜单不发送任何内容；如果你驱动 `open`，请保留自己的状态并发送它。

**键盘：** 节点从不获取焦点。从你的按键处理器驱动导航：用 ←/→（或 Tab/⇧Tab）移动 `active`，用 ↓ 或 Enter 通过发送 `open = <item id>` 打开激活项的菜单，用 ↑/↓ 在其子项间移动 `active`，用 Escape 通过发送 `open = nil` 关闭。在你的键图例中说明。

**样式：**

```html
<div class="sf sf-nav" data-id="main.nav" data-variant="links">
	<div class="sf-nav-bar inked" role="menubar">
		<div class="sf-nav-item" role="menuitem" data-item="overview"><span class="sf-nav-label">Overview</span></div>
		<div class="sf-nav-item on open" role="menuitem" data-item="deploys" aria-current="page" aria-haspopup="menu" aria-expanded="true">
			<span class="sf-nav-label">Deploys</span><span class="sf-nav-chev">…</span>
		</div>
		<div class="sf-nav-item" role="menuitem" data-item="issues">
			<span class="sf-nav-label">Issues</span><span class="sf-nav-count">3</span>
		</div>
		<span class="sf-nav-ink" aria-hidden="true"></span>
	</div>
	<div class="sf-nav-pop" role="menu" aria-label="Deploys" data-for="deploys">
		<div class="sf-nav-entry" role="menuitem" data-sub="production">
			<span class="sf-nav-tile">…</span>
			<span class="sf-nav-text"><span class="sf-nav-title">Production</span><span class="sf-nav-detail">Live releases, by region</span></span>
		</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-nav`、`.sf-nav[data-variant='pills' \| 'links']` |
| 导航栏 | `.sf-nav-bar`（`role=menubar`） |
| 一个项 | `.sf-nav-item`、`.sf-nav-item[data-item='deploys']` |
| 激活项 | `.sf-nav-item.on`、`.sf-nav-item[aria-current='page']` |
| 菜单已打开的项 | `.sf-nav-item.open`、`[aria-expanded='true']` |
| 项部件 | `.sf-nav-ico`、`.sf-nav-label`、`.sf-nav-count`、`.sf-nav-chev` |
| 下划线（`links`） | `.sf-nav-ink`（由栏上的 `--ink-x` / `--ink-w` 定位） |
| 胶囊菜单 | `.sf-nav-item .sf-menu-pop`（[`menu`](#menu) 种类的类名） |
| 链接面板 | `.sf-nav-pop`，其条目 `.sf-nav-entry[data-sub]`、`.sf-nav-entry.on`、`.sf-nav-tile`、`.sf-nav-title`、`.sf-nav-detail` |
| 任一菜单打开 | `.sf-nav.has-pop` |

项使用 `--sans`，`500 13px`，未激活为 `--t3`，悬停和激活为 `--t1`。胶囊：高 26px，位于内边距 3px、圆角 11px、背景 `--l1` 的凹槽中；激活胶囊为 `--card`（深色下为 `--raise`），带柔和阴影。链接：高 36px，位于 `--l2` 细线之上；2px 的 `--accent` 下划线在 0.28s 内滑动。计数是 `--chip-bg` 上的等宽 10.5px 胶囊，激活时以强调色着色。面板是 `--pop-bg` 玻璃卡片，带 `--r-card` 圆角，条目宽 236px、分两栏，32px 图标方块在悬停时变为强调色。在 `.sf-still`、`.sf-paused` 和减少动态效果下，过渡和打开动画关闭。

## `breadcrumb`

从根到用户当前位置的路径：一个组织、一个项目、一个环境；一条文件夹路径。除最后一个外的每个面包屑都会把用户带回该层。当视图位于层级深处时，在页面的头部行中使用它；在平级视图之间切换则使用 [`tabs`](#tabs) 或 [`nav`](#nav)。

两种外观：

- `variant = "chevron"`（默认）：无衬线面包屑，可带前导图标，面包屑之间有下箭头。悬停的面包屑位于柔和胶囊上；最后一个面包屑，即当前位置，使用完整墨色。
- `variant = "path"`：Tern 窗格标题风格的等宽路径，暗色父级之间有 `/`，叶子节点加粗。不绘制图标。当各步骤是文件路径、键路径或 URL 时使用它。

使用 `max` 时，超过 `max` 个面包屑的路径保留第一个面包屑和最后 `max - 1` 个（`max` 为 `1` 时仅保留最后一个），并把中间部分折叠为一个“…”胶囊。单击该胶囊会打开被折叠面包屑的菜单（[`menu`](#menu) 种类的弹出层：它们的图标和标签；`path` 外观下为密集行）；选择其中一个会为它发送 `select`，就像单击显示的面包屑一样，并关闭菜单。

最后一个面包屑是当前位置：它具有 `aria-current="page"`，单击它不发送任何内容。单击任何其他面包屑会以其 `id` 发送 `select`；由你导航并发送新的路径。带 `href` 的面包屑会在 ⌘-单击时打开该链接，与通用 [`href`](index.md#props-every-node-takes) 的行为相同（普通单击仍然选中）。对其面包屑来说过长的标签（面包屑上限 220px，在行变窄时收缩，当前项最后收缩）会丢失中间部分，如 `observabi…ay-ingest`，保留两端；完整标签是它的工具提示。

菜单在本地打开和关闭：单击“…”，在其外部按下，或选择。当程序把 `open` 改成与上次发送不同的值时，它的值优先于用户的；再次发送相同的值会保留用户的选择。在以 `listen = false` 打开（或已关闭）的界面上，面包屑会绘制，但胶囊不会打开其菜单，也不发送任何内容。

**构建：** `tern.ui.node("breadcrumb", { items = { … } })`。没有专用构建器。

```lua
local ui = tern.ui

ui.node("breadcrumb", {
	key = "where",
	max = 4,
	items = {
		{ id = "acme", label = "acme", icon = "folder" },
		{ id = "infra", label = "infra", icon = "folder" },
		{ id = "k8s", label = "k8s", icon = "folder" },
		{ id = "clusters", label = "clusters" },
		{ id = "prod-eu", label = "prod-eu", href = "https://console.acme.dev/clusters/prod-eu" },
	},
})

-- event(state, ev, cx)
-- if ev.ev == "select" and ev.id == "main.where" then go_to(state, ev.item) end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-breadcrumb.light.png" srcset="/figures/elements-lists-breadcrumb.light.png 2x" alt="三条路径。一个文件夹图标，然后是 acme › infra › clusters › prod-eu，clusters 位于柔和的灰色胶囊上，prod-eu 使用完整墨色；一个主页图标加 Home，一个文档图标加 Guides，然后是 Deploying with Tern；以及等宽路径 acme / infra / clusters / prod-eu，父级暗色，叶子节点加粗">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-breadcrumb.dark.png" srcset="/figures/elements-lists-breadcrumb.dark.png 2x" alt="三条路径。一个文件夹图标，然后是 acme › infra › clusters › prod-eu，clusters 位于柔和的灰色胶囊上，prod-eu 使用完整墨色；一个主页图标加 Home，一个文档图标加 Guides，然后是 Deploying with Tern；以及等宽路径 acme / infra / clusters / prod-eu，父级暗色，叶子节点加粗">
<figcaption>默认的 <code>chevron</code> 外观（<code>active</code> 在 clusters 上会绘制其胶囊），以及 <code>variant = "path"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-breadcrumb-collapsed.light.png" srcset="/figures/elements-lists-breadcrumb-collapsed.light.png 2x" alt="等宽路径 work / … / src；其下是 acme › … › clusters › prod-eu，… 胶囊着色，其下方菜单列出带文件夹图标的 infra（高亮）和 k8s">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-breadcrumb-collapsed.dark.png" srcset="/figures/elements-lists-breadcrumb-collapsed.dark.png 2x" alt="等宽路径 work / … / src；其下是 acme › … › clusters › prod-eu，… 胶囊着色，其下方菜单列出带文件夹图标的 infra（高亮）和 k8s">
<figcaption>由 <code>max = 2</code> 折叠的 <code>path</code>，以及 <code>max = 3</code> 且折叠的菜单 <code>open</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-breadcrumb-long.light.png" srcset="/figures/elements-lists-breadcrumb-long.light.png 2x" alt="窄栏中的两条路径，其长标签在中间用省略号截断，保留每个名称的开头和结尾">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-breadcrumb-long.dark.png" srcset="/figures/elements-lists-breadcrumb-long.dark.png 2x" alt="窄栏中的两条路径，其长标签在中间用省略号截断，保留每个名称的开头和结尾">
<figcaption>长标签丢失中间部分；完整标签是面包屑的工具提示。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ {id: string \| number, label?: string, icon?: string, href?: string} }` | `{}` | 路径，根在前；最后一项是当前位置。没有 `id` 的条目会被跳过；`label` 默认为 `id`。`icon` 是 Tern 图标名称（同 [`icon`](data.md#icon) 种类），在 `chevron` 外观和折叠菜单中绘制在标签之前。`href` 是 URL 或路径，⌘-单击面包屑会打开它 |
| `variant` | `"chevron"` \| `"path"` | `"chevron"` | 外观；其他值按 `"chevron"` 处理 |
| `max` | `number` | 无 | 最多显示的面包屑数。更长的路径保留第一个面包屑和最后 `max - 1` 个（为 `1` 时仅保留最后一个），其余折叠进一个“…”菜单。未设置、`0` 或非数字：从不折叠 |
| `open` | `boolean` | `false` | 折叠的菜单是否显示（仅在存在折叠面包屑时）。在改变时优先于用户的打开或关闭 |
| `active` | `string` | 无 | 你键盘光标下的面包屑 `id`：显示的面包屑绘制其悬停胶囊，被折叠的则是菜单中的高亮行。从不是最后一个面包屑 |

**子节点：** 无（忽略）。

| 变体 | 外观 |
| --- | --- |
| `chevron` | 无衬线 13px 面包屑，高 24px，可选 14px 图标，`›` 下箭头；悬停时柔和胶囊；当前面包屑为完整墨色、字重 500 |
| `path` | 等宽 12.5px，父级之间为 `--t3` 的 `/`，叶子为字重 550 的 `--t1`；无图标；更淡的悬停胶囊 |

**事件：**

| 事件 | 载荷 | 何时 |
| --- | --- | --- |
| `select` | `{ev = "select", id = <breadcrumb node id>, item = <crumb id>}` | 单击非最后一个面包屑，或单击菜单中被折叠的面包屑。对带 `href` 面包屑的 ⌘-单击不发送（那会打开链接），界面不监听时也不发送 |

打开或关闭菜单不发送任何内容；如果你驱动 `open`，请保留自己的状态。

**键盘：** 节点从不获取焦点。从你的按键处理器驱动面包屑：用 ←/→ 沿面包屑移动 `active`（一旦你发送 `open = true`，它会在菜单内高亮被折叠的那些），并在 Enter 时像 `select` 那样导航到 `active`；用 Escape 通过发送 `open = false` 关闭菜单。在你的键图例中说明。

**样式：**

```html
<div class="sf sf-breadcrumb" data-id="main.where" data-variant="chevron" role="navigation" aria-label="Breadcrumb">
	<ol class="bc-list">
		<li class="bc-it">
			<button class="bc-crumb" data-item="acme"><span class="bc-ic" aria-hidden="true">…</span><span class="bc-lbl">acme</span></button>
		</li>
		<li class="bc-it bc-fold open sf-menu-anchor">
			<span class="bc-sep" aria-hidden="true">…</span>
			<button class="bc-more" aria-haspopup="menu" aria-expanded="true" aria-label="2 more crumbs">…</button>
			<div class="sf-menu-pop" role="menu" data-variant="default">…</div>
		</li>
		<li class="bc-it">
			<span class="bc-sep" aria-hidden="true">…</span>
			<button class="bc-crumb cur" data-item="prod-eu" aria-current="page"><span class="bc-lbl">prod-eu</span></button>
		</li>
	</ol>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-breadcrumb`、`.sf-breadcrumb[data-variant='chevron' \| 'path']` |
| 列表 | `.bc-list`，其各步 `.bc-it` |
| 一个面包屑 | `.bc-crumb`、`.bc-crumb[data-item='infra']`，带链接：`.bc-crumb[data-href]` |
| 当前面包屑 | `.bc-crumb.cur`、`[aria-current='page']` |
| 键盘光标 | `.bc-crumb.active` |
| 面包屑部件 | `.bc-ic`、`.bc-lbl` |
| 分隔符 | `.bc-sep` |
| 折叠 | `.bc-fold`（其菜单显示时加 `.open`），其胶囊 `.bc-more`（`[aria-expanded='true']`） |
| 折叠的菜单 | `.bc-fold .sf-menu-pop`（[`menu`](#menu) 种类的类名） |

面包屑为 `--t3`，当前为 `--t1`；分隔符为 `--t4`。悬停胶囊和光标为 `--l2`（`path` 中为 `--l1`），带 `--r-chip` 圆角和 0.97 的按下效果。“…”胶囊为 28×22，背景 `--l1`，悬停或打开时为 `--l2`。标签上限 220px。在 `.sf-still`、`.sf-paused` 和减少动态效果下，过渡和按下缩放关闭。

## `pager`

分页表格或列表下方的控件。你发送页码和计数；Tern 绘制三种外观之一，并在用户翻页时告诉你。当视图显示更大内容的某一薄片时都可用它：`range`（默认）是紧凑的表格脚注，`pages` 让人可以跳到某一页，`more` 用于结组一个随用户请求而增长的列表（一份日志、一条信息流、提交记录）。

- **`range`**：等宽的“12–24 of 312”，计数加粗、文字变暗，然后是合于一个 28px 胶囊中的 ‹ ›。在全宽布局（`col` 或区域的 `main`）中箭头位于右边缘；在 `row` 中它只有内容那么宽。每个箭头在达到边界时禁用。
- **`pages`**：‹ 1 2 3 4 5 … 26 ›，当前页为强调色着色的胶囊。超过七页时，条带始终有七个槽位：第一页和最后一页、当前页及其相邻页，以及每个被省略的连续区段一个“…”（`1 2 3 4 5 … 26`、`1 … 12 13 14 … 26`、`1 … 22 23 24 25 26`），每个槽位都与最宽的页码一样宽，因此翻页时箭头从不移动。有数千页时条带会变宽（四位数时约 440px）；那时更宜用 `range`。
- **`more`**：细线下方一条安静居中的行（像表格行那样），一个强调色的“Show 50 more”胶囊和柔和的“· 262 left”。把它紧接在它所结组的列表或表格之后放置。此处 `page` 统计已加载的页数：`size = 50`、`total = 312` 的第 1 页意味着已显示 50、剩余 262。在最后一页它只提供剩余的部分（“Show 12 more”）；一旦没有剩余，该行显示“All 312 shown”并且不发送任何内容。

**计数。** 页数为 `pages`，否则为 `total` 除以 `size`（向上取整）。`range` 需要 `total` 和 `size` 来显示项目范围；只有 `pages` 时它显示“Page 3 of 26”。没有任何计数时，`range` 和 `pages` 只有一页且两个箭头都关闭；`more` 会持续提供更多（“Show 100 more”，没有 `size` 时为“Show more”），直到你移除它。数字按千位分组（`1,048,576`）。

**钳制。** `page` 从 1 开始，并被钳制到页数范围内：`0` 视为 1，超出末页的页视为最后一页。Tern 发送的 `change` 事件始终在范围内。

**分页先在本地生效。** 单击箭头或页码胶囊会立即显示该页，并把页码作为 `value` 发送 `change`；你的程序加载该页并以 `page` 回应。在你的 `page` 改变之前，用户选择的页保持绘制（其他属性变化，例如 `loading`，也会保持它）；当你的 `page` 改变时，你的胜出。more 行本身不移动任何东西：它发送带 `act = "more"` 的 `action`，你的程序加载下一页并发送 `page + 1`。

**加载中。** `loading = true` 会显示一个旋转圆环：在范围之后、在当前页码的位置（其胶囊保持宽度），或在 more 行的下箭头位置，此时其文本读作“Loading…”并在 `loading` 消失前不发送任何内容。加载时箭头和胶囊仍可操作。

在已关闭或以 `listen = false` 打开的界面上，分页器会绘制但不翻页，也不发送任何内容。

**构建：** `tern.ui.node("pager", { page = …, total = …, size = … })`。没有专用构建器。

```lua
local ui = tern.ui
local SIZE = 25

-- view
return {
	main = ui.col({
		deploys_table(state.rows),
		ui.node("pager", {
			key = "pager",
			page = state.page,
			total = state.total,
			size = SIZE,
			label = "deployments",
			loading = state.loading,
		}),
	}),
}

-- event(state, ev, cx)
-- if ev.ev == "change" and ev.id == "main.pager" then
--   state.page = ev.value; state.loading = true; fetch(state.page, SIZE)
-- end
```

一条增长的信息流，由 more 行结组：

```lua
ui.node("col", { key = "log" }, {
	commit_list(state.commits),
	ui.node("pager", {
		key = "more",
		variant = "more",
		page = state.loaded,
		total = state.total,
		size = 50,
		label = "commits",
		loading = state.loading,
	}),
})

-- if ev.ev == "action" and ev.act == "more" then
--   state.loading = true; fetch_page(state.loaded + 1)
-- end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-pager.light.png" srcset="/figures/elements-lists-pager.light.png 2x" alt="三个分页器：左侧是等宽的 13–24 of 312 rows，右侧是合并的上一页和下一页胶囊；裸箭头之间的编号页 1 2 3 4 5 … 26，其中 3 在强调色着色的胶囊中；以及一个三行的 deployments 表格，由居中的强调色 Show 50 more 胶囊结组，其旁是柔和的 262 left">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-pager.dark.png" srcset="/figures/elements-lists-pager.dark.png 2x" alt="三个分页器：左侧是等宽的 13–24 of 312 rows，右侧是合并的上一页和下一页胶囊；裸箭头之间的编号页 1 2 3 4 5 … 26，其中 3 在强调色着色的胶囊中；以及一个三行的 deployments 表格，由居中的强调色 Show 50 more 胶囊结组，其旁是柔和的 262 left">
<figcaption>三种外观：<code>range</code>（默认）、<code>pages</code> 和结组表格的 <code>more</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-pager-range.light.png" srcset="/figures/elements-lists-pager-range.light.png 2x" alt="第一页上的范围分页器，上一页箭头变暗；一个中间页；312 中的最后一页 301–312 of 312，下一页箭头变暗；3 deployments 中的单页 1–3，两个箭头都变暗；一个巨大的 449,951–450,000 of 1,048,576；仅凭页数得出的 Page 3 of 26；范围之后带圆环的加载中分页器；以及空的 0 of 0 rows">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-pager-range.dark.png" srcset="/figures/elements-lists-pager-range.dark.png 2x" alt="第一页上的范围分页器，上一页箭头变暗；一个中间页；312 中的最后一页 301–312 of 312，下一页箭头变暗；3 deployments 中的单页 1–3，两个箭头都变暗；一个巨大的 449,951–450,000 of 1,048,576；仅凭页数得出的 Page 3 of 26；范围之后带圆环的加载中分页器；以及空的 0 of 0 rows">
<figcaption><code>range</code> 在各边界、极小和极大的总数、仅凭页数、<code>loading</code> 以及无内容可显示时。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-pager-pages.light.png" srcset="/figures/elements-lists-pager-pages.light.png 2x" alt="26 页的编号分页器，分别在第 1、3、13 和 26 页，每个都是七个槽位长，省略页码处有间隙，当前页在强调色胶囊中；三页且 2 为当前页；一页且两个箭头都变暗；超过一百万项的条带，1 … 262 263 264 … 525；以及当前胶囊中带旋转圆环的加载条带">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-pager-pages.dark.png" srcset="/figures/elements-lists-pager-pages.dark.png 2x" alt="26 页的编号分页器，分别在第 1、3、13 和 26 页，每个都是七个槽位长，省略页码处有间隙，当前页在强调色胶囊中；三页且 2 为当前页；一页且两个箭头都变暗；超过一百万项的条带，1 … 262 263 264 … 525；以及当前胶囊中带旋转圆环的加载条带">
<figcaption><code>pages</code>：在第一页、近页、中间页和最后一页的七槽窗口，页数少与多，以及 <code>loading</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-pager-more.light.png" srcset="/figures/elements-lists-pager-more.light.png 2x" alt="一个 deployments 表格由 Show 50 more 结组，剩余 262；一行加载中，带圆环，Loading… 旁是剩余 212；最后一页 Show 12 more commits，剩余 12；结尾灰色的 All 312 commits shown；Show more 且剩余 3 页；Show 100 more events 不带计数；以及巨大的 Show 50 more，剩余 598,576">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-pager-more.dark.png" srcset="/figures/elements-lists-pager-more.dark.png 2x" alt="一个 deployments 表格由 Show 50 more 结组，剩余 262；一行加载中，带圆环，Loading… 旁是剩余 212；最后一页 Show 12 more commits，剩余 12；结尾灰色的 All 312 commits shown；Show more 且剩余 3 页；Show 100 more events 不带计数；以及巨大的 Show 50 more，剩余 598,576">
<figcaption><code>more</code> 结组表格、加载中、在最后一页、已完成，以及计数部分或完全没有时。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"range"` \| `"pages"` \| `"more"` | `"range"` | 外观（见下）。未知值按 `"range"` 处理 |
| `page` | `number` | `1` | 当前页，从 1 开始，钳制到页数范围内。对 `more`，为迄今已加载的页数。变化优先于用户本地的页码 |
| `pages` | `number` | 由 `total` / `size` 得出 | 页数。计数上优先于 `total` / `size`；`0` 或缺失则回退到它们 |
| `total` | `number` | 无 | 项目数：`range` 显示“12–24 of 312”，`more` 统计剩余数量 |
| `size` | `number` | 无 | 每页的项目数。没有它时 `range` 把 `total` 分摊到 `pages` |
| `loading` | `boolean` | `false` | 一个旋转圆环（在范围之后、当前胶囊中、more 行中）和 `aria-busy`；more 行不发送任何内容 |
| `label` | `string` | 无 | 计数之后项目是什么的复数形式：“of 312 rows”、“Show 50 more commits”、“All 312 commits shown” |

[通用属性](index.md#props-every-node-takes) 适用（`key`、`aria`、`title`、`grow`、`min` 等）。没有 `aria` 时，`range` 或 `pages` 分页器是一个名为“Pagination”的 `navigation` 地标。

**子节点：** 无（忽略）。

**变体：**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `range` | “12–24 of 312”（等宽、表列）以及合于一个胶囊中的 ‹ › | 表格或列表的脚注；默认 |
| `pages` | ‹ 1 2 [3] 4 5 … 26 ›，当前页为强调色着色的胶囊，稳定的七槽窗口 | 当人们要跳到某一页时（搜索结果、文档索引） |
| `more` | “Show 50 more · 262 left”，居中而安静；结尾为“All 312 shown” | 按需增长的列表（日志、信息流、历史） |

**事件：**

| 事件 | 载荷 | 何时 |
| --- | --- | --- |
| `change` | `{ev = "change", id, value = <page>}`：页码，从 1 开始，在范围内 | 单击箭头或页码胶囊（`range`、`pages`）时；该页立即绘制 |
| `action` | `{ev = "action", id, act = "more"}` | 在未 `loading` 且未完成时单击 more 行（`more`） |

**键盘：** 分页器从不获取焦点：按键仍归你的程序。通过自行改变 `page` 从键盘翻页（←/→ 或 PgUp/PgDn 为上一页和下一页，Home/End 为第一页和最后一页），并在页面到达期间显示 `loading`。

**无障碍：** 箭头为 `role=button`，名为“Previous page”和“Next page”（在边界时 `aria-disabled`）；页码胶囊名为“Page N”，当前页带 `aria-current="page"`；间隙被隐藏。more 行是一个 `role=button`，其文本为名称。

**样式：**

| 目标 | 选择器 |
| --- | --- |
| 任一分页器 | `.sf-pager`、`.sf-pager[data-variant=range\|pages\|more]` |
| 一个箭头，在边界 | `.sf-pager-step.prev`、`.sf-pager-step.next`、`.sf-pager-step.off` |
| 范围文本 | `.sf-pager-range`（`.pre`、`.cur`、`.of`） |
| 合并的箭头 | `.sf-pager-steps`、`.sf-pager-sep` |
| 页码胶囊 | `.sf-pager-list`、`.sf-pager-pg`、`.sf-pager-pg.on`、`.sf-pager-pg.gap`、`.sf-pager-pg.busy` |
| more 行 | `.sf-pager-more`（`.busy`）、`.sf-pager-ic`、`.sf-pager-left`、`.sf-pager-done` |

文字使用 `--sans`，数字在任何区域都使用带表列数字的 `--mono`。箭头和胶囊为 28px，带 `--r-ctl` 圆角；悬停增加 `--l1`，按下立即缩小并回弹。当前胶囊为强调色 13% 着色上的 `--accent-ink`，带 24% 边框；禁用箭头为 `--t4`。more 胶囊为 `--accent-ink`，悬停时着色 10% 的 `--accent`。在减少动态效果和 `.sf-still` 下过渡停止。

## `picker`

一个数据优先的模态面板：你发送目录和要显示的内容，Tern 绘制带搜索头部、可选作用域列、标签行、事实列、虚拟化行、预览窗格和操作栏的玻璃面板。它为 omp（编码代理的模型选择器、会话选择器和设置）而构建，由 `omp-pickers.css` 设置样式，该样式表为每个界面加载，因此在插件区块中也看起来相同。

**从插件使用。** 它可在区块中工作，直接放在 `layer` 区域：该节点 *就是* 面板，定位在整个区块之上（`position: absolute; inset: 0`），位于变暗、模糊的背景之上。放在 `main` 或透镜中时，它改为覆盖其容器，通常不是你想要的。它不绘制真正的文本字段：搜索行显示你的 `query` 和一个绘制的光标，因此输入、方向键、Enter 和 Escape 必须在你区块的 `key` 处理器中处理，由它更新 `query`、`selected` 等。指针输入会作为事件到达（见下）。它是一个重量级组件；若想在你自己的布局中使用一个普通的可选列表，请用 [`list`](#list)。

### 布局与行为

- **尺寸。** `size = "lg"`（默认）是一个顶部居中的面板，最大 1120×760px，距顶部 28px。`"md"` 是调色板大小的面板，最大宽 680px、高 540px，距顶部 72px，只按其行所需的高度（在 `query` 收窄行时保持高度）。`"screen"` 填满界面，无背景、圆角或阴影。
- **窄面板。** 宽度小于 760px 时，作用域列折叠为一个头部按钮（`.narrow`），其菜单发送相同的 `scope` 动作，副标题隐藏。小于 980px 时侧边预览移到列表下方（`.pv-below-auto`）；小于 640px 时预览隐藏，计数也隐藏（`.pv-hide`）。`md` 面板只在没有 `query` 时显示副标题：此时头部是标题，副标题在其下的一行。
- **行**按每种布局的固定高度虚拟化：`rows` 36px、`cards` 54px、`timeline` 26px（`node = "user"` 时为 34px）、`tree` 24px；组标题 32px。一条选择条（`.pk-selbar`）在行间滑动。第一个可见行的组会粘在顶部（`.pk-sticky`）。`hits` 匹配在标签中以粗体绘制，不带 `list` 使用的着色。
- **保持选中项可见。** 列表在以下时机滚动到选中项：打开时、布局改变时、`selected` 改变时，以及选中项可见时行发生改变时。读者已滚离的列表会在更新中保持不变。
- **事实列**按 `priority` 从低到高隐藏，直到标签仍保有 260px。`text` 列会在标签留出的空间中增长以容纳其最宽的值（最多 320px），并在任何列隐藏之前先缩回其默认宽度；仍被截断的值会作为该事实的工具提示完整显示。
- **头部 `esc`。** 只有当没有任何动作的 `keys` 中含 `"esc"` 或 `"escape"` 时，头部的 `esc` 键帽才显示；此时该动作的栏按钮代替它。
- **操作栏折叠。** 当栏的按钮溢出时，绑定到 Escape 的动作（除非它是 `primary`）移入头部的 `esc` 按钮（`.fold-esc`），然后根节点还会得到 `.fold-keys`；宽度恢复时展开。
- **按钮只显示标签。** 栏按钮说明它做什么；其按键在工具提示中（`Select  ⏎`），不绘制在按钮上。确认条的按钮响应 ⏎ 和 esc 但不绘制它们。Omp 的 Console 聊天样式会把按键再次绘制为 TUI 的键图例。
- **动态效果。** 面板会动画进入，改变的行错开进入（最多 8 行，间隔 24ms），栏事实在首次显示时从零增长。在 `.sf-still` 或 `prefers-reduced-motion` 下这些关闭。

**构建：** `tern.ui.node("picker", props, preview_children)`。没有专用构建器。

### 面板属性

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `size` | `"md"` \| `"lg"` \| `"screen"` | `"lg"` | 面板尺寸（见上）。其他值回退到 `"lg"` |
| `layout` | `"rows"` \| `"cards"` \| `"timeline"` \| `"tree"` | `"rows"` | 行模板。`cards` 把 `detail` 放在单独一行；`timeline` 每行绘制一个节点；`tree` 绘制深度引导线和展开下箭头 |
| `preview` | `"side"` \| `"below"` \| `"none"` | `"side"`，`md` 时为 `"none"` | 预览窗格的位置 |
| `title` | Spans | 无 | 标题（不是通用工具提示）。没有它时头部只有图标和搜索（`.no-title`）；此时面板的无障碍名称为 `placeholder`，否则为 `noun` |
| `subtitle` | Spans | 无 | 标题的第二部分 |
| `icon` | `string` | 一个列表图标 | 头部图标名称 |
| `query` | `string` | 无 | 搜索文本。未设置则隐藏搜索（`.no-query`）；`""` 显示占位符 |
| `cursor` | `number` | `query` 末尾 | `query` 中的光标位置，以 UTF-16 单元计 |
| `placeholder` | `string` | `"Search <noun>…"` | 搜索占位符 |
| `noun` | `string` | `"items"` | 行是什么，用于占位符和空态文本 |
| `focus` | `"list"` \| `"scopes"` \| `"tabs"` \| `"strip"` \| `"preview"` | `"list"` | 你的按键驱动哪一部分；在 `.pk-sheet` 上设置 `.f-<focus>`。光标只在 `list` 时显示；其他值会给激活作用域、激活标签、`selected` 条带胶囊或预览窗格加环 |
| `state` | `"ready"` \| `"loading"` \| `"error"` | `"ready"` | `loading` 显示 8 行骨架和作为计数的 `…`；`error` 在警告卡片中显示 `message`。设置 `.st-loading` / `.st-error` |
| `message` | Spans | 无 | `state = "error"` 时错误卡片的文本 |
| `empty` | Spans | `"No <noun> yet"` | 没有行且 `query` 为空时的文本 |
| `total` | `number` | 无 | 目录大小；当它不同时计数读作 `"<shown> of <total>"` |

### 行：`items`、`order`、选择

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ PickerItem }` | `{}` | 目录，按 `id`。替换它会重建行 |
| `itemsAdd` | `{ PickerItem }` | 无 | 按 `id` 加入（或替换）目录的项 |
| `itemsDel` | `{ string }` | 无 | 从目录移除的项 id |
| `order` | `{ string \| {group, label, count?} }` | `items` 的顺序 | 显示什么，按顺序：项 id（未知 id 被跳过）和组标题。标题是任何带 `group` 字段的表；它显示 `label` 和可选的 `count`（千位分隔） |
| `selected` | `string` | 无 | 选中项 id：选择条、`aria-activedescendant` |
| `current` | `{ string }` | `{}` | 用勾选标记为当前的项 id（`.cur`）；当有任何项为当前时，每行都保留勾选槽位（`.has-cur`） |
| `hits` | `{ [id]: { {from, to} } }` | 无 | 每个项 id 的匹配范围：位置式 `{from, to}` 对（JSON `[[0, 2]]`），标签纯文本中的 UTF-16 `[from, to)` 偏移；覆盖项自身的 `hits` |
| `columns` | `{ Column }` | `{}` | 事实列，最多 8 个 |
| `confirm` | `{text, act?, label?}` | 无 | 选中行上方的确认条：一个垃圾桶图标、`text`、一个发送 `act`（默认 `"confirm"`）的危险按钮 `label`（默认 `"Delete"`），以及一个发送 `cancel` 的 `Keep` |

`PickerItem`：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `id` | `string` | 必填；没有它的项会被丢弃 |
| `label` | Spans | 行文本。当 `mono = true` 且纯文本标签包含 `/` 时，它拆分为先截断的暗色 `dir` 和 `name` |
| `detail` | Spans | 标签后的行内文本（在 `cards` 中为单独一行） |
| `icon` | `string` | 前导图标名称 |
| `role` | `string` | 当 `icon` 未设置时，按角色名选取前导图标 |
| `mark` | `{text, seed?, icon?}` | 一个头像：当 Tern 拥有该 `icon` 时使用它（模型提供商的标志为 `provider:<id>`，见 [图标名称](data.md#icon-names)），否则使用首字母（`text` 的前两个非空格字符），位于由 `seed`（默认 `text`）生成的渐变上；优先于 `icon` |
| `dot` | 色调名称 | 没有标记或图标时作为前导的状态点，否则为角点（不在 `tree` 中）。`timeline` 中不绘制。在 `tree` 中，`"accent"` 会点亮深度引导线 |
| `mono` | `boolean` | 等宽标签 |
| `facts` | `{ [column id]: number \| Spans }` | 列值。数字显示为紧凑形式（`272k`、`1.6M`）；在 `bar` 列中 0–1 的数字是一个计量条；在 `elapsed` 列中数字是迄今的毫秒数，是终端从项到达时起运行的计时器（`12.3s`、`2m12s`、`1h5m`、`3d2h`） |
| `badges` | `{ {text, tone?, title?} }` | 标签后最多 3 个徽章，之后是一个 `+N` 徽章，其工具提示列出其余 |
| `chips` | `{ {text, on?, auto?, dot?} }` | 徽章后的角色胶囊；`dot` 是指明圆点颜色的 span 令牌 |
| `tone` | 色调名称 | 行上的 `data-tone` |
| `disabled` | `true` \| `string` | 使行变暗（`.off`）；字符串是它的工具提示原因。禁用的行仍可选中，但从不激活 |
| `hits` | `{ {from, to} }` | 标签中的匹配范围：位置式对（JSON `[[0, 2]]`）、UTF-16 `[from, to)` 偏移，以 `mark.sf-mark` 标记 |
| `node` | `string` | `timeline`：节点样式 `n-<node>`（`user`、带图标的 `tool`，默认 `assistant`）；还有 `data-node` |
| `depth` | `number` | `tree`：缩进引导线 |
| `open` | `boolean` | `tree`：下箭头，`true` 时旋转；未设置为叶子节点 |
| `title` | `string` | 行工具提示（也用于 `bar` 事实） |

`Column`：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `id` | `string` | 必填 | `facts` 的键 |
| `head` | `string` | `""` | 头部标签。有任何头部时，头部依附在第一个组标题和粘性头部上，或当列表不以组开头时位于它们自己的 `.pk-colhead` 行上 |
| `format` | `"text"` \| `"num"` \| `"price"` \| `"bar"` \| `"time"` \| `"elapsed"` \| `"dim"` | `"text"` | 类 `f-<format>` 和默认宽度：text 96（有空间时增长以容纳其值）、num 52、price 76、bar 44、time 44、elapsed 52、dim 64px。它为列设置样式但不格式化值：在 `bar` 和 `elapsed` 之外，数字显示为紧凑形式（`3`，而不是 `$3`），因此请把价格和 `time` 值作为文本发送 |
| `priority` | `number` | `100` | 列表变窄时数值越低越先隐藏 |
| `min` | `number` | 无 | 以字符计的最小宽度 |

### 作用域、标签、条带、动作

| 属性 | 类型 | 含义 |
| --- | --- | --- |
| `scopes` | `{ {id, label, group?, mark?, icon?, dot?, count?, disabled?} }` | 左侧的竖向作用域列；`mark` 是项的 `mark`，优先于 `icon`。具有相同 `group` 的连续作用域共享一个标题；变化到无组时绘制一条分隔线。`disabled`（true 或原因）添加锁和工具提示，但仍发送动作 |
| `scope` | `string` | 激活作用域 id |
| `tabs` | `{ {id, label, count?} }` | 列表上方的标签行：最多 4 个标签时为分段控件，超出后为胶囊 |
| `tab` | `string` | 激活标签 id |
| `strip` | `{label?, items = { {id, label, on?, dot?} }, selected?}` | 操作栏上方的一行开关胶囊；`on` 勾选一个胶囊，`selected` 为其描边 |
| `actions` | `{ {id, label?, keys?, primary?, end?, danger?, on?, disabled?} }` | 操作栏；`label` 默认为 `id`。次要动作靠左，`end` 的靠右，`primary` 的一个最后位于角落。`keys` 在按钮的工具提示中指明其按键（`Label  keys`）；`keys` 中含 `"escape"`/`"esc"` 的动作是背景和头部 `esc` 所发送的动作。`on` 使其成为按下的开关。`disabled`（true 或原因）使其变暗（`.off`，原因作为工具提示），其单击不发送任何内容 |

在没有查询的空态中，第一个 `keys` 含 `"tab"` 的动作会作为按钮提供；在错误态中，提供 `id = "retry"` 的动作。

**子节点：** 预览。子节点绘制在 `.pk-pv-slot` 中；没有子节点时窗格显示“Nothing to preview”。`preview = "none"` 隐藏窗格。

### 事件

`id` 是 picker 节点的 id。

| 手势 | 事件 |
| --- | --- |
| 单击一行 | `{ev = "select", id, item}` |
| 单击已选中的行、单击最后单击过的行，或双击一行 | `{ev = "activate", id, item}`（每次双击一次；禁用的行从不） |
| 单击一个作用域，或在窄作用域菜单中选择一个 | `{ev = "action", id, act = "scope", value = <scope id>}` |
| 单击一个标签 | `{ev = "action", id, act = "tab", value = <tab id>}` |
| 单击一个条带胶囊 | `{ev = "action", id, act = "strip", value = <chip id>}` |
| 单击操作栏按钮 | `{ev = "action", id, act = <action id>}` |
| 单击背景或头部 `esc` | `{ev = "action", id, act = <escape action id or "close">}` |
| 确认条按钮 | `act = <confirm.act or "confirm">`，或 `act = "cancel"` |
| 空态 `Clear search` | `{ev = "action", id, act = "clear"}` |
| 空态或错误态按钮 | `{ev = "action", id, act = <that action's id>}` |

组标题不发送任何内容。按键归你：在 `key` 中处理它们。

### 样式

```html
<div class="sf sf-picker sz-lg lay-rows pv-side has-cur" data-id="layer.models">
	<div class="pk-dim" aria-hidden="true"></div>
	<div class="pk-sheet f-list" role="dialog" aria-modal="true">
		<div class="pk-head">
			<span class="pk-ic"></span>
			<div class="pk-title"><span class="t">Models</span><span class="sub">…</span></div>
			<button class="pk-scopebtn" data-pk="menu"></button>
			<div class="pk-search"><span class="q">son</span><span class="caret"></span></div>
			<span class="pk-count">12 of 140</span>
			<button class="pk-esc" data-pk="act" data-v="close"><span class="kbd">esc</span></button>
		</div>
		<div class="pk-body">
			<div class="pk-scopes" role="tablist">
				<div class="pk-sgh">Providers</div>
				<div class="pk-scope nav-row on" data-pk="scope" data-v="all">…</div>
			</div>
			<div class="pk-center">
				<div class="pk-main">
					<div class="pk-tabs seg"><div class="pk-tabs-in"><button class="pk-tab on" data-pk="tab" data-v="…"></button></div></div>
					<div class="pk-colhead"></div>
					<div class="pk-list">
						<div class="pk-sticky pk-row grp"></div>
						<div class="pk-scroll">
							<div class="pk-rows" role="listbox">
								<div class="pk-selbar"></div>
								<div class="pk-confirm" role="alertdialog"></div>
								<div class="pk-row sel cur" role="option" data-pk="row" data-v="sonnet" id="pk-sonnet">
									<span class="pk-lead"></span>
									<div class="pk-txt"><div class="pk-l1">
										<span class="pk-label">…</span><span class="pk-tags">…</span>
										<span class="pk-detail"><span class="t">…</span></span>
									</div></div>
									<div class="pk-facts"><span class="pk-fact c0 f-price">$3</span></div>
									<span class="pk-cur"></span>
								</div>
							</div>
						</div>
					</div>
					<div class="pk-state"></div>
				</div>
				<div class="pk-pv"><span class="pk-pv-empty">Nothing to preview</span><div class="pk-pv-slot">…</div></div>
			</div>
		</div>
		<div class="pk-strip" role="toolbar"></div>
		<div class="pk-bar" role="toolbar"><button class="pk-btn" data-pk="act" data-v="…"></button><span class="pk-bar-fill"></span><button class="pk-btn primary">…</button></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点本身 | `.sf-picker`、`.sf-picker[data-id=…]`、`[data-role=…]` |
| 尺寸、布局、预览 | `.sz-md` `.sz-lg` `.sz-screen`、`.lay-rows` `.lay-cards` `.lay-timeline` `.lay-tree`、`.pv-side` `.pv-below` `.pv-none` |
| 宽度状态 | `.narrow`、`.pv-below-auto`、`.pv-hide`、`.fold-esc`、`.fold-keys`、`.h0`–`.h7`（列隐藏） |
| 内容状态 | `.no-title`、`.no-query`、`.has-cur`、`.st-loading`、`.st-error` |
| 背景、面板 | `.pk-dim`、`.pk-sheet`、`.pk-sheet.f-<focus>`（内部，可能变化） |
| 头部 | `.pk-head`、`.pk-ic`、`.pk-title .t`、`.pk-title .sub`、`.pk-search .q/.ph/.caret`、`.pk-count`、`.pk-esc`、`.pk-scopebtn`（内部，可能变化） |
| 作用域 | `.pk-scopes`、`.pk-scope`、`.pk-scope.on`、`.pk-scope.dis`、`.pk-sgh`、`.pk-ssep`、`.pk-lock`（内部，可能变化） |
| 标签 | `.pk-tabs.seg` / `.pk-tabs.chips`、`.pk-tab`、`.pk-tab.on`、`.pk-tab .n`（内部，可能变化） |
| 行 | `.pk-row`、`.pk-row.sel`、`.pk-row.cur`、`.pk-row.off`、`.pk-row.grp`、`.pk-row[data-v=…]`、`.pk-row[data-tone=…]`、`.pk-row[data-node=…]`、`.pk-row.arr-a/.arr-b`（到达中）（内部，可能变化） |
| 行部件 | `.pk-lead`、`.pk-mark`、`.pk-mark.logo`（图标标记）、`.pk-dot`、`.pk-dot.corner`、`.pk-node.n-<node>`、`.pk-guides .pk-g`、`.pk-chev`、`.pk-label`、`.pk-label.mono.path .dir/.name`、`.pk-tags`、`.pk-badge`、`.pk-chip`、`.pk-detail`、`.pk-facts`、`.pk-fact.c<i>.f-<format>`、`.pk-meter`、`.pk-cur`、`.pk-gl`、`.pk-gc`（内部，可能变化） |
| 选择、粘性、确认 | `.pk-selbar`、`.pk-sticky`、`.pk-rows.confirming`、`.pk-confirm`、`.pk-ct`（内部，可能变化） |
| 状态 | `.pk-state.loading .pk-sk`、`.pk-state.error .pk-err`、`.pk-state.empty .pk-empty`（内部，可能变化） |
| 预览 | `.pk-pv`、`.pk-pv-empty`、`.pk-pv-slot`（内部，可能变化） |
| 条带、栏 | `.pk-strip`、`.pk-strip-l`、`.pk-schip`、`.pk-bar`、`.pk-btn`、`.pk-btn.primary/.danger/.on/.off/.esc`（内部，可能变化） |
| 过滤命中 | `.sf-picker mark.sf-mark` |

每个 `pk-*` 类都是 Tern 为 omp 面板构建的结构；只有根上的 `.sf-picker` 及其状态类值得依赖。面板使用主题的 `--pop-bg`、`--glass-hi`、`--dim`、`--l1`–`--l3`、`--t1`–`--t4`、`--accent` 和 `--grad`（见 [变量](../styles/variables.md)）。

```lua
local ui = tern.ui

-- in a block view; state.query ("cl") and state.sel ("sonnet") are driven
-- by your key handler, state.current ("opus") is the model in use
local items, order = {}, {}
for _, g in state.groups do -- the models matching state.query, by provider
	table.insert(order, { group = g.id, label = g.name, count = #g.models })
	for _, m in g.models do
		table.insert(items, {
			id = m.id,
			label = m.path, -- "anthropic/claude-opus": dim dir, bold hits
			mono = true,
			icon = "model",
			hits = { { m.hit, m.hit + #state.query } }, -- UTF-16 offsets
			facts = { ctx = m.context, price = m.price }, -- 200000, "$15"
			disabled = m.offline and (m.runtime .. " is not running") or nil,
		})
		table.insert(order, m.id)
	end
end
return {
	main = ui.col({ ui.text("Choose the model for this session.") }),
	layer = ui.col({
		ui.node("picker", {
			key = "models",
			size = "md",
			title = "Model",
			noun = "models",
			query = state.query,
			items = items,
			order = order,
			selected = state.sel,
			current = { state.current },
			columns = {
				{ id = "ctx", head = "Context", format = "num" },
				{ id = "price", head = "$/M", format = "price", priority = 50 },
			},
			actions = {
				{ id = "close", label = "Cancel", keys = { "esc" } },
				{ id = "use", label = "Use", keys = { "enter" }, primary = true },
			},
		}),
	}),
}

-- event(state, ev, cx)
-- ev.ev == "select"   -> state.sel = ev.item
-- ev.ev == "activate" -> use ev.item
-- ev.ev == "action" and ev.act == "close" -> hide the picker
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-lists-picker.light.png" srcset="/figures/elements-lists-picker.light.png 2x" alt="一个 md picker 面板位于变暗、模糊的区块之上：头部带 Model 标题和查询 cl，一个 Anthropic 组标题承载 Context 和 $/M 列标题，三行模型，其中 sonnet 行被选中、opus 被勾选为当前，一个 Local 组带变暗的禁用行，以及 Cancel esc 和主按钮 Use 的操作栏">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-lists-picker.dark.png" srcset="/figures/elements-lists-picker.dark.png 2x" alt="一个 md picker 面板位于变暗、模糊的区块之上：头部带 Model 标题和查询 cl，一个 Anthropic 组标题承载 Context 和 $/M 列标题，三行模型，其中 sonnet 行被选中、opus 被勾选为当前，一个 Local 组带变暗的禁用行，以及 Cancel esc 和主按钮 Use 的操作栏">
<figcaption><code>layer</code> 区域中的 <code>md</code> 面板。在此宽度下（小于 640px）计数被隐藏。</figcaption>
</figure>

## 相关页面

- [构建视图](../guides/views.md)：操作与事件。
- [区块](../guides/blocks.md)：节点 id、按键、`key` 处理器。
- [为视图设置样式](../styles/index.md)、[变量](../styles/variables.md)。
