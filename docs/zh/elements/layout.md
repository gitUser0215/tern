# 布局

布局种类用来排布其他节点。用 `col` 和 `row` 堆叠节点并把它们并排摆放，用 `card` 为一个工作单元加上头部、状态和可选折叠的边框，用 `section` 做一个没有边框的更轻量的折叠组，用 `split` 得到用户可调整大小的窗格，用 `scroll` 得到一个让子节点滚动的盒子，用 `empty` 表示视图在还没有内容时显示的东西，用 `rule` 做分隔线或记录标记，用 `spacer` 得到固定的垂直空间。

| 种类 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`col`](#col) | `tern.ui.col(…)`、`tern.ui.lines(…)` | 其子节点的垂直弹性堆栈 |
| [`row`](#row) | `tern.ui.row(…)` | 其子节点的水平弹性行 |
| [`card`](#card) | `tern.ui.card(head, …)` | 一个带边框的盒子：头部行（角色图标、头部、状态芯片、箭头）、主体、预览裁剪 |
| [`section`](#section) | `tern.ui.section(head, …)` | 一个无边框的展开组：箭头和头部，位于向内缩进的主体之上 |
| [`split`](#split) | `tern.ui.node("split", { sizes = … }, …)` | 并排或堆叠的窗格，用户通过拖动它们之间的手柄来调整大小 |
| [`scroll`](#scroll) | `tern.ui.node("scroll", { max = … }, …)` | 一个在其边界内让子节点滚动的盒子，可选择保持在其末尾（日志、聊天） |
| [`empty`](#empty) | `tern.ui.node("empty", { title = … }, …)` | 一个空状态：图标、标题、一行弱化文本，以及填充它的操作 |
| [`rule`](#rule) | `tern.ui.rule(label?)`、`tern.ui.node("rule", { variant = … })` | 一条细线分隔符，可选择带标签；也是注释行或固定的记录标记（检查点、加入、压缩） |
| [`spacer`](#spacer) | `tern.ui.node("spacer", { size = … })` | 一块固定的垂直空间 |

## 布局节点上的通用属性

每个节点都接受通用属性（见 [元素](index.md)）。有两组属性对布局最重要：弹性属性，它决定节点在其父 `col` 或 `row` 中的尺寸；以及 `hidden`。它们写在子节点上，而不是堆栈上。

| 属性 | 类型 | 效果 |
| --- | --- | --- |
| `grow` | 数字 | 内联 `flex-grow` |
| `shrink` | 数字 | 内联 `flex-shrink` |
| `basis` | 数字或 `"content"` | 数字是父级的比例（`0.5` → `flex-basis: 50%`）。`"content"` 设置 `flex-basis: auto` 和 `flex-shrink: 0`：节点保持其内容尺寸。其他值被忽略 |
| `min` | `{ w?, h? }` | 内联 `min-width` / `min-height` |
| `max` | `{ w?, h? }` | 内联 `max-width` / `max-height`。`max.h` 还会添加类 `sf-clip`（`overflow: hidden`），并在它裁掉内容时添加 `sf-clipped`，此时最后两行会淡出。要让超出部分保持可达，请使用 [`scroll`](#scroll) |
| `hidden` | 布尔值 | 添加 `sf-hidden`（`display: none !important`） |

`min` 和 `max` 接受范围值：

| 范围 | 示例 | CSS |
| --- | --- | --- |
| 字符单元 | `"40ch"` | `calc(40 * var(--sf-cw))` |
| 文本行 | `"10lines"` | `calc(10 * var(--sf-lh))` |
| 比例 | `0.25` | `25%` |

像素字符串（`"200px"`）、负数和别的字符串都会被忽略。`--sf-cw` 和 `--sf-lh` 是界面的字符单元宽度和行高（见 [变量](../styles/variables.md)）。

弹性属性会写成元素的内联样式，所以样式表规则需要 `!important` 才能压过它们。其他通用属性变成属性：`role` → `data-role`，`tone` → `data-tone`（仅限已知色调：`neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted`、`user`），`mark` → `data-mark`，`href` → `data-href`，`title` → `title`，`aria` → `aria-label`。

## `col`

一个垂直弹性堆栈（`display: flex; flex-direction: column; min-width: 0`）。子节点按顺序直接绘制在元素内部：没有内部的包裹元素。没有 `align` 属性时，子节点会伸展到列的宽度（弹性布局的默认行为）。

**空的堆栈不占空间。** 在放置好子节点之后，若一个 `col` 绘制出来的子节点全都隐藏或本身为空（或者它根本没有子节点），它会得到类 `sf-void`（`display: none !important`），因此也不会给父级增加间隙。带 `grow > 0` 的空堆栈会被保留：它充当一个可伸缩的间隔。

**大列依然廉价。** `main` 之下 `col` 的每个子节点都会被绘制，但远离视口的那个不会被布局：它以 `content-visibility: auto` 保持它上次的高度（在它首次显示之前是基于其文本的估算）。你无需选择加入，并且子节点在滚入滚出时保持各自的状态。对于 `section`、`card`（不包括其 `head` 子节点）以及 `main` 之下带边框的 `tool` 的主体子节点也是如此；被裁剪的预览也算作视口，所以其裁剪所隐藏的内容同样不会被布局。

**构建它：** `tern.ui.col(children)`（`gap = "sm"`）或 `tern.ui.lines(children)`（`gap = "none"`，用于同一条文本流的各行）；见 [UI 构建器](../reference/ui.md#layout)。或者 `tern.ui.node("col", { gap = "md" }, children)`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `gap` | `"none"` \| `"xs"` \| `"sm"` \| `"md"` \| `"lg"` | `"none"`（构建器发送 `"sm"`） | 子节点之间的间距：0、2px、6px、10px、16px。添加类 `gap-<value>` |
| `align` | `"start"` \| `"center"` \| `"end"` \| `"baseline"` \| `"stretch"` | 无（stretch） | 交叉轴对齐（`align-items`）。添加 `al-<value>`；其他值不添加任何类 |
| `justify` | `"between"` \| `"end"` | 无（start） | 主轴分布（`justify-content: space-between` / `flex-end`）。添加 `js-<value>`；`"start"` 和其他值不添加任何类 |
| `wrap` | 布尔值 | `false` | 添加类 `wrap`。在 `col` 上它没有自己的样式（`.sf-row.wrap` 是唯一的规则） |

未知的 `gap` 仍会添加 `gap-<value>`，但没有规则匹配它，所以间距为 0。样式表可以定义自己的：`.sf-col.gap-huge { gap: 40px }` 配合 `gap = "huge"`。

```lua
local ui = tern.ui

local rows = {}
for _, gap in { "none", "xs", "sm", "md", "lg" } do
	table.insert(rows, ui.node("row", { gap = "md" }, {
		ui.node("text", { spans = { ui.span(gap, "muted") }, min = { w = "6ch" } }),
		ui.node("row", { gap = gap }, {
			ui.badge("build", "info"),
			ui.badge("test", "info"),
			ui.badge("deploy", "info"),
		}),
	}))
end
return { main = ui.col(rows) }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-gaps.light.png" srcset="/figures/elements-layout-gaps.light.png 2x" alt="五行各三个徽章，间距分别为 0、2、6、10 和 16 像素">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-gaps.dark.png" srcset="/figures/elements-layout-gaps.dark.png 2x" alt="五行各三个徽章，间距分别为 0、2、6、10 和 16 像素">
<figcaption>五种间距，作用于行；列以同样的方式安排其子节点。</figcaption>
</figure>

**子节点：** 按顺序绘制，直接位于元素内部。

**事件：** 没有自己的事件；`actions` 的行为与任何节点相同。

**样式：**

```html
<div class="sf sf-col gap-sm al-center js-between" data-id="main.list">
	<!-- children -->
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-col` |
| 间距 | `.sf-col.gap-none` … `.gap-lg` |
| 对齐 | `.al-start`、`.al-center`、`.al-end`、`.al-baseline`、`.al-stretch` |
| 分布 | `.js-between`、`.js-end` |
| 换行标志 | `.sf-col.wrap` |
| 无可显示内容 | `.sf-void` |

`.sf-col`、`[data-id]`、`[data-role]` 和 `[data-tone]` 是稳定的钩子；`gap-*`、`al-*`、`js-*` 和 `wrap` 类跟随属性。区块的区域根（`main`、`dock`、`layer`）作为其子节点绘制，而不是作为一个 `col` 元素（见 [样式化视图](../styles/index.md)）。

```lua
local ui = tern.ui

return {
	main = ui.node("col", { gap = "md" }, {
		ui.text("Deploy"),
		ui.lines({ ui.text("step 1: build"), ui.text("step 2: upload") }),
	}),
}
```

## `row`

一个水平弹性行（`display: flex; flex-direction: row; align-items: center; min-width: 0`）。每个直接子节点都会得到 `min-width: 0`，所以长文本会收缩并截断，而不是把行撑宽。除非 `align` 另有说明，子节点垂直居中。

行的子节点总是会被布局。空行会像列一样得到 `sf-void`（见 [`col`](#col)）；一个带 `grow > 0` 且没有子节点的 `row` 会保留为间隔，这是把后续子节点推到最远端的常见做法。

**构建它：** `tern.ui.row(children)`（`gap = "sm"`，见 [UI 构建器](../reference/ui.md#layout)），或 `tern.ui.node("row", { gap = "md", justify = "between" }, children)`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `gap` | `"none"` \| `"xs"` \| `"sm"` \| `"md"` \| `"lg"` | `"none"`（构建器发送 `"sm"`） | 子节点之间的间距：0、2px、6px、10px、16px（`gap-<value>`） |
| `align` | `"start"` \| `"center"` \| `"end"` \| `"baseline"` \| `"stretch"` | 无（样式表中为 `center`） | `align-items`（`al-<value>`）。用 `"baseline"` 对齐不同字号的文本，用 `"start"` 对齐多行子节点 |
| `justify` | `"between"` \| `"end"` | 无（start） | `justify-content: space-between` / `flex-end`（`js-<value>`） |
| `wrap` | 布尔值 | `false` | `flex-wrap: wrap`（类 `wrap`）：子节点在放不下时流到更多行 |

一个两行的列，旁边是一个标签和一个徽章，在四种 `align` 值下：

```lua
local ui = tern.ui

local rows = {}
for _, align in { "start", "center", "end", "baseline" } do
	table.insert(rows, ui.node("row", { gap = "md", align = align }, {
		ui.node("text", { spans = { ui.span(align, "muted") }, min = { w = "8ch" } }),
		ui.node("col", {}, { ui.text("main.rs"), ui.text("lib.rs") }),
		ui.badge("2 files", "info"),
	}))
end
return { main = ui.node("col", { gap = "lg" }, rows) }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-align.light.png" srcset="/figures/elements-layout-align.light.png 2x" alt="四行：标签和徽章分别位于两行列的顶部、中部、底部以及首行基线上">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-align.dark.png" srcset="/figures/elements-layout-align.dark.png 2x" alt="四行：标签和徽章分别位于两行列的顶部、中部、底部以及首行基线上">
</figure>

**子节点：** 按顺序绘制，直接位于元素内部。用[通用弹性属性](#common-props-on-layout-nodes)设置它们的大小。

**事件：** 没有自己的事件；`actions` 的行为与任何节点相同。

**样式：**

```html
<div class="sf sf-row gap-sm wrap" data-id="main.toolbar">
	<!-- children -->
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-row` |
| 子节点 | `.sf-row > *` |
| 换行 | `.sf-row.wrap` |
| 间距、对齐、分布 | 与 `col` 相同的 `.gap-*`、`.al-*`、`.js-*` |
| 无可显示内容 | `.sf-void` |

```lua
local ui = tern.ui

return ui.node("row", { gap = "md", align = "baseline" }, {
	ui.text({ ui.span("api", "strong") }),
	ui.node("row", { grow = 1 }), -- empty and growing: pushes the badge right
	ui.badge("healthy", "success"),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-row.light.png" srcset="/figures/elements-layout-row.light.png 2x" alt="一行：左侧是加粗的 api 名称，右侧是被推到右边缘的绿色 healthy 徽章">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-row.dark.png" srcset="/figures/elements-layout-row.dark.png 2x" alt="一行：左侧是加粗的 api 名称，右侧是被推到右边缘的绿色 healthy 徽章">
</figure>

## `card`

一个圆角盒子，带一圈由 `tone` 着色的细线边框、一个头部行和一个主体：一块面板。头部从左到右显示：一个图标（`icon`，否则由 `role` 隐含一个）、头部内容、弱化的 `meta`，然后在其右端是 `end` 子节点（你的控件）、一个状态芯片和一个展开箭头。主体把其他子节点放在一列中，彼此之间为 `--sf-inner-gap`（8px），并缩进以与头部文本对齐：有图标时 `padding: 0 12px 10px 36px`，没有图标时 `0 12px 10px`（类 `noic`；omp 自己的卡片保留其内边距）。在应用中，卡片是一个对象（所选项目的详情、一条确认条、一个错误），绝不是围绕表格、`stats` 条或另一张卡片的框；哪些内容放在哪里见 [设计视图](../guides/design.md#cards)。

**头部控件。** `end` 命名卡片自己的某个子节点（按 id，和 `head` 一样）；Tern 把它绘制在头部的右端而不是主体中：一个由 [`button`](input.md#button) 组成的 `row`、一个分段式 [`tabs`](lists.md#tabs)、一个 [`badge`](data.md#badge)。点击它绝不会折叠可折叠的卡片。`meta` 是绘制在头部内容之后、以 `--t3` 显示的文本（无衬线区域中 12.5px 的无衬线字体），距其 8px：计数、版本、「2 分钟前更新」。

`end` 是 Luau 的关键字，所以该属性写作 `["end"] = …`。各 SDK 为 `end`（以及 `head`）接受一个节点：它们把它添加为卡片以 `end`（或 `head`）为键的子节点，并发送其 id。

```lua
local ui = tern.ui

return ui.col({
	ui.node("card", { key = "services", icon = "server", head = "Services", meta = "24 · 2 degraded",
		["end"] = "main.services.end" }, {
		ui.node("row", { key = "end", gap = "sm" }, {
			ui.node("tabs", { key = "filter", variant = "segmented", active = "all", items = {
				{ id = "all", label = "All" }, { id = "degraded", label = "Degraded" },
			} }),
			ui.button("Refresh", { icon = "repeat", keys = { "r" }, actions = { click = "refresh" } }),
		}),
		ui.text({ ui.span("api-gateway, billing, search and 21 more", "muted") }),
	}),
	ui.node("card", { key = "notes", head = "Notes", meta = "no icon: the body lines up with the head" }, {
		ui.text("Body text starts under the head text."),
	}),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-card-head.light.png" srcset="/figures/elements-layout-card-head.light.png 2x" alt="一张 Services 卡片，带服务器图标，标题之后是弱化的计数，头部右端有分段式的 All 和 Degraded 标签以及带 R 键帽的 Refresh 按钮；下方是一张没有图标的 Notes 卡片，其主体与头部文本对齐">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-card-head.dark.png" srcset="/figures/elements-layout-card-head.dark.png 2x" alt="一张 Services 卡片，带服务器图标，标题之后是弱化的计数，头部右端有分段式的 All 和 Degraded 标签以及带 R 键帽的 Refresh 按钮；下方是一张没有图标的 Notes 卡片，其主体与头部文本对齐">
<figcaption>一个带 <code>icon</code>、<code>meta</code> 和 <code>end</code> 控件的面板头部，以及一张没有图标的卡片。</figcaption>
</figure>

**头部。** `head` 要么是一个 span 列表（`TspText`：字符串或 spans），绘制进 `div.sf-head`；要么是卡片自己的某个子节点的 id，该子节点随后被绘制在头部而不是主体中。不是子节点 id 的字符串是纯文本。在区块中，子节点 id 为 `<parent id>.<key>`（没有键时为 `<parent id>.<index>`），所以 id 为 `main.build` 的卡片下、带 `key = "title"` 的子节点名为 `"main.build.title"`。`tern.ui.card(head, …)` 总是把 `head` 作为 spans 发送；要命名一个子节点，把 `p.head` 设为其 id，或用 `tern.ui.node` 构建该卡片。

**主体。** 主体在没有子节点时保留其底部内边距，所以一张有头部、主体为空的卡片会在头部行下绘制 10px 的空间。

**没有头部。** 当卡片没有头部内容、没有状态且不是 `collapsible` 时，头部行会被隐藏（类 `nohead`），主体取均匀的内边距（`10px 12px`）。仅有角色图标并不构成头部。

**角色图标。** `icon` 直接指定头部图标（[图标名称](data.md#icon-names)），优先于角色隐含的图标。没有它时，`role` 挑选一个图标：`lens.<family>…` 角色按族映射（`lens.git.log` → branch，未知族 → terminal），`omp.tool.<tool>…` 按工具映射（未知工具 → plug），其他任何角色则按其第二个以点分隔的段，前提是 Tern 有该名称的图标（`omp.user` → user，`plugin.search.results` → search，`plugin.bash` → terminal）。已知名称包括 `bash`、`shell`、`edit`、`read`、`search`、`web`、`todo`、`task`、`user` 和 `error`。大多数插件角色不指定任何图标（`plugin.ci.job` 读作 `ci`），所以图标容器保持隐藏。图标取色调颜色（中性或无色调卡片为 `--t3`）。

**状态芯片。** `status` 是 `pending`（时钟，「Pending」）、`running`（脉动的圆点，「Running」）、`done`（对勾，「Done」）、`error`（叉，「Failed」）或 `cancelled`（停止，「Canceled」）之一。其他值不显示芯片。卡片自己不绘制计时器：在头部放一个 [`elapsed`](motion.md#elapsed) 节点来显示。

每一种色调，其中一些带状态：

```lua
local ui = tern.ui

local cards = {}
for _, t in {
	{ "untoned", nil, "running" }, { "neutral", "neutral" }, { "accent", "accent" }, { "info", "info" },
	{ "success", "success", "done" }, { "warning", "warning" }, { "error", "error", "error" },
	{ "pending", "pending", "pending" }, { "muted", "muted", "cancelled" }, { "user", "user" },
} do
	table.insert(cards, ui.node("card", { head = t[1], tone = t[2], status = t[3], basis = 0.48, grow = 1 }, {
		ui.text("Body"),
	}))
end
return { main = ui.node("row", { gap = "sm", wrap = true }, cards) }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-card-tones.light.png" srcset="/figures/elements-layout-card-tones.light.png 2x" alt="十张卡片分两列，每种色调一张，每圈的边框都由其色调着色；其中五张分别带有 Running、Done、Failed、Pending 和 Canceled 芯片">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-card-tones.dark.png" srcset="/figures/elements-layout-card-tones.dark.png 2x" alt="十张卡片分两列，每种色调一张，每圈的边框都由其色调着色；其中五张分别带有 Running、Done、Failed、Pending 和 Canceled 芯片">
<figcaption>填充保持为 <code>--sf-card-bg</code>；色调体现在边框上。</figcaption>
</figure>

**折叠。** 设置 `collapsible = true` 时，头部变成一个按钮（`role="button"`、`tabindex="0"`、`aria-expanded`）：点击、Enter 或空格会翻转它。在头部上 ⌘-点击不会翻转它，所以头部中的链接仍可打开。折叠时：

- 没有 `preview` 时，主体和「更多」按钮被隐藏（类 `nopreview`）；
- 有 `preview` 时，主体被裁剪到那么多行（`preview × line height`）。当内容更高时，卡片得到类 `clamped`：主体的 `max-height` 为 `var(--sf-clamp)`，最后约 2 行上有淡出效果，其下方有一个 `button.sf-more`，显示「N more lines」（或「1 more line」），带一个箭头和值为 `Show all  N more lines` 的 `title`。点击它展开卡片（与头部相同的本地翻转）。当内容放得下时，什么也不裁剪，也不显示按钮。部分行只有超过四分之一行时才计为隐藏。卡片尺寸变化时会重新测量裁剪。

`collapsed` 而没有 `collapsible` 不会做任何事：卡片以展开状态绘制。

```lua
local ui = tern.ui

local log = "step 1: ok\nstep 2: ok\nstep 3: ok\nstep 4: ok\nstep 5: ok"
local function build(head, p)
	p.head, p.role, p.collapsible = head, "lens.build", true
	return ui.node("card", p, { ui.ansi(log) })
end
return {
	main = ui.col({
		build("Open", { status = "done" }),
		build("Collapsed", { status = "done", collapsed = true }),
		build("Collapsed, preview 2 lines", {
			status = "error", tone = "error", collapsed = true, preview = { lines = 2 },
		}),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-card-fold.light.png" srcset="/figures/elements-layout-card-fold.light.png 2x" alt="三张可折叠卡片：展开的五条日志行、折叠到其头部行、以及折叠为两条淡出行并在下方带一个 3 more lines 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-card-fold.dark.png" srcset="/figures/elements-layout-card-fold.dark.png 2x" alt="三张可折叠卡片：展开的五条日志行、折叠到其头部行、以及折叠为两条淡出行并在下方带一个 3 more lines 按钮">
<figcaption>展开时箭头朝下，折叠时朝右；<code>lens.build</code> 隐含锤子图标。</figcaption>
</figure>

**折叠状态是本地的。** 用户的翻转立即生效，无需往返，并由该节点的 `key` 在其同级之间记住（没有则为它的 id），而不是整个界面范围。删除并添加一张具有新 id、但在同一父级下具有相同 key 的卡片会保留折叠状态；另一个父级下的同一 key 拥有独立的状态。`collapsed` 属性设置起始状态；一旦用户翻转它，本地状态胜出，直到你的视图发送一个*不同的* `collapsed` 值，那会重置它（再次发送相同的值不会有任何变化）。程序会听到一个 `toggle` 事件。

**内部的预览。** 带有自己 `preview` 的种类（`ansi`、`code`）只在折叠时应用它：在展开的可折叠卡片、section 或 [`tool`](work.md#tool)（树上最近的那个）内部，它们的预览让位，完整显示；一旦它折叠（通过点击或程序的 `collapsed`），它们又会裁剪。当该展开组处于折叠状态时，它们的「N more lines」/「N earlier lines」按钮会展开它（即 `toggle` 事件，如同点击头部），而不是只展开它们自己的块。

**构建它：** `tern.ui.card(head, children)`（见 [UI 构建器](../reference/ui.md#layout)），然后在 `p` 上设置属性，或 `tern.ui.node("card", { head = …, status = "running", collapsible = true }, children)`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `head` | spans、字符串或某个子节点的 id | 无 | 头部内容（见上文） |
| `icon` | 图标名称 | 无 | 头部图标；优先于 `role` 隐含的那个 |
| `meta` | spans 或字符串 | 无 | 头部内容之后的弱化文本 |
| `end` | 某个子节点的 id | 无 | 该子节点绘制在头部右端而不是主体中（见上文） |
| `status` | `"pending"` \| `"running"` \| `"done"` \| `"error"` \| `"cancelled"` | 无 | 状态芯片；添加 `.sf-chip.st-<status>` |
| `role` | 字符串 | 无 | `data-role`，以及它隐含的头部图标 |
| `tone` | 色调名称 | 无 | `data-tone`：边框颜色和填充着色（见下文） |
| `collapsible` | 布尔值 | `false` | 头部翻转折叠；添加 `collapsible` 并显示箭头 |
| `collapsed` | 布尔值 | `false` | 起始折叠状态（需要 `collapsible`）；添加 `collapsed` |
| `preview` | `"auto"` 或 `{ lines = n }` | 无 | 折叠时显示的行数。`"auto"` 是 10；小数 `lines` 会被截断，小于 1 或形状不符的任何值都表示不预览 |
| `key` | 字符串 | 无 | 在同级之间的身份；本地折叠按此 key 在同一父级下记住（无 key 时按节点 id） |
| `selected` | 布尔值 | `false` | 类 `selected`：强调色边框和柔和的 3px 强调色光晕 |
| `inset` | 布尔值 | `false` | 类 `inset`：主体没有内边距（`0 0 1px`），其子节点获得卡片的底部圆角，因此 `code`、`diff` 或 `table` 会边到边地填满卡片 |
| `variant` | `"bare"` | 无 | 类 `bare`：无边框、填充或圆角；头部是无内边距的普通行高行，主体缩进 24px。保留头部、状态、折叠和预览。用于成组和紧凑的呈现，比如一组行，或一张更大的卡片中的单个文件 |

```lua
local ui = tern.ui

return {
	main = ui.node("col", { gap = "md" }, {
		ui.node("card", { head = "selected", selected = true }, { ui.text("An accent ring and halo.") }),
		ui.node("card", { head = "inset", inset = true }, { ui.code('[build]\ntarget = "release"', "toml") }),
		ui.node("card", { head = "variant = bare", variant = "bare", status = "done", collapsible = true }, {
			ui.text("A plain head row over an indented body."),
		}),
		ui.node("card", {}, { ui.text("No head: the head row hides.") }),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-card-variants.light.png" srcset="/figures/elements-layout-card-variants.light.png 2x" alt="一张带蓝色边框和光晕的选中卡片，一张代码块边到边填满的内嵌卡片，一张没有边框的裸卡片，以及一张没有头部行的卡片">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-card-variants.dark.png" srcset="/figures/elements-layout-card-variants.dark.png 2x" alt="一张带蓝色边框和光晕的选中卡片，一张代码块边到边填满的内嵌卡片，一张没有边框的裸卡片，以及一张没有头部行的卡片">
</figure>

**子节点：** `head` 子节点（若 `head` 命名了一个）进入 `div.sf-head`，`end` 子节点（若 `end` 命名了一个）进入 `div.sf-card-end`；其他每个子节点按顺序进入 `div.sf-card-body`。

**事件：** 当用户翻转可折叠卡片时（点击头部、在聚焦的头部上按 Enter/空格，或「更多」按钮）触发 `toggle`：

```lua
{ ev = "toggle", id = "main.build", collapsed = true, key = "build" } -- key only when the node has one
```

区块的 `event(state, ev, cx)` 会接收它。卡片本身的 `actions = { click = "toggle" }` 也会翻转它。否则 `actions` 的行为与任何节点相同。

**样式：**

```html
<div class="sf sf-card collapsible collapsed clamped" data-id="main.build" data-role="plugin.ci.job" data-tone="error"
	style="--sf-clamp: 200px">
	<div class="sf-card-head meta" role="button" tabindex="0" aria-expanded="false">   <!-- .meta with a meta -->
		<span class="sf-card-ic sf-hidden" aria-hidden="true"></span>
		<div class="sf-head"><!-- head spans or the head child --></div>
		<span class="sf-card-meta"><!-- meta spans --></span>
		<div class="sf-card-end"><!-- the end child --></div>
		<span class="sf-chip st-error"><svg class="ico">…</svg>Failed</span>
		<span class="sf-chev" aria-hidden="true"><svg class="ico">…</svg></span>
	</div>
	<div class="sf-card-body"><!-- children --></div>
	<button class="sf-more" aria-hidden="false" title="Show all  12 more lines">12 more lines<svg class="ico">…</svg></button>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-card` |
| 按角色 / 色调 | `.sf-card[data-role='…']`、`.sf-card[data-tone='error']` |
| 头部行 | `.sf-card-head`（内部，可能变化） |
| 头部内容 | `.sf-card-head > .sf-head`（内部，可能变化） |
| 头部图标 | `.sf-card-ic`（内部，可能变化） |
| Meta / 头部控件 | `.sf-card-meta`、`.sf-card-end`（内部，可能变化） |
| 状态芯片 | `.sf-chip`、`.sf-chip.st-pending` … `.st-cancelled`，running 圆点 `.sf-chip .dot`（内部，可能变化） |
| 箭头 | `.sf-chev`（内部，可能变化）；除非 `.collapsible` 否则隐藏，`.collapsed` 时旋转 −90° |
| 主体 | `.sf-card-body`（内部，可能变化） |
| 「N more lines」 | `.sf-more`（内部，可能变化）；仅在 `.sf-card.clamped` 中显示 |
| 折叠 | `.sf-card.collapsible`、`.sf-card.collapsed`、`.sf-card.nopreview`、`.sf-card.clamped` |
| 标志 | `.sf-card.selected`、`.sf-card.inset`、`.sf-card.bare`、`.sf-card.nohead`、`.sf-card.noic`（无头部图标） |

色调与颜色：

- 边框为 `rgb(from var(--tc) r g b / 16%)`（深色模式下 20%），其中 `--tc` 是 `[data-tone]` 设置的色调颜色。无色调卡片使用 `--sf-neutral`；`tone = "neutral"` 使用普通的 `--l2` 细线。
- 填充为 `--sf-card-bg`，对于 `success`、`error`、`pending`、`user`、`info` 以及 `neutral`/无色调卡片，当 `--sf-tint-<tone>` 已定义时会被其替换（见 [变量](../styles/variables.md#context-fills)）。
- 主体间距为 `--sf-inner-gap`；圆角半径为 `--r-card`；裁剪高度为 `--sf-clamp`，在裁剪期间内联设置。
- 状态芯片从 `--cc` 取色：`--sf-muted`（pending、cancelled）、`--live`（running）、`--sf-ok`（done）、`--sf-bad`（error）。
- 可折叠的头部在悬停时以 `--sf-shade` 变暗。
- 被裁剪主体的子节点得到 `flex-shrink: 0`：允许它们收缩的样式表会破坏「N more lines」的计数。

`bare` 外观（无填充、边框、圆角）在区域内生效（`.sf-region .sf-card.bare`）。

```lua
local ui = tern.ui

local function job(j)
	local card = ui.card({ ui.span(j.name, "strong"), ui.span("  " .. j.branch, "muted") }, {
		ui.node("ansi", { text = j.log }),
	})
	local p: { [string]: any } = card.p or {}
	p.key = j.id
	p.role = "plugin.ci.job"
	p.status = j.failed and "error" or "done"
	p.tone = j.failed and "error" or nil
	p.collapsible = true
	p.collapsed = not j.failed
	p.preview = { lines = 6 }
	card.p = p
	return card
end
```

## `section`

一个没有边框的更轻量的展开组：一个由箭头和头部内容组成的头部行，位于主体之上，主体在其左侧越过一条 1px 的线缩进 22px（`box-shadow: inset 1px 0 0 var(--l2)`）。主体子节点之间相隔 `--sf-inner-gap`。

`head`、`collapsible`、`collapsed` 和 `key` 的工作方式与 [`card`](#card) 上完全一样：头部作为 spans 或某个子节点的 id，可折叠时头部是一个带 Enter/空格和 `aria-expanded` 的按钮，本地折叠状态按 `key` 在同级之间记住，以及 `toggle` 事件。折叠时主体被隐藏。section 没有角色图标、状态芯片、预览裁剪、「更多」按钮、`selected`、`inset` 或 `variant`；这些属性会被忽略。箭头总是显示，展开时朝下，即使 section 不可折叠也是如此。

**构建它：** `tern.ui.section(head, children)`（见 [UI 构建器](../reference/ui.md#layout)），或 `tern.ui.node("section", { head = "Details", collapsible = true }, children)`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `head` | spans、字符串或某个子节点的 id | 无 | 头部内容 |
| `collapsible` | 布尔值 | `false` | 头部翻转折叠；添加 `collapsible` |
| `collapsed` | 布尔值 | `false` | 起始折叠状态（需要 `collapsible`）；添加 `collapsed` 和 `nopreview`（主体隐藏；`preview` 属性被忽略） |
| `key` | 字符串 | 无 | 在同级之间的身份；本地折叠按此 key 在同一父级下记住（无 key 时按节点 id） |

**子节点：** `head` 子节点进入 `div.sf-head`，其余进入 `div.sf-section-body`。

**事件：** `toggle`，与 [`card`](#card) 上相同。

**样式：**

```html
<div class="sf sf-section collapsible" data-id="main.env">
	<div class="sf-section-head" role="button" tabindex="0" aria-expanded="true">
		<span class="sf-chev" aria-hidden="true"><svg class="ico">…</svg></span>
		<div class="sf-head"><!-- head --></div>
	</div>
	<div class="sf-section-body"><!-- children --></div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-section` |
| 头部行 | `.sf-section-head`（内部，可能变化） |
| 头部内容 | `.sf-section-head > .sf-head`（内部，可能变化） |
| 箭头 | `.sf-section-head .sf-chev`（内部，可能变化）；折叠时旋转 −90° |
| 主体 | `.sf-section-body`（内部，可能变化） |
| 折叠 | `.sf-section.collapsible`、`.sf-section.collapsed` |

头部文本为 `--t2`。可折叠的头部在悬停时变为 `--t1` 并带 `--l1` 的阴影。主体的线位于内侧 7px 处，在箭头下方。

```lua
local ui = tern.ui

local function env(key: string, collapsed: boolean)
	local s = ui.section({ ui.span("Environment"), ui.span(" 2", "muted") }, {
		ui.kv({ { "PATH", "/usr/bin" }, { "HOME", "/Users/me" } }),
	})
	local p: { [string]: any } = s.p or {}
	p.key = key
	p.collapsible = true
	p.collapsed = collapsed
	s.p = p
	return s
end

return { main = ui.col({ env("env", false), env("env2", true) }) }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-section.light.png" srcset="/figures/elements-layout-section.light.png 2x" alt="一个展开的 section，箭头朝下，PATH 和 HOME 越过一条细线缩进；其下方是同一个 section 折叠到其头部，箭头朝右">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-section.dark.png" srcset="/figures/elements-layout-section.dark.png 2x" alt="一个展开的 section，箭头朝下，PATH 和 HOME 越过一条细线缩进；其下方是同一个 section 折叠到其头部，箭头朝右">
</figure>

## `split`

用户可调整大小的窗格：每个子节点是一个窗格，两个窗格之间有一个由指针拖动的手柄。当两三个视图共享空间、且应由用户决定各自占用多少时用它：文件旁的文件列表、结果之上的查询、细节旁的对话。固定的排布请用带 `basis` 的 `row` 或 `col`；一次只看一个视图请用 [`tabs`](lists.md#tabs)。

三种外观。`hairline`（默认）是一个带边框的盒子，窗格之间有 1px 的分隔线；悬停分隔线会给它着色并显示一个抓手小条，按住的分隔线变成强调色，并带一个玻璃质感的提示条显示两个窗格的份额。`gutter` 让每个窗格成为自己的卡片，相隔 6px，间隙中有一个点状抓手。`tiles` 让每个窗格成为卡片，相隔 8px，间隙本身就是手柄：悬停时其中显示一条强调色线，按住时保持。

`dir = "col"` 堆叠窗格，手柄上下移动。堆叠的 split 需要高度：`h`（默认 12 行），或在其自身有高度的父级中（屏幕界面的 `main`）用 `grow`，它会填满该高度。

**构建它：** `tern.ui.node("split", { sizes = { 0.36, 0.64 } }, { pane, pane })`（没有专门的构建器）。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"hairline"` \| `"gutter"` \| `"tiles"` | `"hairline"` | 外观（见下文）。未知值读作 `hairline` |
| `dir` | `"row"` \| `"col"` | `"row"` | `row`：窗格并排，手柄左右移动。`col`：窗格堆叠，手柄上下移动 |
| `sizes` | number[] | 均分窗格 | 每个窗格的份额，按子节点顺序。归一化为总和 1（`{ 2, 1 }` 即 `{ 0.667, 0.333 }`）；缺失、为零或为负的条目分享其他窗格在 1 中剩下的部分（当它们没剩下任何东西时取它们的平均值）。这是用户拖动之前窗格显示的比例，也是双击手柄时恢复到的比例。变更后的 `sizes` 优先于用户的拖动 |
| `min` | (字符串 \| 数字 \| nil)[]、字符串或数字 | 无 | 每个窗格沿 split 方向的最小值：`"<n>ch"`（字符单元）、`"<n>lines"`（文本行）或作为 split 比例的数字（`0.2`）；`nil`（`null`）表示没有。单个值应用于每个窗格。无论 `sizes` 说什么，窗格都保持它，拖动也停在那里。对象 `{ w?, h? }` 仍然是 split 本身的[通用尺寸边界](#common-props-on-layout-nodes) |
| `h` | 字符串或数字 | `row`：窗格的内容高度；`col`：`"12lines"` | split 的高度：`"<n>lines"`、`"<n>ch"` 或父级高度的比例。高于其份额的窗格会滚动 |
| `grow` | 数字 | 无 | 通用属性：可增长的 split 也会填满其所在盒子的高度（屏幕界面的 `main`），所以在那里 `col` split 无需 `h` |
| `active` | 数字 | 无 | 你的程序正用按键移动的手柄（0 是第一个窗格之后的那个）：以按住状态绘制，并显示其份额提示条 |
| `key` | 字符串 | 无 | 用户的拖动在 split 的同级之间被记住所用的身份（否则是节点 id），因此重建的 split 会保留它 |

| 变体 | 外观 | 适用场景 |
| --- | --- | --- |
| `hairline` | 一个带边框的盒子，1px 分隔线；悬停时分隔线着上强调色并带抓手小条；按住时：强调色，带玻璃质感的 `36% │ 64%` 提示条 | 属于一体的视图：列表及其详情、编辑器及其输出 |
| `gutter` | 每个窗格是自己的卡片，相隔 6px，间隙中有一个 2 × 3 的点状抓手（悬停时更深，按住时为强调色） | 并排的独立对象，且抓手应始终显示 |
| `tiles` | 每个窗格是自己的卡片，相隔 8px；间隙就是手柄，悬停时其中一条强调色线，按住时为实心 | 仪表盘和平铺工具，与 Tern 的平铺布局一致 |

```lua
local ui = tern.ui

return {
	main = ui.node("split", { key = "browser", sizes = state.sizes or { 0.36, 0.64 }, min = { "18ch", "30ch" } }, {
		ui.list(state.files),
		ui.code(state.source, "lua"),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-split.light.png" srcset="/figures/elements-layout-split.light.png 2x" alt="三个堆叠的 split：一个 hairline split，左侧是文件列表，右侧是 src/server.lua，其分隔线为强调色并带抓手和 36% | 64% 提示条；一个两张卡片的 gutter split，中间是点状抓手，各含部署信息；一个两张卡片的 tiles split，相隔 8px，间隙中一条强调色线并带 64% | 36% 提示条">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-split.dark.png" srcset="/figures/elements-layout-split.dark.png 2x" alt="三个堆叠的 split：一个 hairline split，左侧是文件列表，右侧是 src/server.lua，其分隔线为强调色并带抓手和 36% | 64% 提示条；一个两张卡片的 gutter split，中间是点状抓手，各含部署信息；一个两张卡片的 tiles split，相隔 8px，间隙中一条强调色线并带 64% | 36% 提示条">
<figcaption>三种外观：<code>hairline</code>（其手柄处于按住状态，如 <code>active</code> 绘制的那样）、<code>gutter</code> 和 <code>tiles</code>（按住状态）。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-split-col.light.png" srcset="/figures/elements-layout-split-col.light.png 2x" alt="三个堆叠的 split 并排，11 行高：一个 hairline split 带水平强调色抓手和 60% | 40% 提示条，一个 gutter split 带横跨间隙的点状抓手，以及一个静止状态的两张卡片、相隔 8px 的 tiles split">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-split-col.dark.png" srcset="/figures/elements-layout-split-col.dark.png 2x" alt="三个堆叠的 split 并排，11 行高：一个 hairline split 带水平强调色抓手和 60% | 40% 提示条，一个 gutter split 带横跨间隙的点状抓手，以及一个静止状态的两张卡片、相隔 8px 的 tiles split">
<figcaption>每种外观的 <code>dir = "col"</code>，<code>h = "11lines"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-split-three.light.png" srcset="/figures/elements-layout-split-three.light.png 2x" alt="一个三张卡片的 gutter split（邮件列表、一条备注、其发件人），第二个手柄被按住并显示 46% | 30%，以及一个三个窗格 Left、Center 和 Right 的 hairline split">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-split-three.dark.png" srcset="/figures/elements-layout-split-three.dark.png 2x" alt="一个三张卡片的 gutter split（邮件列表、一条备注、其发件人），第二个手柄被按住并显示 46% | 30%，以及一个三个窗格 Left、Center 和 Right 的 hairline split">
<figcaption>三个窗格：一个手柄只移动它两侧的两个窗格。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-split-min.light.png" srcset="/figures/elements-layout-split-min.light.png 2x" alt="一个 hairline split，其 sizes 要求左侧占 6%，其第一个窗格被其最小值保持在 22 个字符单元宽；下方是一个 tiles split，其每个窗格至少 18 个字符单元">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-split-min.dark.png" srcset="/figures/elements-layout-split-min.dark.png 2x" alt="一个 hairline split，其 sizes 要求左侧占 6%，其第一个窗格被其最小值保持在 22 个字符单元宽；下方是一个 tiles split，其每个窗格至少 18 个字符单元">
<figcaption><code>min</code> 把窗格保持在其尺寸，无论 <code>sizes</code> 要求什么、指针拖到哪里。</figcaption>
</figure>

**子节点：** 窗格，按顺序，每个子节点一个。每个子节点位于一个带 10px × 12px 内边距的窗格主体中，当子节点高于其窗格时滚动。只有一个子节点的 split 是单个窗格，没有手柄。

**事件：** 松开一个被移动过的手柄会发送

```lua
{ ev = "change", id = "main.browser", value = { 0.3, 0.7 } } -- every pane's share, summing to 1
```

`value` 每个窗格一个分数（四位小数），按绘制时的样子测量，所以最小值已经应用。双击任意手柄会把每个窗格恢复为 `sizes`，并在确实改变了什么时用它们发送 `change`。

窗格立即跟随指针，而 split 按 `key` 保留用户的分数，直到你的程序发送一个与上次绘制不同的 `sizes`；此时 `sizes` 胜出。要持久化布局，请存储 `value` 并在下次作为 `sizes` 传入；如果双击应回到某个默认值，请另外保留一个默认值。已关闭的界面上的 split，或以 `listen = false` 打开的 split（见 [界面](../protocol/surfaces.md#open-and-close)）会绘制其手柄，但不会移动，也不发送任何东西。

```lua
-- event(state, ev, cx)
if ev.ev == "change" and ev.id == "main.browser" then
	state.sizes = ev.value
end
```

**键盘：** 没有自己的键盘处理（节点从不获取焦点）。你的程序拥有按键：把 `active` 设为正在移动的手柄，并在每次按键时发送新的 `sizes`（例如 ←/→ 移动 2%，⇧ 移动 10%）；`active` 会把该手柄绘制为按住状态并显示其提示条。完成后清除 `active`。

**可访问性：** 每个手柄是 `role="separator"`，带 `aria-orientation`（并排窗格之间为 `vertical`）、`aria-valuenow`（其前一个窗格的份额，以百分比表示）、`aria-valuemin="0"`、`aria-valuemax="100"` 和 `aria-label="Resize panes"`；其抓手和提示条为 `aria-hidden`。

**动效：** 抓手在悬停时淡入并缩放（0.22 秒 `--out`），分隔线和点会着色（0.15 秒 `--ease`），提示条淡出（0.14 秒）。在减少动效、`.sf-still` 和 `.sf-paused` 下关闭。

**样式：**

```html
<div class="sf sf-split" data-id="main.browser" data-variant="hairline" data-dir="row">
	<div class="sf-split-box">
		<div class="sf-split-pane" style="flex-grow: 360; min-width: calc(18 * var(--sf-cw))">
			<div class="sf-split-body"><!-- the first child --></div>
		</div>
		<div class="sf-split-handle held" role="separator" aria-orientation="vertical"
			aria-valuenow="36" aria-valuemin="0" aria-valuemax="100" aria-label="Resize panes">
			<span class="sf-split-grip" aria-hidden="true">
				<span class="sf-split-dot"></span><!-- ×6, shown by gutter -->
			</span>
			<span class="sf-split-tip" aria-hidden="true">
				<span class="a">36%</span><span class="sep"></span><span class="b">64%</span>
			</span>
		</div>
		<div class="sf-split-pane" style="flex-grow: 640">
			<div class="sf-split-body"><!-- the second child --></div>
		</div>
	</div>
</div>
```

`.sf-split` 元素本身在手柄被拖动期间获得类 `held`。依赖外观或方向的规则通过 `> .sf-split-box >` 生效，因此嵌套在窗格中的 split 保持自己的规则。

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-split` |
| 变体 / 方向 | `.sf-split[data-variant='gutter']`、`[data-variant='tiles']`；`.sf-split[data-dir='col']` |
| 拖动进行中 | `.sf-split.held` |
| 盒子（`hairline` 的边框、`col` 的高度） | `.sf-split-box`（split 增长时 `.fill`）（内部，可能变化） |
| 一个窗格 / 其滚动主体 | `.sf-split-pane`、`.sf-split-body`（内部，可能变化） |
| 一个手柄；按住、程序激活 | `.sf-split-handle`、`.sf-split-handle.held`、`.sf-split-handle.active`（内部，可能变化） |
| 抓手 / gutter 点 | `.sf-split-grip`、`.sf-split-dot`（内部，可能变化） |
| 份额提示条 | `.sf-split-tip`（`.a`、`.sep`、`.b`）（内部，可能变化） |
| 间隙 / 分隔线宽度 | `.sf-split` 上的 `--sf-split-gap`（按外观为 1px、6px、8px） |

## `scroll`

一个让子节点滚动而不是裁剪它们的盒子。给它一个边界，`max = { h = "12lines" }`，或由父级给它的高度（在带尺寸的 `col` 中 `grow`），其子节点（任意节点，像 `col` 的子节点那样按顺序绘制）就会在 Tern 的细线浮层滚动条下于其中滚动。任何其他节点上的 `max.h` 会裁剪超出部分并淡化切口（见[通用属性](#common-props-on-layout-nodes)）；当其余内容应保持可达时，请使用 `scroll`。

有两个行为使它也成为消息滚动器。`stick = "end"` 在内容增长时把它保持在末尾，无论是子节点到来还是最后一个子节点流式增长（`text` 的 [append](text.md#text-kinds-and-text-ops)），直到用户向上滚动；随后一个浮动的 **↓ N new** 药丸会计数在视野之外到达的子节点，并跳回末尾，再次跟随结尾。`variant = "fade"` 在内容继续的边缘淡化，并在一个 **N more ↓** 芯片上计数下方还剩多少。

**构建它：** `tern.ui.node("scroll", { stick = "end", max = { h = "14lines" } }, children)`（没有专门的构建器）。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"bar"` \| `"fade"` | `"bar"` | 外观（见下文）。其他值读作 `bar` |
| `stick` | `"end"` | 无 | 内容增长时保持到末尾，直到用户从末尾向上滚动；之后显示 **↓ N new** 药丸 |
| `pinned` | 布尔值 | 有 `stick` 时为 `true` | 被吸附的视图是否跟随其末尾。用户的滚动会本地改变它；与上次绘制不同的值会胜出（`false` 会让日志从其开头打开，但仍提供药丸） |
| `bar` | `"auto"` \| `"always"` | `"auto"` | 滑块何时显示：滚动时（以及指针进入时），或只要还有可滚动的内容就始终显示 |
| `gap` | `"none"` \| `"xs"` \| `"sm"` \| `"md"` \| `"lg"` | `"none"` | 子节点之间的间距，如同一 [`col`](#col) 的 |
| `noun` | 字符串或 `{ string, string }` | 无 | 计数所称谓的东西：`"line"`（复数加 `s`）或 `{ "entry", "entries" }`：「4 more lines」「2 new entries」。没有它时：「4 more」「2 new」 |

边界是通用的 `max.h`（或来自父级的高度：带尺寸的 `col` 中的 `grow`、`basis`）；没有边界时，盒子随内容增长，什么也不会滚动。其他通用属性同样有效：`title`、`aria`、`role`、`hidden`，以及弹性属性。

| 变体 | 外观 | 用途 |
| --- | --- | --- |
| `bar` | 内容到边缘；一个 6px 的浮层滑块离右边缘 2px，在视图滚动时显示，然后淡出（类似 macOS 的滚动视图），在指针下变宽。其 12px 的槽带接受按压：拖动滑块，或按槽带把滑块带到指针下 | 列表、窗格、用户有意滚动的任何东西 |
| `fade` | 条状外观，外加在内容继续的上下边缘淡化，右下角一个小巧的玻璃质感 **N more ↓** 芯片，计数完全位于折叠之下的子节点（当剩余内容在视野内最后一个子节点里时显示「More ↓」）。点击向下滚动大半个视图 | 预览和摘要，让「还有更多」一眼可读 |

`stick = "end"` 对任一变体都有效。被固定时，视图接收每个新子节点以及最后一个子节点的每次增长（流式的 `text` 追加），而不会离开其末尾。向上滚动则放开；滚回末尾、点击药丸，或程序把 `scroll` 操作发往 `"end"`，会再次固定它。放开期间，药丸显示 **↓ N new**，数字是下方到达且尚未进入视野的子节点数（用户滚过它们时数字会减少），或者在没有任何新内容到来时只显示一个圆形箭头；其下的底边会淡化。使用 `fade` 时，药丸取代芯片。

```lua
local ui = tern.ui

return {
	main = ui.col({
		-- A build log that follows its output.
		ui.node("scroll", { key = "log", stick = "end", max = { h = "14lines" } }, state.lines),
		-- Release notes with fading edges and a "4 more changes" chip.
		ui.node("scroll", { key = "notes", variant = "fade", noun = "change", max = { h = "8lines" } }, state.notes),
		-- A chat: messages 6px apart, the pill reading "2 new messages".
		ui.node("scroll", {
			key = "chat", stick = "end", gap = "sm", noun = { "message", "messages" }, max = { h = "20lines" },
		}, state.messages),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-scroll.light.png" srcset="/figures/elements-layout-scroll.light.png 2x" alt="三张卡片：一个文件列表，右边缘有一条细滚动条滑块；一个变更列表，底部几行淡出在一个显示 5 more changes 的小芯片之下；一个服务器日志停在开头，底部有一个蓝色药丸显示 3 new lines">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-scroll.dark.png" srcset="/figures/elements-layout-scroll.dark.png 2x" alt="三张卡片：一个文件列表，右边缘有一条细滚动条滑块；一个变更列表，底部几行淡出在一个显示 5 more changes 的小芯片之下；一个服务器日志停在开头，底部有一个蓝色药丸显示 3 new lines">
<figcaption>三种外观：浮层条（此处以 <code>bar = "always"</code> 显示；默认在滚动时显示）、带其芯片的 <code>variant = "fade"</code>，以及滚动离开末尾的 <code>stick = "end"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-scroll-log.light.png" srcset="/figures/elements-layout-scroll-log.light.png 2x" alt="一个构建日志显示其最后几行，较早的行在顶部淡出；旁边是一个两行的日志，没有滚动条、淡化或药丸">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-scroll-log.dark.png" srcset="/figures/elements-layout-scroll-log.dark.png 2x" alt="一个构建日志显示其最后几行，较早的行在顶部淡出；旁边是一个两行的日志，没有滚动条、淡化或药丸">
<figcaption>被吸附的日志在添加行、最后一行流式增长时保持在末尾；放得下的内容完全不显示装饰。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-scroll-chat.light.png" srcset="/figures/elements-layout-scroll-chat.light.png 2x" alt="一个由灰色和蓝色消息气泡组成的聊天，底部一个浮动药丸显示 2 new messages">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-scroll-chat.dark.png" srcset="/figures/elements-layout-scroll-chat.dark.png 2x" alt="一个由灰色和蓝色消息气泡组成的聊天，底部一个浮动药丸显示 2 new messages">
<figcaption>用户向上滚动过的消息滚动器：药丸计数其下方未见过的消息，并跳转到最新的一条。</figcaption>
</figure>

**子节点：** 任意节点，按顺序绘制（按 `gap` 间隔）。

**事件：** 无。滚动、固定和计数都属于观察者，因此已关闭界面中或以 `listen = false` 打开的 `scroll` 滚动方式相同。

**键盘：** 节点从不获取焦点。程序用[`scroll` 操作](../protocol/documents.md#frame-ops)在其 id（或其中任何节点）上滚动盒子：`"page-up"`、`"page-down"`、`"line-up"`、`"line-down"`、`"start"`、`"end"`。在区块中，`cx:frame({ { "scroll", "main.log", "page-up" } })`。`"end"` 会再次固定被吸附的视图（在用户发送消息时这样做）。`pinned` 直接设置固定状态。

**可访问性：** 被吸附视图的滚动器有 `role="log"`（新子节点会被礼貌地宣布）。芯片和药丸是按其作用命名的按钮（「4 more lines below, scroll down」「2 new messages, jump to latest」），在未显示时对辅助技术隐藏；条是装饰性的。

**样式：**

```html
<div class="sf sf-scroll scroll fade stick can sf-clip" data-id="main.log">
	<div class="sf-scroll-view gap-sm down up" role="log"><!-- children --></div>
	<div class="sf-scroll-bar fa" aria-hidden="true"><div class="sf-scroll-thumb"></div></div>
	<button class="sf-scroll-more">
		<span class="n">4</span><span class="w">more</span><svg class="ico">…</svg>
	</button>
	<div class="sf-scroll-dock">
		<button class="sf-scroll-jump on" aria-label="2 new messages, jump to latest">
			<svg class="ico">…</svg><span class="n">2</span><span class="w">new messages</span>
		</button>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点（受限的框架） | `.sf-scroll` |
| 变体 / 行为 | `.sf-scroll.fade`、`.sf-scroll.stick`、`.sf-scroll.always` |
| 有可滚动的内容 | `.sf-scroll.can` |
| 滚动器（子节点的父级） | `.sf-scroll-view`（内部，可能变化） |
| 视图上方 / 下方的内容 | `.sf-scroll-view.up`、`.sf-scroll-view.down`（内部，可能变化） |
| 滑块（拖动时为槽带） | `.sf-scroll-thumb`（`.sf-scroll-bar`、`.sf-scroll-bar.held`）（内部，可能变化） |
| 「N more」芯片，显示时 | `.sf-scroll-more`、`.sf-scroll-more.on`（内部，可能变化） |
| 「↓ N new」药丸，显示 / 仅箭头 | `.sf-scroll-jump.on`、`.sf-scroll-jump.bare`（内部，可能变化） |
| 计数 / 其文字 | `.sf-scroll-more .n`、`.sf-scroll-jump .w`（内部，可能变化） |

## `empty`

窗格、卡片、列表或拖放目标在还没有内容时显示的东西。它在一个标题中说明缺了什么，用一行弱化文本说明原因（或该做什么），并作为其子节点容纳填充它的操作，通常是一个 [`button`](input.md#button)。请在数据缺失的视图的位置上使用它，而不是在它旁边；保留视图的 `key`，这样空状态和内容会在同一个位置轮流出现。

它是每个视图都有的[四种状态](../guides/design.md#the-four-states)之一（加载中、空、错误、成功）：`tone = "error"` 使它成为整个窗格的错误状态，其子节点中包含一个 重试 按钮。

三种外观，由 `variant` 选择：

- `center`（默认）：一个位于柔和圆形凹槽中的图标、标题、一行文本和其下方的操作，在所得空间中居中。用于卡片或窗格。
- `inline`：一行：图标、标题和弱化文本，操作在其末端。用于表格大小的区域或小面板；`frame = true` 会让它绘制在一张细线卡片中。给它的按钮设置 `variant = "quiet"` 和 `size = "sm"`。
- `drop`：一个虚线区域，图标在凸起的方块中，还有标题、一行文本和操作；按钮的 `keys` 会绘制其键帽提示。当程序看到拖动在其上方时，`over = true` 会以强调色点亮它。

一切都以短暂的淡入出现（减少动效时没有）。

**构建它：** `tern.ui.node("empty", { icon = …, title = …, text = … }, { button })`（没有专门的构建器）。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"center"` \| `"inline"` \| `"drop"` | `"center"` | 外观（见下文）。其他值读作 `center` |
| `icon` | 图标名称 | 按外观：`inbox`、`info`、`file-plus`；带 `error` 或 `warning` 色调时为 `warn` | 图标（[图标名称](data.md#icon-names)）；`""` 表示没有 |
| `title` | spans 或字符串 | 无 | 缺少了什么，用几句话 |
| `text` | spans 或字符串 | 无 | 一行弱化文本：原因，或该做什么 |
| `tone` | 色调名称 | 无 | `error` 或 `warning` 为图标（以及 `drop` 边框）着色：一个错误空状态 |
| `frame` | 布尔值 | `false` | 仅 `inline`：把该行绘制在一张细线卡片中 |
| `over` | 布尔值 | `false` | 仅 `drop`：有拖动位于区域上方，它以强调色点亮 |

通用属性（`grow`、`key`、`min`、`max` 等）适用；给 `center` 和 `drop` 设置 `grow` 以填满窗格。

| 变体 | 外观 | 适用 |
| --- | --- | --- |
| `center` | 圆形凹槽中的图标、标题、一行文本、其下的操作，居中 | 卡片、窗格、视图的首次运行 |
| `inline` | 一行：图标、标题、弱化文本，操作在末端 | 表格大小的区域、小面板、无命中的筛选 |
| `drop` | 虚线区域、图标方块、标题、一行文本、带键帽的操作 | 接受拖入文件的地方 |

```lua
local ui = tern.ui

return {
	main = ui.col({
		ui.node("empty", { icon = "inbox", title = "No deployments yet", text = "Push to main or run tern deploy." }, {
			ui.button("New deployment", { variant = "primary", icon = "rocket", actions = { click = "deploy" } }),
		}),
		ui.node("empty", { variant = "inline", frame = true, icon = "search", text = "Nothing matches “zzz”" }, {
			ui.button("Clear", { variant = "quiet", size = "sm", keys = { "esc" }, actions = { click = "clear" } }),
		}),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-empty.light.png" srcset="/figures/elements-layout-empty.light.png 2x" alt="左侧，一张 Deployments 卡片容纳一个居中的空状态：柔和圆形凹槽中的收件箱图标、No deployments yet、一行弱化文本和一个蓝色的 New deployment 按钮。右侧，三个带边框的单行空状态：带安静 Refresh 的 No open issues、带 Clear 和 esc 键帽的 Nothing matches zzz，以及带 Retry 的红色 Offline 行">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-empty.dark.png" srcset="/figures/elements-layout-empty.dark.png 2x" alt="左侧，一张 Deployments 卡片容纳一个居中的空状态：柔和圆形凹槽中的收件箱图标、No deployments yet、一行弱化文本和一个蓝色的 New deployment 按钮。右侧，三个带边框的单行空状态：带安静 Refresh 的 No open issues、带 Clear 和 esc 键帽的 Nothing matches zzz，以及带 Retry 的红色 Offline 行">
<figcaption>卡片中的 <code>center</code>，以及带 <code>frame</code> 的 <code>inline</code>，最后一个带 <code>tone = "error"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-empty-drop.light.png" srcset="/figures/elements-layout-empty-drop.light.png 2x" alt="两个虚线拖放区域：No environment yet，带 Drop a .env file here, or 和一个带 N 键帽的 Create 按钮；旁边是 over 状态，其虚线边框和底色为强调色，显示 Release to import">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-empty-drop.dark.png" srcset="/figures/elements-layout-empty-drop.dark.png 2x" alt="两个虚线拖放区域：No environment yet，带 Drop a .env file here, or 和一个带 N 键帽的 Create 按钮；旁边是 over 状态，其虚线边框和底色为强调色，显示 Release to import">
<figcaption><code>drop</code>，静止状态与 <code>over = true</code> 时。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-empty-pane.light.png" srcset="/figures/elements-layout-empty-pane.light.png 2x" alt="整个窗格被一个居中的错误状态占据：红色调凹槽中的警告图标、Could not load deployments、一行弱化文本中的 API 原因，以及 Try again 和 Open logs 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-empty-pane.dark.png" srcset="/figures/elements-layout-empty-pane.dark.png 2x" alt="整个窗格被一个居中的错误状态占据：红色调凹槽中的警告图标、Could not load deployments、一行弱化文本中的 API 原因，以及 Try again 和 Open logs 按钮">
<figcaption>处于错误状态的完整窗格：<code>tone = "error"</code>，带 <code>grow</code>。</figcaption>
</figure>

**子节点：** 操作，按顺序，进入 `div.sf-empty-acts`。

**事件：** 没有自己的事件。其子节点发送自己的事件（`button` 带 `act` 的 `action`）。

**键盘：** 该节点从不获取焦点。在程序中绑定操作的按键，并把它们显示为按钮的 `keys`；根据程序自己的拖动跟踪设置 `over`。

**可访问性：** 该节点为 `role="status"`；图标为 `aria-hidden`。

**样式：**

```html
<div class="sf sf-empty framed" data-id="main.issues" data-variant="inline" data-tone="error" role="status">
	<div class="sf-empty-in">
		<span class="sf-empty-ic" aria-hidden="true"><svg class="ico">…</svg></span>
		<div class="sf-empty-copy">
			<div class="sf-empty-title">Offline</div>
			<div class="sf-empty-text">Could not reach the API</div>
		</div>
		<div class="sf-empty-acts"><!-- children --></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-empty` |
| 变体 / 色调 | `.sf-empty[data-variant='inline']`、`[data-variant='drop']`；`.sf-empty[data-tone='error']` |
| 带框的行 / 拖动悬停 | `.sf-empty.framed`、`.sf-empty.over` |
| 内部盒子 | `.sf-empty-in`（内部，可能变化） |
| 图标 | `.sf-empty-ic`（内部，可能变化） |
| 标题与一行文本 | `.sf-empty-copy`、`.sf-empty-title`、`.sf-empty-text`（内部，可能变化） |
| 操作 | `.sf-empty-acts`（内部，可能变化） |

## `rule`

一条水平细线（`--l2`），一行高（`--sf-lh`），带 `role="separator"`。带 `label` 时，标签位于两条细线之间的中央，使用 11.5px 无衬线字体和 `--t3`。没有标签、图标、时间或 `end` 时，这条线是单条全宽线，并得到类 `bare`。

rule 也是记录标记某个时刻的方式：一天的分界、一个检查点、某人的加入、一次压缩。三种外观，由 `variant` 选择：

- `line`（默认）：细线分隔符，标签之前可选择带 `icon`，之后可选择带 `time`（`Checkpoint 3 · 14:02`），在两条细线之间居中。
- `note`：一行左对齐的弱化文本：图标、标签，以及右边缘以等宽字体显示的 `time`。带 `end` 子节点（一个 恢复 按钮）时，它变成一行带框的检查点：一张卡片色调的圆角行，带细线边框，标签为 `--t1`，图标为强调色（或色调色），控件在右侧。
- `pin`：记录轨道上的一个药丸：一条 1.5px 的垂直轨道从左侧贯穿该行（连续的 pin 和行会连成一条轨道），药丸坐在其上，带图标、标签（中等字重）以及等宽字体的 `time`，由强调色或 `tone` 着色。`end` 子节点位于药丸旁边。

用 `line` 分隔分组（天、章节），用 `note` 表示处于记录流中的事件，用 `pin` 表示用户可以跳回的位点。把操作放在 `end` 中而不是 rule 旁边：rule 会放置它，而点击它属于按钮自己的事件。

**构建它：** `tern.ui.rule(label?)`（见 [UI 构建器](../reference/ui.md#layout)），或 `tern.ui.node("rule", { label = "Older" })`。各变体和其他属性需要 `tern.ui.node`：`tern.ui.node("rule", { variant = "note", label = …, icon = …, time = …, ["end"] = id }, { button })`。与 [`card`](#card) 一样，`end` 是 Luau 的关键字，写作 `["end"] = …`，并按 id 命名 rule 自己的某个子节点。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"line"` \| `"note"` \| `"pin"` | `"line"` | 外观（见下文）。未知值绘制为 `line`。添加类 `v-note` / `v-pin` |
| `label` | spans 或字符串 | 无 | 标签；span 样式令牌适用（`12 files` 这类细节用 `muted`） |
| `icon` | 图标名称 | 无 | 标签之前的图标（[图标名称](data.md#icon-names)：`history`、`user`、`warn`）。未知名称不绘制任何图标 |
| `time` | 字符串 | 无 | 时间或简短标记：`line` 中在标签之后作为 ` · 14:02`，`note` 中在右边缘以等宽字体显示，`pin` 中药丸内部以等宽字体显示 |
| `tone` | 色调名称 | 无 | 为图标（`line`、`note`）着色，或为整个药丸（`pin`）着色；即通用的 `data-tone` |
| `end` | 某个子节点的 id | 无 | 该子节点绘制在末尾：`line` 中在标签之后，`note` 中在带框行的右侧，`pin` 中在药丸旁边 |

| 变体 | 外观 | 带 `end` 时 |
| --- | --- | --- |
| `line` | 两条细线之间居中的 图标 · 标签 · 时间 | 子节点跟随标签 |
| `note` | 左对齐的弱化行：图标、标签（省略号截断）、右边缘的时间 | 带框的检查点行（类 `framed`）：卡片背景、细线边框、`--r-ctl` 圆角、标签为 `--t1`、强调色图标 |
| `pin` | 垂直记录轨道上一个着色的药丸（图标、标签、时间） | 子节点位于药丸旁边 |

**子节点：** 只有 `end` 命名的那个子节点，绘制进 `span.sf-rule-end`；其他子节点不会被绘制。

**事件：** 没有自己的事件；`actions` 的行为与任何节点相同。`end` 子节点发送自己的事件（`button` 的 `action`），带着自己的 id。

**键盘：** rule 从不获取焦点。提供键盘恢复的程序在 `end` 按钮上绑定按键（`keys`）。

**可访问性：** `role="separator"`，当 rule 有 `end` 子节点时为 `role="group"`（分隔符的内容是呈现性的，会隐藏控件）。图标为 `aria-hidden`。

**样式：**

```html
<!-- line -->
<div class="sf sf-rule" data-id="main.3" role="separator">
	<span class="sf-rule-label"><svg class="ico sf-rule-ic">…</svg>Checkpoint 3<span class="sf-rule-time"> · 14:02</span></span>
</div>
<!-- note with end -->
<div class="sf sf-rule v-note framed" data-id="main.note" role="group">
	<svg class="ico sf-rule-ic">…</svg><span class="sf-rule-label">Checkpoint 3</span><span class="sf-rule-time">14:02</span>
	<span class="sf-rule-end"><!-- the end child --></span>
</div>
<!-- pin -->
<div class="sf sf-rule v-pin" data-id="main.pin" role="group">
	<span class="sf-rule-pill"><svg class="ico sf-rule-ic">…</svg><span class="sf-rule-label">Checkpoint 3</span><span class="sf-rule-time">14:02</span></span>
	<span class="sf-rule-end"><!-- the end child --></span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-rule` |
| 细线 | `.sf-rule::before`、`.sf-rule::after`（`.sf-rule.bare` 上的 `::after` 被隐藏） |
| 无标签 | `.sf-rule.bare` |
| 变体 | `.sf-rule.v-note`、`.sf-rule.v-pin`；带框的 note 为 `.sf-rule.v-note.framed` |
| 轨道（`pin`） | `.sf-rule.v-pin::before` |
| 标签 | `.sf-rule-label`（内部，可能变化） |
| 图标、时间、药丸、end 容器 | `.sf-rule-ic`、`.sf-rule-time`、`.sf-rule-pill`、`.sf-rule-end`（内部，可能变化） |
| 药丸颜色 | `.sf-rule-pill` 上的 `--pc`（强调色，或带色调时 `--tc`） |

```lua
local ui = tern.ui

return {
	main = ui.col({ ui.text("today"), ui.rule("Yesterday"), ui.text("yesterday"), ui.rule(), ui.text("older") }),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-rule.light.png" srcset="/figures/elements-layout-rule.light.png 2x" alt="一条带标签的 rule，Yesterday 居中于两条细线之间，其下方一条无标签的全宽细线">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-rule.dark.png" srcset="/figures/elements-layout-rule.dark.png 2x" alt="一条带标签的 rule，Yesterday 居中于两条细线之间，其下方一条无标签的全宽细线">
</figure>

记录标记，其中带框 note 和 pin 的 `end` 子节点是一个 恢复 按钮：

```lua
local ui = tern.ui

return {
	main = ui.col({
		ui.node("rule", { label = "Checkpoint 3", icon = "history", time = "14:02" }),
		ui.node("rule", { variant = "note", label = "Sarah joined the session", icon = "user", time = "14:01" }),
		ui.node("rule", { variant = "note", label = "Context compacted · 182k → 41k", icon = "warn", tone = "warning" }),
		ui.node("rule", {
			key = "note", variant = "note", label = "Checkpoint 3", icon = "history", time = "14:02",
			["end"] = "main.note.restore",
		}, {
			ui.button("Restore", { key = "restore", variant = "quiet", size = "sm", actions = { click = "restore:3" } }),
		}),
		ui.node("rule", {
			key = "pin", variant = "pin", label = "Checkpoint 3", icon = "history", time = "14:02",
			["end"] = "main.pin.restore",
		}, {
			ui.button("Restore", {
				key = "restore", variant = "quiet", size = "sm", icon = "undo", actions = { click = "restore:3" },
			}),
		}),
	}),
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-rule-marker.light.png" srcset="/figures/elements-layout-rule-marker.light.png 2x" alt="三条 line rule（今天；带历史图标和 14:02 的 Checkpoint 3；带人形图标的 Sarah joined），三条 note 行（右侧带时间的加入、一条警告色调的压缩、一条普通 note），两条带框且带 Restore 按钮的检查点行，以及垂直轨道上的三个药丸，第一个旁边带一个 Restore 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-rule-marker.dark.png" srcset="/figures/elements-layout-rule-marker.dark.png 2x" alt="三条 line rule（今天；带历史图标和 14:02 的 Checkpoint 3；带人形图标的 Sarah joined），三条 note 行（右侧带时间的加入、一条警告色调的压缩、一条普通 note），两条带框且带 Restore 按钮的检查点行，以及垂直轨道上的三个药丸，第一个旁边带一个 Restore 按钮">
<figcaption>三种 rule 变体：<code>line</code>、<code>note</code>（带 <code>end</code> 子节点的带框形式）和 <code>pin</code>。</figcaption>
</figure>

## `spacer`

一块固定的垂直空间（`flex: none`），`aria-hidden`。要在 `row` 或 `col` 中获得可伸缩的空间，请改用带 `grow = 1` 的空堆栈（见 [`row`](#row)）。Tern 自己安排区块及其各部分（`--sf-block-gap`、`--sf-inner-gap`）；只有节奏没有给你的空间才需要用 spacer。

**构建它：** `tern.ui.node("spacer", { size = "lg" })`（没有专门的构建器）。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `size` | `"none"` \| `"xs"` \| `"sm"` \| `"md"` \| `"lg"` | `"md"` | 高度：0、2px、6px、12px、20px。添加类 `sz-<value>`；未知值不匹配任何规则，回退为基准的 8px |

**子节点：** 无（被忽略）。

**事件：** 没有自己的事件。

**样式：**

```html
<div class="sf sf-spacer sz-md" data-id="main.4" aria-hidden="true"></div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-spacer` |
| 尺寸 | `.sf-spacer.sz-none` … `.sz-lg` |

```lua
local ui = tern.ui

return { main = ui.col({ ui.text("header"), ui.node("spacer", { size = "lg" }), ui.text("body") }) }
```

每个尺寸，在两个徽章之间：

```lua
local ui = tern.ui

local cols = {}
for _, size in { "none", "xs", "sm", "md", "lg" } do
	table.insert(cols, ui.node("col", {}, {
		ui.badge(size, "accent"),
		ui.node("spacer", { size = size }),
		ui.badge(size, "accent"),
	}))
end
return { main = ui.node("row", { gap = "lg", align = "start" }, cols) }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-layout-spacer.light.png" srcset="/figures/elements-layout-spacer.light.png 2x" alt="五对堆叠的徽章，none、xs、sm、md 和 lg，每对内部的间隙从 0 增长到 20 像素">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-layout-spacer.dark.png" srcset="/figures/elements-layout-spacer.dark.png 2x" alt="五对堆叠的徽章，none、xs、sm、md 和 lg，每对内部的间隙从 0 增长到 20 像素">
</figure>

## 稳定的钩子

`.sf-col`、`.sf-row`、`.sf-card`、`.sf-section`、`.sf-split`、`.sf-scroll`、`.sf-empty`、`.sf-rule`、`.sf-spacer`、`[data-id]`、`[data-role]`、`[data-tone]`、`[data-variant]`、`[data-dir]`、`[data-mark]`、`[data-href]` 以及区域的 `[data-surface]` 都是稳定的。跟随属性的状态类（`gap-*`、`al-*`、`js-*`、`wrap`、`sz-*`、`collapsible`、`collapsed`、`selected`、`inset`、`bare`、`fade`、`stick`、`always`、`framed`、`over`、`v-note`、`v-pin`）跟随上面的属性；`held`（split 的拖动）和 `can`（有东西可滚动的 scroll）跟随用户。内部部件上的类（`.sf-card-head`、`.sf-head`、`.sf-card-ic`、`.sf-chip`、`.sf-chev`、`.sf-card-body`、`.sf-more`、`.sf-section-head`、`.sf-section-body`、`.sf-split-*`、`.sf-scroll-*`、`.sf-empty-*`、`.sf-rule-label`、`.sf-rule-ic`、`.sf-rule-time`、`.sf-rule-pill`、`.sf-rule-end`）属于 Tern 的结构：内部，版本之间可能变化。见 [样式化视图](../styles/index.md) 和 [支持的 CSS](../styles/css.md)。