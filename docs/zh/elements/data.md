# 数据

数据类元素用于展示结构化值：键/值对、头条数字、表格、折叠树，以及嵌在它们内部的小型内联标签（徽章、键帽、图标、头像、图片）、可翻页的幻灯片，还有文件：在 Tern 的媒体查看器中，或作为附件。需要一小批带标签的值时用 `kv`，一个视图所关注的少数几个数字用 `stats`，共享列的行用 `table`（可用 `selectable` 选取、可排序，`multi` 支持一次选中多行），用户可展开和收起的嵌套项用 `tree`，把原始 JSON 值展示为可折叠树用 `json`，行、卡片和标题内的 `badge`、`kbd`、`icon`，表示谁做了某事用 `avatar` 和 `avatars`，一小批可供用户翻看的图片用 `carousel`，按路径展示磁盘上的文件（或它的某个 git 版本）用 `media`，消息携带的文件或输入框即将发送的文件用 `attachment`。

| 类型 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`kv`](#kv) | `tern.ui.kv(items)` | 对齐的键/值网格，或一行内联的 `k v · k v` |
| [`stats`](#stats) | `tern.ui.stats(items)` | 一条扁平的统计块条带：标签、大号数值、副行 |
| [`table`](#table) | `tern.ui.table(cols, rows)` | 列网格，窄时隐藏低优先级列；可排序表头；可单选或多选的行及选择栏；文本、徽章、按钮、迷你折线和进度条单元格 |
| [`tree`](#tree) | `tern.ui.tree(nodes)` | 带引导线和旋转箭头的折叠树 |
| [`json`](#json) | `tern.ui.node("json", { value = … })` | 把 JSON 值画成带单行预览的可折叠树 |
| [`badge`](#badge) | `tern.ui.badge(text, tone)` | 按色调着色的药丸标签 |
| [`kbd`](#kbd) | `tern.ui.node("kbd", { keys = … })` | 带平台字形（`⌃` `⇧` `⏎`）的键帽 |
| [`icon`](#icon) | `tern.ui.node("icon", { name = … })` | Tern 图标集中的一个图标 |
| [`avatar`](#avatar) | `tern.ui.node("avatar", { text = … })` | 人、机器人或提供方的标记：种子渐变上的缩写、着色的圆角方块、图标或图片，并带状态点 |
| [`avatars`](#avatars) | `tern.ui.node("avatars", { items = … })` | 重叠的头像堆叠，带 `+N` 溢出块和一个弱化标签 |
| [`image`](#image) | `tern.ui.node("image", { blob = … })` | PNG、JPEG、GIF、WebP 或 SVG 图片（动画会播放），子节点绘制在其上；点击放大 |
| [`carousel`](#carousel) | `tern.ui.node("carousel", props, slides)` | 在轨道上横向滑动的幻灯片：露出下一张和计数器、箭头与圆点，或胶片条 |
| [`media`](#media) | `tern.ui.node("media", { path = … })` | 按路径（或其 git 版本）在 Tern 的媒体查看器中显示文件：图片和 SVG、3D 模型、PDF、视频、音频 |
| [`attachment`](#attachment) | `tern.ui.node("attachment", { name = … })` | 文件块、缩略图方块或输入框药丸，带上传进度、错误和操作 |

每种类型也接受通用属性（`id`、`role`、`tone`、`actions`、`min`/`max` 等）：参见
[元素](index.md)。每个节点都是 `<tag class="sf sf-<kind>" data-id="<id>">`。稳定的样式挂钩是
`.sf-<kind>`、`[data-id]`、`[data-role]`、`[data-tone]`，以及所在区域的 `[data-surface]`。下面列出的内部类
（`.sf-kv-k`、`.sf-tbl-c` 等）是 Tern 的内部结构：把它们写出来是为了让你能为其设置样式，但它们属于内部实现，
版本之间可能变化。样式表和层叠规则见 [为视图设置样式](../styles/index.md)。

除了 `image`（把子节点画在图片之上）和 `carousel`（子节点就是它的幻灯片）之外，这些类型都不绘制子节点：
`kv`、`stats`、`table`、`tree`、`json`、`badge`、`kbd`、`icon`、`avatar`、`avatars`、`media` 或
`attachment` 的子节点会被忽略。

## `kv`

一组键/值对。默认的 `grid` 布局是两列网格：键使用弱化的 `--t3` 颜色，不换行；值可在任意位置换行
（`white-space: pre-wrap`）。键列的宽度等于源中最宽的键（以终端字符单元计：中日韩等宽字符算两个；在
[sans 区域](../protocol/surfaces.md#open-and-close)中，则按绘制出的最宽键计），因此即使长列表只挂载了一部分，
值也能对齐。`inline` 布局把每个对子放在同一条可换行的行上，写作 `key value · key value`，对子内部不换行。

键和值都是 span：一个字符串，或带样式标记的 span 列表（见 [文本](text.md)）。

长的 grid 布局 `kv` 只挂载可见位置附近的对子；未挂载的对子仍在滚动高度中占据自己的位置。文本变化时对子原地
修补。复制整个视图时仍会捕获每一个对子。

**构建：** `tern.ui.kv(items)`（见 [UI 构建器](../reference/ui.md#kv)），或
`tern.ui.node("kv", { items = { { k = …, v = … } }, layout = "inline" })`。构建器没有 `layout` 参数：在其结果上设置
`node.p.layout = "inline"`，或使用 `tern.ui.node`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ { k: Spans, v: Spans } }` | `{}` | 对子，按顺序。位置即身份：对子没有 id |
| `layout` | `"grid"` \| `"inline"` | `"grid"` | `"inline"` 绘制一条可换行的行；其他任何值都表示网格 |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作。

**样式：**

```html
<div class="sf sf-kv" data-id="…">            <!-- .inline with layout = "inline" -->
	<div class="sf-kv-item first">
		<span class="sf-kv-sep" aria-hidden="true">·</span>
		<div class="sf-kv-k">context</div>
		<div class="sf-kv-v">prod</div>
	</div>
	<div class="sf-kv-item">…</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-kv` |
| 内联布局 | `.sf-kv.inline` |
| 一个对子 | `.sf-kv-item`（内部，可能变化；在网格中是一行，占用 `.sf-kv` 的列） |
| 第一个对子 | `.sf-kv-item.first`（内部；其分隔符被隐藏） |
| 键 | `.sf-kv-k`（内部，可能变化） |
| 值 | `.sf-kv-v`（内部，可能变化） |
| 内联对子之间的 `·` | `.sf-kv-sep`（内部；在网格中为 `display: none`） |

网格设置 `column-gap: 14px` 和 `row-gap: 1px`。在对话记录中，Tern 以内联方式写入 `grid-template-columns`
（最宽的键以 px 计，然后是 `minmax(0, 1fr)`），所以想改变键列的样式表需要 `!important` 或不同的
`column-gap`。键使用 `--t3`，内联分隔符使用 `--t4`（见 [变量](../styles/variables.md)）。

```lua
local ui = tern.ui

return ui.kv({
	{ "context", ui.span("prod", "error strong") },
	{ "namespace", "default" },
	{ "pods", ui.span("12 running", "success") },
})
```

一行内联摘要：

```lua
local line = ui.kv({ { "branch", "main" }, { "ahead", "2" }, { "dirty", "yes" } })
line.p.layout = "inline"
return line
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-kv.light.png" srcset="/figures/elements-data-kv.light.png 2x" alt="一个 kv 网格，键 context、namespace 和 pods 在弱化的列中对齐，其下是一行内联 kv，内容为 branch main · ahead 2 · dirty yes">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-kv.dark.png" srcset="/figures/elements-data-kv.dark.png 2x" alt="一个 kv 网格，键 context、namespace 和 pods 在弱化的列中对齐，其下是一行内联 kv，内容为 branch main · ahead 2 · dirty yes">
<figcaption>网格布局（上）与内联布局（下）。</figcaption>
</figure>

## `stats`

一条扁平的统计块条带：页面所关注的那几个数字，每个都有一个小标签、一个大号数值，以及其下可选的副行。条带自身
没有外框：它绘制在承载它的任何东西上，因此绝不会看起来像卡片里的卡片。统计块从一开始就并排摆放，各取自身宽度
（14 个字符到 280px），彼此之间有一条细线；装不下时它们换到更多行，而不是被挤压。把它直接放在页面上、紧挨表头
行下方，最多四个块，并且绝不要放在卡片内
（[设计视图](../guides/design.md#page-structure)）；更多值请使用 [`kv`](#kv) 或 [`table`](#table)。

**构建：** `tern.ui.stats(items)`（见 [UI 构建器](../reference/ui.md#stats)），或
`tern.ui.node("stats", { items = { { label = …, value = … } } })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ Stat }` | `{}` | 统计块，按顺序。位置即身份：块没有 id |

`Stat` 字段：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `label` | Spans | `""` | 这个数字是什么（`Error rate`） |
| `value` | Spans | `""` | 数字本身，带单位（`0.42%`、`182 ms`） |
| `sub` | Spans | 无 | 数值下方的一行：对比值或时间窗（`last 15 min`、`2 degraded`） |
| `tone` | tone | 无 | 用色调颜色（`--tc`）给数值着色，用于需要关注的数值 |
| `title` | string | 无 | 该统计块的提示文本 |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作（作用于整条条带）。

复制视图时，统计块写在一行里，每块为 `label: value (sub)`，用 `  ·  ` 连接。

**样式：**

```html
<div class="sf sf-stats" data-id="main.overview" role="list">
	<div class="sf-stat" data-tone="warning" role="listitem" title="…">
		<div class="sf-stat-label">Error rate</div>
		<div class="sf-stat-value">0.42%</div>
		<div class="sf-stat-sub">last 15 min</div>   <!-- only with a sub -->
	</div>
	<div class="sf-stat" role="listitem">…</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点（条带） | `.sf-stats` |
| 一个统计块 | `.sf-stat`（内部，可能变化） |
| 标签 / 数值 / 副行 | `.sf-stat-label`、`.sf-stat-value`、`.sf-stat-sub`（内部，可能变化） |
| 带色调的块 | `.sf-stat[data-tone]`（内部；其数值采用 `--tc`） |

条带是一个可换行的 flex 行，没有内边距、背景或描边，换行后的行之间为 `12px`。块为 `min-width: 14ch`、
`max-width: 280px`、`padding: 0 28px 0 16px`，左侧有一条 `--l2` 细线。条带提前 17px 开始
（`margin-left: -17px`）并把它裁掉（`clip-path`），因此每一行的第一个块都与上方的文本对齐，且不带自己的细线。
标签和副行是 `12px/16px` 的 sans，颜色 `--t3`（标签字重 500），超出时用省略号截断；数值是 `550 22px/30px` 的
sans，颜色 `--t1`，使用等宽数字和 `-0.02em` 字距。

```lua
local ui = tern.ui

return ui.stats({
	{ label = "Services", value = "24", sub = "2 degraded" },
	{ label = "Error rate", value = "0.42%", tone = "warning", sub = "last 15 min" },
	{ label = "p95 latency", value = "182 ms" },
	{ label = "Deploys today", value = "7", sub = "1 rolled back" },
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-stats.light.png" srcset="/figures/elements-data-stats.light.png 2x" alt="页面上一条由细线分隔的四个块组成的扁平条带：Services 24，其下为 2 degraded；Error rate 0.42% 呈琥珀色，带 last 15 min；p95 latency 182 ms；Deploys today 7，带 1 rolled back；其下是同一条条带在 300px 宽度下折成两行，每行都齐头开始">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-stats.dark.png" srcset="/figures/elements-data-stats.dark.png 2x" alt="页面上一条由细线分隔的四个块组成的扁平条带：Services 24，其下为 2 degraded；Error rate 0.42% 呈琥珀色，带 last 15 min；p95 latency 182 ms；Deploys today 7，带 1 rolled back；其下是同一条条带在 300px 宽度下折成两行，每行都齐头开始">
<figcaption>条带在 560px 与 300px 下的样子，后者中装不下的块换到了第二行。</figcaption>
</figure>

## `table`

带命名列的行网格，配一个小号 sans 表头和行与行之间的细线。行以 `id` 为键，因此单元格变化的那一行会原地修补，
其他行保持挂载。使用 `selectable` 时行可被选取，就像原生应用的表格；表头可以排序，使用 `multi` 时用户可选中
多行一次性操作；单元格可容纳带状态点或图标的文本、徽章、小按钮、迷你折线或进度条。单元格使用所在区域的字体：
在 [`font: "sans"`](../protocol/surfaces.md#open-and-close) 区域中用 sans，标记为 `mono` 的列除外。

**列宽计算。** Tern 测量每列的自然宽度：最宽的单元格（以单元格字体的字符单元计，中日韩等宽字符算两个；进度条
或迷你折线单元格按 8 计，按钮单元格按其标签加内边距计）加上 14px 的单元格内边距，或者按绘制出的表头计，取两者
中较宽者。当各列放不进表格宽度时，列会隐藏，`priority` 最低的先隐藏（缺少 priority 视为 `0`；相同时最右边的
先隐藏），直到其余列放得下或只剩一列。在此判断中，`grow` 列最多按 24 个字符宽计：长 `grow` 列会截断自己的
单元格，而不是把其他列挤出去。剩余宽度按份额分给 `grow` 列；没有任何 `grow` 列时，表格保持自然宽度。若显示的
列仍然溢出，`grow` 列先让出宽度（每列最低到 24 个字符），然后所有列按比例收缩。表格尺寸变化时会重新计算。

**截断。** 单元格从不换行。当它比所在列宽时，按其列的 `truncate` 用省略号截断：`end` 保留开头
（`abcd…`，由 CSS 的 `text-overflow` 实现），`start` 保留结尾（`…wxyz`），`middle` 保留两端
（路径会先丢弃目录）。

**单元格。** 单元格是 span（字符串或 span 列表），或下列表格之一：

| 单元格 | 绘制内容 |
| --- | --- |
| `{ text = …, dot = tone }` | 文本，前面是一个 6px 的状态点，用该色调的颜色 |
| `{ text = …, icon = name, tone = tone }` | 文本，前面是一个 12px 的图标，用该色调的颜色（无色调时为 `--t3`） |
| `{ badge = { text, tone? } }` | 一个 [`badge`](#badge)，高 18px |
| `{ button = { text, act, … } }` | 一个尺寸为 `sm` 的 [`button`](input.md#button) |
| `{ spark = { values, … } }` | 与文本同高的迷你折线，绘制方式同 [`chart`](motion.md#chart) 类型的 `spark` |
| `{ meter = { … } }` | 横跨单元格的一条细条，读取方式与 [`meter`](motion.md#meter) 类型读取相同属性一致 |

迷你折线和进度条自然宽度为 8 个字符，在 `grow` 列中则与列同宽。悬停带 `title` 的单元格会显示提示。一切都适配
行的固定高度，因此行永远不会变高。

**可选中的行。** 使用 `selectable = true` 时行接收指针：悬停时染上 `--l1`，光标变为手形；单击发送 `select`，
双击发送 `activate`，各自以表格的 id 作为 `id`，行的 `id` 作为 `item`。选中状态由你掌握：把行的 id 作为
`selected` 发回，该行会带强调色淡染绘制，并在前缘有一条 2px 强调色条（与选中的 [`list`](lists.md#item) 行相同）。
`selected` 变化时，只要表格在屏幕上，该行会滚动进视野（最近的滚动容器移动）；滚出视野的表格不会被理会，因此从
别处设置的选中状态不会把页面拉回去。即使没有 `selectable`，`selected` 也会绘制，用于只靠按键移动的选中项。
带 `disabled` 的行会变暗为 `--t4` 且不发送任何东西：没有 `select`、没有 `activate`、没有菜单。

**排序。** Tern 负责绘制，顺序由程序掌握：Tern 自己从不重排行。给列设置 `sortable = true`，给表格设置
`sort = { col, dir }`。被排序列的表头用强调色绘制箭头，`"desc"` 向下、`"asc"` 向上；其他可排序表头在悬停时显示
一个浅淡箭头。单击可排序表头会按它排序：若已经按它排序则反向，否则升序。箭头立刻转向，表格发送 `action` `sort`
且 `value = { col, dir }`。由你排序行并发送它们，并把 `sort` 设为你排序所依据的值。你发送的 `sort` 只有在你
上次发送的值基础上发生变化时才胜过用户的单击，因此只改动其他内容的帧不会把箭头从用户放置的位置移走。

**选中多行。** 当用户对多行做同样的事时使用 `multi`：重启服务、删除分支、导出运行记录。详情窗格展示单行时用
`selectable` / `selected`；两者可组合（选中的行是光标，选中的多行是集合）。使用 `multi = true` 时，单击一行选中
它，若已选中则取消；按住 shift 单击会选中从上次点击行到本行之间所有启用的行。每次变化发送 `change`，`value` 为
被选中的 id，按选中顺序排列。禁用的行无法通过单击或表头复选框选中。选中集合由你掌握，如同选中项：`picked`
设置它们，且与 `sort` 一样，只有在你上次发送的值基础上变化时才生效（例如删除后发送它）。双击仍会发送
`activate`（其第二次单击不影响选中集合），在同时 `selectable` 的表格上，单击会在 `change` 之后发送 `select`。

外观由 `variant` 决定：

- `"check"`（默认）：前导一列复选框，表头的框为三态（所有启用的行都被选中时打勾，部分选中时为横线，或
  `picked` 含有行中不存在的 id 时也为横线），被选中的行带强调色淡染。单击表头的框会选中所有启用的行，若已全选
  则全部取消。
- `"bar"`：没有复选框。被选中的行带强调色淡染，并在前缘有一条 2px 强调色条；被排序列的表头位于一个强调色药丸
  中，其列上覆盖一层浅淡染色。适合由键盘驱动的密集表格。

**选择栏。** 有行被选中时，最后一行下方会出现一条栏：“*N* selected”，然后是 `hint`（弱化，位于一个点之后：
你的程序接收的按键）、`bar` 按钮，以及末尾带 esc 键帽的 Clear。`bar` 按钮发送 `action`，带其 `act` 和 `value`
（被选中的 id）；Clear 取消选中所有行并发送 `change`，值为 `{}`。esc 键帽只是提示：按键会送到你的程序，由它
在按下 Esc 时清空 `picked`。

**行操作。** 单击按钮单元格会发送 `action`，带其 `act` 和作为 `item` 的行，且不会选中该行。行的 `menu` 列出
右键操作，每个都以同样方式发送，之后是 Copy row（该行的单元格，用制表符分隔）。这些都来自表格节点，因此一个
处理函数即可服务所有行。

**时长。** 没有已用时间单元格：把时长写成文本（`4m 12s`），并随其增长重新发送视图；diff 视图只会修补发生变化的
单元格。[`elapsed`](motion.md#elapsed) 类型用于表格之外。

**长表格。** 长表格只挂载可见位置附近的行（行有固定步距：一行加 6px，其中行高取决于区域：sans 区域为 18px）；
未挂载的行仍在滚动高度中占据自己的位置。复制整个视图时仍会捕获每一行。

**空。** 没有行时，`empty` 以弱化样式居中显示在表头下方：说明为什么没有内容（“No services match this filter”）。

**构建：** `tern.ui.table(cols, rows, opts?)`，进度条单元格用 `tern.ui.meter_cell` / `tern.ui.meter_parts_cell`
（见 [UI 构建器](../reference/ui.md#table)），或 `tern.ui.node("table", { cols = …, rows = … })`。以单元格列表形式
传给构建器的行会得到 id `r0`、`r1`、……；以 `{ id = …, cells = … }` 形式传给它可获得一个在重排后仍稳定的 id，
可选中的表格需要这样的 id。`opts` 接受 `selectable`、`selected` 和 `empty`；排序和选中多行需要使用节点形式。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `cols` | `{ Col }` | `{}` | 列，从左到右。没有 `id` 的条目会被跳过 |
| `rows` | `{ Row }` | `{}` | 行，从上到下。没有 `id`、或 `id` 已被使用的行会被跳过 |
| `selectable` | boolean | `false` | 行接收单击：悬停染色、手形光标、单击时 `select`、双击时 `activate` |
| `selected` | string | 无 | 绘制为选中状态的行 `id`（类 `sel`、`aria-selected="true"`），在表格位于屏幕上时变化会将其带入视野 |
| `empty` | Spans | 无 | 没有行时以弱化样式居中显示 |
| `sort` | `{ col: string, dir: "asc" \| "desc" }` | 无 | 行排序所依据的列，绘制时带其箭头（`dir` 非 `"desc"` 时读作 `"asc"`）。变化时胜过用户最后一次表头单击 |
| `multi` | boolean | `false` | 行可一次选中多个：单击切换一个，shift 单击选择一段，每次变化发送 `change` |
| `picked` | `{ string }` | `{}` | 被选中行的 id（配合 `multi`）。行中不存在的 id 会保留并计入。变化时胜过用户的单击 |
| `variant` | `"check"` \| `"bar"` | `"check"` | 选中项和排序的外观（见下文）。其他值读作 `"check"` |
| `bar` | `{ BarAction }` | `{}` | 选择栏中的按钮，从左到右 |
| `hint` | Spans | 无 | 选择栏中计数之后的弱化文本，例如程序接收的按键 |

`Col` 字段：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `id` | string | 必需 | 该列的单元格在每行 `cells` 中的键 |
| `head` | Spans | 无 | 表头文本。只有当某列具有非空 `head` 时才有表头行 |
| `align` | `"start"` \| `"center"` \| `"end"` | `"start"` | 表头和单元格的文本对齐方式；数字用 `"end"`。其他值读作 `"start"` |
| `truncate` | `"end"` \| `"start"` \| `"middle"` | `"end"` | 放不下的单元格从何处截断 |
| `priority` | number | `0` | 表格过窄时数值低的先隐藏。给 `grow` 列最高值，数字列次之，迷你折线和次要列最低 |
| `grow` | number | `0` | 剩余宽度的份额；`0` 或更小则不增长。只给一列，即主文本列：在数字、迷你折线、徽章或按钮列上，剩余宽度只会留下空隙。在网格（行 × 同构列）中，给每个值列 `1`，行标签列不给 |
| `mono` | boolean | `false` | 用于 id、哈希、版本、大小、时间：在 sans 区域中单元格以 12.5px 的等宽字体绘制（等宽区域本来即是）。无论如何，每个 `"end"` 列都使用等宽数字 |
| `sortable` | boolean | `false` | 其表头接收单击并发送 `action` `sort` |

`Row` 字段：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `id` | string | 必需 | 行身份，在表格中唯一（显示为 `data-key`）；其事件中的 `item` |
| `cells` | `{ [colId]: Cell }` | `{}` | 每个列 id 一个单元格：`Spans`、`TextCell`、`BadgeCell`、`ButtonCell`、`SparkCell` 或 `MeterCell`。缺失的单元格为空；不匹配任何列的键会被忽略 |
| `disabled` | boolean 或 string | `false` | 将该行变暗为 `--t4`；它不发送事件，也没有菜单。字符串是原因，代替 `title` 作为该行的提示显示 |
| `menu` | `{ string }` | 无 | 该行的右键操作，每个都以 `action` 发送，该行作为 `item`；随后是 Copy row |
| `title` | string | 无 | 该行的提示文本 |

`TextCell` 为 `{ text = Spans, dot?, icon?, tone?, title? }`：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | Spans | `""` | 单元格的文本 |
| `dot` | tone | 无 | 文本之前一个 6px 的圆点，用该色调的颜色 |
| `icon` | 图标名 | 无 | 文本之前一个 12px 的[图标](#icon-names)（代替圆点） |
| `tone` | tone | 无 | 图标的颜色；无色调时为 `--t3` |
| `title` | string | 无 | 单元格的提示文本 |

`BadgeCell` 为 `{ badge = { text, tone?, title? } }`：一个带该文本、色调和提示的 [`badge`](#badge)，高 18px。

`ButtonCell` 为 `{ button = { text, act, icon?, keys?, variant?, disabled? } }`：一个 `size = "sm"` 的
[`button`](input.md#button)。`act` 是其单击发送的动作（没有则为 `"click"`）；`icon`、`keys`、`variant`
和 `disabled` 的读取方式与 `button` 类型相同。

`BarAction` 为 `{ act, text?, icon?, keys?, variant?, disabled?, title? }`：选择栏中一个 `size = "sm"` 的
[`button`](input.md#button)。`act` 是其单击发送的动作（没有则为 `"click"`）；其余字段的读取方式与 `button`
类型相同。禁用或忙碌的按钮不发送任何东西。

其他形状的单元格表格会绘制其 `text`（或其中唯一表格的 `text`）；数字和布尔值按原样绘制。

`SparkCell` 为 `{ spark = { values, tone?, min?, max?, title? } }`：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `values` | `{ number }` | `{}` | 数据点，最旧的在前 |
| `tone` | tone | `accent` | 线条颜色 |
| `min`、`max` | number | 值的范围 | 值域，使各行共享同一刻度 |
| `title` | string | 无 | 单元格的提示文本 |

`MeterCell` 为 `{ meter = { … } }`：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | number | `parts` 之和，否则未知 | 填充量，限制在 0–1。既无 `value` 也无 `parts` 时条为空并标记 `.unknown` |
| `parts` | `{ { value, token, label?, hatch? } }` | 无 | 从左侧堆叠的填充；值会被限制，使其总和至多 1。`token` 是主题颜色标记（`success`、`error`、`toolDiffAdded` 等），`label` 在提示中命名该部分，`hatch = true` 为其加上斜纹 |
| `thresholds` | `{ warn: number?, bad: number? }` | 无 | 达到或超过 `warn` 时设置 `data-level="warn"`，达到或超过 `bad` 时设置 `"bad"`，给填充染色 |
| `tone` | tone | 无 | 给填充染色：`neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted`、`user` 之一；其他值被忽略 |
| `title` | string | 带标签的部分 | 提示文本；没有它时，显示带标签的部分及其占比（`used 42% · cache 8%`） |

**变体。**

| `variant` | 被选中的行 | 被排序列 | 用途 |
| --- | --- | --- | --- |
| `"check"` | 前导复选框列，位于三态表头框之下；被选中的行带强调色淡染 | 表头为 `--t1`，带强调色箭头 | 大多数表格：选中状态可见且易于发现 |
| `"bar"` | 强调色淡染，前缘有 2px 强调色条；无复选框 | 表头位于强调色药丸中，列带浅淡染色 | 由键盘驱动的密集表格 |

**子节点：** 无（会被忽略）。

**事件：** 使用 `selectable` 时，单击行（不在按钮单元格上）和双击：

```lua
{ ev = "select", id = "main.services", item = "api-gateway" }
{ ev = "activate", id = "main.services", item = "api-gateway" }
```

按钮单元格或行 `menu` 条目：

```lua
{ ev = "action", id = "main.services", act = "promote", item = "api-gateway" }
```

单击 `sortable` 表头，带它请求的顺序：

```lua
{ ev = "action", id = "main.services", act = "sort", value = { col = "age", dir = "asc" } }
```

使用 `multi` 时，单击行、shift 单击、表头框或 Clear 会发送选中集合（按选中顺序；Clear 之后为 `{}`），`bar`
按钮会随选中集合一起发送其 `act`：

```lua
{ ev = "change", id = "main.services", value = { "billing", "web" } }
{ ev = "action", id = "main.services", act = "restart", value = { "billing", "web" } }
```

`id` 是表格节点，`item` 是行的 `id`。禁用行既不发送 `select` 也不发送 `activate`；禁用的按钮单元格不发送任何
东西。在同时 `selectable` 的 `multi` 表格上，单击行会在 `change` 之后发送 `select`。在使用
[`listen:false`](../protocol/surfaces.md#open-and-close) 关闭或打开的界面上，表头、行、表头框和选择栏会绘制，
但既不翻转也不发送。除此之外，`actions` 与其他节点一样工作。

**键盘：** 行从不获取焦点；按键会送到你的程序，由它通过属性驱动表格：Space（切换光标行）、⌘A（全选）和
Esc（全不选）用 `picked`，↑/↓ 用 `selected`，任何排序键用 `sort`。在 `hint` 中写出这些按键，以便用户发现它们。

**样式：**

```html
<div class="sf sf-table selectable" data-id="…">
	<div class="sf-tbl" role="table" aria-rowcount="3">
		<div class="sf-tbl-row head" role="row" aria-rowindex="1">
			<div class="sf-tbl-h" role="columnheader">Pod</div>
			<div class="sf-tbl-h ta-end" role="columnheader">CPU</div>
			<div class="sf-tbl-h off" role="columnheader">Memory</div>   <!-- hidden by priority -->
		</div>
		<div class="sf-tbl-body" role="rowgroup">
		<div class="sf-tbl-row sel" role="row" aria-rowindex="2" aria-selected="true" data-key="api">
			<div class="sf-tbl-c c-text" role="cell">
				<span class="sf-tbl-dot" data-tone="success"></span><span class="sf-tbl-t">api-7d9f</span>
			</div>
			<div class="sf-tbl-c ta-end mono" role="cell">120m</div>
			<div class="sf-tbl-c c-btn" role="cell">
				<button class="sf-button" data-variant="primary" data-size="sm" data-act="promote">…</button>
			</div>
			<div class="sf-tbl-c meter off" role="cell">
				<div class="sf-meter" data-style="bar" data-size="sm" data-level="warn" data-tone="…"
					role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72" title="…">
					<div class="sf-mt-track"><div class="sf-mt-fill"></div></div>
				</div>
			</div>
		</div>
		<div class="sf-tbl-row last" role="row" aria-rowindex="3" data-key="worker">…</div>
		</div>
	</div>
	<div class="sf-tbl-probe" aria-hidden="true">…</div>   <!-- hidden, measured for sizing -->
</div>
```

带排序列的 `multi` 表格：

```html
<div class="sf sf-table multi" data-variant="check" data-id="…">
	<div class="sf-tbl" role="table" aria-multiselectable="true" aria-rowcount="5">
		<div class="sf-tbl-row head" role="row" aria-rowindex="1">
			<div class="sf-tbl-h c-check" role="columnheader">
				<span class="cbx mixed" role="checkbox" aria-checked="mixed" aria-label="Select all rows">…</span>
			</div>
			<div class="sf-tbl-h sortable sorted" role="columnheader" data-col="name" aria-sort="descending">
				<span class="sf-tbl-hw"><span class="sf-tbl-hl">Service</span><span class="sf-tbl-sort">…</span></span>
			</div>
			<div class="sf-tbl-h" role="columnheader" data-col="status">Status</div>
		</div>
		<div class="sf-tbl-body" role="rowgroup">
			<div class="sf-tbl-row picked" role="row" aria-selected="true" data-key="billing">
				<div class="sf-tbl-c c-check" role="cell"><span class="cbx on" role="checkbox" aria-checked="true">…</span></div>
				<div class="sf-tbl-c sorted" role="cell">billing</div>
				…
			</div>
		</div>
	</div>
	<div class="sf-tbl-probe" aria-hidden="true">…</div>
	<div class="sf-tbl-bar" role="toolbar" aria-label="Selection">
		<span class="sf-tbl-count">2 selected</span><span class="sf-tbl-sep">·</span><span class="sf-tbl-hint">…</span>
		<div class="sf-tbl-acts"><button class="sf-button" data-size="sm" data-act="restart">…</button></div>
		<button class="sf-button sf-tbl-clear" data-variant="quiet" data-size="sm" data-act="clear">Clear <span class="sf-kbd kbds">…</span></button>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-table` |
| 网格 | `.sf-tbl`（内部，可能变化） |
| 表头行 / 一行 | `.sf-tbl-row.head` / `.sf-tbl-row`（内部；行占用 `.sf-tbl` 的列） |
| 表头下方的行 | `.sf-tbl-body`（内部，可能变化） |
| 按 id 定位一行 | `.sf-tbl-row[data-key='api']`（内部） |
| 最后一行 | `.sf-tbl-row.last`（内部；其单元格去掉细线） |
| 表头单元格 / 单元格 | `.sf-tbl-h` / `.sf-tbl-c`（内部，可能变化） |
| 对齐的单元格 | `.ta-center`、`.ta-end`（内部） |
| 隐藏的列 | `.sf-tbl-h.off`、`.sf-tbl-c.off`（内部；`display: none`） |
| 进度条单元格 | `.sf-tbl-c.meter`（内部）；其条为 `.sf-meter`、`.sf-mt-track`、`.sf-mt-fill`、`.sf-mt-part` |
| 进度条级别 / 色调 | `.sf-meter[data-level='warn' \| 'bad']`、`.sf-meter[data-tone]`、`.sf-meter.unknown` |
| 可选中表格 | `.sf-table.selectable` |
| 选中 / 禁用的行 | `.sf-tbl-row.sel`（`[aria-selected='true']`）、`.sf-tbl-row.dis`（`[aria-disabled='true']`）（内部） |
| 多选表格 / 其外观 | `.sf-table.multi`、`.sf-table[data-variant='check' \| 'bar']` |
| 可排序 / 已排序的表头 | `.sf-tbl-h.sortable`、`.sf-tbl-h.sorted`（`.asc` 升序；`[aria-sort]`） |
| 表头标签和箭头 | `.sf-tbl-hw`（标签和箭头；`bar` 中的药丸）、`.sf-tbl-hl`、`.sf-tbl-sort`（内部，可能变化） |
| 被排序列的单元格 | `.sf-tbl-c.sorted`（内部） |
| 被选中的行 | `.sf-tbl-row.picked`（`[aria-selected='true']`）（内部） |
| 复选框列 | `.sf-tbl-h.c-check`、`.sf-tbl-c.c-check`；框是 kit 的 `.cbx`（`.on`、`.mixed`）（内部） |
| 选择栏 | `.sf-tbl-bar`（无选中时为 `.sf-hidden`）：`.sf-tbl-count`、`.sf-tbl-sep`、`.sf-tbl-hint`、`.sf-tbl-acts .sf-button`、`.sf-tbl-clear`（内部，可能变化） |
| 等宽列的单元格 | `.sf-tbl-c.mono`（内部） |
| 文本单元格 | `.sf-tbl-c.c-text`：其圆点 `.sf-tbl-dot[data-tone]` 或图标 `.sf-tbl-ic[data-tone]`，然后是文本 `.sf-tbl-t`（内部，可能变化） |
| 徽章、按钮、迷你折线单元格 | `.sf-tbl-c.c-badge .sf-badge`、`.sf-tbl-c.c-btn .sf-button`、`.sf-tbl-c.c-spark .sf-chart`（内部，可能变化） |
| 空行 | `.sf-tbl-empty`（内部，可能变化；有行时为 `.sf-hidden`） |
| 宽度探测器 | `.sf-tbl-probe`（内部；从不可见，不要为其设置样式） |

单元格为 `padding: 3px 7px`，带一条 `var(--l1)` 细线（`box-shadow: inset 0 -1px 0`）；表头单元格高 24px，
`500 11.5px` 的 sans，颜色 `--t3`，下方为 `var(--l2)` 细线。网格每侧比节点多出 7px，使单元格文本与周围文本对齐。
列宽是 Tern 设置的内联 `grid-template-columns`；改动单元格内边距时要小心，因为尺寸计算假定每个单元格 14px。
`:nth-child` 之类的行选择器只计算视口附近已挂载的行：请改为定位 `[data-key]` 或 `.last`。选中的行是 10% 的强调色
（深色主题为 16%），前缘有一条 `inset 2px 0 0 var(--accent)` 的条（在行上，因此列隐藏时仍然存在）；悬停的可选中行
为 `--l1`。被选中的行是 8% 的强调色（深色主题为 14%）；`--sf-sel` 会覆盖这两种染色。`bar` 会在被选中的行上增加
`inset 2px 0 0 var(--accent)`。复选框列是数据列之前一条固定的 30px 轨道，因此 priority 只会隐藏数据列。选择栏位于
`var(--l2)` 细线下方，使用 `500 12px` 的 sans，并以短暂的淡入出现（减少动效模式下无淡入）。

```lua
local ui = tern.ui

local pods = {
	{ name = "api-7d9f8c6b5-x2kqp", cpu = 120, mem = 0.42 },
	{ name = "worker-5c8d7f9b4-m7lzt", cpu = 860, mem = 0.76 },
	{ name = "scheduler-6b9c4d8f7-qq8rn", cpu = 35, mem = 0.93 },
}
local rows = {}
for i, pod in pods do
	rows[i] = {
		id = pod.name,
		cells = {
			name = pod.name,
			cpu = string.format("%dm", pod.cpu),
			mem = { meter = {
				value = pod.mem,
				thresholds = { warn = 0.7, bad = 0.9 },
				title = string.format("%d%% of 2Gi", math.floor(pod.mem * 100)),
			} },
		},
	}
end
return ui.node("table", {
	cols = {
		{ id = "name", head = "Pod", grow = 1, truncate = "middle", priority = 3 },
		{ id = "cpu", head = "CPU", align = "end", priority = 1 },
		{ id = "mem", head = "Memory", grow = 1, priority = 2 },
	},
	rows = rows,
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-table.light.png" srcset="/figures/elements-data-table.light.png 2x" alt="pod 表格的两个版本：全宽时带 Pod、CPU 和 Memory 列，进度条为蓝色、琥珀色和红色；在 300px 宽时 CPU 列被隐藏">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-table.dark.png" srcset="/figures/elements-data-table.dark.png 2x" alt="pod 表格的两个版本：全宽时带 Pod、CPU 和 Memory 列，进度条为蓝色、琥珀色和红色；在 300px 宽时 CPU 列被隐藏">
<figcaption>同一张表格在 560px 和 300px 下的样子：CPU（priority 1）最先隐藏。进度条越过了 <code>warn</code> 和 <code>bad</code> 阈值。</figcaption>
</figure>

一张可选中的服务表格，包含所有单元格类型，位于以 `font = "sans"` 打开的区块中。该区块把选中项保存在其状态中，并在其
`key` 处理函数中通过 ↑/↓ 移动它。旁边没有详情卡时，每个等待中的行都会得到一个 Promote 按钮，且只有选中行的按钮是
`primary`（带其 `p` 键），这样屏幕只保留一个主操作；有详情卡时，主操作移到卡片头部，行上则不带
（[设计视图](../guides/design.md#tables)）：

```lua
local ui = tern.ui

local TONE = { live = "success", degraded = "warning", down = "error", waiting = "pending" }

local function services(state)
	local rows = {}
	for i, s in state.services do
		local promote = nil
		if s.state == "waiting" then
			promote = { text = "Promote", act = "promote" }
			if s.name == state.selected then
				promote.variant, promote.keys = "primary", { "p" }
			end
		end
		rows[i] = {
			id = s.name,
			menu = { "logs", "restart" },
			disabled = s.state == "down" and "Restarting" or nil,
			cells = {
				name = { text = s.name, dot = TONE[s.state] },
				state = { badge = { text = s.state, tone = TONE[s.state] } },
				version = s.version,
				p95 = s.p95 .. " ms",
				trend = { spark = { values = s.latency, min = 0 } },
				act = promote and { button = promote } or "",
			},
		}
	end
	return ui.node("table", {
		key = "services",
		selectable = true,
		selected = state.selected,
		empty = "No services",
		cols = {
			{ id = "name", head = "Service", grow = 1, truncate = "middle", priority = 9 },
			{ id = "state", head = "State", priority = 6 },
			{ id = "version", head = "Version", mono = true, priority = 2 },
			{ id = "p95", head = "p95", align = "end", mono = true, priority = 7 },
			{ id = "trend", head = "Latency", priority = 1 },
			{ id = "act", align = "end", priority = 8 },
		},
		rows = rows,
	})
end

-- event(state, ev, cx)
if ev.ev == "select" and ev.id == "main.services" then
	state.selected = ev.item
elseif ev.ev == "action" and ev.act == "promote" then
	promote(state, ev.item)
end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-table-rows.light.png" srcset="/figures/elements-data-table-rows.light.png 2x" alt="一张 sans 表格，列出五项服务：名称后跟着绿色、琥珀色、两个紫色和一个红色圆点，状态徽章，等宽版本号和右对齐的延迟，迷你折线，以及两个等待中行上的小号 Promote 按钮；选中的那个行带强调色淡染、左边缘有强调色条和带 P 键帽的渐变 Promote 按钮，另一个是普通按钮，处于 down 的行变暗">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-table-rows.dark.png" srcset="/figures/elements-data-table-rows.dark.png 2x" alt="一张 sans 表格，列出五项服务：名称后跟着绿色、琥珀色、两个紫色和一个红色圆点，状态徽章，等宽版本号和右对齐的延迟，迷你折线，以及两个等待中行上的小号 Promote 按钮；选中的那个行带强调色淡染、左边缘有强调色条和带 P 键帽的渐变 Promote 按钮，另一个是普通按钮，处于 down 的行变暗">
<figcaption>圆点、徽章、等宽、迷你折线和按钮单元格，其中 <code>selected</code> 落在一个等待中的行上（其按钮是该视图唯一的主操作），另有一个 <code>disabled</code> 行。</figcaption>
</figure>

一张供用户排序并一次重启或删除多项服务的表格。程序把排序和选中集合保存在其状态中，自行对行排序，并在需要更改时把
`picked` 发回：

```lua
local ui = tern.ui

local function services(state)
	local rows = {}
	for i, s in state.services do
		rows[i] = {
			id = s.name,
			disabled = s.locked and "locked by a deploy" or nil,
			cells = {
				name = s.name,
				status = { text = s.status, dot = s.tone },
				age = s.age,
			},
		}
	end
	return ui.node("table", {
		key = "services",
		multi = true,
		picked = state.picked,
		sort = state.sort, -- { col = "name", dir = "desc" }
		bar = {
			{ act = "restart", text = "Restart", icon = "refresh" },
			{ act = "delete", text = "Delete", variant = "danger" },
		},
		cols = {
			{ id = "name", head = "Service", grow = 1, mono = true, sortable = true, priority = 9 },
			{ id = "status", head = "Status", sortable = true, priority = 5 },
			{ id = "age", head = "Updated", align = "end", mono = true, sortable = true, priority = 7 },
		},
		rows = rows,
	})
end

-- event(state, ev, cx)
if ev.ev == "action" and ev.act == "sort" then
	state.sort = ev.value -- then sort state.services by it
elseif ev.ev == "change" and ev.id == "main.services" then
	state.picked = ev.value
elseif ev.ev == "action" and ev.act == "restart" then
	restart(state, ev.value) -- keep or clear state.picked
end
```

TSX（TypeScript SDK）中写法相同：

```tsx
<table
   key="services"
   multi
   picked={picked}
   sort={sort}
   onChange={(ev) => setPicked(ev.value)}
   bar={[
      { act: 'restart', text: 'Restart', icon: 'refresh' },
      { act: 'delete', text: 'Delete', variant: 'danger' },
   ]}
   onAction={{
      sort: (ev) => setSort(ev.value),
      restart: (ev) => restart(ev.value),
      delete: (ev) => remove(ev.value),
   }}
   cols={[
      { id: 'name', head: 'Service', grow: 1, mono: true, sortable: true, priority: 9 },
      { id: 'status', head: 'Status', sortable: true, priority: 5 },
      { id: 'age', head: 'Updated', align: 'end', mono: true, sortable: true, priority: 7 },
   ]}
   rows={rows}
/>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-table-sort.light.png" srcset="/figures/elements-data-table-sort.light.png 2x" alt="一张 sans 表格，列出四项服务，按 Service 降序排列，表头旁有一个指向下的强调色箭头：复选框列的表头框显示横线，billing 和 web 已勾选并染上强调色，状态圆点和文字，右对齐的等宽时间；行下方一条栏写着 2 selected，一个带图标的 Restart 按钮，一个红色 Delete 按钮，最右侧是带 esc 键帽的 Clear">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-table-sort.dark.png" srcset="/figures/elements-data-table-sort.dark.png 2x" alt="一张 sans 表格，列出四项服务，按 Service 降序排列，表头旁有一个指向下的强调色箭头：复选框列的表头框显示横线，billing 和 web 已勾选并染上强调色，状态圆点和文字，右对齐的等宽时间；行下方一条栏写着 2 selected，一个带图标的 Restart 按钮，一个红色 Delete 按钮，最右侧是带 esc 键帽的 Clear">
<figcaption><code>variant = "check"</code>：四行中选中了两行，因此表头框为混合状态；选择栏承载 <code>bar</code> 中的操作。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-table-sort-bar.light.png" srcset="/figures/elements-data-table-sort-bar.light.png 2x" alt="同样的服务，但没有复选框，按 Updated 降序排列：Updated 表头位于一个浅色强调色药丸中，带向下箭头，其列有浅淡染色；billing 和 web 染上颜色，左边缘有强调色条；状态文字为绿色、红色和灰色；下方写着 2 selected · Space picks, ⌘A all, ⏎ acts on the picked，以及带 esc 键帽的 Clear">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-table-sort-bar.dark.png" srcset="/figures/elements-data-table-sort-bar.dark.png 2x" alt="同样的服务，但没有复选框，按 Updated 降序排列：Updated 表头位于一个浅色强调色药丸中，带向下箭头，其列有浅淡染色；billing 和 web 染上颜色，左边缘有强调色条；状态文字为绿色、红色和灰色；下方写着 2 selected · Space picks, ⌘A all, ⏎ acts on the picked，以及带 esc 键帽的 Clear">
<figcaption><code>variant = "bar"</code>，并带一个说明程序接收哪些按键的 <code>hint</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-table-sort-asc.light.png" srcset="/figures/elements-data-table-sort-asc.light.png 2x" alt="两张等宽表格。一张 pod 表格按 CPU 升序排列，箭头向上，api 行被选中；其下是一张分支表格，带空复选框列，按 Branch 升序排列，受保护的行变暗，且没有选择栏">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-table-sort-asc.dark.png" srcset="/figures/elements-data-table-sort-asc.dark.png 2x" alt="两张等宽表格。一张 pod 表格按 CPU 升序排列，箭头向上，api 行被选中；其下是一张分支表格，带空复选框列，按 Branch 升序排列，受保护的行变暗，且没有选择栏">
<figcaption>等宽区域中的升序排序；一张未选中任何行的 <code>multi</code> 表格不显示选择栏。</figcaption>
</figure>

## `tree`

折叠树：每项一行，每层缩进 14px，每个展开的父项下方有一条竖直引导线，项目展开或收起时有一个可旋转的箭头。子项
折叠时带短暂的高度和透明度过渡。没有子项的项不显示箭头（但保留其空间，使标签对齐）。

**展开与收起。** `open` 设置某项的子项是否显示（默认收起）。单击箭头会立刻展开或收起该项，无需往返，且 Tern 会
按项 id 记住它，直到你的视图为该发送一个*不同*的 `open`：重新发送相同的 `open` 会保留用户的选择；更改它则覆盖
该选择。id 消失的项会忘记其本地状态。只有箭头会切换：单击标签本身不做任何事。

**长树。** 树以先序遍历把展开的项绘制为扁平行（类 `.windowed`），并且只挂载可见位置附近的行；未挂载的项仍保留
展开/收起状态。完整捕获绘制嵌套形式。

**构建：** `tern.ui.tree(nodes)`（见 [UI 构建器](../reference/ui.md#tree)），或
`tern.ui.node("tree", { nodes = … })`。构建器按深度优先分配 id `t0`、`t1`、……；在上方添加项时这些 id 会移动，
从而把记住的状态移到别的项上。当树在用户浏览时发生变化，请自行用稳定的 id（一个路径、一个键）构建属性。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `nodes` | `{ TreeNode }` | `{}` | 顶层项 |

`TreeNode` 字段：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `id` | string | 必需 | 项身份，在树中唯一。没有 id、或 id 已被使用的项会连同其子项一起被跳过 |
| `label` | Spans | 空 | 行的文本；超出时用省略号截断 |
| `icon` | string | 无 | 标签之前显示的一个[图标名](#icon-names)；未知名称会留下一个空的 14px 位置 |
| `open` | boolean | `false` | 子项是否显示（见上文） |
| `children` | `{ TreeNode }` | 无 | 嵌套项；只有当一项至少有一个有效子项时，它才是父项 |

**子节点：** 无（会被忽略）；嵌套存在于 `nodes` 中。

**事件：** 单击箭头会向你的区块 `event` 处理函数发送 `toggle`：

```lua
{ ev = "toggle", id = "<tree node id>", key = "<item id>", collapsed = true }  -- collapsed = not open
```

要在你自己的重渲染之间保留选择，请从该事件存储它，并作为 `open` 发回。`actions` 与其他节点一样工作。

**样式：**

```html
<div class="sf sf-tree" role="tree" data-id="…">          <!-- .windowed when flattened -->
	<div class="sf-tree-node" role="treeitem" aria-level="1" aria-expanded="true" style="--d: 0">
		<div class="sf-tree-row">
			<button class="sf-tree-tw" data-key="src" title="Collapse" aria-label="Collapse"><svg class="ico">…</svg></button>
			<span class="sf-tree-ic" aria-hidden="true"><svg class="ico">…</svg></span>
			<div class="sf-tree-lbl">src</div>
		</div>
		<div class="sf-tree-kids" role="group">
			<div>
				<div class="sf-tree-node" role="treeitem" aria-level="2" style="--d: 1">
					<div class="sf-tree-row leaf">…</div>
					<div class="sf-tree-kids sf-hidden" role="group"><div></div></div>
				</div>
			</div>
		</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-tree` |
| 扁平化（windowed）模式 | `.sf-tree.windowed` |
| 一项 | `.sf-tree-node`（内部，可能变化）；深度在 `--d` 中（顶部为 0） |
| 收起的项 | `.sf-tree-node.shut`（内部） |
| 行 | `.sf-tree-row`（内部）；无子项时为 `.sf-tree-row.leaf` |
| 箭头 | `.sf-tree-tw`（内部）；`[data-key]` 是项 id |
| 图标 | `.sf-tree-ic`（内部；没有 `icon` 时为 `.sf-hidden`） |
| 标签 | `.sf-tree-lbl`（内部） |
| 子项组 | `.sf-tree-kids > div`（内部；其 `::before` 绘制引导线） |

行高为 `var(--sf-lh) + 6px`，圆角 5px，悬停为 `var(--l1)`；箭头为 `--t4`，图标为 `--t3`，引导线为 `--l2`。在
windowed 模式中，引导线是 `.sf-tree-row::before` 上的重复渐变。折叠、箭头旋转和行悬停过渡在 Tern 的减少动效设置
（`.sf-still`）和 `prefers-reduced-motion` 下停止。

```lua
local ui = tern.ui

return ui.node("tree", {
	nodes = {
		{ id = "src", label = "src", icon = "folder", open = state.open["src"] ~= false, children = {
			{ id = "src/main.rs", label = "main.rs", icon = "file-code" },
			{ id = "src/lib.rs", label = ui.span("lib.rs", "muted"), icon = "file-code" },
			{ id = "src/kinds", label = "kinds", icon = "folder", open = state.open["src/kinds"], children = {
				{ id = "src/kinds/data.rs", label = "data.rs", icon = "file-code" },
			} },
		} },
		{ id = "Cargo.toml", label = "Cargo.toml", icon = "file" },
	},
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-tree.light.png" srcset="/figures/elements-data-tree.light.png 2x" alt="一棵树：展开的 src 文件夹，其下有一条引导线，包含 main.rs、弱化的 lib.rs 和收起的 kinds 文件夹，然后是顶层的 Cargo.toml">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-tree.dark.png" srcset="/figures/elements-data-tree.dark.png 2x" alt="一棵树：展开的 src 文件夹，其下有一条引导线，包含 main.rs、弱化的 lib.rs 和收起的 kinds 文件夹，然后是顶层的 Cargo.toml">
<figcaption>上面的树，其中 <code>src/kinds</code>（一个子项，没有 <code>open</code>）显示为收起。</figcaption>
</figure>

```lua
-- in the block definition
event = function(state, ev, cx)
	if ev.ev == "toggle" then
		state.open[ev.key] = not ev.collapsed
	end
end,
```

## `json`

一个原始 JSON 值，Tern 原生地把它绘制为可交互的树，就像浏览器的开发者工具展示对象那样。直接把值发来，而不是用它
构建一棵 `tree`。

- **条目。** 行是值的顶层条目：根对象的键、根数组的元素；标量根则是一行。数组索引裸显示并右对齐（`0`，而非
  `[0]`）。
- **短容器保持完整。** 单行形式约 60 个字符以内能放下的容器显示为一行：`0: [[3, "vt"], 98]`、
  `args: {stream: 0, lines: 70}`。
- **更大的容器折叠**为单行预览，`{name: "highlight_batch", ts: 62213.5, args: {…}}`，数组带其长度，
  `(30) [{…}, {…}, …]`，单击后展开。
- **多行字符串**展开为其各行。
- **折叠是本地行为。** `open` 设置从多少层容器开始展开：`0` 列出顶层条目，其中所有容器都折叠；`1` 还会展开这些
  容器，以此类推。用户的单击在此基础上折叠和展开；它们不发送事件。

**检查支持情况。** `json` 比 `tree` 更新：在 hello 回复的 `kinds` 中查找它（SDK 中的 `supports("json")`），
若缺失则用该值构建一棵 `tree`。

**构建：** `tern.ui.node("json", { value = … })`；在 SDK 中为 `ui::json(value).open(1)`（Rust）、
`ui.JSON{Value: v, Open: 1}`（Go）、`ui.json(value, open=1)`（Python）、`ui.json({ value, open: 1 })`（TypeScript）。
纯文本回退会以 2 空格缩进美化打印该值。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | 任意 JSON 值 | `null` | 要绘制的值（对象、数组、字符串、数字、布尔值或 null） |
| `open` | 整数 ≥ 0 | `0` | 从多少层容器开始展开 |

**子节点：** 无（会被忽略）。

**事件：** 无。

```lua
return tern.ui.node("json", {
	value = { name = "highlight_batch", ts = 62213.5, args = { stream = 0, lines = 70 } },
	open = 1,
})
```

## `badge`

一个小圆角药丸，内含纯文本，按其色调着色：文本用色调颜色，背景为 10% 的色调，描边为 22% 的色调。没有色调（或为
`neutral`）时是灰色小块。它从不换行或收缩。

**构建：** `tern.ui.badge(text, tone)`（见 [UI 构建器](../reference/ui.md#badge)），或
`tern.ui.node("badge", { text = …, tone = … })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | 标签。仅纯文本：不读取 span |
| `tone` | tone | 无 | 通用属性：`neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted` 或 `user`；其他值被忽略 |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作。

**样式：**

```html
<span class="sf sf-badge" data-id="…" data-tone="success">ok</span>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-badge` |
| 某个色调 | `.sf-badge[data-tone='error']` |
| 无色调 | `.sf-badge:not([data-tone])` |

徽章高 18px，`padding: 0 7px`，`500 11px` 的 sans，颜色来自 `--tc`（`[data-tone]` 规则设置的色调颜色；见
[变量](../styles/variables.md)）。中性外观使用 `--t2`、`--chip-bg` 和 `--l2`。

```lua
local ui = tern.ui

return ui.row({ ui.text("deploy"), ui.badge(ok and "passed" or "failed", ok and "success" or "error") })
```

所有色调，前面是一个无色调徽章：

```lua
local tones = { "neutral", "accent", "info", "success", "warning", "error", "pending", "muted", "user" }
local badges = { ui.node("badge", { text = "untoned" }) }
for _, tone in tones do
	table.insert(badges, ui.badge(tone, tone))
end
return ui.node("row", { gap = "sm", wrap = true }, badges)
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-badges.light.png" srcset="/figures/elements-data-badges.light.png 2x" alt="十个徽章：无色调和 neutral 为灰色，然后是 accent、info、success、warning、error、pending、muted 和 user，各按自己的色调颜色着色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-badges.dark.png" srcset="/figures/elements-data-badges.dark.png 2x" alt="十个徽章：无色调和 neutral 为灰色，然后是 accent、info、success、warning、error、pending、muted 和 user，各按自己的色调颜色着色">
</figure>

## `kbd`

一个按键组合，以键帽形式呈现，每个按键一个 `.kbd`，间隔 3px。修饰键和具名键采用 macOS 字形；单个字母和功能键转为
大写；其他内容按原样显示。屏幕阅读器听到的是朗读名称（`Control O`）。

| 键名（任意大小写） | 键帽 | 朗读 |
| --- | --- | --- |
| `ctrl`、`control` | `⌃` | Control |
| `alt`、`option`、`opt` | `⌥` | Option |
| `shift` | `⇧` | Shift |
| `cmd`、`command`、`meta`、`super`、`win` | `⌘` | Command |
| `enter`、`return` | `⏎` | Return |
| `esc`、`escape` | `esc` | Escape |
| `tab` | `⇥` | |
| `backspace` | `⌫` | |
| `delete`、`del` | `⌦` | |
| `space` | `space` | |
| `up`、`down`、`left`、`right` | `↑` `↓` `←` `→` | |
| `pageup`、`pagedown` | `⇞` `⇟` | |
| `home`、`end` | `↖` `↘` | |
| 单个字符（`o`、`/`） | 大写形式（`O`、`/`） | |
| `f1`…`f24`（`f` + 数字） | `F1`…`F24` | |
| 其他任何内容（`fn`、`⌘`） | 按原样 | |

没有朗读名称的行按键帽朗读。所有平台上的字形都相同。

**构建：** `tern.ui.node("kbd", { keys = { "ctrl", "o" } })`。没有专用构建器。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `keys` | `{ string }` | `{}` | 键名，按顺序；非字符串条目会被跳过 |
| `aria` | string | 无 | 通用属性：`aria-label`。设置后，Tern 既不设置 `role="img"` 也不设置朗读标签 |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作。键帽仅用于展示：无论 `kbd` 是否显示它们，按键都会到达你区块的
`key` 处理函数。

**样式：**

```html
<span class="sf sf-kbd kbds" data-id="…" role="img" aria-label="Control O">
	<span class="kbd">⌃</span>
	<span class="kbd">O</span>
</span>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-kbd` |
| 一个键帽 | `.sf-kbd .kbd`（Tern 的共享键帽类；列表提示中也使用） |

键帽高 18px、至少 18px 宽，`500 10.5px` 的等宽字体，颜色 `--t2`，背景 `--l1`，描边 `--l2`。

```lua
local ui = tern.ui

return ui.row({ ui.node("kbd", { keys = { "cmd", "shift", "p" } }), ui.text(ui.span("command palette", "muted")) })
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-kbd.light.png" srcset="/figures/elements-data-kbd.light.png 2x" alt="键帽 ⌘ ⇧ P 旁边是弱化文本 command palette；其下是 ctrl o、alt enter、esc、tab、backspace、space、up、pagedown、f5 和 fn / 的键帽">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-kbd.dark.png" srcset="/figures/elements-data-kbd.dark.png 2x" alt="键帽 ⌘ ⇧ P 旁边是弱化文本 command palette；其下是 ctrl o、alt enter、esc、tab、backspace、space、up、pagedown、f5 和 fn / 的键帽">
<figcaption>该示例，然后是 <code>ctrl o</code>、<code>alt enter</code>、<code>esc</code>、<code>tab</code>、<code>backspace</code>、<code>space</code>、<code>up</code>、<code>pagedown</code>、<code>f5</code> 和 <code>fn /</code>。</figcaption>
</figure>

## `icon`

Tern 图标集中的一个图标：一个 16×16 的盒子，内含一个 14px 的图标，使用当前文本颜色，有 `tone` 时则用色调颜色。
大多数图标是描边；`logo`、`app-omp` 和 `slash` 是填充。未知名称绘制一个空盒子。图标是装饰性的：除非你传入
`aria`，否则 Tern 会设置 `aria-hidden="true"`。

**构建：** `tern.ui.node("icon", { name = "folder" })`。没有专用构建器。同样的名称可用于 `tree` 项的 `icon`、
列表 `item` 的 `icon` 以及其他类型的 `icon` 属性。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `name` | string | 无 | 一个图标名或别名（见下文），区分大小写。最后一个 `.` 之前的内容会被丢弃，因此 `icon.folder` 和 `status.error` 都可用 |
| `tone` | tone | 无 | 通用属性；给图标着色 |
| `aria` | string | 无 | 通用属性：`aria-label`。设置后，Tern 不会对屏幕阅读器隐藏该图标 |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作（带 `click` 操作的图标就是一个紧凑按钮）。

**样式：**

```html
<span class="sf sf-icon" data-id="…" aria-hidden="true">
	<svg class="ico" aria-hidden="true">…</svg>
</span>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-icon` |
| 带色调 | `.sf-icon[data-tone]`（着色为 `var(--tc)`） |
| 字形 | `.sf-icon .ico` |

图标使用 `currentColor` 描边，因此 `color` 会为其重新着色；在节点和 `.ico` 上同时设置 `width`/`height` 即可调整
尺寸。

```lua
local ui = tern.ui

return ui.row({ ui.node("icon", { name = "branch", tone = "accent" }), ui.text("main") })
```

### 图标名

Tern 附带这 208 个图标：

| 分组 | 名称 |
| --- | --- |
| 应用与品牌 | `app-btop`, `app-bun`, `app-claude`, `app-codex`, `app-deno`, `app-docker`, `app-go`, `app-hammer`, `app-helix`, `app-hermes`, `app-htop`, `app-java`, `app-node`, `app-omp`, `app-python`, `app-ruby`, `app-rust`, `app-vim`, `logo`, `tern`, `pi-mark` |
| 箭头与导航 | `arrow-up`, `arrow-down`, `arrow-left`, `arrow-right`, `back`, `forward`, `chev`, `chev-r`, `chev-up`, `corner-down-right`, `expand`, `shrink`, `minimize`, `fit`, `zoom-in`, `zoom-out`, `more`, `grip`, `compass` |
| 状态与提醒 | `check`, `x`, `x-circle`, `warn`, `info`, `help`, `bell`, `shield`, `shield-alert`, `slash`, `slash-circle`, `lock`, `key`, `key-round`, `plus`, `minus`, `clock`, `timer` |
| 文件与文档 | `doc`, `file`, `file-code`, `file-image`, `file-pdf`, `file-plus`, `files`, `folder`, `folder-go`, `folder-minus`, `folder-open`, `folder-plus`, `markdown`, `note`, `clipboard`, `save`, `inbox`, `image`, `newspaper`, `trash` |
| 版本控制 | `branch`, `commit`, `merge`, `rebase`, `pull`, `push`, `fetch`, `stash`, `cherry`, `diff`, `unified`, `split`, `split-down`, `revert`, `history` |
| 播放与操作 | `play`, `pause`, `stop`, `rewind`, `fast-forward`, `frame-next`, `frame-prev`, `repeat`, `redo`, `undo`, `run`, `reel`, `mic`, `wave`, `vibrate`, `power`, `send`, `share`, `open`, `download`, `copy`, `scissors` |
| 文本与编辑 | `bold`, `italic`, `underline`, `type`, `align-left`, `align-center`, `align-right`, `align-justify`, `pen`, `eraser`, `wand`, `cursor`, `selection`, `path-insert`, `prompt`, `vector`, `blur`, `ink`, `palette` |
| 布局与窗口 | `columns`, `grid`, `sidebar`, `tabs-h`, `tabs-v`, `dock-up`, `dock-down`, `dock-left`, `dock-right`, `pip`, `pip-tl`, `pip-tr`, `pip-bl`, `pip-exit`, `layers`, `stack`, `kanban`, `canvas`, `diagram`, `flow`, `peek`, `tree`, `box`, `eye`, `eye-off` |
| 开发与系统 | `terminal`, `code`, `braces`, `binary`, `bug`, `cpu`, `database`, `server`, `laptop`, `monitor`, `gauge`, `activity`, `chart`, `plug`, `puzzle`, `wrench`, `gear`, `sliders`, `stethoscope`, `hash`, `tag`, `link`, `globe`, `broadcast`, `search`, `funnel`, `funnel-x`, `sort-x`, `swap`, `list`, `list-checks`, `pin`, `keyboard` |
| 人物与杂项 | `user`, `users`, `message`, `brain`, `sparkle`, `lightbulb`, `bolt`, `flame`, `rocket`, `moon`, `sun`, `cart`, `footprints`, `scale`, `log-in`, `log-out` |

除 `app-*` 之外，SDK 为每个图标都提供了名称，`app-*` 则随 Tern 所识别的程序而定；请把它们作为普通字符串传入
（`"app-vim"`）。


<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-icons.light.png" srcset="/figures/elements-data-icons.light.png 2x" alt="全部 208 个图标排成四列网格，每个都标有其名称，按字母顺序排列">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-icons.dark.png" srcset="/figures/elements-data-icons.dark.png 2x" alt="全部 208 个图标排成四列网格，每个都标有其名称，按字母顺序排列">
<figcaption>每个图标，作为 <code>icon</code> 节点以当前文本颜色绘制。</figcaption>
</figure>

此外还有上千个文件和文件夹字形（填充式），即 Files 窗格按名称挑选的那些：Material Icon Theme 的图标，以 `mi-`
加其图标 id 命名（`mi-rust`、`mi-typescript`、`mi-docker`、`mi-folder-src`、`mi-folder-src-open`）。

以及模型提供方的标志，采用其品牌颜色、当前文本颜色，或两者兼有（aiand 的 V 形标记随其红色条纹旁的文本颜色变化）：
`provider-` 加提供方 id（`provider-anthropic`、`provider-openai`、`provider-llama-cpp`）。`provider:<id>` 按 omp
的提供方 id 原样命名一个提供方：字母和数字之外的字符会变成 `-`（`provider:llama.cpp` 即
`provider-llama-cpp`），没有自身标志的提供方会显示其品牌的标志（`apple` → `provider-apple-intelligence`、
`bedrock-mantle` → `provider-amazon-bedrock`、`cloudflare-workers-ai` → `provider-cloudflare-ai-gateway`）。Tern
没有对应标志的提供方不会命名任何图标，因此选择器的 `mark` 会回退到其缩写。

别名（omp 的符号名和常见词）在没有同名图标时解析为一个图标；图标名总是优先于别名：

`success` → `check`, `done` → `check`, `error` → `x`, `failed` → `x`, `warning` → `warn`, `pending` → `clock`,
`running` → `activity`, `aborted` → `stop`, `cancelled` → `stop`, `disabled` → `minus`, `model` → `sparkle`, `plan` →
`list`, `goal` → `pin`, `loop` → `redo`, `git` → `branch`, `pr` → `merge`, `tokens` → `hash`, `speculation` →
`selection`, `compaction` → `wand`, `context` → `layers`, `cost` → `hash`, `time` → `clock`, `omp` → `app-omp`, `hermes` → `app-hermes`,
`agents` → `user`, `agent` → `user`, `job` → `run`, `cache` → `database`, `input` → `download`, `output` → `send`,
`host` → `laptop`, `session` → `history`, `worktree` → `tree`, `bash` → `terminal`, `shell` → `terminal`, `python` →
`app-python`, `edit` → `pen`, `write` → `pen`, `read` → `doc`, `web` → `globe`, `url` → `link`, `todo` → `list`,
`task` → `layers`, `thinking` → `sparkle`, `settings` → `sliders`, `appearance` → `ink`, `interaction` → `keyboard`,
`memory` → `brain`, `tools` → `wand`, `tasks` → `list`, `providers` → `server`, `plugins` → `box`, `advisor` →
`sparkle`, `git-branch` → `branch`, `sparkles` → `sparkle`, `action` → `terminal`, `extension` → `puzzle`, `computer`
→ `monitor`, `stats` → `chart`, `news` → `newspaper`, `export` → `open`, `restart` → `revert`, `compress` → `shrink`,
`handoff` → `forward`, `question` → `help`, `pencil` → `pen`, `folderMove` → `folder-go`, `folderPlus` →
`folder-plus`, `folderMinus` → `folder-minus`, `hammer` → `app-hammer`, `prewalk` → `footprints`, `jobs` → `run`,
`signIn` → `log-in`, `signOut` → `log-out`, `package` → `box`, `fast` → `bolt`, `voice` → `mic`, `rule` → `scale`,
`skill` → `lightbulb`, `mcp` → `plug`, `path` → `folder`, `token_total` → `hash`, `time_spent` → `clock`.

## `avatar`

用于人、机器人、组织、仓库或模型提供方的小标记。默认的 `circle` 把 `text` 的缩写绘制在由 `seed` 挑选的双色渐变上
（相同 seed 总是得到相同颜色，而且这些正是 [`picker`](lists.md#picker) 绘制的标记，因此同一个人在整个 Tern 中看起来
一致）。`square` 是按 seed 色相着色的圆角方块，其缩写采用该色相的墨色：用于物而非人（机器人、组织、仓库、CI）。
两者都可以用 `icon` 代替缩写（任何 Tern 图标，或 `provider:<id>` 标志，后者以自身颜色画在一个素净的底上），给定
`blob` 时还会在面部之上显示图片。`status` 色调会在右下角添加一个小圆点，并带界面颜色的描边环，使其在面部上清晰
可辨。没有 `text`、`icon` 或 `blob` 时，它绘制一个素净的人形字形。

把它放在它所代表的名字之前，位于行、列表行或消息头中；尺寸要与旁边的文本相配（正文旁用 `sm`，行中用 `md`，
头部用 `lg`）。不要把名字放进标记里：`text` 只用于缩写和提示。需要同时表示多个人时，使用 [`avatars`](#avatars)。

**构建：** `tern.ui.node("avatar", { text = "Cara Alvarez", seed = "cara@acme.dev", status = "success" })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"circle"` \| `"square"` | `"circle"` | 外观（见下文） |
| `text` | string | `""` | 标记所代表的名字：前两个非空格字符是缩写（在圆形上显示为大写，在方形上按原样） |
| `seed` | string | `text` | 决定颜色；传入一个稳定的 id（邮箱、仓库 slug），这样重命名后颜色保持不变 |
| `icon` | string | 无 | 一个[图标名](#icon-names)或 `provider:<id>`，代替缩写绘制。未知名称回退到缩写 |
| `blob` | string | 无 | 图片的 blob id（PNG、JPEG、GIF、WebP、SVG），裁剪到面部；加载中或缺失时显示缩写 |
| `size` | `"xs"` \| `"sm"` \| `"md"` \| `"lg"` | `"md"` | 16、20、28 或 36px 见方 |
| `status` | tone | 无 | 右下角一个该色调颜色的圆点（`success` 在线、`warning` 离开、`error` 忙碌、`pending` 工作中、`accent`/`info`/`user` 强调色；其他为灰色） |
| `title` | string | `text` | 提示文本和无障碍名称 |

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `circle` | 135° 双色渐变上的白色缩写；标志或图标画在素净的 `--chip-bg` 底上 | 人和提供方 |
| `square` | 圆角方块（半径为边长的 30%），按 seed 的色相以 18% 着色，缩写为等宽字体，用该色相的墨色 | 机器人、组织、仓库、服务 |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作。

**键盘：** 无；它不获取焦点。程序在事物变化时更改 `status`、`text`、`blob`。

**样式：**

```html
<div class="sf sf-avatar circle s-md" data-id="main.me" role="img" aria-label="Sam Moss" title="Sam Moss">
	<span class="av-face" aria-hidden="true">Sa</span>     <!-- inline gradient; --av-h on a square -->
	<span class="av-dot" data-tone="success" aria-hidden="true"></span>   <!-- only with a status -->
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-avatar`（`.circle` / `.square`、`.s-xs` … `.s-lg`、圆形上使用图标时的 `.logo`、无内容可显示时的 `.blank`） |
| 面部 | `.sf-avatar .av-face`（内部，可能变化） |
| 状态点 | `.sf-avatar .av-dot[data-tone]`（内部） |
| 描边环颜色 | `--av-ring`（默认 `--panel`）：把它设成头像所在的背景色 |

尺寸来自节点上的 `--av`（边长）、`--av-fs`（缩写）和 `--av-dot`。

```lua
local ui = tern.ui

ui.node("row", { gap = "sm", align = "center" }, {
	ui.node("avatar", { text = "Sam Moss", seed = user.email, size = "sm", status = user.online and "success" or nil }),
	ui.text(user.name),
})
ui.node("avatar", { variant = "square", text = "ci", seed = "acme/ci", title = "acme/ci" })
ui.node("avatar", { icon = "provider:anthropic", title = "Anthropic", size = "lg" })
```

TSX（TypeScript SDK）中写法相同：

```tsx
<row gap="sm" align="center">
   <avatar text="Sam Moss" seed={user.email} size="sm" status={user.online ? 'success' : undefined} />
   <text>{user.name}</text>
</row>
<avatar variant="square" text="ci" seed="acme/ci" title="acme/ci" />
<avatar icon="provider:anthropic" title="Anthropic" size="lg" />
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-avatar.light.png" srcset="/figures/elements-data-avatar.light.png 2x" alt="两排头像，尺寸从 xs 到 lg：渐变圆形缩写，带绿色和琥珀色状态点、提供方标志和一个空白人形字形；然后是蓝色、绿色和紫色着色的圆角方块，缩写如 ci 和 k8、一个提供方标志和一个分支图标；再然后是圆形和方形中的肖像图片，以及代替缺失图片的缩写">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-avatar.dark.png" srcset="/figures/elements-data-avatar.dark.png 2x" alt="两排头像，尺寸从 xs 到 lg：渐变圆形缩写，带绿色和琥珀色状态点、提供方标志和一个空白人形字形；然后是蓝色、绿色和紫色着色的圆角方块，缩写如 ci 和 k8、一个提供方标志和一个分支图标；再然后是圆形和方形中的肖像图片，以及代替缺失图片的缩写">
<figcaption>圆形、方形和图片，从 xs 到 lg，带缩写、标志、图标和状态点。</figcaption>
</figure>

## `avatars`

重叠的头像堆叠：一次评审中的人、一次运行中的智能体、一个组织中的仓库。每个都覆盖前一个边长的 28%，并带界面颜色
的描边环，使边缘保持清晰。使用 `max` 时，前 `max` 个之后的头像会折进一个 `+N` 块，其提示逐行列出它们的名字（仅
隐藏一个头像时会直接显示它自己，而不是 `+1`）。堆叠之后一个弱化的 `label` 说明它是什么（`7 reviewers`）。悬停
一个头像会把它抬到相邻项之上并显示其名字。`max` 保持在 3–5。

**构建：** `tern.ui.node("avatars", { items = { { text = "Cara Alvarez" }, … }, max = 4, label = "7 reviewers" })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | `{ Avatar }` | `{}` | 头像，最前面的在前：每个接受 [`avatar`](#avatar) 的属性，但 `size` 除外（`variant`、`text`、`seed`、`icon`、`blob`、`status`、`title`）；堆叠中不绘制 `status` 圆点（下一个头像会盖住它们） |
| `max` | integer | 全部 | 在 `+N` 块之前显示多少个 |
| `size` | `"xs"` \| `"sm"` \| `"md"` \| `"lg"` | `"md"` | 每个头像的尺寸 |
| `label` | string | 无 | 堆叠之后的弱化文本，以及该组的无障碍名称（否则为连接起来各名字） |

**子节点：** 无（会被忽略）。

**事件：** 自身没有；`actions` 与其他节点一样工作。

**键盘：** 无；它不获取焦点。

**样式：**

```html
<div class="sf sf-avatars s-md" data-id="main.reviewers" role="group" aria-label="7 reviewers">
	<div class="av-stack">
		<span class="av circle s-md" role="img" aria-label="Cara Alvarez" title="Cara Alvarez">
			<span class="av-face" aria-hidden="true">Ca</span>
		</span>
		…
		<span class="av more s-md" title="Ada Lim&#10;Ben Ortiz&#10;Eve Park" aria-label="3 more: …"><span class="av-face" aria-hidden="true">+3</span></span>
	</div>
	<span class="av-label" aria-hidden="true">7 reviewers</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-avatars`（`.s-xs` … `.s-lg`） |
| 一个头像 | `.sf-avatars .av`（构建方式同 `.sf-avatar`，带 2px 的 `--av-ring` 内边距，内部） |
| 溢出块 | `.sf-avatars .av.more`（内部） |
| 标签 | `.sf-avatars .av-label`（内部） |
| 描边环颜色 | `--av-ring`（默认 `--panel`） |

```lua
local items = {}
for i, r in pr.reviewers do
	items[i] = { text = r.name, seed = r.email, status = r.approved and "success" or nil }
end
tern.ui.node("avatars", { items = items, max = 4, size = "md", label = #items .. " reviewers" })
```

TSX（TypeScript SDK）中写法相同：

```tsx
<avatars
   items={pr.reviewers.map((r) => ({ text: r.name, seed: r.email, status: r.approved ? 'success' : undefined }))}
   max={4}
   label={`${pr.reviewers.length} reviewers`}
/>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-avatars.light.png" srcset="/figures/elements-data-avatars.light.png 2x" alt="头像堆叠：四个重叠的圆形头像、一个 +3 块和标签 7 reviewers；三个提供方标志；三个方形仓库块，带 +2 和标签 acme/infra · 5 repos；一个小堆叠，带 +3 和 12 watching">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-avatars.dark.png" srcset="/figures/elements-data-avatars.dark.png 2x" alt="头像堆叠：四个重叠的圆形头像、一个 +3 块和标签 7 reviewers；三个提供方标志；三个方形仓库块，带 +2 和标签 acme/infra · 5 repos；一个小堆叠，带 +3 和 12 watching">
<figcaption>带溢出块和标签的堆叠。</figcaption>
</figure>

## `image`

一张图片，来自你发送的 blob，或 Tern 自带的图片。光栅 blob（PNG、JPEG、GIF、WebP，每边最多 4096 px）在主线程之外
解码，以 6px 圆角和一圈浅淡的 `--l1` 描边绘制。SVG blob（`image/svg+xml`，最多 256 KiB）挂载为真正的 SVG 元素，
因此你的样式表可以为其设置样式并添加动效。

**尺寸。** `w`/`h` 给出以 px 计的自然尺寸（从而也给出宽高比）；只给其中一个时，由解码后的比例补全另一个；都不给时
使用解码后的尺寸。光栅和 SVG 预览会把两个轴一起收缩，以适配可用的宽度和高度界限。`max.h` 限制高度（`"10lines"`
或 `"40ch"`；小数会被忽略）；`max.w` 通过通用属性限制宽度。

**适配与缩放。** 光栅像素由 `object-fit` 放入该盒子，且始终居中：`contain`（默认，因此声明的尺寸或 CSS 尺寸与源
比例不同时绝不会拉伸图片）、`cover`（填满盒子，裁掉溢出）、`fill`（拉伸到盒子）、`none`（解码后的尺寸，一个图片
像素对应一个 CSS px，裁到盒子）或 `scale-down`（`none`，或在其更小时用 `contain`）。`image-rendering: pixelated`
（或 `crisp-edges`）用最近像素缩放，保留像素画的硬边；`auto`、`smooth` 和 `high-quality` 平滑滤波。两者都设在节点
上，例如 `.sf-image[data-role='sprite'] { object-fit: cover; image-rendering: pixelated }`；不支持 `object-position`。

**动画。** 动画 GIF、APNG 或动画 WebP 会自行播放：每帧按其延迟播放（10 ms 或更短的延迟按 100 ms 播放，与浏览器
一致），按文件的循环次数播放（若为无限则一直播放），然后停在最后一帧。它在图片首次绘制时开始，并运行在窗口的动画
时钟上，因此会随时钟暂停，并且在滚出视野后跳进到正确的帧，那时它不消耗任何帧。超过 1024 帧或解码后 64 MiB 像素的
动画只显示其第一帧，静止不动。

**子节点。** 图片的子节点绘制在其上，位于一个覆盖节点盒子的层（`.sf-img-over`）中：盒子为图片的高度和节点的宽度。
该层像 `col` 一样是一个列，因此背景之上的精灵就是 `image` 中的 `image`，用 `row`/`col` 或你自己的 CSS 定位；无需
绝对定位。只有子节点接收指针：单击它们周围的图片仍会放大，单击子节点则不会。

```lua
-- an animated sprite standing at the bottom right of a background, its pixels scaled hard-edged
ui.node("image", { blob = state.meadow, alt = "Meadow", role = "meadow" }, {
	ui.node("col", { grow = 1 }),
	ui.node("row", { justify = "end" }, {
		ui.node("image", { blob = state.pikachu, alt = "Pikachu", role = "sprite", w = 96, h = 96 }),
	}),
})
-- your sheet: .sf-image[data-role='sprite'] { image-rendering: pixelated }
```

**缺失期间。** 在 blob 到达之前、解码期间，或当它不是 Tern 能解码的图片时，节点显示一个虚线占位卡片，带一个图片
图标和 `alt`（或“Image loading”/“Image unavailable”），并带说明原因的提示：“The image data has not arrived”、
“The image is loading”或“Not an image format Tern can show”（超过 256 KiB 或没有尺寸的 SVG 也如此）。图片绘制之后
才到达的 blob 会一到就显示。窗格从未收到、但 Tern 在窗格所在机器上的 blob 缓存仍保留的 id（发送给另一个窗格或
区块，或在重启之前）会从缓存显示，在显示该窗格的每个窗口中都是如此。

**放大。** 单击已绘制的 blob 图片会在 Tern 的图片查看器中打开它，悬停时光标为放大镜。当图片的父节点还持有其他
blob 图片时（消息的附件），查看器会遍历所有图片，从这一张开始。查看器标题为 `alt`（否则为 `title`）。带有自身
`click` 操作的节点则改为运行该操作。`builtin` 图片从不放大。

**SVG。** Tern 绘制 `svg`、`g`、`defs`、`linearGradient`、`stop`、`path`、`circle`、`line`、`rect`、`mask` 和
`text` 元素；任何其他元素（`script`、`foreignObject`、`image`、`use`、`title` 等）会连同其子树一起被丢弃。
属性按原样传递，因为 SVG 中没有任何东西会运行或加载：表现属性（`fill`、`font-family`、`letter-spacing` 等）为
绘图设置样式，而内联 `style`、事件处理函数和外部 `url(…)` 引用不起作用。每个 `id` 和本地 `url(#id)` 都按节点加了
前缀，因此两份副本绝不会冲突；`class` 值会保留，所以 `.sf-image .my-class` 选择器可用；`tabindex` 会被丢弃，因此
绘图绝不会获取键盘焦点。根元素的 `width` 和 `height` 只给出其自然尺寸，且它需要一个 `viewBox`（或同时具备两者）。

**Canvas。** `tern.canvas` 拒绝 `image` 节点（`canvas kind "image" is not supported`）：图片只在区块和透镜视图中
使用。

**构建：** 在区块处理函数中用 `cx:blob(bytes, mime)` 发送字节（见
[宿主 API](../reference/api-host.md)），把返回的 id 保存在状态中，并渲染
`tern.ui.node("image", { blob = id, alt = … })`。没有专用构建器。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `blob` | string | 无 | 一个 blob id（`cx:blob` 返回的 SHA-256） |
| `builtin` | string | 无 | Tern 自带的一张图片，代替 `blob` 绘制。唯一的取值是 `"omp"`（omp 的动画渐变标记） |
| `alt` | string | 屏幕阅读器为 `"Image"` | 无障碍名称、占位文本和查看器标题 |
| `w`、`h` | number | 解码后的尺寸 | 以 px 计的自然宽度和高度；零或负数会被忽略 |
| `max` | `{ w?, h? }` | 无 | 通用属性；`h` 以 `"Nlines"` 或 `"Nch"` 限制图片高度 |
| `title` | string | 无 | 通用属性：提示文本。没有 `alt` 时，放大查看器也用它作为名称 |
| `href`、`path` | string | 无 | 由放大查看器读取，它可能会提供打开该文件或页面的选项（`href` 优先） |

**子节点：** 任意节点，绘制在图片之上（见上文 **子节点**）。

**事件：** 自身没有。单击可放大的图片会运行 `zoom` 操作（它显示查看器；你的区块收不到任何东西）。你自己的
`actions` 与其他节点一样工作，并对 `click` 优先。

**样式：**

```html
<!-- raster -->
<div class="sf sf-image sf-zoom" data-id="…">
	<img class="sf-img-frame" alt="Build graph">
	<div class="sf-img-over">…children…</div>
</div>
<!-- SVG -->
<div class="sf sf-image sf-zoom" data-id="…">
	<svg class="sf-img-svg" role="img" aria-label="Build graph" viewBox="…">…</svg>
	<div class="sf-img-over">…children…</div>
</div>
<!-- missing or loading -->
<div class="sf sf-image missing" data-id="…">
	<div class="sf-img-card" role="img" aria-busy="true" title="The image is loading" aria-label="Build graph (image loading)">
		<span class="sf-img-ic"><svg class="ico">…</svg></span>
		<span class="sf-img-alt">Build graph</span>
	</div>
	<div class="sf-img-over">…children…</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-image` |
| 可放大 | `.sf-image.sf-zoom` |
| 未绘制（缺失、加载中、无法解码） | `.sf-image.missing` |
| 光栅框架 | `.sf-img-frame`（内部，可能变化） |
| 内联 SVG | `.sf-img-svg`（内部）及其内部你自己的类 |
| 子节点层 | `.sf-img-over`（内部，可能变化） |
| 占位 | `.sf-img-card`、`.sf-img-ic`、`.sf-img-alt`（内部，可能变化）；加载中为 `[aria-busy='true']` |

框架的描边在悬停时变亮为 `--l3`，按下时变暗为 85% 不透明度。占位卡片高 `2 × --sf-lh`，在 `--sf-shade` 上有
虚线 `--l3` 边框。

```lua
local ui = tern.ui

tern.block.define("graph", {
	init = function(cx, args, saved)
		return { chart = cx:blob(tern.fs.read("graph.png"), "image/png") }
	end,
	view = function(state, cx)
		return {
			main = ui.col({
				ui.text(ui.span("Build graph", "strong")),
				ui.node("image", { blob = state.chart, alt = "Build graph", w = 480, h = 240, max = { h = "10lines" } }),
				-- state.coverage: a blob id whose bytes were not sent yet
				ui.node("image", { blob = state.coverage, alt = "Coverage chart" }),
			}),
		}
	end,
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-image.light.png" srcset="/figures/elements-data-image.light.png 2x" alt="一张条形图 PNG，带圆角和浅淡描边，高度上限为十行，其下是一个虚线占位卡片，带图片图标并写着 Coverage chart">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-image.dark.png" srcset="/figures/elements-data-image.dark.png 2x" alt="一张条形图 PNG，带圆角和浅淡描边，高度上限为十行，其下是一个虚线占位卡片，带图片图标并写着 Coverage chart">
<figcaption>一张 480×240 的 PNG 在 <code>max.h = "10lines"</code> 下缩小并保持比例；<code>state.coverage</code> 命名了一个从未到达的 blob，因此其节点显示占位。</figcaption>
</figure>

## `carousel`

一次只显示一张幻灯片，位于可横向滑动的轨道上。适用于一小批同类内容，用户是翻看而不是并排阅读：一次运行产生的截图、
一组渲染图或图表、可供挑选的备选设计。它的子节点就是幻灯片：通常是 [`image`](#image) 节点，但任何节点都可以
（一张 `card`、一条 `md` 笔记、一行 `stats`）。超过十几张幻灯片，或用户需要比较它们时，请改用 [`table`](#table)、
[`list`](lists.md#list) 或卡片网格。

三种外观。`peek`（默认）显示当前幻灯片，下一张在右边缘露出一部分，幻灯片上有一个玻璃质感的 `2 / 5` 计数器，下方
是说明行：幻灯片的 `title`（否则其 `alt`）和两个小的上一张/下一张按钮。它在聊天或日志中读起来很自然，露出的边缘
无需任何装饰就表明“还有更多”。`arrows` 在幻灯片边缘覆盖圆形的玻璃箭头按钮，下方是页码圆点，即熟悉的画廊样式。
`strip` 在幻灯片下方放一条缩略图胶片条：`image` 幻灯片用其自身图片缩放，其他幻灯片用带图标的通用块。当前缩略图带
强调色描边环。

导航是本地且即时的，如同 [`el`](el.md#el) 控件：箭头、说明行按钮、圆点、缩略图、单击露出的幻灯片，或双指横向触控板
滑动都会立刻移动轨道（.32 秒滑行；在 Tern 的减少动效或系统设置下为直接切换），程序会收到带新索引的 `change`。用户
选择的位置会一直保持，直到你程序的 `index` 发生变化，此时以程序为准；把 `change` 镜像进 `index` 的程序保持主导权。
没有 `loop` 时两端会停止：尽头的箭头淡出，说明行按钮变暗。使用 `loop` 时最后一张会移到第一张，第一张回到最后一张。

**构建：** `tern.ui.node("carousel", { variant = "arrows", index = 0 }, { …slides })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `index` | number | `0` | 显示的幻灯片，从 0 起。超过最后一张时显示最后一张。`index` 变化会替换用户移动到的位置 |
| `loop` | boolean | `false` | 越过任一端时环绕。关闭时两端停止，其按钮被禁用 |
| `variant` | `"peek"` \| `"arrows"` \| `"strip"` | `"peek"` | 外观（见下文）。其他值读作 `peek` |
| `h` | number 或 string | `200`（px） | 幻灯片高度：以 px 计的数字，或以界面的行高和字符宽度计的 `"10lines"` / `"40ch"`。每张幻灯片都是这个高度；图片会覆盖它，其他幻灯片位于其中并带边距，超出部分被裁掉 |

通用属性也可用：`title`、`aria`、`tone`、`key`、`actions` 以及 flex 属性。轮播会填满给它的宽度。

每张幻灯片自身的 `title`（对于 `image`，否则其 `alt`）是它的说明（`peek`），并为屏幕阅读器命名其圆点和缩略图
（“Slide 2: screenshot-2.png”）。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `peek` | 当前幻灯片占宽度的 84%，下一张以一半的强度露出（悬停时变亮，单击时进入；在最后一张时改为上一张从左侧露出）；幻灯片右上角一个玻璃质感的药丸，用等宽字体显示 `2 / 5`；其下是说明行：`--t2` 颜色的标题，然后是 22px 的上一张/下一张按钮 | 默认：聊天、日志或报告中的图片，露出的边缘表明还有更多 |
| `arrows` | 幻灯片占满全宽；左右边缘覆盖 30px 的圆形玻璃箭头按钮（没有 `loop` 时尽头的按钮淡出）；不是图片的幻灯片会让内容避开它们；下方居中显示页码圆点，当前一个是更宽的药丸 | 用户逐步浏览的画廊；幻灯片较少 |
| `strip` | 幻灯片占满全宽；下方一排 44px 的缩略图（共享宽度，每个最多 104px），其他变暗，当前一个带 `--accent` 描边环；非图片幻灯片的块显示文档图标 | 图片较多，且看到下一张很重要：渲染轮次、帧、页面 |

**子节点：** 幻灯片，按顺序。任何类型都可以；`image` 幻灯片填满其幻灯片（`object-fit: cover`）并为 `strip` 提供
缩略图。只有当前幻灯片接收指针（包括图片的单击放大）；单击另一张会将其带入。

**事件：** 用户的移动会发送

```lua
{ ev = "change", id = "main.shots", value = 2 } -- the index now shown
```

移动到已显示的幻灯片、程序通过 `index` 所做的移动、或没有 `loop` 时越过一端，都不会发送任何东西。在使用
[`listen:false`](../protocol/surfaces.md#open-and-close) 关闭或打开的界面上的轮播会绘制，但不移动，也不发送任何
东西。

**键盘：** 轮播从不获取焦点。要从键盘步进它，请在程序中处理按键（←/→、Home/End）并设置 `index`；用
[按键说明](../guides/design.md#a-key-legend)展示这些按键。

**手势：** 在幻灯片上双指横向滑动会按手指方向移动一张幻灯片（手指向左：下一张），前提是该方向有幻灯片。轨道在手指
移动时跟随（减少动效模式下不跟随），滑动取消时弹回。

**样式：**

```html
<div class="sf sf-carousel" data-id="main.shots" data-variant="peek" role="region" aria-roledescription="carousel">
	<div class="sf-carousel-stage" style="--sf-carousel-h: 200px">
		<div class="sf-carousel-view">
			<div class="sf-carousel-track" style="--sf-carousel-i: 1" aria-live="polite">
				<div class="sf-carousel-slide" role="group" aria-roledescription="slide" aria-label="1 of 5" aria-hidden="true">…</div>
				<div class="sf-carousel-slide on" role="group" aria-roledescription="slide" aria-label="2 of 5" aria-hidden="false">…</div>
				<div class="sf-carousel-slide peek" …>…</div>
				…
			</div>
		</div>
		<button class="sf-carousel-arrow prev" aria-label="Previous slide">…</button>
		<button class="sf-carousel-arrow next" aria-label="Next slide">…</button>
		<span class="sf-carousel-count" aria-hidden="true">2 / 5</span>
	</div>
	<div class="sf-carousel-foot">
		<span class="sf-carousel-cap">screenshot-2.png</span>
		<span class="sf-carousel-nav">
			<button class="sf-carousel-step prev" aria-label="Previous slide">…</button>
			<button class="sf-carousel-step next" aria-label="Next slide">…</button>
		</span>
	</div>
	<div class="sf-carousel-dots" role="group" aria-label="Slides">
		<button class="sf-carousel-dot" aria-label="Slide 1: screenshot-1.png"></button>
		<button class="sf-carousel-dot on" aria-current="true" …></button>
		…
	</div>
	<div class="sf-carousel-strip" role="group" aria-label="Slides">
		<button class="sf-carousel-thumb sf-thumb-ready" aria-label="Slide 1: screenshot-1.png">
			<span class="sf-carousel-ph" aria-hidden="true">…</span><img class="sf-thumb" aria-hidden="true">
		</button>
		…
	</div>
</div>
```

每种变体都具备所有部件；变体自身的规则决定显示哪些（`data-variant`）。

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-carousel` |
| 变体 | `.sf-carousel[data-variant='arrows']` |
| 幻灯片盒子（裁切轨道） | `.sf-carousel-view` |
| 一张幻灯片 / 当前 / 露出的一张 | `.sf-carousel-slide`、`.sf-carousel-slide.on`、`.sf-carousel-slide.peek` |
| 箭头按钮（`arrows`） | `.sf-carousel-arrow.prev`、`.sf-carousel-arrow.next`（尽头处为 `[disabled]`） |
| 计数器（`peek`） | `.sf-carousel-count` |
| 说明行、说明、步进按钮（`peek`） | `.sf-carousel-foot`、`.sf-carousel-cap`、`.sf-carousel-step` |
| 圆点（`arrows`） | `.sf-carousel-dots`、`.sf-carousel-dot`（`.on`） |
| 胶片条和缩略图（`strip`） | `.sf-carousel-strip`、`.sf-carousel-thumb`（`.on`；图片显示后为 `.sf-thumb-ready`） |
| 幻灯片高度、幻灯片宽度、间距 | `--sf-carousel-h`、`--sf-carousel-w`（`peek` 中为 `84%`，否则为 `100%`）、`--sf-carousel-gap` |

说明使用所在区域的字体绘制（应用中为 sans，默认区域中为等宽）；计数器始终为等宽字体并使用等宽数字。

```lua
local ui = tern.ui

local shots = {}
for i, shot in state.shots do
	shots[i] = ui.node("image", { blob = shot.blob, alt = shot.name, title = shot.name })
end

return ui.col({
	ui.node("carousel", { key = "shots", index = state.shot }, shots),
	ui.node("carousel", { variant = "strip", h = "12lines", loop = true }, shots),
})
```

程序把事件镜像回去：

```lua
-- event(state, ev, cx)
if ev.ev == "change" and ev.id == "main.shots" then
	state.shot = ev.value
end
```

TSX（TypeScript SDK）中写法相同：

```tsx
<col>
   <carousel key="shots" index={shot} onChange={(ev) => setShot(ev.value)}>
      {shots.map((s) => <image blob={s.blob} alt={s.name} title={s.name} />)}
   </carousel>
   <carousel variant="strip" h="12lines" loop>
      {shots.map((s) => <image blob={s.blob} alt={s.name} title={s.name} />)}
   </carousel>
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-carousel.light.png" srcset="/figures/elements-data-carousel.light.png 2x" alt="一个 peek 轮播：一张天蓝色山景图片填满当前幻灯片，右上角有玻璃质感的药丸写着 2 / 5，下一张幻灯片是一张变暗的发布说明卡片，在右边缘露出，幻灯片下方是说明 screenshot-2.png，右侧有小的上一张和下一张按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-carousel.dark.png" srcset="/figures/elements-data-carousel.dark.png 2x" alt="一个 peek 轮播：一张天蓝色山景图片填满当前幻灯片，右上角有玻璃质感的药丸写着 2 / 5，下一张幻灯片是一张变暗的发布说明卡片，在右边缘露出，幻灯片下方是说明 screenshot-2.png，右侧有小的上一张和下一张按钮">
<figcaption>默认的 <code>peek</code> 外观：下一张幻灯片露出，幻灯片上有计数器，幻灯片的 <code>title</code> 作为其说明。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-carousel-arrows.light.png" srcset="/figures/elements-data-carousel-arrows.light.png 2x" alt="两个 arrows 轮播。第一个显示黎明山景图片，只有右边缘覆盖一个下一张箭头，下方五个页码圆点，第一个是更宽的药丸。第二个开启 loop，在上一张和下一张箭头之间显示一张发布说明卡片，第三个圆点为当前">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-carousel-arrows.dark.png" srcset="/figures/elements-data-carousel-arrows.dark.png 2x" alt="两个 arrows 轮播。第一个显示黎明山景图片，只有右边缘覆盖一个下一张箭头，下方五个页码圆点，第一个是更宽的药丸。第二个开启 loop，在上一张和下一张箭头之间显示一张发布说明卡片，第三个圆点为当前">
<figcaption><code>arrows</code> 外观：没有 <code>loop</code> 时在第一张没有回去的路；使用 <code>loop</code> 时两个箭头都在。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-carousel-strip.light.png" srcset="/figures/elements-data-carousel-strip.light.png 2x" alt="两个 strip 轮播。每个都在幻灯片下方显示一排五个缩略图：四张缩放图片和一张发布说明幻灯片的文档块。第一个中第二张图片为当前，其缩略图带蓝色描边环；第二个中发布说明卡片为当前，其文档块带描边环">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-carousel-strip.dark.png" srcset="/figures/elements-data-carousel-strip.dark.png 2x" alt="两个 strip 轮播。每个都在幻灯片下方显示一排五个缩略图：四张缩放图片和一张发布说明幻灯片的文档块。第一个中第二张图片为当前，其缩略图带蓝色描边环；第二个中发布说明卡片为当前，其文档块带描边环">
<figcaption><code>strip</code> 外观：<code>image</code> 幻灯片的缩略图是它自己的图片，其他幻灯片则得到通用块。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-carousel-ends.light.png" srcset="/figures/elements-data-carousel-ends.light.png 2x" alt="两个轮播停在最后一张幻灯片，一张夜晚山景图片。peek 那个把最后一张与右边缘对齐，上一张从左侧露出，显示 5 / 5 并让下一张按钮变暗；arrows 那个开启 loop，两个箭头都保留">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-carousel-ends.dark.png" srcset="/figures/elements-data-carousel-ends.dark.png 2x" alt="两个轮播停在最后一张幻灯片，一张夜晚山景图片。peek 那个把最后一张与右边缘对齐，上一张从左侧露出，显示 5 / 5 并让下一张按钮变暗；arrows 那个开启 loop，两个箭头都保留">
<figcaption>最后一张幻灯片：没有 <code>loop</code> 时向前的路关闭；有它时，下一张箭头会绕回第一张。</figcaption>
</figure>

## `media`

按路径命名的文件，Tern 读取它，并在它打开文件所用的同一媒体查看器中显示。除路径之外不发送任何东西：Tern 自己加载
字节。用它来显示程序写出的截图、工具读取过的文件，或一张已更改图片的前后对比；只存在于程序内存中的图片请改为发送
[`image`](#image)。

**显示内容。** Tern 按内容而非扩展名对文件分类，并用其媒体查看器绘制：光栅图片和 SVG（缩放与平移，一个带图片信息
的 ⓘ）、3D 模型，以及平台阅读器或播放器中的 PDF、视频和音频。查看器上方有一条栏，显示文件名（及其 `rev`），并容纳
查看器的缩放菜单、ⓘ，以及（对于图片）Expand——它会在 Tern 的图片查看器中打开，就像双击图片一样。3D 模型的材质和
纹理文件从模型所在目录加载（使用 `rev` 时从同一版本加载）。其他任何内容都会以卡片代替预览：“No preview”（说明
文件类型）、“Too large”（超过 64 MB；磁盘上的 PDF、视频或音频文件没有限制）、“Not found”（说明路径或版本）、
“LFS object not fetched”、“Not in a git repository”，或“Can't read the file”（附带原因）。

**哪个文件。** `path` 可以是绝对路径，或相对于窗格工作目录（与 `open` 操作的路径解析方式相同）。对于在另一台机器上
运行的程序（远程窗格，或通过 ssh 进入已连接主机的 shell），路径位于那台机器上，Tern 会像处理文件区块一样从那里
读取；那里的 PDF、视频或音频文件会先复制到本机，以供平台阅读器或播放器使用。

**版本。** 使用 `rev` 时，Tern 显示 git 存储的版本，而不是磁盘上的文件：对象 `<rev>:<path relative to its repository root>`，
其中 `rev` 是 commit-ish（`HEAD`、sha、`main~2`），或索引（stage 0）的 `:0`。仓库是包含文件目录的那个，并在其所在
机器上读取，因此 Git LFS 指针从该机器的 LFS 存储解析。没有 `rev` 时，显示工作树中的文件。

**快照。** Tern 在命名图片、SVG 或模型的帧到达时读取它（即使在视野之外或对话记录很靠上的窗格中），并保留字节。当
节点进入视野、滚回到它、或以相同的 `id` 和 `path` 移除后重新添加时，Tern 会直接显示这些字节而不再读取文件，因此
程序在命名截图之后立即删除或覆盖它，截图仍会按原样显示。这持续到界面消失为止。从磁盘显示的文件（PDF、视频、
音频）、`rev` 节点，以及 Tern 重启后恢复的对话记录，在显示时才读取。`screen` 界面的节点不保留任何东西：它们每次
都重新读取文件。

**对比。** 同一界面上具有相同 `link` 的 `media` 节点会一起平移和缩放：放大前后对比中左侧的图片，右侧会缩放到相同
位置。

**尺寸。** 节点填满其容器的宽度。在父容器按内容确定尺寸时（例如聊天对话记录或卡片主体），其高度为 20 行
（`20 × --sf-lh`）。在有可分配空间的 flex 列中（screen 界面的 `main`、用 `min.h` 或你的样式表给了高度的 `col`），
它会增长以填满，并在列较短时收缩到不少于 6 行。`max.h` 如 `image` 一样限制高度（`"10lines"` 或 `"40ch"`），
在设置上限时，6 行的下限让位，因此 `max = { h = "4lines" }` 高度为 4 行。`max.w` 限制宽度。在 `row` 中并排时，
各节点平分其宽度，每个取默认高度（或其 `max.h`）。

**回退。** Tern 在其 `hello` 应答的 `kinds` 中列出 `media`。使用
[Surface Protocol](../protocol/index.md) 的程序在发送前会检查它（SDK 中为 `cx.supports("media")`），否则回退，例如
回退到以文件字节作为 blob 的 `image`，或回退到一行命名该文件的文本。

**Canvas。** `tern.canvas` 拒绝 `media` 节点（`canvas kind "media" is not supported`）。

**构建：** `tern.ui.node("media", { path = "shots/home.png" })`。没有专用构建器。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `path` | string | 必需 | 文件：绝对路径，或相对于窗格工作目录 |
| `rev` | string | 无（磁盘上的文件） | 显示 git 对象 `<rev>:<path>`：一个 commit-ish，或索引的 `:0` |
| `link` | string | 无 | 同一界面上具有相同 `link` 的节点一起平移和缩放 |
| `max` | `{ w?, h? }` | 无 | 通用属性；`h` 以 `"Nlines"` 或 `"Nch"` 限制高度 |

**子节点：** 无（会被忽略）。

**事件：** 此版本中没有。查看器自身的控件（缩放、平移、ⓘ 信息）属于 Tern，不会告知你的程序任何东西。

**样式：**

```html
<div class="sf sf-media" data-id="…">
	<div class="tn-smedia-bar">…the file's name, its rev, the viewer's controls…</div>
	…Tern's media viewer…
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-media` |
| 高度被 `max.h` 限制 | `.sf-media.sf-clip` |

节点有 6px 圆角和一圈浅淡的 `--l1` 描边，并把查看器裁切在其中。其默认高度和下限是 `.sf-media` 上的 `height` 和
`min-height`，因此样式表可以更改它们，例如
`.sf-media[data-role='shot'] { height: calc(12 * var(--sf-lh)) }`。

```lua
local ui = tern.ui

-- the same image before and after a change, side by side, panning together
ui.row({
	ui.node("media", { path = "assets/logo.png", rev = "HEAD", link = "logo" }),
	ui.node("media", { path = "assets/logo.png", link = "logo" }),
})
```

## `attachment`

一个文件：消息携带的文件，或输入框即将发送的文件。给它一个 `name`，其余由 Tern 完成：扩展名（来自 `ext`，否则
`name`，否则 `mime`）决定文件族及其着色（文档和 PDF 用强调色，表格绿色，代码琥珀色，图片和媒体橙色，其余灰色），
以字节计的 `size` 按人们的说法显示（“2.4 MB”），图片的 `blob` 成为其缩略图。上传状态是内置的：`uploading` 或
`processing` 期间名字在进度线上方闪烁（`progress` 为 0–1；没有它时进度线扫动），`error` 用红色描边附件，并显示你的
`error` 文本和一个重试按钮，`removable` 添加一个 ×（忙碌时标题为“Cancel upload”）。对于你想展示而不是命名的文件，
请使用 [`media`](#media) 或 [`image`](#image)。

三种外观，由 `variant` 决定：

- **`chip`**（默认）用于消息和列表中的文件：一个 36px 的类型块（在文件族颜色着色上的扩展名，或图片的缩略图），
  名字位于等宽元信息行（“PDF · 2.4 MB”，或你的 `meta`）之上，末尾是裸露的操作图标。
- **`tile`** 用于图片较多的托盘和画廊：一个 68px 的缩略图（图片，否则文件族图标和扩展名），名字以等宽字体位于其下，
  从中间截断以保留扩展名（`homep…back.pdf`）。角落的 × 在悬停时显示（错误时始终显示）；失败的块在悬停时提供重试。
  块没有空间容纳其他 `actions`。
- **`pill`** 用于输入框的托盘：一个 28px 的胶囊，带文件族图标、等宽名字（从中间截断）和 ×。

单击操作按钮会发送 `action`，带其 `act`；`remove` 还会立刻让附件淡出，因此托盘在你的程序响应之前就给出反馈（如果你
更改其 `state` 而不是移除它，它会再次出现）。单击其他任何位置会像其他可打开节点一样打开 `href`（否则 `path`）：
Tern 打开该 URL 或文件。两者都没有时，主体不可单击。

**构建：** `tern.ui.node("attachment", { name = …, size = …, path = … })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `name` | string | `""` | 文件名。同时也是提示文本和无障碍名称 |
| `variant` | `"chip"` \| `"tile"` \| `"pill"` | `"chip"` | 外观（见下文）。其他值读作 `"chip"` |
| `ext` | string | 来自 `name`，否则 `mime` | 显示并用于确定文件族的扩展名（开头的 `.` 会被丢弃） |
| `mime` | string | `""` | MIME 类型；当扩展名说明不了什么时用来选择文件族（`image/*`、`audio/*`、`video/*`、`text/*`、`application/pdf`） |
| `size` | number | 无 | 以字节计的大小，在默认元信息中以十进制单位显示（“2.4 MB”） |
| `meta` | string | `"EXT · size"` | 静止时块的元信息行，代替默认值 |
| `blob` | string | 无 | 图片 blob id（`b` 动词的 sha256）：图片文件的缩略图（chip 的类型块和 `tile`）。按 [`image`](#image) blob 解码；到达时显示 |
| `href` | string | 无 | 单击附件时打开 |
| `path` | string | 无 | 没有 `href` 时单击打开的文件 |
| `state` | `"idle"` \| `"uploading"` \| `"processing"` \| `"error"` \| `"done"` | `"idle"` | 上传状态；忙碌状态让名字闪烁并绘制进度线，`error` 用红色描边 |
| `progress` | number | 无 | 忙碌时为 0–1（会被限制）；元信息读作“Uploading · 62%”。没有它时进度线扫动 |
| `error` | string | `"Upload failed"` | `error` 状态下的元信息行和提示文本后缀 |
| `removable` | boolean | `false` | 添加一个 ×，发送 `remove`（忙碌时标题为“Cancel upload”） |
| `actions` | `{ { act: string, icon?: string, title?: string } }` | `{}` | × 之前的操作图标，按顺序（`chip` 和 `pill`）：附件上是列表形式，而非通用的 `{ click, menu }` 表。`icon` 是一个[图标名](#icon-names)（默认：`act`），`title` 是提示文本和无障碍名称（默认：`act` 首字母大写）。`error` 会增加 `retry`，除非已列出 |

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `chip` | 类型块、名字、元信息行、操作图标 | 消息、列表和卡片中的文件 |
| `tile` | 68px 缩略图，名字在其下，角落 × | 图片托盘和画廊 |
| `pill` | 28px 胶囊：图标、等宽名字、× | 输入框的附件托盘 |

**子节点：** 无（会被忽略）。

**事件：** 单击操作按钮：`remove`（×）、`retry`，或你的某个 `actions`：

```lua
{ ev = "action", id = "main.report", act = "remove" }
```

在使用 [`listen:false`](../protocol/surfaces.md#open-and-close) 关闭或打开的界面上，附件会绘制，但不发送任何东西，
移除时也不会淡出。

**键盘：** 附件从不获取焦点。在程序中驱动键盘选择（例如输入框中的 Backspace 移除最后一个胶囊：丢弃该节点）。

**样式：**

```html
<div class="sf sf-attachment busy" data-id="…" data-variant="chip" data-state="uploading" data-type="sheet"
	role="group" aria-label="runs-2026-10.csv" aria-busy="true" title="runs-2026-10.csv">
	<div class="att-tile" aria-hidden="true"><span class="att-ext">CSV</span></div>
	<div class="att-body">
		<span class="att-name sf-fx-shimmer">runs-2026-10.csv</span>
		<span class="att-meta">Uploading · 62%</span>
	</div>
	<div class="att-acts">
		<button class="att-act" data-act="remove" title="Cancel upload" aria-label="Cancel upload">…</button>
	</div>
	<div class="att-bar" role="progressbar" aria-valuenow="62"><i></i></div>
</div>
```

`tile` 把 `.att-name` 放在 `.att-tile` 之下，其图标和扩展名放在 `.att-face` 中，其 × 作为 `button.att-act.att-x`
放在块内；`pill` 则是 `.att-ic`、`.att-name` 和 `.att-acts`。

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-attachment` |
| 外观、状态、文件族 | `.sf-attachment[data-variant]`、`[data-state]`、`[data-type]`（`image`、`pdf`、`sheet`、`code`、`archive`、`audio`、`video`、`doc` 或 `file`） |
| 可打开 / 忙碌 / 正在移除 | `.sf-attachment.openable`（有 `href`/`path`）、`.busy`（上传中或处理中）、`.removing`（已单击移除，等待你的程序） |
| 类型块或缩略图盒子 | `.att-tile`（内部；图片显示时为 `.sf-thumb-ready`，图片为 `img.sf-thumb`） |
| 块的面、扩展名、胶囊的图标 | `.att-face`、`.att-ext`、`.att-ic`（内部，可能变化） |
| 名字和元信息 | `.att-body`、`.att-name`、`.att-meta`（内部，可能变化） |
| 操作按钮 | `.att-acts`、`.att-act[data-act]`（内部）；块的角落 × 为 `.att-x`，其重试为 `.att-retry` |
| 进度线 | `.att-bar > i`（内部；没有 `progress` 时为 `.indeterminate`） |

`data-type` 设置 `--tc`，即文件族颜色。`--att-bar` 是进度线的颜色，处理中为 `--live`。

```lua
local ui = tern.ui

ui.node("attachment", { name = "homepage-feedback.pdf", size = 2400000, path = "/tmp/homepage-feedback.pdf",
	actions = { { act = "download", icon = "download", title = "Download" } } })
ui.node("attachment", { name = "runs-2026-10.csv", state = "uploading", progress = 0.62, removable = true })
-- a composer tray
ui.node("row", { gap = "sm", wrap = true }, {
	ui.node("attachment", { variant = "pill", name = "report.pdf", removable = true, key = "report" }),
	ui.node("attachment", { variant = "tile", name = "shot-1.png", blob = state.shot, removable = true }),
})
```

TSX（TypeScript SDK）中写法相同：

```tsx
<attachment name="homepage-feedback.pdf" size={2_400_000} path="/tmp/homepage-feedback.pdf"
   actions={[{ act: 'download', icon: 'download', title: 'Download' }]} />
<attachment name="runs-2026-10.csv" state="uploading" progress={0.62} removable
   onAction={{ remove: () => cancel('runs') }} />
<attachment variant="tile" name="spec.pdf" state="error" error="Too large" removable />
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-attachment.light.png" srcset="/figures/elements-data-attachment.light.png 2x" alt="homepage-feedback.pdf 的块，PDF · 2.4 MB，带下载图标；runs-2026-10.csv 的块，上传至 62%，带进度线；三个方块：一个截图缩略图、runs.csv 和带红色描边环的 spec.pdf；两个胶囊 report.pdf 和 shot.png，带 × 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-attachment.dark.png" srcset="/figures/elements-data-attachment.dark.png 2x" alt="homepage-feedback.pdf 的块，PDF · 2.4 MB，带下载图标；runs-2026-10.csv 的块，上传至 62%，带进度线；三个方块：一个截图缩略图、runs.csv 和带红色描边环的 spec.pdf；两个胶囊 report.pdf 和 shot.png，带 × 按钮">
<figcaption>三种外观：块、方块和输入框胶囊。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-attachment-chip.light.png" srcset="/figures/elements-data-attachment-chip.light.png 2x" alt="六个块：一个带下载图标的 PDF，一个带缩略图的图片块，一个上传至 62% 的 CSV，一个处理中的 JSON 文件，一个带红色描边环的 parquet 导出，显示 Upload failed · network lost 以及重试和 ×，还有一个带自定义元信息行的文件">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-attachment-chip.dark.png" srcset="/figures/elements-data-attachment-chip.dark.png 2x" alt="六个块：一个带下载图标的 PDF，一个带缩略图的图片块，一个上传至 62% 的 CSV，一个处理中的 JSON 文件，一个带红色描边环的 parquet 导出，显示 Upload failed · network lost 以及重试和 ×，还有一个带自定义元信息行的文件">
<figcaption>块在静止、上传中、处理中和失败时的样子；图片会在类型块中显示其缩略图。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-attachment-tile.light.png" srcset="/figures/elements-data-attachment-tile.light.png 2x" alt="七个方块：一个带角落 × 的图片缩略图、runs.csv、一个从中间截断的长 Keynote 名称、上传至 40% 的 upload.zip、一个处理中的图片、带红色描边环的 spec.pdf、已完成的 main.rs">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-attachment-tile.dark.png" srcset="/figures/elements-data-attachment-tile.dark.png 2x" alt="七个方块：一个带角落 × 的图片缩略图、runs.csv、一个从中间截断的长 Keynote 名称、上传至 40% 的 upload.zip、一个处理中的图片、带红色描边环的 spec.pdf、已完成的 main.rs">
<figcaption>方块：图片用缩略图，其余用文件族图标和扩展名；名字从中间截断。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-data-attachment-pill.light.png" srcset="/figures/elements-data-attachment-pill.light.png 2x" alt="托盘中的五个胶囊：report.pdf、shot.png、一个从中间截断的长路径、上传中的 video.mov、红色的 big.zip">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-data-attachment-pill.dark.png" srcset="/figures/elements-data-attachment-pill.dark.png 2x" alt="托盘中的五个胶囊：report.pdf、shot.png、一个从中间截断的长路径、上传中的 video.mov、红色的 big.zip">
<figcaption>输入框托盘中的胶囊。</figcaption>
</figure>

## 相关页面

- [元素](index.md)：通用属性、操作和类型索引
- [动效](motion.md)：进度条单元格背后的 `meter` 类型
- [列表](lists.md)：可选中的行，以及 `avatar` 绘制其标记的 `picker`
- [输入与按钮](input.md)：按钮单元格和选择栏操作背后的 `button`
- [UI 构建器](../reference/ui.md)：构建器的确切输出
- [为视图设置样式](../styles/index.md)、[变量](../styles/variables.md)、[支持的 CSS](../styles/css.md)
