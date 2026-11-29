# 元素

一个视图是一棵节点树，每个节点都有一个种类：`text`、`card`、`table`、
`el` 等等。Tern 原生地绘制每一种种类。它负责布局该节点、从主题中为其
着色、为其添加动画并维护其视图状态，而你的代码只需说明屏幕上有什么。
本书的这一部分记录了每一种种类：它的 props、它的行为方式、它发出的事件，
以及样式表可以定位的元素和类。

**在构建视图之前，请阅读[设计视图](../guides/design.md)：** 该选哪种种类、
应用的无衬线字体、按钮、可选表格、面板头部、四种状态，以及不该做的事。
遵循它的视图无需 CSS 就能看起来像 Tern 自己的。

```lua
type Node = {
	k: string,               -- the kind
	p: { [string]: any }?,   -- props
	c: { Node }?,            -- children
}
```

`tern.ui` 为常见种类提供了构建器（参见 [UI 构建器](../reference/ui.md)），
而 `tern.ui.node(kind, props, children)` 可以构建任意种类：

```lua
local ui = tern.ui
ui.col({
	ui.card("Deploy", {
		ui.kv({ { "service", "api-gateway" }, { "region", "eu-west-1" } }),
		ui.progress(0.4, "uploading"),
	}),
	ui.row({
		ui.badge("v2.3.1", "accent"),
		ui.node("icon", { name = "success", tone = "success" }),
		ui.node("kbd", { keys = { "cmd", "K" } }),
		ui.node("spinner", { style = "dots", label = { ui.span("Waiting for CI", "muted") } }),
	}),
	ui.rule("log"),
	ui.code('fn main() {\n    println!("deployed");\n}', "rust"),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-index-overview.light.png" srcset="/figures/elements-index-overview.light.png 2x" alt="一个 Deploy 卡片，内含键值列表和进度条；一行中有强调色徽章、绿色对勾图标、⌘ K 键帽和点状加载指示器；一条带标签的分隔线和一段高亮的 Rust 代码片段">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-index-overview.dark.png" srcset="/figures/elements-index-overview.dark.png 2x" alt="一个 Deploy 卡片，内含键值列表和进度条；一行中有强调色徽章、绿色对勾图标、⌘ K 键帽和点状加载指示器；一条带标签的分隔线和一段高亮的 Rust 代码片段">
<figcaption>一次构建器调用产生的十一种种类：col、card、kv、progress、row、badge、icon、kbd、spinner、rule 和 code。</figcaption>
</figure>

你的视图如何到达屏幕、区块节点 id 和 key 如何工作，以及事件如何返回，
见[构建视图](../guides/views.md)和[区块](../guides/blocks.md)。不是插件的
程序通过[界面协议](../protocol/index.md)发送同样的节点。如何为这些页面
描述的内容设定样式，见[样式化视图](../styles/index.md)。

## 全部种类

| 种类 | 页面 | 构建器 | 子节点 | 绘制 |
| --- | --- | --- | --- | --- |
| `col` | [布局](layout.md#col) | `col`、`lines` | 按顺序 | 一个垂直堆叠 |
| `row` | [布局](layout.md#row) | `row` | 按顺序 | 一个横向 flex 行 |
| `card` | [布局](layout.md#card) | `card`、`diagnostic` | 由卡片放置 | 一个面板：带图标、元信息和控件的头部覆盖在主体之上，可选折叠 |
| `section` | [布局](layout.md#section) | `section` | 由 section 放置 | 一个更轻量的展开分组，没有外环 |
| `rule` | [布局](layout.md#rule) | `rule` | 由 rule 放置的 `end` 子节点 | 一条细分隔线、一行注释，或一个固定的转录标记（检查点、加入、压缩） |
| `spacer` | [布局](layout.md#spacer) | `node` | 无 | 垂直空间 |
| `split` | [布局](layout.md#split) | `node` | 各窗格，按顺序 | 并排或堆叠的窗格，用户可通过拖动它们之间的手柄来调整大小 |
| `scroll` | [布局](layout.md#scroll) | `node` | 按顺序 | 一个在其边界内滚动子节点的盒子，可选地保持在其末端（日志、聊天） |
| `empty` | [布局](layout.md#empty) | `node` | 它的操作，按顺序 | 一个空状态：图标、标题、一行弱化文本和填充它的操作 |
| `text` | [文本与代码](text.md#text) | `text`、`overflow` | 无 | 带样式的 span，换行或截断，可选地引用其来源 |
| `md` | [文本与代码](text.md#md) | `md` | 无 | Markdown |
| `code` | [文本与代码](text.md#code) | `code` | 无 | 高亮的代码，可选带行号 |
| `diff` | [文本与代码](text.md#diff) | `diff` | 无 | 一个统一或分割的 diff |
| `ansi` | [文本与代码](text.md#ansi) | `ansi` | 无 | 一个小型终端，接受转义序列 |
| `rows` | [文本与代码](text.md#rows) | `node` | 无 | 预渲染的 ANSI 行（迁移回退） |
| `math` | [文本与代码](text.md#math) | `node` | 无 | TeX 数学公式 |
| `kv` | [数据](data.md#kv) | `kv` | 无 | 一个对齐的键/值列表 |
| `stats` | [数据](data.md#stats) | `stats` | 无 | 一条扁平的数据块条：标签、值、副行 |
| `table` | [数据](data.md#table) | `table` | 无 | 一个带优先级隐藏列、可排序表头、可选中或多选的行（带选择栏），以及文本、徽章、按钮、迷你折线和量表单元格的表格 |
| `tree` | [数据](data.md#tree) | `tree`、`parse.json_tree` | 无 | 一个展开树 |
| `json` | [数据](data.md#json) | `node` | 无 | 一个作为可折叠树的 JSON 值 |
| `badge` | [数据](data.md#badge) | `badge` | 无 | 一个药丸状标签 |
| `kbd` | [数据](data.md#kbd) | `node` | 无 | 键帽 |
| `icon` | [数据](data.md#icon) | `node` | 无 | 一个具名图标 |
| `avatar` | [数据](data.md#avatar) | `node` | 无 | 一个人、机器人或提供方的标记：在种子渐变上的首字母、一个着色圆角方块、一个图标或一张图片，带一个状态点 |
| `avatars` | [数据](data.md#avatars) | `node` | 无 | 一叠相互重叠的头像，带一个 `+N` 溢出标签和一个弱化标签 |
| `image` | [数据](data.md#image) | `node` | 覆盖在图片上 | 来自 blob 的图片（动画会播放） |
| `media` | [数据](data.md#media) | `node` | 无 | 在 Tern 的媒体查看器中按路径（或 git 修订）打开的文件 |
| `carousel` | [数据](data.md#carousel) | `node` | 幻灯片，一次显示一张 | 在轨道上横向滑动的幻灯片：一张预览与计数器、箭头与圆点，或一条胶片带 |
| `attachment` | [数据](data.md#attachment) | `node` | 无 | 一个文件标签、缩略图方块或编辑器药丸，带上传进度、错误和操作 |
| `list` | [列表、菜单与导航](lists.md#list) | `list` | 它的 `item` | 一个可选择的列表 |
| `item` | [列表、菜单与导航](lists.md#item) | `list` | 无 | 一行列表 |
| `tabs` | [列表、菜单与导航](lists.md#tabs) | `node` | 无 | 一条标签条，带下划线或分段式 |
| `picker` | [列表、菜单与导航](lists.md#picker) | `node` | 预览 | 一个可搜索的选择面板 |
| `menu` | [列表、菜单与导航](lists.md#menu) | `node` | 无 | 一个按钮，打开命令下拉菜单：图标、按键、勾选、单选组、子菜单、丰富的两行行 |
| `menubar` | [列表、菜单与导航](lists.md#menubar) | `node` | 无 | 一行菜单标题，每个在其下方打开一个菜单：一条安静的长条或一个悬浮玻璃药丸 |
| `nav` | [列表、菜单与导航](lists.md#nav) | `node` | 无 | 导航药丸或链接；带子项的项会打开一个菜单或一个丰富面板 |
| `breadcrumb` | [列表、菜单与导航](lists.md#breadcrumb) | `node` | 无 | 从根到当前位置的路径：带图标的尖括号面包屑，或一条等宽路径；过长的中段折叠进一个"…"菜单 |
| `pager` | [列表、菜单与导航](lists.md#pager) | `node` | 无 | 分页：带箭头的范围、带编号的页，或一行"显示更多" |
| `spinner` | [进度与动效](motion.md#spinner) | `node` | 无 | 一个活动指示器 |
| `shimmer` | [进度与动效](motion.md#shimmer) | `node` | 无 | 一个闪烁的标签 |
| `skeleton` | [进度与动效](motion.md#skeleton) | `node` | 无 | 内容仍在加载时的占位形状（线条、头像、行、方块或一个区块） |
| `elapsed` | [进度与动效](motion.md#elapsed) | `node` | 无 | 一个实时计时器 |
| `rate` | [进度与动效](motion.md#rate) | `node` | 无 | 在更新之间缓动的数字 |
| `progress` | [进度与动效](motion.md#progress) | `progress` | 无 | 一个进度条 |
| `meter` | [进度与动效](motion.md#meter) | `meter`、`test_summary` | 无 | 一个作为条形、环形或网格的值 |
| `chart` | [进度与动效](motion.md#chart) | `bars`、`spark` | 无 | 条形、迷你折线、热力图、时间上的折线或面积图（单个或多个序列），或一个份额环形图 |
| `effort` | [进度与动效](motion.md#effort) | `node` | 无 | 一个思考投入程度的字形 |
| `editor` | [输入与按钮](input.md#editor) | `node` | 无 | 一个带光标的的多行文本字段 |
| `input` | [输入与按钮](input.md#input) | `node` | 无 | 一个单行文本字段，朴素或带边框，带图标、键帽、清除 ×、附加槽、按钮和步进器 |
| `button` | [输入与按钮](input.md#button) | `button` | 无 | 一个按钮：标签、图标、键帽、变体和尺寸 |
| `buttons` | [输入与按钮](input.md#buttons) | `node` | `button` 节点 | 作为一个控件绘制的按钮：连接、拆分或工具栏槽 |
| `select` | [输入与按钮](input.md#select) | `node` | 无 | 从菜单中选取的值：一个字段、一个安静的触发器，或一个可搜索的组合框 |
| `switch` | [输入与按钮](input.md#switch) | `node` | 无 | 一个开/关设置：一行设置、一个紧凑列表开关，或一个 关 \| 开 分段 |
| `slider` | [输入与按钮](input.md#slider) | `node` | 无 | 沿轨道拖动的单个值或一个范围 |
| `otp` | [输入与按钮](input.md#otp) | `node` | 无 | 一个一次性验证码，每个字符一个单元格：独立单元格、一个连通的字段，或下划线 |
| `calendar` | [输入与按钮](input.md#calendar) | `node` | 无 | 一个月份网格，或紧挨着一周条带的一组预设，用来选取某一天或一个范围 |
| `date` | [输入与按钮](input.md#date) | `node` | 无 | 一个日期字段，在其下方打开一个月份日历 |
| `field` | [输入与按钮](input.md#field) | `node` | 它的控件，按顺序 | 一行带标签的表单：标签、控件、帮助或错误 |
| `status` | [条、提示与浮层](chrome.md#status) | `node` | 它的 `seg` | 一条状态栏条 |
| `seg` | [条、提示与浮层](chrome.md#seg) | `node` | 按顺序，位于其图标和文本之间 | 一个状态栏分段 |
| `toast` | [条、提示与浮层](chrome.md#toast) | `node` | 无 | 一个短暂的提示 |
| `overlay` | [条、提示与浮层](chrome.md#overlay) | `node` | 由浮层放置 | 在 `layer` 中的一个浮动面板、对话框、边缘面板或底部抽屉，带一个头部和一个底栏 |
| `tool` | [Agent、聊天与任务种类](work.md#tool) | `node` | 由 tool 放置 | 一次编码 agent 的工具调用，或一个等待批准的工具调用 |
| `agent` | [Agent、聊天与任务种类](work.md#agent) | `node` | 由 agent 放置 | 一行子 agent |
| `trace` | [Agent、聊天与任务种类](work.md#trace) | `node` | 与某一行关联的节点：在其下方；其余：主体 | 一个 agent 的步骤、一条思维链，或一个带来源的推理区块 |
| `checklist` | [Agent、聊天与任务种类](work.md#checklist) | `node` | 无 | 一个待办列表 |
| `message` | [Agent、聊天与任务种类](work.md#message) | `node` | 其 `avatar` 子节点放在头像槽中，其余作为主体 | 一条聊天消息：作者、时间、头像、主体、反应、悬停操作和一行状态 |
| `suggestions` | [Agent、聊天与任务种类](work.md#suggestions) | `node` | 无 | 建议的提示，以标签、带编号的行或小卡片呈现；点击会随该项发送 `activate` |
| `questions` | [Agent、聊天与任务种类](work.md#questions) | `node` | 其各个问题的 `input`，以 `<id>.other` 为键 | 一份问卷：步骤、内联标签或一个可折叠列表 |
| `stacktrace` | [Agent、聊天与任务种类](work.md#stacktrace) | `node` | 无 | 一个错误及其堆栈帧：点亮应用帧、折叠库帧、在某个帧处显示代码 |
| `block` | [Agent、聊天与任务种类](work.md#block) | Tern 自己的 | 由区块放置 | 一条 shell 命令的输出及其透镜视图 |
| `prefs` | [Agent、聊天与任务种类](work.md#prefs) | `node` | 按角色放置 | 一个设置页或设置面板 |
| `el` | [HTML 元素](el.md) | `el` | 按顺序（`input` 和 `hr` 无子节点） | 一个普通 HTML 元素，或一个复选框或单选按钮 |

"按顺序"意味着 Tern 在该节点内部一个接一个地绘制它的子节点。"由……放置"
意味着由种类决定每个子节点去哪里，比如卡片把它的头部子节点放入表头行。
被标为"无"的种类的子节点会被忽略。

文本种类（`text`、`md`、`code`、`ansi`、`math`、`editor`、`input`、
`shimmer`、`el`）把它们的文本放在 `text` prop 中。在区块视图中，一个靠后缀
增长（追加而来）的 `text` prop 会作为追加操作发送到窗口，因此流式输出长
内容只会花费新增的字节（参见
[宿主 API](../reference/api-host.md#view-model)）。

## 每个节点都接受的 props

除了种类自身的 props 之外，这些在每一种种类上都有效。

| Prop | 类型 | 效果 |
| --- | --- | --- |
| `key` | string | 在区块视图中同胞之间的身份标识。它会在重新排序后保持节点的 id。Tern 按这个 key 在节点的同胞之间记住局部状态，而不是在整个界面范围内：在同一父节点下删除并添加一个 id 不同但 key 相同的节点会保留该状态。同一 key 在另一个父节点下拥有独立的状态。没有 key 时，局部状态使用节点的 id。两个同胞拥有相同的 key 是一个错误（`duplicate child key`） |
| `role` | string | 你自己起的名字，作为 `data-role` 暴露给 CSS。请使用在你的插件 id 之下的名字（`myplugin.row`） |
| `tone` | `neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted`、`user` | 节点 chrome 的语义颜色（卡片的外环、徽章的药丸、加载指示器、进度填充、列表行的图标）。作为 `data-tone` 暴露，它在元素上设置色调颜色 `--tc`；其他值会被忽略 |
| `hidden` | boolean | 保持节点挂载但不布局（类 `sf-hidden`、`display: none`）。比移除再重新添加更廉价 |
| `mark` | `pick`、`drop` | 在节点上绘制的临时选择标记，不重新设定其样式，暴露为 `data-mark`：`pick` 在节点左侧绘制一条强调色条，`drop` 使其变暗。其他字符串只设置该属性 |
| `actions` | `{click?, dblclick?, menu?}` | 指针会做什么：`menu` 列出右键点击时提供的操作，在你未列出 `copy` 时后面跟着 Copy。参见[操作与事件](../guides/views.md#actions-and-events)。带点击或双击操作的节点会获得类 `sf-act` 和手形光标 |
| `title` | string | 一个工具提示 |
| `hovercard` | 节点树 `{k, p?, c?}` | 一个更丰富的工具提示：一张由无 id 的节点树（任意种类，通常是 `col`；其中的 `id`/`key` 会被忽略）绘制的悬浮玻璃卡片。当指针停留在节点上时它打开（约 350 ms；如果刚刚显示过工具提示或卡片则为 200 ms），位于节点下方（没有空间时在上方），并保持在窗格内。当指针位于节点或卡片上时它保持打开，并在离开时关闭（150 ms 宽限之后）、按下、按键或滚动时关闭。打开期间它会替代 `title` 工具提示。只含一个 `md` 的卡片是文本的只读预览：宽 640 px，指针会穿透它，因此它只在节点上方保持打开，而移向另一个下方有卡片的节点会切换到那张卡片。设置一棵新的树来更新它（Tern 会做差异比较，保留未改变的部分）；`null` 会移除它。卡片中的节点无法通过操作来寻址。较旧的 Tern 会忽略它并显示 `title`。同一张卡片可以放在节点的某一部分上：[`code`](text.md#code) 元素的 `folds[].hovercard` 会在那一折叠行上打开 |
| `aria` | string | 一个不显示文本的节点的无障碍名称（`aria-label`）。它会替代某种类赋予自身的名称（`kbd` 的朗读按键） |
| `href` | string | 节点的一个链接：⌘-点击会打开它，而 `copy` 和 `open` 操作会使用它。暴露为 `data-href` |
| `grow`、`shrink` | number | 在 `row` 或 `col` 中的 flex 增长和收缩 |
| `basis` | number 或 `"content"` | Flex 基准：父节点的一个比例（`0.5` 是一半），或 `"content"` 表示节点自身的尺寸且不收缩 |
| `min`、`max` | `{w?, h?}` | 尺寸边界。各自为 `"<n>ch"`（字符单元格）、`"<n>lines"`（文本行）或一个作为父节点比例的数字（`0.5` 是一半）；负值或其他值会被忽略。绝不是像素，因此视图会随字体缩放。`max.h` 还会裁剪节点（类 `sf-clip`、`overflow: hidden`）；当它裁掉内容时它还会获得类 `sf-clipped`，而在 omp 自己的视图之外，它的最后两行会淡出。`seg` 的 `min.w` 不设置任何 CSS 边界：它表示状态栏允许该分段截断到多远（[`seg`](chrome.md#seg)） |

色调在各种类中的表现，正如 badge、spinner、progress 和 card 种类所绘制的那样：

```lua
local rows = {}
for _, tone in ipairs({ "neutral", "accent", "info", "success", "warning", "error", "pending", "muted", "user" }) do
	table.insert(rows, ui.row({
		ui.node("badge", { text = tone, tone = tone, min = { w = "9ch" } }),
		ui.node("spinner", { style = "dots", tone = tone }),
		ui.node("progress", { value = 0.6, tone = tone, grow = 1 }),
	}))
end
local function card(tone, note)
	local c = ui.card(tone, { ui.text({ ui.span(note, "muted") }) })
	c.p.tone, c.p.grow, c.p.basis = tone, 1, 0.3
	return c
end
table.insert(rows, ui.row({ card("success", "passed"), card("error", "2 failed"), card("info", "cached") }))
return ui.col(rows)
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-index-tones.light.png" srcset="/figures/elements-index-tones.light.png 2x" alt="九行，每种色调一行，每行是一个该色调颜色的着色徽章、一个点状加载指示器和一条进度条，然后是 success、error 和 info 卡片，其外环为各自色调的颜色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-index-tones.dark.png" srcset="/figures/elements-index-tones.dark.png 2x" alt="九行，每种色调一行，每行是一个该色调颜色的着色徽章、一个点状加载指示器和一条进度条，然后是 success、error 和 info 卡片，其外环为各自色调的颜色">
<figcaption>一个 <code>neutral</code> 徽章是灰色标签，而一条 <code>neutral</code> 进度条会用强调色填充。</figcaption>
</figure>

你自己的样式表也可以使用色调颜色：任何带 `tone` 的节点（包括 `el`）都设置了 `--tc`，因此 `color: var(--tc)` 会跟随它。

`collapsible` 和 `collapsed` 是 `card` 和 `section`（以及 tool 和 agent 种类）的 props；参见[布局](layout.md#card)。

## 节点会变成什么

区域根节点之下的每个节点都会变成窗口文档中的一个元素：

```html
<div class="sf sf-card" data-id="main.0" data-role="deploy.summary" data-tone="success">
	<!-- the kind's own parts, then its children -->
</div>
```

- 该元素是一个 `div`。行内种类（`badge`、`kbd`、`icon`、
  `spinner`、`shimmer`、`elapsed`、`rate`、`effort`）是 `span`。一个
  `el` 使用它的 `tag`，不过 `form` 或未知标签会变成 `div`，
  而复选框或单选 `input` 会变成 `span`。
- 类 `sf` 和 `sf-<kind>` 始终存在。`data-id` 是节点的
  id。某些种类会向元素添加它们自己的类和属性
  （`kbd` 上的 `kbds` 和 `role="img"`，`progress` 上的 `role="progressbar"`）。
- 通用 props 会添加 `data-role`、`data-tone`、`data-mark`、
  `data-href`、`title` 和 `aria-label`，以及类 `sf-hidden`、
  `sf-act` 和 `sf-clip`。flex 和尺寸 props 会变成元素的内联样式。
- 在内部，每种种类用它自己的类（比如 `.sf-card-head`）构建自己的部件。
  种类页面会列出它们。它们是 Tern 的结构，可能会在版本之间改变。
  尽量按种类、role、tone 和你自己的 `el` 类来设定样式。

区域根节点（`main`、`dock`、`layer`）没有自己的元素。它们的子节点会进入
三个区域元素，每个区域一个：

```html
<div class="sf-region sf-main" data-scope="sf1" data-surface="plugin.deploy.status" data-role="deploy.main">
	<!-- the elements of main's children -->
</div>
```

- 类 `sf-region` 和 `sf-main`、`sf-dock` 或 `sf-layer`，外加 Tern 自己的
  状态类（当窗格不是正在输入的那个时是 `sf-unfocused`；当它同时折叠
  omp 的编辑器时是 `sf-folded`；当 markdown 标题保持正文大小时是
  `sf-h-annotated`）。
- `data-scope` 是视图的作用域令牌（`sf<N>`）。Tern 会把程序的样式表限制在
  携带该令牌的区域中。
- `data-surface` 是界面的角色：对于区块是 `plugin.<plugin>.<block>`。
  当界面没有角色时它不存在。
- `data-role` 是区域根节点的 `role` prop。

每一个钩子、层叠和配方，见[样式化视图](../styles/index.md)。

## 错误

Tern 在节点到达时检查它。未知的种类、对不存在节点的操作，或带未知标签的
`el`，会被拒绝或绘制为一个普通 `div`，并通过 `error` 事件报告。那些事件
不会到达区块的 `event` 处理器，后者只监听用户事件，因此当某个节点不显示
时，用控制套接字的 `tree` 命令列出区块的元素
（`tree "[data-surface='plugin.<plugin>.<block>']"`，参见
[调试](../guides/debugging.md)）。`tern.ui` 构建器会更早地捕获大多数错误，
并带着参数的路径报错。