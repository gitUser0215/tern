# HTML 元素

`el` 从一组固定的标签中绘制普通 HTML 元素，由你自己的 CSS 设置样式。当没有其他类型能描述你想要的内容时就用它：带复选框和单选按钮的表单、定制的部件、你自己设计的网格。对于内置类型已经能绘制的任何东西（列表、表格、键/值对、徽章、按钮），优先使用该类型：它会免费带来 Tern 的外观、键盘和复制行为（见[设计视图](../guides/design.md#what-to-reach-for)）。

| 类型 | 构建器 | 绘制 |
| --- | --- | --- |
| [`el`](#el) | `tern.ui.el(tag, props?, children?)` 或 `tern.ui.node("el", { tag = … })` | 一个允许标签的 HTML 元素、其 `text`，然后是它的子节点；`input` 绘制一个复选框或单选控件 |

## `el`

一个 `el` 就是一个元素：`<tag class="sf sf-el …your classes" data-id="<id>">`。
除标签的用户代理默认值（见[标签](#tags)）、区域的字体，以及标签、控件、按钮和表格的默认外观（见[默认外观](#default-look)）之外，Tern 不向它添加任何东西。其余一切都来自你的样式表。

**构建它：** `tern.ui.el(tag, props, children)`（见 [UI 构建器](../reference/ui.md#el)）。构建器将 `props` 中除 `tag` 之外的每个键复制到节点中，因此 `tern.ui.el("p", { text = "Hi" })` 就是 `{k = "el", p = {tag = "p", text = "Hi"}}`。`tern.ui.node("el", { tag = "p", text = "Hi" })` 构建相同的节点。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `tag` | string | `"div"` | 元素，[允许标签](#tags)之一。`form` 绘制为分组控件的 `div`；带 `type` 为 `checkbox` 或 `radio` 的 `input` 绘制一个[控件](#controls)。任何其他标签（或其他类型的 `input`）绘制为 `div` 并被报告（见[未知标签](#unknown-tags)）。 |
| `class` | string | 无 | 供你的样式表使用的空格分隔类名。`sf` 和任何 `sf-*` 类是 Tern 的，会被丢弃。从 prop 中移除的类会在下一次更新时从元素上移除。 |
| `attrs` | string → string、number 或 boolean 的表 | 无 | 来自[许可名单](#attributes)的额外属性：`data-*`、`aria-*`、`role`、`colspan`、`rowspan`。其他名称和其他值类型被忽略。 |
| `text` | string | `""` | 作为文本节点绘制在子节点**之前**的纯文本。空字符串移除它。 |
| `type` | `"checkbox"` \| `"radio"` | 无 | 仅 `input`：控件的类型。 |
| `name` | string | 无 | 仅 `input`：控件在其表单的 `values` 及其单选组中的名称。空字符串视为无。 |
| `value` | string | `"on"` | 仅 `input`：它在 `change` 和 `values` 中报告的值。 |
| `checked` | boolean | `false` | 仅 `input`：你设置的选中状态（见[本地状态](#local-state-and-checked)）。 |
| `disabled` | boolean | `false` | 仅 `input`：绘制为变暗，永不翻转，不包含在 `values` 中。 |

每个[通用 prop](index.md)也适用。在 `el` 上它们如此起作用：

| 通用 prop | 对元素的影响 |
| --- | --- |
| `role` | 供你的选择器使用的 `data-role="…"`（不是 ARIA 角色；那要用 `attrs.role`） |
| `tone` | 对已知色调（`neutral`、`accent`、`info`、`success`、`warning`、`error`、`pending`、`muted`、`user`）设置 `data-tone="…"`；其他不设置任何东西 |
| `mark` | `data-mark="…"` |
| `href` | `data-href="…"`：⌘-点击打开它，如同 `href` span 那样 |
| `title` | `title="…"`：悬停工具提示 |
| `hovercard` | 悬停时显示该节点树的浮动卡片，代替 `title` 工具提示 |
| `aria` | `aria-label="…"`：元素的无障碍名称 |
| `hidden` | 添加 `.sf-hidden`（`display: none`） |
| `key` | 兄弟节点之间的标识；控件的本地翻转按其父级下的此 key 记住，而不是界面范围内 |
| `actions` | 使元素成为点击目标，在它有 `click` 或 `dblclick` 时带有 `.sf-act` 和指向手形（见[动作](#actions-on-any-el)） |
| `grow`、`shrink`、`basis`、`min`、`max` | 内联的 flex 和尺寸样式，如同任何节点 |

**子节点：** 任何类型，按顺序绘制在 `text` 之后。`input` 和 `hr` 不绘制任何子节点（它们的子节点被忽略）。

**事件：** 来自控件的 `change`（见 [`change` 事件](#the-change-event)）；来自 `actions` 的 `action`、`select` 和 `activate`，在 `form` 内时携带表单的 `values`。未知标签的 `error` 是协议通信：插件区块的 `event` 处理程序永远不会看到它。

### 标签

Tern 为每个标签创建的元素、其用户代理默认值，以及辅助技术读取的角色。默认值来自 Tern 的用户代理表，即 Chrome 的一个子集；文本继承区域的字体（终端等宽字体，字号 `--sf-fs`，行高 `--sf-lh`），因此 `em` 尺寸相对于它。区域按 UI 字号除以 13 缩放，因此 13px 以界面的尺寸绘制，其他所有长度随之缩放；`--sf-fs` 以这些单位读取终端的尺寸（两者一致时为 13px）。Tern 的窗口加载的 Kit 基础表使每个盒子都是 `box-sizing: border-box`，而 Tern 在此基础上给 `button` 和表格标签一个[默认外观](#default-look)。

| 标签 | 绘制为 | Display | UA 外边距、内边距、字体 | 角色 |
| --- | --- | --- | --- | --- |
| `div` | `div` | block | 无 | generic |
| `span` | `span` | inline | 无 | generic |
| `p` | `p` | block | 外边距 `1em 0` | paragraph |
| `section` | `section` | block | 无 | 有名称时为 region（`aria`、`title` 或 `aria-labelledby`），否则为 generic |
| `header` | `header` | block | 无 | banner；在 `article`、`aside`、`main`、`nav` 或 `section` 内为 section header |
| `footer` | `footer` | block | 无 | content info；在那些内部为 section footer |
| `nav` | `nav` | block | 无 | navigation |
| `aside` | `aside` | block | 无 | complementary |
| `main` | `main` | block | 无 | main |
| `article` | `article` | block | 无 | article |
| `figure` | `figure` | block | 外边距 `1em 40px` | figure |
| `blockquote` | `blockquote` | block | 外边距 `1em 40px` | blockquote |
| `ul` | `ul` | block | 外边距 `1em 0`、`padding-left: 40px`、`disc` 圆点（嵌套一次为 `circle`，两次为 `square`）；嵌套列表失去其垂直外边距 | list |
| `ol` | `ol` | block | 外边距 `1em 0`、`padding-left: 40px`、`decimal` 数字 | list |
| `li` | `li` | list-item | 无 | list item |
| `dl` | `dl` | block | 外边距 `1em 0` | description list |
| `dt` | `dt` | block | 无 | term |
| `dd` | `dd` | block | `margin-left: 40px` | definition |
| `h1` | `h1` | block | `2em`、粗体、外边距 `0.67em 0` | heading |
| `h2` | `h2` | block | `1.5em`、粗体、外边距 `0.83em 0` | heading |
| `h3` | `h3` | block | `1.17em`、粗体、外边距 `1em 0` | heading |
| `h4` | `h4` | block | 粗体、外边距 `1.33em 0` | heading |
| `pre` | `pre` | block | `white-space: pre`、外边距 `1em 0`、等宽 | generic |
| `code` | `code` | inline | 等宽 | code |
| `kbd` | `kbd` | inline | 等宽 | generic |
| `strong`、`b` | `strong`、`b` | inline | `font-weight: bolder` | generic |
| `em`、`i` | `em`、`i` | inline | 斜体 | generic |
| `del` | `del` | inline | 删除线 | content deletion |
| `mark` | `mark` | inline | 黄色背景、黑色文本 | mark |
| `hr` | `hr` | block | 外边距 `0.5em auto`、1px 内嵌灰色边框、无子节点 | splitter |
| `table` | `table` | table | `border-collapse: collapse` 和表格数字（Tern）、`box-sizing: border-box` | table |
| `thead` | `thead` | table-header-group | `vertical-align: middle` | row group |
| `tbody` | `tbody` | table-row-group | `vertical-align: middle` | row group |
| `tr` | `tr` | table-row | 无 | row |
| `th` | `th` | table-cell | Tern：`500 11.5px/24px` 无衬线字体、颜色 `--t3`、左对齐、`padding: 0 7px` | column header（`scope` 无法设置，见备注） |
| `td` | `td` | table-cell | Tern：`padding: 3px 7px` | cell |
| `label` | `label` | inline-flex（Tern） | `gap: 6px`、项目居中 | generic；命名其内的控件 |
| `button` | `button` | inline-flex（Tern） | `button` 类型的外观，见备注 | button |
| `form` | `div` | block | 无 | generic |
| `input` | `span` | inline-block（Tern） | 15px 控件，见[默认外观](#default-look) | checkbox 或 radio |

备注：

- **`form`** 绘制为普通 `div`。使其成为表单的是分组：其内的控件（不在嵌套 `form` 内）是它的单选组及其 [`values`](#form-values)。
- **`input`** 永远不是文本字段：`type = "checkbox"` 或 `"radio"` 绘制一个 `span` 控件。任何其他类型绘制一个空 `div` 并报告 `unknown el tag input type <type>`（`type` 缺失时为 `unknown el tag input`）。文本输入请使用 [`input` 类型](input.md)。
- **`button`** 是真正的 `button` 元素（button 角色，由其内容命名），但在你给它 `actions` 之前它什么也不做。它开箱即像 [`button` 类型](input.md#button)，类 `primary`、`quiet`、`danger` 和 `sm` 选择其变体和尺寸（见[默认外观](#default-look)）。在表单之外，使用 `button` 类型本身：它会添加图标、键帽、`busy` 和 `disabled` 原因。
- **表格部件**（`table`、`thead`、`tbody`、`tr`、`th`、`td`）构建真实的表格布局。`colspan` 和 `rowspan` 可以通过 `attrs` 设置。`scope` 不在许可名单上，因此每个 `th` 都读作列标题。它们默认以 Tern 的细线和标题字体绘制。数据表格请使用 [`table` 类型](data.md#table)，它会调整尺寸、选择、滚动和复制。
- **`hr`** 不接受子节点，也不接受 `text`。
- 没有 `a`、`img`、`textarea` 或 `select`。链接：`href` 通用 prop 或 [`text` 节点](text.md)中的 `href` span；图像：[`image` 类型](data.md#image)。
- **在区域的顶层**，`el` 是 flex 项目：`main` 是一个 flex 列，其节点之间相隔 16px，`ui.col` 也是 flex 列。那里的内联标签会拉伸到全宽（顶层的 `mark` 会绘制整行），外边距不折叠，而 `hr` 的 `auto` 侧边距会将其缩小到没有。把你的元素放进一个容器 `el`（`div` 或 `form`）中，如同各配方所做的那样，以获得正常的块级流。

这些只有这些默认值的文本标签，位于一个 `div` 内：

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-el-text-tags.light.png" srcset="/figures/elements-el-text-tags.light.png 2x" alt="从 h1 到 h4 尺寸递减的标题，一个包含 strong、b、em、i、del、mark、code 和 kbd 片段的段落，一个带有 disc、circle 和 square 标记的嵌套项目符号列表，一个编号列表，一个带有缩进定义的描述列表，一个缩进的引用块，一行保留其空格的 pre 文本，以及一条灰色水平线">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-el-text-tags.dark.png" srcset="/figures/elements-el-text-tags.dark.png 2x" alt="从 h1 到 h4 尺寸递减的标题，一个包含 strong、b、em、i、del、mark、code 和 kbd 片段的段落，一个带有 disc、circle 和 square 标记的嵌套项目符号列表，一个编号列表，一个带有缩进定义的描述列表，一个缩进的引用块，一行保留其空格的 pre 文本，以及一条灰色水平线">
<figcaption>终端字体中的用户代理默认值。<code>mark</code> 在两种主题下都保持黑底黄字；<code>code</code>、<code>kbd</code> 和 <code>pre</code> 不会改变任何东西，直到你的样式表设置另一种字体。</figcaption>
</figure>

### 未知标签

列表之外的标签绘制为 `div`（其类、属性、`text` 和子节点照常）；其他类型或没有 `type` 的 `input` 绘制为空 `div`（有类和属性，无 `text`，无子节点）。Tern 发送 `{ev = "error", id, msg = "unknown el tag <tag>"}`（有类型的输入为 `"unknown el tag input type <type>"`，无类型的为 `"unknown el tag input"`），每个节点版本一次：重绘不发送任何东西，对节点的更改会再次发送。插件区块处理程序不接收 `error` 事件；请改为检查标签列表，或用[调试](../guides/debugging.md)中的工具观察界面通信。

### 更改 `tag`

不同的 `tag` 就是不同的元素：Tern 丢弃旧元素并构建一个具有相同 id、`text` 和子节点的新元素。旧元素中的任何东西（悬停、正在运行的 CSS 过渡）都会重新开始。当只有类、属性和 `text` 改变时，它们就地打补丁。

### 属性

`attrs` 在元素上设置属性。名称在以下情况被允许：

| 名称 | 允许条件 |
| --- | --- |
| `data-<x>` | 当 `<x>` 是非空的小写 ASCII 字母、数字、`-` 或 `_` 时 |
| `aria-<x>` | `<x>` 的规则相同 |
| `role` | 除控件外的任何元素（控件的角色是 `checkbox` 或 `radio`） |
| `aria-labelledby` | 除控件外的任何元素（Tern 会设置它，见[无障碍](#accessibility)） |
| `colspan`、`rowspan` | 始终 |

值为字符串、数字（写作 `2`、`1.5`）或布尔值（写作 `true`/`false`）；表、数组和 nil 被忽略。从 `attrs` 中移除的属性会在下一次更新时被移除。

Tern 拥有这些属性，`attrs` 永不设置它们：`data-id`、`data-role`、`data-tone`、`data-mark`、`data-href`、`data-scope`、`aria-label`、`aria-checked`。对有对应通用 prop 的那些，使用 `role`、`tone`、`mark`、`href` 和 `aria`。其他一切（`id`、`style`、`onclick`、`href`、`src`、`type`、`title`、…）被忽略；`title` 有自己的通用 prop。

```lua
ui.el("td", {
	class = "num",
	attrs = { colspan = 2, ["data-col"] = "size", ["aria-sort"] = "descending" },
	text = "4.2 MB",
})
-- <td class="sf sf-el num" data-id="…" colspan="2" data-col="size" aria-sort="descending">4.2 MB</td>
```

### 子节点之前的文本

`text` 是一个文本节点，元素的第一个子节点，后面按顺序是子节点们的元素。它是节点的主文本，因此 `splice` 操作编辑它，`copy` 首先读取它。要为文本的某部分设置样式，将该部分作为子节点：

```lua
ui.el("p", { class = "lead", text = "Deploy to " }, {
	ui.el("strong", { text = "production" }),
	ui.el("span", { text = "?" }),
})
-- <p class="sf sf-el lead">Deploy to <strong class="sf sf-el">production</strong><span class="sf sf-el">?</span></p>
```

`text` 是纯文本：没有 span、色调或链接。要使用带样式的片段，请将 [`text` 节点](text.md)作为子节点。

### 控件

`tag = "input"` 且 `type = "checkbox"` 或 `type = "radio"` 是一个控件。
它绘制为一个空 `span`，带有 `role="checkbox"` 或 `role="radio"`、`aria-checked`、`aria-disabled`，以及在其适用时的属性 `checked` 和 `disabled`。它没有子节点也没有 `text`；将其标签放在它旁边，位于一个 `label` 内。

**仅指针。** 控件没有 `tabindex`，从不获得焦点，因此点击它永远不会从你手中夺走按键：方向键和 Space 仍会到达你区块的 `key` 处理程序。若想要键盘选择，请处理按键并自行设置 `checked`。

**点击。**

- 点击复选框会切换它。
- 点击单选按钮会选中它；其组内其他单选按钮会在下一次同步时取消选中，因为它的 `change` 被发送。已选中的单选按钮再次点击时保持选中（无事件）。
- 点击 `label` 中其他任何地方会翻转绘制在其中的第一个控件。点击标签内的控件只属于该控件，因此一个有两个控件的标签只会翻转被点击的那个（当点击落在标签文本上时，则翻转第一个）。
- 点击禁用的控件什么也不做，即使在一个持有其他控件的标签中也是如此。点击一个其第一个控件被禁用的标签也什么也不做。

翻转立即可见，在你的代码运行之前；`change` 在下一次同步时跟随。

**单选组。** 单选按钮的组是具有相同 `name` 的其他单选按钮：

| 单选按钮所在位置 | 其组 |
| --- | --- |
| 在 `form` 内 | 最近的外层 `form` 中同名单选按钮，不包括其内嵌套的 `form` 中的那些 |
| 在每个 `form` 之外 | 视图文档中每个 `form` 之外的同名单选按钮 |
| 无 `name`（或 `name = ""`） | 无组：点击它仅选中它 |

两个表单可以都有一个 `size` 组；它们永不互相取消选中。

**惰性控件。** 控件仅在其界面打开且其程序正在监听时翻转。已关闭的界面（已结束的区块，其视图仍在屏幕上）和以 `listen:false` 打开的界面保持每个控件如绘制的那样，且不发送任何东西。透镜视图绘制在终端的命令区块内，而后者是一个已关闭的界面，因此透镜视图中的控件也永不翻转：改为给透镜视图 `actions`，它们会到达其 `event` 处理程序。

### 本地状态与 `checked`

点击的翻转是本地状态，由节点的 `key` 在其兄弟节点之间记住（否则由其 id），如同卡片的折叠。删除并添加一个具有新 id 和相同 key 的节点（在同一父级下）会保留翻转；另一父级下的相同 key 有独立状态。
你的 `checked` prop 仍是所有者：

- **`checked` 的更改获胜。** 当节点到达时其 `checked` 与上次绘制不同，Tern 丢弃本地翻转并绘制你的值。以此方式设为 `true` 的单选按钮还会丢弃其组的翻转，因此其他项显示它们自己的 `checked`。
- **其他 prop 保留翻转。** 更改 `class`、`text` 或 `checked` 之外任何内容的更新会让用户的选择留在屏幕上。
- **镜像 `change` 以保持控制。** 将 `ev.checked`（或 `ev.values`）存入你的状态并将其渲染为 `checked`。视图随后与用户所见一致，而你之后的更改会生效。

若你从不镜像，用户的翻转会在重绘中存活，直到你更改 `checked`。若你渲染 `checked = state.x` 且 `state.x` 永不更改，重置为相同值什么也不做：更改它（或节点的 `key`）以强制生效。

### `change` 事件

每次翻转在下一次同步时发送：

```lua
{
	ev = "change",
	id = "<the control's id>",
	name = "size",        -- only when the control has a name
	value = "large",      -- its value ("on" by default)
	checked = true,       -- its new state
	values = { … },       -- only inside a form: the form's values after the flip
}
```

已选中的单选按钮在事件之前取消选中其组，因此 `values` 已显示新的选择。插件区块在 `event(state, ev, cx)` 中接收它。

### 表单值

来自 `el` `form` 内节点的每个 `action`、`select`、`activate` 和 `change` 事件都携带 `values`：表单的控件在那一刻被绘制的样子，包括用户的翻转。算法：

1. 取节点周围最近的 `form`（节点本身是表单时就是它）。在每个表单之外没有 `values`。
2. 按文档顺序遍历表单的子树，跳过嵌套表单及其中的一切。保留每个已启用且有 `name` 的控件。
3. 按 `name` 分组，按每个名称首次出现的顺序。
4. 对每组：
   - 若任何成员是单选按钮：选中单选按钮的 `value`，没有选中时为 `nil`（线上为 `null`）。该组中的复选框被忽略。
   - 否则，一个复选框：`true` 或 `false`。
   - 否则，多个复选框：选中项 `value` 按文档顺序组成的数组（没有选中时为空数组）。

完整示例：

```lua
ui.el("form", {}, {
	ui.el("input", { type = "radio", name = "size", value = "s" }),
	ui.el("input", { type = "radio", name = "size", value = "l" }),
	ui.el("input", { type = "checkbox", name = "notify", checked = true }),
	ui.el("input", { type = "checkbox", name = "tags", value = "a", checked = true }),
	ui.el("input", { type = "checkbox", name = "tags", value = "b" }),
	ui.el("input", { type = "checkbox", name = "tags", value = "c", checked = true }),
	ui.el("input", { type = "checkbox", name = "off", checked = true, disabled = true }),
	ui.el("input", { type = "checkbox", checked = true }),
	ui.el("button", { text = "Go", actions = { click = "submit" } }),
})
```

点击 Go 会发送 `{ev = "action", act = "submit", values = {notify = true, tags = {"a", "c"}}}`（`size` 存在但为 `nil`，因此 Lua 表不会显示它；`off` 被禁用，最后一个盒子没有名称）。在用户点击 `l` 和 `b` 之后，Go 发送 `values = {size = "l", notify = true, tags = {"a", "b", "c"}}`。表单外的按钮不发送 `values`。

### 任何 `el` 上的动作

`actions` 在每个 `el` 上都有效，不只是 `button`：一个 `div` 行、一个 `li`、一个 `td`。`{click = "show"}` 发送 `{ev = "action", id, act = "show"}`，按住修饰键时带 `mods`，在表单内时带 `values`。触发器是 `click` 和 `dblclick`（各一个动作 id）以及 `menu`（右键菜单的动作 id 列表，除非它列出 `copy`，否则会得到一个 Copy 项）；见[视图](../guides/views.md)和[通用 prop](index.md)。Tern 为自己保留 `toggle`、`copy`、`open` 和 `zoom`（没有可折叠、打开或缩放的对象时，`toggle`、`open` 和 `zoom` 会作为 `action` 事件到达），并将 `select` 和 `activate` 作为各自的事件发送；为你的动作选另一个名称。单独的动作用 [`button` 类型](input.md#button)是自然的选择；在表单内，它或 `el` `button` 都会提交表单的 `values`。可点击的 `tr`（其上有 `actions`）默认获得悬停色调和指向手；对于数据，`selectable` 的 [`table`](data.md#table)以原生选择做同样的事。

```lua
ui.el("li", { class = "file", text = path, actions = { click = "show", dblclick = "edit" } })
```

### 无障碍

- 每个标签有其原生角色（见[标签](#tags)）。`attrs.role` 在除控件外的任何元素上用 ARIA 角色名覆盖它。
- `aria`（通用 prop）设置 `aria-label`，即元素的名称。其他 `aria-*` 属性通过 `attrs` 设置（`aria-hidden`、`aria-describedby`、`aria-expanded`、…）。
- `label` 获得一个从界面和其节点 id 派生的 `id`。标签内的控件若无自己的 `aria`，会获得 `aria-labelledby` 指向其最近的外层标签，因此它由标签的文本命名。带有 `aria` 的控件则由该 `aria` 命名。
- 要用标签命名另一个元素，设置 `attrs["aria-labelledby"]`；你无法读取生成的 `id`，因此对于控件之外的任何东西，优先使用 `aria`。
- 控件在翻转时报告 `aria-checked` 和 `aria-disabled`。

### 默认外观

Tern 在你的样式之前绘制的样子。`button` 和表格默认值具有裸标签选择器的特异性（`button:where(.sf-el…)`，表格的则完全没有），且你的样式表在 Tern 的之后加载，因此你的任何规则都会胜出。

- `label`：`inline-flex`，项目居中，`gap: 6px`；除非其第一个控件被禁用，否则显示指向手。
- 复选框：15×15px 正方形，半径 4px，`--card` 颜色（深色主题中为淡淡的白色洗色），带 1px `--l4` 内嵌环，悬停时变为 `--t4`。选中：`--accent-fill` 背景带白色对勾，会缩放进入。
- 单选按钮：相同，圆形，选中时带一个白色圆点。
- 禁用：仅控件上 `opacity: 0.45`；其标签文本保持如绘制的样子。启用的控件显示指向手，禁用的显示箭头。
- 无焦点环：控件从不获得焦点。
- `button`：[`button` 类型](input.md#button)的 `md` 外观（28px，`500 12.5px` 无衬线字体，`--t2` 在 `--chip-bg` 上带 `--l2` 环，8px 圆角）。类 `primary` 绘制渐变变体，`quiet` 绘制裸变体，`danger` 绘制红色调，`sm` 绘制 22px 尺寸。带有 `click` 或 `dblclick` 动作时显示指向手。
- `table`：`border-collapse: collapse` 加表格数字。`th` 为 `500 11.5px/24px` 无衬线字体、颜色 `--t3`，左对齐，`padding: 0 7px`，位于 `--l2` 细线之上；`td` 为 `padding: 3px 7px`，位于 `--l1` 细线之上，最后一行之下没有。带有 `click` 动作的 `tr` 悬停时染上 `--l1` 并显示指向手。

其他标签只有它们的用户代理默认值。

每个控件位于其自己的 `label` 中，在一个按两列网格布局的 `form` 内；一个单元格是：

```lua
ui.el("label", {}, {
	ui.el("input", { type = "checkbox", name = "b", checked = true }),
	ui.el("span", { text = "Checked" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-el-controls.light.png" srcset="/figures/elements-el-controls.light.png 2x" alt="一列复选框和一列单选按钮：未选中、以强调色填充和白色对勾或圆点选中、禁用且变淡、以及选中且禁用、变淡">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-el-controls.dark.png" srcset="/figures/elements-el-controls.dark.png 2x" alt="一列复选框和一列单选按钮：未选中、以强调色填充和白色对勾或圆点选中、禁用且变淡、以及选中且禁用、变淡">
<figcaption>没有你任何样式表的复选框和单选按钮：未选中、选中、禁用、选中且禁用。</figcaption>
</figure>

### 样式设置

```html
<div class="sf-region sf-main" data-scope="…" data-surface="plugin.shop.order">
	<div class="sf sf-el order" data-id="f">            <!-- tag "form" -->
		<p class="sf sf-el" data-id="q">Pick a size</p>
		<label class="sf sf-el opt" data-id="s" id="…-s">
			<span class="sf sf-el" data-id="s.r" role="radio" aria-checked="true"
				checked aria-disabled="false" aria-labelledby="…-s"></span>
			<span class="sf sf-el" data-id="s.t">Small</span>
		</label>
		<button class="sf sf-el sf-act go" data-id="go" data-role="shop.submit">Order</button>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 任何 `el` | `.sf-el` |
| 某个标签 | `p.sf-el`、`label.sf-el`、`button.sf-el`（`form` 是 `div.sf-el`） |
| 你的类 | `.order`、`.opt` |
| 按 id 或角色 | `[data-id='go']`、`[data-role='shop.submit']` |
| 你的属性 | `[data-col='size']`、`[aria-sort]` |
| 某个控件 | `.sf-el[aria-checked]` |
| 复选框 / 单选按钮 | `[role='checkbox']`、`[role='radio']` |
| 选中 | `:checked`（与 `[checked]` 相同）或 `[aria-checked='true']` |
| 禁用 | `:disabled`（与 `[disabled]` 相同） |
| 可点击 | `.sf-act`（`click` 或 `dblclick` 动作） |
| 隐藏 | `.sf-hidden` |
| 色调 | `[data-tone='warning']` |
| 仅你的区块 | 以 `[data-surface='plugin.<plugin>.<block>']` 为前缀 |

这些都是稳定的钩子：`.sf-el`、标签、你的类和属性、`[data-id]`、`[data-role]`、`[data-tone]`、`[data-mark]`、`[data-href]` 以及区域的 `[data-surface]`。标签生成的 `id` 不是：不要基于它做选择。Tern 的样式表没有 `:has()`；用兄弟选择器根据其选中的控件来设置标签样式（`:checked + span`），如同下面的配方所做的那样。见[设置视图样式](../styles/index.md)、[CSS 变量](../styles/variables.md)和[支持的 CSS](../styles/css.md)。

## 配方：带样式的表单

插件 `deploy` 的区块 `ask`，询问部署目标和选项，从清单中设置样式。

`plugin.toml`：

```toml
schema = 1
id = "deploy"
name = "Deploy"
version = "0.1.0"
host = "host.luau"
styles = ["deploy.css"]

[[blocks]]
id = "ask"
title = "Deploy"
```

`host.luau`：

```lua
local ui = tern.ui

local function radio(state, value, label)
	return ui.el("label", { class = "opt" }, {
		ui.el("input", { type = "radio", name = "env", value = value, checked = state.env == value }),
		ui.el("span", { text = label }),
	})
end

local function check(state, name, label, disabled)
	return ui.el("label", { class = "opt" }, {
		ui.el("input", { type = "checkbox", name = name, checked = state[name], disabled = disabled }),
		ui.el("span", { text = label }),
	})
end

tern.block.define("ask", {
	font = "sans",
	init = function(_cx, _args, saved)
		return saved or { env = "staging", migrate = true, notify = false }
	end,
	view = function(state, _cx)
		return { main = ui.col({
			ui.el("form", { class = "deploy" }, {
				ui.el("h3", { text = "Deploy" }),
				ui.el("p", { class = "hint", text = "Pick where the build goes." }),
				ui.el("div", { class = "group", aria = "Environment", attrs = { role = "radiogroup" } }, {
					radio(state, "staging", "Staging"),
					radio(state, "production", "Production"),
				}),
				check(state, "migrate", "Run migrations"),
				check(state, "notify", "Notify the channel", state.env ~= "production"),
				ui.el("div", { class = "actions" }, {
					ui.el("button", { class = "primary", text = "Deploy", actions = { click = "deploy" } }),
					ui.el("button", { class = "quiet", text = "Cancel", actions = { click = "cancel" } }),
				}),
			}),
		}) }
	end,
	event = function(state, ev, cx)
		if ev.ev == "change" then
			-- mirror the flip so `checked` stays yours
			if ev.name == "env" then
				state.env = ev.value
			else
				state[ev.name] = ev.checked
			end
		elseif ev.ev == "action" and ev.act == "deploy" then
			local v = ev.values
			cx:toast("info", "Deploying to " .. v.env, v.migrate and "with migrations" or nil)
			cx:exit(0)
		elseif ev.ev == "action" and ev.act == "cancel" then
			cx:exit(1)
		end
	end,
})
```

禁用的复选框不包含在 `values` 中，因此当选择 staging 时 `v.notify` 为 `nil`。

`deploy.css`：

```css
[data-surface='plugin.deploy.ask'] .deploy {
	display: flex;
	flex-direction: column;
	gap: 8px;
	max-width: calc(48 * var(--sf-cw, 8px));
	padding: 10px 12px;
	border-radius: 8px;
	background: var(--card);
	box-shadow: inset 0 0 0 1px var(--l2);
}

[data-surface='plugin.deploy.ask'] .deploy h3 {
	margin: 0;
	font-size: 13px;
}

[data-surface='plugin.deploy.ask'] .hint {
	margin: 0;
	color: var(--t3);
}

[data-surface='plugin.deploy.ask'] .group {
	display: flex;
	gap: 14px;
}

[data-surface='plugin.deploy.ask'] .opt :checked + span {
	color: var(--accent);
}

[data-surface='plugin.deploy.ask'] .opt [role='checkbox']:disabled + span {
	color: var(--t4);
}

[data-surface='plugin.deploy.ask'] .actions {
	display: flex;
	gap: 8px;
	margin-top: 4px;
}
```

`[data-surface='plugin.<plugin>.<block>']` 前缀将这些规则限制在此区块的各区域上；没有它，它们会到达每个具有相同类的界面。组的名称放在 `aria` 通用 prop 中：`aria-label` 是 Tern 的，因此 `attrs` 无法设置它。按钮不需要规则：`primary` 和 `quiet` 选择它们的[默认外观](#default-look)，区块上的 `font = "sans"` 以 UI 字体绘制表单。

首次打开时（选中的 staging、迁移开启、通知禁用）：

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-el-form.light.png" srcset="/figures/elements-el-form.light.png 2x" alt="一张标题为 Deploy 的卡片，带有提示 Pick where the build goes、单选按钮 Staging（选中，强调色文本）和 Production、一个选中且为强调色文本的 Run migrations 复选框、一个变暗的禁用 Notify the channel 复选框，以及一个渐变 Deploy 按钮旁边一个安静的 Cancel 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-el-form.dark.png" srcset="/figures/elements-el-form.dark.png 2x" alt="一张标题为 Deploy 的卡片，带有提示 Pick where the build goes、单选按钮 Staging（选中，强调色文本）和 Production、一个选中且为强调色文本的 Run migrations 复选框、一个变暗的禁用 Notify the channel 复选框，以及一个渐变 Deploy 按钮旁边一个安静的 Cancel 按钮">
</figure>

## 配方：分段控件

盒子被隐藏的单选按钮，每个标签绘制为一个分段。点击分段上任何地方都会翻转其单选按钮，因为标签点击会翻转其内的第一个控件，无论是否隐藏。对于属于表单 `values` 的选择使用它；要切换或过滤视图，`variant = "segmented"` 的 [`tabs`](lists.md#tabs) 无需 CSS 即可绘制相同的控件。

```lua
local ui = tern.ui

local function segmented(name, current, options)
	local segs = {}
	for _, o in ipairs(options) do
		segs[#segs + 1] = ui.el("label", { class = "seg" }, {
			ui.el("input", { type = "radio", name = name, value = o.value, checked = current == o.value }),
			ui.el("span", { text = o.label }),
		})
	end
	return ui.el("div", { class = "segs", aria = name, attrs = { role = "radiogroup" } }, segs)
end

-- in view:
segmented("view", state.view, {
	{ value = "list", label = "List" },
	{ value = "grid", label = "Grid" },
	{ value = "tree", label = "Tree" },
})

-- in event:
if ev.ev == "change" and ev.name == "view" then
	state.view = ev.value
end
```

在表单之外，名为 `view` 的单选按钮在整个视图中形成一个组；若存在另一个 `view` 组，将控件包裹在其自己的 `ui.el("form", …)` 中。

```css
[data-surface='plugin.files.browse'] .segs {
	display: inline-flex;
	align-self: flex-start;
	padding: 2px;
	gap: 2px;
	border-radius: 7px;
	background: var(--l2);
}

[data-surface='plugin.files.browse'] .seg {
	gap: 0;
}

[data-surface='plugin.files.browse'] .seg [role='radio'] {
	display: none;
}

[data-surface='plugin.files.browse'] .seg span {
	padding: 2px 10px;
	border-radius: 5px;
	color: var(--t3);
}

[data-surface='plugin.files.browse'] .seg span:hover {
	color: var(--t1);
}

[data-surface='plugin.files.browse'] .seg :checked + span {
	background: var(--card);
	color: var(--t1);
	box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}
```

当控件位于 flex 列（`main`、一个 `ui.col`）中时，`align-self: flex-start` 保持它自己的宽度，否则会被拉伸。

当 `state.view = "grid"` 时：

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-el-segmented.light.png" srcset="/figures/elements-el-segmented.light.png 2x" alt="一个位于灰色轨道上的分段控件，包含 List、Grid 和 Tree；Grid 是一个凸起的白色分段">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-el-segmented.dark.png" srcset="/figures/elements-el-segmented.dark.png 2x" alt="一个位于灰色轨道上的分段控件，包含 List、Grid 和 Tree；Grid 是一个凸起的白色分段">
</figure>

## 配方：键/值网格

一个按两列网格布局的定义列表，其中一个值带有色调。

```lua
local function grid(rows)
	local kids = {}
	for _, r in ipairs(rows) do
		kids[#kids + 1] = ui.el("dt", { text = r[1] })
		kids[#kids + 1] = ui.el("dd", { text = r[2], tone = r.tone, title = r.title })
	end
	return ui.el("dl", { class = "facts" }, kids)
end

grid({
	{ "Branch", "main" },
	{ "Commit", "4f2a9c1", title = "4f2a9c1e0b…" },
	{ "Status", "failing", tone = "error" },
})
```

```css
[data-surface='plugin.ci.run'] dl.facts {
	display: grid;
	grid-template-columns: max-content 1fr;
	gap: 2px 16px;
	margin: 0;
}

[data-surface='plugin.ci.run'] .facts dt {
	color: var(--t3);
}

[data-surface='plugin.ci.run'] .facts dd {
	margin: 0;
}

[data-surface='plugin.ci.run'] .facts dd[data-tone='error'] {
	color: var(--bad);
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-el-grid.light.png" srcset="/figures/elements-el-grid.light.png 2x" alt="两列：暗淡的键 Branch、Commit 和 Status；值 main、4f2a9c1 和红色的 failing">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-el-grid.dark.png" srcset="/figures/elements-el-grid.dark.png 2x" alt="两列：暗淡的键 Branch、Commit 和 Status；值 main、4f2a9c1 和红色的 failing">
</figure>

对于具有 Tern 外观和复制功能的普通键/值列表，[`kv` 类型](data.md#kv)更简短。