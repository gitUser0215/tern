# 条栏、提示与浮层

外壳种类用来框住一个视图，而不是承载它的内容：沿边缘排列 `seg` 段的 `status` 条带、短暂的 `toast` 通知，以及浮在视图之上的 `overlay` 玻璃面板（弹窗、选择器、对话框、表单页）。

| 种类 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`status`](#status) | `tern.ui.node("status", …)` | 一条 24 px 的条带，带左右两个段组；变窄时会丢弃低优先级的段 |
| [`seg`](#seg) | `tern.ui.node("seg", …)` | 一个状态段：图标、spans、色调、可选点击 |
| [`toast`](#toast) | `tern.ui.node("toast", …)` | 窗口提示层中的一条通知；节点本身不绘制任何内容 |
| [`overlay`](#overlay) | `tern.ui.node("overlay", …)` | 视图之上的一张玻璃卡片，居中或锚定，可选模态 |

这些种类都没有专用的构建器；请使用 [`tern.ui.node`](../reference/ui.md#node)。

## `status`

一条 24 px 高的条带，采用 kit 状态栏的外观：`--t3` 文本、11.5 px 字号，顶部一条 `--l1` 细线，填充为页面填充色（`var(--sf-status-bg, var(--page))`），除非设置了 `transparent`。它拥有自己的子节点：每个子节点都进入左侧组，只有 `side = "right"` 的 `seg` 进入右侧组（被推到右边缘）。子节点在各自组内保持原有顺序。

**适配。** Tern 在条带被绘制时、在它或它的段发生变化时、以及其区域宽度发生变化时，都会测量条带。只要各段的宽度之和超过这一行，它就隐藏（`.sf-drop`）`priority` 最低的那个 `seg`。相同时，先丢弃离自己边缘最远的段（两侧从各自的边缘向内交替：左侧第 1 个、右侧第 1 个、左侧第 2 个、右侧第 2 个，……，其中靠后的那个先被丢弃，所以正好打平时右侧的段先走）。带 `min = { w = … }` 的 `seg` 只计入它的最小宽度，并截断到该宽度、以省略号收尾（`.shrinks`），而不是被丢弃。最后剩下的那个段始终保留，并做截断。不是 `seg` 的子节点既不会被丢弃也不会收缩。

**构建它：** `tern.ui.node("status", { … }, { segs… })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `transparent` | 布尔值 | `false` | 无填充：条带会透出它背后的内容（`.transparent`） |
| `aria` | 字符串 | `"Status"` | 该组的无障碍名称（`aria-label`） |

通用属性与任何节点上的用法相同（见 [元素](index.md)）。

**子节点：** 由条带放置：`side = "right"` 的 `seg` 在右侧组，其余都在左侧组。

**事件：** 自身没有事件；`actions` 与任何节点上的用法相同。

**样式：**

```html
<div class="sf sf-status" data-id="dock.bar" role="group" aria-label="Status">
	<div class="sf-st-row">
		<div class="sf-st-l"><div class="sf sf-seg" …>…</div></div>
		<div class="sf-st-r"><div class="sf sf-seg" …>…</div></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-status` |
| 无填充 | `.sf-status.transparent` |
| 内边距内的行 | `.sf-st-row`（内部，可能变化） |
| 左侧组 | `.sf-st-l`（内部，可能变化） |
| 右侧组 | `.sf-st-r`（内部，可能变化） |
| 持有截断段的组（只有这样的组才会让出宽度；另一组保持其段完整） | `.sf-st-l.shrinks`、`.sf-st-r.shrinks`（内部，可能变化） |

在条带或它的某个祖先上设置 `--sf-status-bg`，即可改变它的填充，而无需覆盖 `background`。

## `seg`

一个状态段：一个图标、spans 和一个色调，20 px 高，左右内边距 6 px，圆角 5 px。带 `actions.click`（或 `dblclick`）时，它会得到 `.sf-act` 和悬停填充（`--l1`，文本 `--t1`）。子节点（例如一个小 `meter`）位于图标与文本之间，其容器在没有子节点时隐藏。`status` 之外的 `seg` 会单独绘制为一个段。

**构建它：** `tern.ui.node("seg", { text = "main", icon = "branch" })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | 字符串 | `""` | 纯文本（`spans` 缺失时使用） |
| `spans` | spans | 无 | 带样式的文本；优先于 `text` |
| `icon` | 字符串 | 无 | 一个图标名（名称见 [数据](data.md#icon)）。未知名称不显示图标 |
| `tone` | 字符串 | 无 | `neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted`、`user`：为图标着色（`--tc`），并把文本提升到 `--t2`。`neutral` 不为图标着色 |
| `side` | `"right"` | 左侧 | 在 `status` 内，表示右侧组 |
| `priority` | 数字 | `0` | 条带变窄时的丢弃顺序：越低越先丢弃 |
| `min` | `{ w = extent }` | 无 | 截断到该宽度，而不是被丢弃。`"20ch"`（字符单元）或行宽的比例（`0.3`）；`"Nlines"` 在此被忽略。在 `seg` 上，`min.w` 不是 CSS 的 `min-width`：由条带的适配逻辑应用它，并且最后剩下的那个段会截断到它的下限之下 |
| `actions` | `{ click?, dblclick?, menu? }` | 无 | 通用动作：点击会发送一个 `action` 事件 |

`role` 为 `omp.status.<icon>` 时，在没有 `icon` 的情况下也会选取一个图标；这是给 omp 用的。

**子节点：** 按顺序绘制在图标与文本之间的 `.sf-seg-k` 容器里。

**事件：** 自身没有事件；`actions` 会发送 `action` 事件
（`{ev = "action", id, act}`），与任何节点上一样。

**样式：**

```html
<div class="sf sf-seg sf-act" data-id="dock.bar.branch" data-tone="accent">
	<span class="sf-seg-ic"><svg class="ico">…</svg></span>
	<span class="sf-seg-k sf-hidden"></span>
	<span class="sf-seg-t">main</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-seg` |
| 可点击 | `.sf-seg.sf-act` |
| 带色调 | `.sf-seg[data-tone='warning']` |
| 因空间不足被丢弃 | `.sf-seg.sf-drop`（`display: none`） |
| 截断中 | `.sf-seg.shrinks` |
| 图标容器 | `.sf-seg-ic`（12 px，内部，可能变化） |
| 子节点容器 | `.sf-seg-k`（内部，可能变化） |
| 文本 | `.sf-seg-t`（省略号、表格数字，内部，可能变化） |

```lua
local ui = tern.ui

local function bar(state)
	return ui.node("status", { key = "bar" }, {
		ui.node("seg", { key = "branch", icon = "branch", text = state.branch, priority = 3 }),
		ui.node("seg", {
			key = "path",
			spans = { ui.span(state.path, "path") },
			min = { w = "12ch" },
			priority = 5,
		}),
		ui.node("seg", {
			key = "errors",
			side = "right",
			icon = "warn",
			tone = state.errors > 0 and "error" or "neutral",
			text = tostring(state.errors),
			priority = 4,
			actions = { click = "show-errors" },
		}),
		ui.node("seg", { key = "clock", side = "right", text = state.clock, priority = 1 }),
	})
end

return { dock = ui.col({ bar(state) }) }
```

当窗格变窄时，`clock` 先消失，然后是 `branch`；`path` 会先截断到 12 个字符单元，之后 `errors` 才会被丢弃。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-status.light.png" srcset="/figures/elements-chrome-status.light.png 2x" alt="停靠区中的两条状态条：完整的那条包含分支、路径、一个红色警告计数和一个时钟；它下方是一条更窄的副本，时钟已消失，路径以省略号结尾">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-status.dark.png" srcset="/figures/elements-chrome-status.dark.png 2x" alt="停靠区中的两条状态条：完整的那条包含分支、路径、一个红色警告计数和一个时钟；它下方是一条更窄的副本，时钟已消失，路径以省略号结尾">
<figcaption>带 <code>errors = 2</code> 的条栏，以及它下方同一条栏被限制到停靠区宽度的 45%（<code>max = { w = 0.45 }</code>）：<code>clock</code> 被丢弃，<code>path</code> 被截断。</figcaption>
</figure>

## `toast`

一条短暂的通知。节点自己的元素是空的并且隐藏（`.sf-toast { display: none }`、`aria-hidden`）；Tern 通过 kit 的提示层展示这条通知：一条圆角 12 px 的玻璃提示，固定在窗口底部居中处（距底部 28 px），宽度随其文本而定，超过 560 px（或窗口宽度减去 32 px）时换行，它位于 `<body>` 之下而不是你的界面里。当你的停靠区在屏幕上占着位置时（例如一个输入框），提示会改为升到它上方 12 px，因此绝不会遮住你的输入。在手机上，提示则改为从顶部栏下方落下。它在节点首次被绘制时显示，之后每当它的 `text`、`sub`、`tone` 或 `ttl` 变化时再次显示；其他属性的变化不会让它重新显示，节点滚出很长的会话记录再滚回来也不会。整个窗口同一时刻只显示一条提示，所以新的一条（你的或 Tern 的）会就地替换上一条：快速连续更新的提示只改变文本，不会再次播放入场动画。它停留 2.2 秒（成功）或 5.2 秒（信息、错误），然后在 260 ms 内淡出；`ttl` 可以让它更早消失（在 200 ms 内淡出，减少动态效果时立即消失）。移除节点会移除仍在显示的提示，无论它是否已滚出会话记录；之后在同一 id 下添加的节点是一条新提示：即使属性相同也会显示。

要在处理函数中显示一条通知而不保留节点，请使用 `cx:toast`（见
[宿主 API](../reference/api-host.md)）。

**构建它：** `tern.ui.node("toast", { text = "Saved", tone = "success" })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | 字符串 | `""` | 消息 |
| `sub` | 字符串 | `""` | 其后的等宽细节：仅首行，最多 120 个字符，为空时隐藏 |
| `tone` | 字符串 | success | `error` → 错误提示（警告图标、`--bad` 描边、`role="alert"`）；`info` 或 `accent` → 信息提示（信息图标、accent 色）；其他任何值 → 成功提示（对勾图标） |
| `ttl` | 数字（毫秒） | 无 | 经过这么多毫秒后让它消失（会截断；负值被忽略）。它只能缩短停留时间；超过 2.2 秒 / 5.2 秒时提示早已消失 |

**子节点：** 无（被忽略）。

**事件：** 无。

**样式：**

```html
<!-- the node, in your surface -->
<div class="sf sf-toast" data-id="main.saved" data-tone="error" aria-hidden="true"></div>
<!-- what shows, under <body> -->
<div class="toast err" role="alert" aria-live="assertive">
	<svg class="ico" aria-hidden="true">…</svg><span>Save failed</span><span class="mono">disk full</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点（始终隐藏） | `.sf-toast` |
| 显示出来的通知 | kit 的 `.toast`、`.toast.info`、`.toast.err`（在你的界面之外） |

通知位于你的区域之外，所以限定到
`[data-surface='plugin.<plugin>.<block>']` 的样式表无法作用到它。请把它的外观视为 Tern 的。

```lua
local ui = tern.ui
-- show a toast while state.notice is set; bump state.notice_n to re-show the
-- same text (a new key is a new node, which shows on its first draw)
local main = { ui.text(state.body) }
if state.notice then
	table.insert(main, ui.node("toast", {
		key = "notice" .. state.notice_n,
		text = state.notice,
		sub = state.detail,
		tone = state.failed and "error" or "success",
		ttl = 1500,
	}))
end
return { main = ui.col(main) }
```

当 `state.notice = "Save failed"`、`state.failed = true`、`state.detail = "disk full: /Users/me/notes"` 时，通知会显示在窗口底部：

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-toast.light.png" srcset="/figures/elements-chrome-toast.light.png 2x" alt="窗口底部居中的一条错误提示：一个警告图标、Save failed，以及等宽细节 disk full: /Users/me/notes，装在外围带红色描边的玻璃通知里">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-toast.dark.png" srcset="/figures/elements-chrome-toast.dark.png 2x" alt="窗口底部居中的一条错误提示：一个警告图标、Save failed，以及等宽细节 disk full: /Users/me/notes，装在外围带红色描边的玻璃通知里">
</figure>

## `overlay`

`layer` 区域中的一张浮动玻璃卡片：一个弹窗、一个选择器、一个对话框、一个整页表单，或者停靠到该层某条边上的表单或抽屉
（[表单与抽屉](#sheets-and-drawers)）。节点的元素覆盖整个层，但让指针穿过；它内部放置一个可选的变暗背景（配合 `modal`）和卡片本身。
卡片有一个可选的标题行（`head`，带 `icon`、弱化的 `meta` 和 `end` 控件，与 [`card`](layout.md#card) 的头部一样）、一个可滚动并承载子节点的主体，以及一个可选的页脚栏（`foot`），用于放表单的按钮。它以短促的弹出（缩放加淡入，220 ms）出现，停靠的那种则从它的边缘滑入，同时背景淡入；两者在减少动态效果下仍然是静止的（`.sf-still`）。

把浮层放在视图的 `layer` 中：

```lua
return { main = …, layer = ui.col({ ui.node("overlay", { … }, { … }) }) }
```

**放置（`anchor`）。**

| `anchor` | 类 | 放置方式 |
| --- | --- | --- |
| 缺失、`"center"`、任何未知值 | `.at-center` | 在层中居中（12 px 内边距） |
| `"top"` | `.at-top` | 水平居中，距顶部 40 px |
| `"bottom"` | `.at-bottom` | 水平居中，距底部 16 px |
| `{ node = id, side = "below" \| "above" }` | `.at-node` | 在节点 `id` 的元素旁边，与它左对齐，间隔 4 px，位于 `side` 一侧（默认下方） |
| `{ caret = id }` | `.at-caret` | 在编辑器/输入框 `id` 的光标下方，向左偏 10 px，使行文本与已输入的文本对齐 |
| 任意，配合 `side = "right"` 或 `"left"` | `.at-side.side-right`、`.side-left` | 停靠到该边缘的整高表单，宽度为 `size`（[表单与抽屉](#sheets-and-drawers)） |
| 任意，配合 `side = "bottom"` | `.at-side.side-bottom` | 沿底边的抽屉，整宽，高度为 `size`，带一个抓手 |

节点与光标锚点在每次更新后都会被重新放置（锚点可能移动）：当卡片在首选一侧放得下、或该侧至少有同样多的空间时，就放在首选一侧，否则翻到另一侧（最终位于上方时加 `.above`），并被夹在层内 8 px 处，空间不足时会得到一个 `max-height`（其主体滚动）。当锚点未被绘制时，卡片隐藏（`.lost`）；命名了非 `editor` 或 `input` 节点的光标锚点视为未绘制。`id` 是完整的节点 id（`main.draft`）。

**尺寸（`size`）。** `sm` 宽 320 px，`md` 宽 480 px，`lg` 宽 720 px（绝不会宽于层），或 `full`：一个填满层、内缩 8 px、使用 `--r-panel` 圆角的表单。默认：节点与光标锚点为 `sm`，其他为 `md`。未知值回退到默认值。在停靠的浮层上，`size` 是表单的宽度或抽屉的高度，也可以是层的一个比例（见 [表单与抽屉](#sheets-and-drawers)）。

**覆盖视图。** 当层中存在 `modal` 或 `full` 的浮层（或一个 `picker`）时，Tern 会给 `main` 和 `dock` 区域加上 `.sf-covered`：其下所有动画都会暂停（`animation-play-state: paused`），使变暗和模糊之下的背景保持渲染时的样子。表单消失时该类也会移除。

**按键。** 浮层从不接管键盘。按键继续送往你区块的 `key` 处理函数，因此由你自己的状态来路由它们（状态中有一个打开的对话框，就意味着 ↑/↓/Enter/Escape 作用于它）。`modal` 的背景会接管指针：点击它到不了下面的任何东西，也不发送任何事件，所以请用 Escape 或它内部的一个按钮关闭浮层。omp 的只读面板表单（`role` 为
`omp.overlay.report`、`.context`、`.usage`、`.sessionInfo`、`.jobs`、
`.hotkeys`、`.btwHistory`、`.spotlight`）是例外：按下它们的背景会为程序输入 Escape，从而关闭它们，就像点击 Tern 自己的弹出框之外一样。

**构建它：** `tern.ui.node("overlay", { head = …, anchor = …, size = …, modal = … }, children)`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `anchor` | `"center"`、`"top"`、`"bottom"`、`{node, side?}`、`{caret}` | `"center"` | 放置方式，见上 |
| `side` | `"right"`、`"left"`、`"bottom"` | 无 | 把卡片停靠到层的该边缘：整高表单（`right`、`left`）或抽屉（`bottom`）。优先于 `anchor`；其他任何值都不停靠 |
| `variant` | `"edge"`、`"inset"` | `"edge"` | 配合 `side`：与边缘齐平，或离边缘 8 px 浮动并带圆角。没有 `side` 时忽略；未知值按 `edge` 处理 |
| `size` | `"sm"`、`"md"`、`"lg"`、`"full"`，或 (0, 1] 中的数字 | 锚定时 `sm`，否则 `md` | 卡片宽度或表单尺寸。配合 `side` 时：表单的宽度或抽屉的高度，`"full"` 按 `md` 处理；数字是层的一个比例，仅在配合 `side` 时生效 |
| `modal` | 布尔值 | `false` | 变暗背景（`--dim`）并接管指针；`aria-modal="true"`；覆盖 `main`/`dock` |
| `head` | 文本（字符串或 spans） | 无 | 标题行；空文本或空白文本表示没有标题行（`.nohead`） |
| `icon` | 图标名 | 无 | 标题前一个 16px 的 `--t3` 图标；优先于 omp 角色所隐含的图标 |
| `meta` | 文本（字符串或 spans） | 无 | 标题之后的弱化文本 |
| `end` | 某个子节点的 id | 无 | 该子节点会画在标题行的右端而不是主体中：一个关闭或设置 `button`、一个分段的 `tabs` |
| `foot` | 某个子节点的 id | 无 | 该子节点会画在主体下方的页脚栏中：表单的操作，一个 `button` 组成的 `row`，主要按钮放在最后 |
| `aria` | 字符串 | `head` 文本 | 卡片的无障碍名称（卡片上的 `aria-label`；作为通用属性时它也会标记节点） |

`role` 为 `omp.overlay.<name>` 时，会为 omp 的面板表单添加一个头部图标；
其他角色不显示图标，除非你给出 `icon`。与卡片上一样，`end` 是 Luau 的
关键字（写成 `["end"] = …`），而 SDK 的 `end` 和 `foot` 接受一个节点，
并把它作为键为 `end` 或 `foot` 的子节点添加进去。

**表单度量。** 居中、顶部、底部、整页或停靠的浮层都是一个表单：其标题行至少 52 px 高，`padding: 0 18px`，标题为 `550 14px/1.3` 无衬线体，字距 `-0.012em`，其主体是一个带 16 px 间隙和 `padding: 16px 18px` 的列。锚定到节点或光标的浮层是弹窗，保持紧凑的度量：主体是一个带 4 px 间隙和 4 px 内边距的列。页脚栏（卡片上的类 `foot`）贴在卡片底边、位于可滚动主体之下：`padding: 9px 12px`，顶部一条 `--l1` 细线，对它下方滚过的内容做霜化处理，并带卡片的底部圆角。omp 自己的浮层保持它们的外观。

**子节点：** 按顺序绘制在卡片的主体中，`end` 和 `foot` 子节点除外。卡片中的 `list` 会得到弹窗行的外观。

**事件：** 自身没有事件；子节点发送它们自己的事件（`select`、`activate`、
`action`、……），`actions` 与任何节点上的用法相同。

**样式：**

```html
<div class="sf sf-overlay sz-sm at-center modal" data-id="layer.confirm" data-role="notes.confirm">
	<div class="sf-ov-dim" aria-hidden="true"></div>
	<div class="sf-ov-card" role="dialog" aria-modal="true" aria-label="Delete 3 notes?">
		<div class="sf-ov-head">
			<span class="sf-ov-ic sf-hidden" aria-hidden="true"></span>
			<span class="sf-ov-title">Delete 3 notes?</span>
			<span class="sf-ov-meta"><!-- meta spans --></span>
			<div class="sf-ov-end"><!-- the end child --></div>
		</div>
		<div class="sf-ov-body">…children…</div>
		<div class="sf-ov-foot"><!-- the foot child --></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点（覆盖层） | `.sf-overlay` |
| 锚点 | `.sf-overlay.at-center`、`.at-top`、`.at-bottom`、`.at-node`、`.at-caret` |
| 尺寸 | `.sf-overlay.sz-sm`、`.sz-md`、`.sz-lg`、`.sz-full`；比例尺寸没有类 |
| 停靠的浮层及其边缘 | `.sf-overlay.at-side`、`.side-right`、`.side-left`、`.side-bottom` |
| 内缩（停靠） | `.sf-overlay.inset` |
| 模态 | `.sf-overlay.modal` |
| 背景 | `.sf-ov-dim`（内部，可能变化） |
| 卡片 | `.sf-ov-card`（内部，可能变化） |
| 翻转到锚点上方的卡片 | `.sf-ov-card.above` |
| 卡片隐藏、锚点消失 | `.sf-ov-card.lost` |
| 没有标题的卡片 | `.sf-ov-card.nohead` |
| 带页脚的卡片 | `.sf-ov-card.foot` |
| 标题行 | `.sf-ov-head`、`.sf-ov-ic`、`.sf-ov-title`、`.sf-ov-meta`、`.sf-ov-end`（内部，可能变化） |
| 主体 | `.sf-ov-body`（内部，可能变化） |
| 页脚栏 | `.sf-ov-foot`（内部，可能变化） |
| 抽屉的抓手 | `.sf-overlay.side-bottom > .sf-ov-card::before`（内部，可能变化） |
| 表单之下的区域 | `.sf-main.sf-covered`、`.sf-dock.sf-covered` |

卡片使用玻璃配方：12 px 圆角，`--pop-bg` 配
`backdrop-filter: blur(32px) saturate(190%)`，一个 `--l2` 描边，一道 `--glass-hi`
顶部高光，一个边缘光 `::after`，以及在 `[data-theme='dark']` 下更深的阴影。背景是 `--dim`。停靠卡片的宽度（表单）
或高度（抽屉）是 `--ov-size`，由尺寸类设置在 `.sf-overlay.at-side` 上，比例尺寸则设置在卡片上。参见
[变量](../styles/variables.md)。

一个由按键驱动的确认对话框，按钮放在页脚中，每个按钮都显示做同样事情的按键：

```lua
local ui = tern.ui

local function view(state)
	local layer
	if state.confirm then
		layer = ui.col({
			ui.node("overlay", {
				key = "confirm",
				icon = "trash",
				head = { ui.span("Delete " .. #state.marked .. " notes?") },
				size = "sm",
				modal = true,
				foot = "layer.confirm.foot",
			}, {
				ui.text({ ui.span("This can't be undone.", "muted") }),
				ui.node("row", { key = "foot", gap = "sm", justify = "end" }, {
					ui.button("Cancel", { variant = "quiet", keys = { "esc" }, actions = { click = "cancel" } }),
					ui.button("Delete", { variant = "danger", keys = { "enter" }, actions = { click = "delete" } }),
				}),
			}),
		})
	end
	return { main = ui.col({ … }), layer = layer }
end

local function key(state, k)
	if not state.confirm then return false end
	if k.name == "escape" then state.confirm = false
	elseif k.name == "enter" then delete_marked(state); state.confirm = false
	else return false end
	return true
end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-modal.light.png" srcset="/figures/elements-chrome-overlay-modal.light.png 2x" alt="一个带垃圾桶图标、标题为 Delete 3 notes? 的小玻璃对话框居中显示在变暗的视图之上，一行文字 This can't be undone，以及一个页脚栏，其中有一个带 esc 键帽的安静 Cancel 按钮和一个带回车键帽的红色调 Delete 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-modal.dark.png" srcset="/figures/elements-chrome-overlay-modal.dark.png 2x" alt="一个带垃圾桶图标、标题为 Delete 3 notes? 的小玻璃对话框居中显示在变暗的视图之上，一行文字 This can't be undone，以及一个页脚栏，其中有一个带 esc 键帽的安静 Cancel 按钮和一个带回车键帽的红色调 Delete 按钮">
<figcaption>一个 <code>modal</code>、<code>sm</code> 的浮层，带 <code>head</code>、<code>icon</code> 和 <code>foot</code>：背景让它下方的视图变暗。</figcaption>
</figure>

一个补全弹窗，位于停靠区中键为 `draft` 的编辑器（`dock.draft`）的光标处。
没有 `size` 表示 `sm`；没有 `head`，所以卡片就只有列表：

```lua
layer = ui.col({
	ui.node("overlay", { key = "complete", anchor = { caret = "dock.draft" } }, {
		ui.node("list", { key = "items", selected = "layer.complete.items.review" }, {
			ui.node("item", { key = "review", label = "/review", detail = "review the working tree" }),
			ui.node("item", { key = "revert", label = "/revert", detail = "undo the last edit" }),
			ui.node("item", { key = "rename", label = "/rename", detail = "rename the session" }),
		}),
	}),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-caret.light.png" srcset="/figures/elements-chrome-overlay-caret.light.png 2x" alt="一个玻璃补全列表，包含 /review、/revert 和 /rename，浮在视图底部单行编辑器光标的正上方">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-caret.dark.png" srcset="/figures/elements-chrome-overlay-caret.dark.png 2x" alt="一个玻璃补全列表，包含 /review、/revert 和 /rename，浮在视图底部单行编辑器光标的正上方">
<figcaption>停靠区编辑器上方比下方空间更多，所以卡片翻到光标上方（<code>.above</code>）。</figcaption>
</figure>

`list` 和 `item` 见 [列表](lists.md)，编辑器见 [文本输入](input.md)，把表单限定到你的
区块见 [为视图添加样式](../styles/index.md)。

### 表单与抽屉

`side` 把浮层停靠到层的某条边上，而不是让它浮动。`right` 或 `left` 的**表单**是一个整高的面板：顶部是带标题和 `end` 控件的头部，主体在它下方滚动，`foot` 栏在底部。当你需要一个检查器、一个大纲或设置，并且它们应当位于所描述内容的旁边、让视图保持在视野中时，就用它。`bottom` 的**抽屉**贴在底边，带圆角顶部和一个抓手条：日志、终端、预览，或从下方升起的简短确认。浮层的其他一切都保持不变：`head`、`icon`、`meta`、
`end`、`foot`、`modal` 和 `aria` 与居中表单上的用法相同，标题行和主体也采用表单的度量。

卡片从它的边缘滑入（320 ms，`--out`）；配合 `modal` 时，背景在它下方淡入、让视图变暗并接管指针。没有 `modal` 时，层的其余部分让指针穿过，所以表单旁边的视图仍然可用。两者在减少动态效果下仍然是静止的（`.sf-still`）。

`variant` 选择外观：

| `variant` | 类 | 外观 |
| --- | --- | --- |
| `"edge"`（默认） | 无 | 与边缘齐平：表单为直角，抽屉为 `--r-panel` 顶部圆角，敞开的一侧有一条 `--l2` 细线，并有一道柔和的阴影投在内容之上 |
| `"inset"` | `.inset` | 距每条停靠边缘 8 px，四角都是 `--r-panel`（16 px）圆角，带浮层的描边、边缘光和阴影。内缩的抽屉保留它的抓手 |

`side` 优先于 `anchor`；未知的 `side` 不停靠，`anchor` 照旧放置卡片。去掉 `side`，卡片就回到它的锚点。

**尺寸。** 在表单上 `size` 是它的宽度，在抽屉上是它的高度：一个名称，或层的一个
比例。

| `size` | 表单（`left`、`right`）宽度 | 抽屉（`bottom`）高度 |
| --- | --- | --- |
| `"sm"` | 320 px | 层的 33 % |
| `"md"`（默认） | 400 px | 层的 50 % |
| `"lg"` | 560 px | 层的 75 % |
| (0, 1] 中的数字 | 层宽度的该比例 | 层高度的该比例 |

表单绝不会宽于层。`"full"`、`0`、大于 1 的数字和未知值都按 `"md"` 定尺寸。

**按键。** 与所有浮层一样：它从不接管键盘。把打开的
表单或抽屉保存在你的状态中，用 Escape 或它的关闭按钮
（`end` 子节点）关闭它，并通过属性驱动它的内容。它的子节点
像在任何浮层中一样发送自己的事件。

一个用于所选服务的检查器表单，以及一个日志抽屉：

```lua
local ui = tern.ui

local function view(state)
	local layer
	if state.inspecting then
		local svc = state.inspecting
		layer = ui.col({
			ui.node("overlay", {
				key = "inspect",
				side = "right",
				modal = true,
				head = "Inspector",
				["end"] = "layer.inspect.close",
				foot = "layer.inspect.foot",
			}, {
				ui.button("", { key = "close", icon = "x", size = "sm", variant = "quiet", title = "Close", actions = { click = "close" } }),
				ui.kv({ { "service", svc.name }, { "image", svc.image }, { "replicas", tostring(svc.replicas) } }),
				ui.node("row", { key = "foot", gap = "sm", justify = "end" }, {
					ui.button("Cancel", { variant = "quiet", keys = { "esc" }, actions = { click = "close" } }),
					ui.button("Apply", { variant = "primary", keys = { "enter" }, actions = { click = "apply" } }),
				}),
			}),
		})
	elseif state.logs then
		layer = ui.col({
			ui.node("overlay", {
				key = "logs",
				side = "bottom",
				size = 0.55,
				icon = "terminal",
				head = "Logs",
				meta = state.logs.service,
				["end"] = "layer.logs.close",
			}, {
				ui.button("", { key = "close", icon = "x", size = "sm", variant = "quiet", title = "Close", actions = { click = "close" } }),
				ui.node("ansi", { text = state.logs.text }),
			}),
		})
	end
	return { main = ui.col({ … }), layer = layer }
end
```

在 TSX 中同样如此，其中 `end` 和 `foot` 接受一个节点：

```tsx
function Layer({ s }: { s: State }) {
   if (s.inspecting)
      return (
         <overlay key="inspect" side="right" modal head="Inspector"
            end={<button icon="x" size="sm" variant="quiet" title="Close" onClick={close} />}
            foot={
               <row gap="sm" justify="end">
                  <button variant="quiet" keys={['esc']} onClick={close}>Cancel</button>
                  <button variant="primary" keys={['enter']} onClick={apply}>Apply</button>
               </row>
            }>
            <kv items={[{ k: 'service', v: s.inspecting.name }, { k: 'replicas', v: String(s.inspecting.replicas) }]} />
         </overlay>
      );
   if (s.logs)
      return (
         <overlay key="logs" side="bottom" size={0.55} icon="terminal" head="Logs" meta={s.logs.service}
            end={<button icon="x" size="sm" variant="quiet" title="Close" onClick={close} />}>
            <ansi text={s.logs.text} />
         </overlay>
      );
   return null;
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet.light.png" srcset="/figures/elements-chrome-overlay-sheet.light.png 2x" alt="六个部署的列表在停靠到右边缘的整高玻璃表单之下变暗，表单标题为 Inspector 并带一个关闭按钮，列出 service、image、replicas 和绿色的 healthy 状态，页脚栏中有一个安静的 Cancel 按钮和一个蓝色 Apply 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet.dark.png" srcset="/figures/elements-chrome-overlay-sheet.dark.png 2x" alt="六个部署的列表在停靠到右边缘的整高玻璃表单之下变暗，表单标题为 Inspector 并带一个关闭按钮，列出 service、image、replicas 和绿色的 healthy 状态，页脚栏中有一个安静的 Cancel 按钮和一个蓝色 Apply 按钮">
<figcaption>一个 <code>modal</code> 表单，<code>side: "right"</code>：与边缘齐平，按钮放在 <code>foot</code> 中。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-left.light.png" srcset="/figures/elements-chrome-overlay-sheet-left.light.png 2x" alt="一个狭窄的玻璃表单停靠到左边缘，标题为 Services，带一个列表图标和一个关闭按钮，列出四个带等宽计数的服务，旁边是部署列表，后者没有变暗">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-left.dark.png" srcset="/figures/elements-chrome-overlay-sheet-left.dark.png 2x" alt="一个狭窄的玻璃表单停靠到左边缘，标题为 Services，带一个列表图标和一个关闭按钮，列出四个带等宽计数的服务，旁边是部署列表，后者没有变暗">
<figcaption><code>side: "left"</code>、<code>size: "sm"</code>，非模态：旁边的视图仍然保留指针。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-drawer.light.png" srcset="/figures/elements-chrome-overlay-sheet-drawer.light.png 2x" alt="一个贴住底边的抽屉覆盖部署列表的下半部分，带圆角顶部和一个抓手条，标题为 Logs，带一个终端图标和一个弱化的 api-gateway、一个关闭按钮，以及五行带彩色状态码的请求日志">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-drawer.dark.png" srcset="/figures/elements-chrome-overlay-sheet-drawer.dark.png 2x" alt="一个贴住底边的抽屉覆盖部署列表的下半部分，带圆角顶部和一个抓手条，标题为 Logs，带一个终端图标和一个弱化的 api-gateway、一个关闭按钮，以及五行带彩色状态码的请求日志">
<figcaption>一个抽屉：<code>side: "bottom"</code> 配 <code>size: 0.55</code>，即层高度的 55 %。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-inset.light.png" srcset="/figures/elements-chrome-overlay-sheet-inset.light.png 2x" alt="一个圆角的玻璃检查器表单距右、上、下边缘各 8 像素，浮在变暗的部署列表之上，带一个关闭按钮、服务详情，页脚中有一个蓝色 Apply 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-inset.dark.png" srcset="/figures/elements-chrome-overlay-sheet-inset.dark.png 2x" alt="一个圆角的玻璃检查器表单距右、上、下边缘各 8 像素，浮在变暗的部署列表之上，带一个关闭按钮、服务详情，页脚中有一个蓝色 Apply 按钮">
<figcaption>右侧表单上的 <code>variant: "inset"</code>：它离开边缘浮动，带浮层的边缘光和阴影。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-drawer-inset.light.png" srcset="/figures/elements-chrome-overlay-sheet-drawer-inset.light.png 2x" alt="一个圆角的玻璃抽屉距变暗的部署列表底边上方 8 像素浮动，带一个抓手条、一个重启图标和标题 Restart api-gateway?、一句弱化文字，页脚中有 Cancel 和 Restart 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-chrome-overlay-sheet-drawer-inset.dark.png" srcset="/figures/elements-chrome-overlay-sheet-drawer-inset.dark.png 2x" alt="一个圆角的玻璃抽屉距变暗的部署列表底边上方 8 像素浮动，带一个抓手条、一个重启图标和标题 Restart api-gateway?、一句弱化文字，页脚中有 Cancel 和 Restart 按钮">
<figcaption>一个内缩的 <code>modal</code> 抽屉：从下方升起的确认。</figcaption>
</figure>

停靠浮层的标记就是浮层自己的标记，边缘类在节点上：

```html
<div class="sf sf-overlay sz-md at-side side-right modal" data-id="layer.inspect">
	<div class="sf-ov-dim" aria-hidden="true"></div>
	<div class="sf-ov-card foot" role="dialog" aria-modal="true" aria-label="Inspector">
		<div class="sf-ov-head">…</div>
		<div class="sf-ov-body">…children…</div>
		<div class="sf-ov-foot"><!-- the foot child --></div>
	</div>
</div>
```