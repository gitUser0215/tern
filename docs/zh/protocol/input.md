# 输入与事件

按键一如既往地到达程序：在 pty 上，作为输入。指针在界面中做了什么，以及窗格中发生了什么变化，都以事件的形式返回。

## 按键

按键作为 pty 输入到达程序：kitty 键盘协议、括号粘贴。获得焦点的 `editor` 或 `input`（`focus` 操作）会显示 Tern 的光标插入符，但文本模型是你的：你用 `text` 或 `splice` 操作和一个新的 `cursor` 来应答按键。IME 组合发生在 Tern 的隐藏文本区域中，作为预编辑绘制在字段的光标插入符处，并作为键入的文本提交到 pty。

例外是下面的原生编辑：作用于 Tern 选择的按键会变成 `edit` 事件，撤销键会变成 `undo` 事件。而在内联界面中，当焦点是 `dock` 中（聊天应用的消息输入框）的 `editor` 且没有 `overlay` 锚定在其光标插入符处时，普通的 PgUp 和 PgDn 会翻动窗格，如同聊天应用的消息字段翻动其历史记录：`main` 随窗格滚动，因此它们在那里永远不会到达你。带有 `typeahead` 的字段会暂缓键入，直到你能读取它（[Typeahead](#typeahead)）。

## 原生编辑

在你的 `hello` 中带有 `edit` 程序功能时，Tern 会在你的 `editor` 和 `input` 字段中保持它自己的选择，如同 GUI 文本字段那样，除非该字段有 `mode`（Vim 模式）或是 `readonly`。用户可以关闭它（设置 › 终端 › 原生输入框编辑）。对于没有 `edit` 的程序，每个按键都归程序所有，因为作用于 Tern 选择的按键会作为它丢弃的事件到达它。

- ⇧ 加方向键（按词为 ⇧⌥ 或 ⇧⌃ ←/→，到行首/行尾为 ⇧⌘ ←/→ 或 ⇧Home/End，到全文为 ⇧⌘ ↑/↓），或拖拽、双击或三击进行选择；⌘A 全选。在 PC 键盘上，Ctrl 代替 ⌘，如同它们的文本字段那样（Ctrl+A、Ctrl+C、Ctrl+X、Ctrl+V、Ctrl+⇧←/→、Ctrl+⇧Home/End）；Alt 和 Windows/Super 组合仍归你和应用所有。
- 在文本改变之前，Tern 绘制它的选择，而不是你的 `cursor` 和 `anchor`。有选择时，键入、粘贴、IME 提交、⌫、⌦（及其按词和按行变体）以及 ⌘X 或 ⌃X 会替换它，⌘C 在本地复制它，普通方向键会折叠它。没有选择时，只有选择按键和下面的绘制行移动归 Tern 所有：⌘C、⌘X、⌃X、删除以及在 PC 键盘上的 Ctrl+V 仍归你所有。空字段没有可选择的内容，因此那里每个按键都归你所有（撤销除外）。
- 在获得焦点的字段中点击会放置光标插入符：一个 `from == to` 的 `edit` 事件，仅在光标插入符移动时发送。在没有焦点的字段中点击会发送 `focus`（[事件](#events)）。
- 只有 Tern 知道文本在何处软换行，因此普通 ↑ 或 ↓ 会将光标插入符移动到上方或下方的绘制行（在连续按下开始的 x 处），而 ⌘← 或 ⌘→（Home、End）会移动到绘制行的开头或结尾。这些每一个都作为单个 `edit` 事件到达你，而不是作为按键。
- 否则每个按键都和以前一样归你所有：在第一条绘制行上的 ↑ 和在最后一条上的 ↓（你的历史记录），当锚定在光标插入符处的 `overlay` 打开时（其列表）的 ↑ 和 ↓。在 PC 键盘上，没有选择时，Ctrl+Home/End（文本的开头或结尾）和 Ctrl+Backspace/Delete 也归你所有。
- 在标有 `typo` 的拼写错误上，上下文菜单以平台拼写检查器的猜测开头；选择会发送一个 `edit`。

**撤销。** 同时带有 `undo` 功能时，原生编辑字段中的 ⌘Z 或 ⌃Z（PC 键盘上为 Ctrl+Z）会作为单个 `undo` 事件到达你，而不是按键，无论有无选择、在空字段中也是如此，因此清空的草稿可以恢复。历史记录归你所有，每个 `edit` 事件一步。在 Vim 模式、关闭原生编辑或没有 `undo` 时，⌃Z 仍归你所有。

**发送。** 带有 `send` 功能时，Tern 可以原子地将提示提交到你的输入框中（给 agent 的初始提示，Carly 请求它）：一个 `send` 事件，而不是先粘贴再回车。字段仅在其报告 `sendable:true`（且不是 `readonly`、`disabled` 或 `hidden`）时接受它，这意味着其所有者、其提交处理器以及它所依赖的内容已就绪。可写文本和焦点是分开的：一个获得焦点、可编辑的字段在程序启动时仍可能是 `sendable:false`。就绪时发送一个设置 `sendable:true` 的帧，即使没有其他变化；Tern 会在此之前保持其提示。

**回复。** 当你的焦点 `editor` 位于 `dock` 中（聊天应用的输入框）时，在窗格中某选择上的上下文菜单会提供“用选择回复”。它会将选中的文本作为 Markdown 引用粘贴（每行前 `> `，空行单独 `>`，然后一个空行），如同任何粘贴到达你的方式：括号粘贴，或作为模式 5522 的粘贴事件。什么也不发送；引用是你的草稿，可供编辑和撤销，窗格接管按键，以便用户在其下键入回复。

## Typeahead

一个尚无法读取输入的程序（仍在启动，其事件循环忙碌）可以在其获得焦点的 `editor` 或 `input` 上设置 `typeahead: true`，如同终端在程序读取之前在行规程中回显键入。设置期间，Tern 会保留键入字段的内容，而不是将它写入 pty，并在你的 `cursor` 处绘制它，如同你的文本持有它：键入的文本和 IME 提交不带换行或其他控制字符，以及 ⌫ 作用于它保留的内容。一旦再次读取按键就清除该 prop：Tern 会将其保留的内容按原样写入 pty，并继续绘制它，直到某个帧改变字段的 `text`。

任何其他按键（Enter、方向键、快捷键、粘贴）都会像往常一样发往 pty，位于保留内容之后：你按它们被键入的顺序读取两者。该按键可能消耗该文本（Enter 发送草稿）并让 `text` 保持原样，因此走在一个按键之前的文本会一直绘制，直到某个帧改变 `text` 或清除该 prop。
Tern 保留文本期间，原生编辑会退让。带有 `mode` 或 `readonly` 的字段不保留任何内容；当节点或界面消失时，字段保留的内容会丢失。没有 typeahead 的 Tern 会忽略该 prop：按键在键入时即到达 pty。

## 指针动作

通用的 `actions` prop 规定指针在节点上做什么。它是一个按手势给出动作的对象，`{"click": act, "dblclick": act, "menu": [act…]}`，每个键都是可选的：

```json
{"id": "row", "k": "text", "p": {"text": "build.log",
  "actions": {"click": "open-log", "dblclick": "copy", "menu": ["rerun", "sort=name"]}}}
```

| 动作 | 运行位置 | 事件 |
| --- | --- | --- |
| `toggle` | Tern 立即折叠或展开节点（可折叠的 `card`、`section`、`tool`、`agent`、`checklist`） | `{"ev":"toggle","id","collapsed","key?"}` |
| `copy` | Tern 复制节点的文本（`md` 为 Markdown 源码，`code`、`ansi` 和 `text` 为原始文本，`block` 为原始输出，有 `href` 时为 `href`），闪烁节点并显示“已复制” | 无 |
| `open` | Tern 打开节点的 `href` 或 `path` | 无 |
| `zoom` | Tern 在其查看器中放大显示 `image`，并逐步浏览其旁边的图像 | 无 |
| `select` | 程序 | `{"ev":"select","id","item","values?"}` |
| `activate` | 程序 | `{"ev":"activate","id","item","values?"}` |
| 任何其他名称 | 程序 | `{"ev":"action","id","act","value?","item?","mods?","checked?","values?"}` |

- `click` 和 `dblclick` 会给节点加上 `.sf-act` 和指向手形光标。打开链接的点击（⌘-点击，或当设置 › 通用 › 链接 设为普通点击打开时，对内联链接的普通点击）会打开它，而不是运行 `click`。
- `menu` 列出上下文菜单项，标签来自动作名称（`open-file` 读作 Open file），并追加 Tern 的 Copy，除非列表命名了 `copy`。一个条目也可以是 `"-"`（分隔符）、`{"header"}`（分区标题）或具有 [`menu`](../elements/lists.md#menu) 行字段的条目对象：`id`（动作）、`label`、`icon`、`keys`、`detail`、`checked`、`radio`、`disabled`、`danger` 和 `items`（子菜单）。选择会像点击一样运行动作，但没有 `mods`；复选或单选行的动作还会携带 `checked`，即其新状态。
- `toggle` 的 `key` 仍是裸的节点 `key` prop（当它有时）；事件不会用父级限定它。Tern 按该 key 在节点的兄弟节点之间记住本地折叠，而不是界面范围内。一次 `del` 后跟一次 `add`（带有新节点 id 和相同 key，在同一父级下）会保留折叠；另一父级下的相同 key 有独立状态。没有 key 时，本地状态使用节点的 id。
- 对于 `list` 的 `item` 上的 `select` 和 `activate`，`id` 是列表，`item` 是条目；在 `table` 行上，`id` 是表格，`item` 是行的 `id`；对于下面其他会挑选某物的类型（导航项、面包屑、预设、帧、建议、问题），`id` 是节点，`item` 是被挑选的内容；在任何其他节点上，两者都是节点的 id。
- `action` 上的 `item` 指明一个按钮单元格或行 `menu` 条目所运行于的表格行、一行所选自的 `menubar` 菜单，或一个 `questions` 步骤留下的问题；其他动作没有。
- 带 `=` 的自定义名称会拆分为 `act` 和 `value`（`"sort=name"`）。`mods` 按 `shift`、`ctrl`、`alt`、`meta` 的顺序列出按住的修饰键（⌘ 是 `meta`），没有时不存在。
- 当节点位于 `el` `form` 中时，`values` 存在（[表单值](#form-values)）。

悬停、滚动、文本选择、工具提示和上下文菜单都是 Tern 自己的。某些类型在没有 `actions` prop 的情况下发送自己的事件：

| 类型 | 事件 |
| --- | --- |
| `list` 条目 | 点击时 `select`，双击时 `activate`，`id` 是列表（[列表](../elements/lists.md#item)）；条目自己的 `click` 或 `dblclick` 动作会替换对应的那个 |
| 带 `selectable` 的 `table` | 行点击时 `select`，双击时 `activate`，`id` 是表格，`item` 是行（[数据](../elements/data.md#table)） |
| 带 `sortable` 的 `table` | 表头点击时 `action` `sort`，`value` 为 `{"col","dir"}`（[数据](../elements/data.md#table)） |
| 带 `multi` 的 `table` | `change`，`value` 为选中的行 id；其 `bar` 按钮的 `action`，`value` 为选中的 id（[数据](../elements/data.md#table)） |
| `table` 按钮单元格、行 `menu` | `action`，携带单元格的 `act` 或菜单条目，`item` 是行 |
| `button` | `action`，`act` 为其 `actions.click`，否则为 `"click"`（[输入与按钮](../elements/input.md#button)） |
| `select` | `change`，`value` 为选中的选项；指针打开或关闭其菜单时 `toggle` 带 `open`（[输入与按钮](../elements/input.md#select)） |
| `switch` | `change`，`value` 为新状态，`true` 或 `false`（[输入与按钮](../elements/input.md#switch)） |
| `slider` | 释放时 `change`，`value` 为数字，或范围时为 `[lo, hi]`（[输入与按钮](../elements/input.md#slider)） |
| `otp` | `action` `focus`，`value` 为光标插入符所到单元格（[输入与按钮](../elements/input.md#otp)） |
| `calendar` | `change`，`value` 为 `"YYYY-MM-DD"` 日期或 `[from, to]` 范围；`select`，`item` 为预设的 id；`action` `month`，`value` 为 `"YYYY-MM"`（[输入与按钮](../elements/input.md#calendar)） |
| `date` | `toggle` 带 `collapsed`（打开时为 `false`），然后是 `change` 和 `action` `month`，如同 `calendar`（[输入与按钮](../elements/input.md#date)） |
| `tabs` | `select`，`item` 为标签的 id（[标签页](../elements/lists.md#tabs)） |
| `menu` | `action`，`act` 为行的 id，复选或单选行还有 `checked`；`toggle` 带 `open`（[菜单](../elements/lists.md#menu)） |
| `menubar` | `action`，`act` 为行的 id，`item` 为菜单的 id，`checked?`；`toggle`，`item` 为菜单的 id 且带 `open`（[菜单](../elements/lists.md#menubar)） |
| `nav` | `select`，`item` 为条目或子条目（[导航](../elements/lists.md#nav)） |
| `breadcrumb` | `select`，`item` 为面包屑（[导航](../elements/lists.md#breadcrumb)） |
| `pager` | `change`，`value` 为页码（从 1 开始）；`action` `more`（[导航](../elements/lists.md#pager)） |
| `tree` | `toggle`，`key` 为条目（[数据](../elements/data.md#tree)） |
| `split` | 释放时 `change`，`value` 为每个窗格的份额，总和为 1（[布局](../elements/layout.md#split)） |
| `carousel` | `change`，`value` 为当前显示的幻灯片索引（[数据](../elements/data.md#carousel)） |
| `attachment` | `action`，`act` 为 `remove`、`retry` 或其 `actions` 之一（[数据](../elements/data.md#attachment)） |
| `picker` | `select`、`activate` 和 `action`（[选择器事件](../elements/lists.md#events)） |
| `prefs` | `select`、`activate`、`action`、`focus`，以及带 `item` 和 `value` 的 `change`（[prefs](../elements/work.md#prefs)） |
| `checklist`（hud） | 当药丸打开或关闭时 `activate`，`item` 为 `"hud"`（[checklist](../elements/work.md#checklist)） |
| 带 `confirm` 的 `tool` | `action` `allow`、`deny` 或 `always`，有作用域时 `value` 为该作用域（[tool](../elements/work.md#tool)） |
| `trace` | `toggle` 带 `open`，`item` 为行的 id（头部为无）（[trace](../elements/work.md#trace)） |
| `message` | `change`，`value` 为反应标签的文本和 `on`；`action` 来自其动作按钮（[message](../elements/work.md#message)） |
| `suggestions` | `activate`，`item` 为条目的 `id`，否则为其文本（[suggestions](../elements/work.md#suggestions)） |
| `questions` | `change`，`item` 为问题且 `value` 为其答案；`action` `next`、`back` 或 `skip` 带 `item`，`submit` 带 `value` 为每个答案；`select` 在 `list` 中带 `item`（[questions](../elements/work.md#questions)） |
| `stacktrace` | `select` 和 `activate`，`item` 为帧的索引（[stacktrace](../elements/work.md#stacktrace)） |
| `el` 复选框、单选按钮 | `change`（[HTML 元素](../elements/el.md#the-change-event)） |
| `editor`、`input` | `focus`、`edit`、`undo`（见上文） |
| `input` 附加项 | `action` `clear`、`inc` 或 `dec`，或附加按钮的 act（[输入与按钮](../elements/input.md#addons)） |

## 事件

每条从终端 → 程序的消息都是一个 `e` 事件，`ESC _ tsp;e;{…} ESC \`（经由 Windows ConPTY 时为 OSC 877，见[传输](transport.md#windows)）。关于某个界面的事件将其 id 作为 `sf` 携带：下面除 `theme`、`motion` 和应答 `adopt` 的 `gone` 之外的每个事件都是如此；当被拒绝的消息命名了某个界面时，`error` 会携带它。

| 事件 | 载荷 | 何时 |
| --- | --- | --- |
| `ack` | `s` | 已应用*并已绘制*的最高帧；每个显示的帧至多一个（[流控制](operations.md#flow-control)）。 |
| `resize` | `cols`、`cell`（`{"w","h"}`）、`visible` | 窗格的实时界面首次绘制，或窗格的列宽或其单元格大小改变。显示在多个窗口中的窗格（另一台计算机、手机、浏览器）只有一个宽度，即用户最后操作的那个窗口的宽度，且只报告它；第一个窗口之后可能只在变化时出现，在此之前以 `hello` 回复的 `cols` 为准。仅用于 `rows` 和 ANSI 宽度决策。 |
| `theme` | `dark` | 外观切换。 |
| `motion` | `reduce` | “减弱动态效果”被切换。 |
| `visible` | `visible` | 窗格被隐藏（另一个标签页）或再次显示：暂停昂贵的工作。 |
| `toggle`、`select`、`activate`、`action` | 见上文（`item` 用于列表条目、标签页、表格行以及上面各类型所挑选的内容；`checked` 来自复选或单选菜单行；来自 `select`、`menu`、`menubar` 或 `trace` 的 `toggle` 携带 `open` 而非 `collapsed`） | 一次用户操作。 |
| `change` | `id`、`value`、`checked`、`name?`、`values?`；来自 `prefs`：`id`、`item`、`value`；来自上面其他类型：`id`、`value`（`questions` 带 `item`，`message` 带 `on`） | 用户翻转了 `el` 复选框或单选按钮（[HTML 元素](../elements/el.md#the-change-event)）、更改了 `prefs` 行的值，或更改了某个控件类型的值（select、switch、slider、calendar 或 date、pager 的页面、split 的尺寸、carousel 的幻灯片、`multi` 表格的选择、反应、答案）。 |
| `focus` | `id` | 一次点击要求接管按键：在不是焦点的 `editor` 或 `input`（非 `readonly`）中，或在 `prefs` 节点中而焦点在其外的字段中。将你的焦点移到那里（并用 `focus` 操作应答），或忽略它：模态 overlay 会保留按键。 |
| `edit` | `id`、`from`、`to`、`text`、`cursor`、`len` | 原生编辑：用 `text` 替换字段 `id` 文本的 UTF-16 `[from, to)`（一个撤销步骤），然后将光标插入符放在 `cursor`。`from == to` 且 `text` 为空仅移动光标插入符。`len` 是 Tern 所见的文本长度：若你的文本此后已改变（飞行中的按键），忽略该事件。仅在具有 `edit` 功能时。 |
| `undo` | `id` | 通过你自己的历史记录撤销对字段 `id` 的最后一次更改；没有时什么也不做。与周围的按键按顺序写入。仅在具有 `undo` 功能时。 |
| `send` | `id`、`text` | 通过输入框 `id` 的正常提交通路提交 `text`，保留多行文本、命令和附件。仅发送给带有 `send` 功能的程序的、报告 `sendable:true` 的活动可编辑字段；其他任何情况都会被丢弃。 |
| `error` | `s`、`op`、`msg`；或 `msg`（已知时带 `s`）；或 `sheet`、`msg`；或 `id`、`msg` | 帧 `s` 中被拒绝的操作（`op` 为其索引）；被拒绝的消息或被丢弃的数据块；来自视图的工作表解析错误（`sheet`，消息用 `; ` 连接）或带有未知标签的 `el`（`id`）。 |
| `gone` | `ids` | Tern 在其保留预算下丢弃了这些节点；丢弃了一个锚定行已离开的界面（滚出回滚缓冲区、回滚缓冲区被清空、离开备用屏幕），`ids` 为其自身 id；或一次 `adopt` 什么也没找到。停止引用它们。 |

## 表单值

节点位于 `el` `form` 内的 `action`、`select`、`activate` 或 `change` 事件携带 `values`：该表单中每个启用的、有名称的控件在该时刻的状态。单选组给出其选中单选按钮的 `value`（没有选中时为 `null`），单个复选框为 `true` 或 `false`，共享同一名称的复选框为选中项值按文档顺序组成的数组。提交表单的点击携带所挑选的内容，因此你永远不必询问：

```json
{"ev":"action","sf":"pick","id":"go","act":"submit","values":{"size":"l","notify":true,"tags":["a","c"]}}
```

算法及一个完整示例见 [HTML 元素](../elements/el.md#form-values)。

## 只发给正在监听的程序

终端写入 pty 的任何内容对 shell 来说都是键入的文本，因此 Tern 只发送程序会读取的内容：

- Tern 发起的事件（`ack`、`resize`、`visible`、`theme`、`motion`、指针和视图事件）仅在窗格的某个界面打开时发出，而命名某个界面的事件仅在该界面打开时发出。
- 以 `listen:false` 打开的界面永远不会听到任何内容：没有关于它的 ack、事件或错误，且在其 `o` 之后，直到你下一个 `q` 或监听的 `o` 之前完全没有应答。
- 对你所发送内容的应答（对 `q` 的回复、`error`、`gone`）会发出，除非已知程序已消失：在 shell 提示符之后、窗格的进程退出或 RIS 之后，直到有东西请求（`q`）或打开界面（`o`）。迟到的 `f`，或提示符已丢弃的界面的 `x`，得不到应答。用 `x` 关闭了自己界面的程序仍会听到其错误，因为它可能仍在读取（[离开](surfaces.md#open-and-close)）。