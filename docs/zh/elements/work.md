# 智能体、聊天与任务类节点

这些类型把智能体的工作、它的对话和设置绘制为实时数据。它们是为两个程序设计的：omp（编码智能体）用 `tool`、`agent`、`checklist` 和 `prefs` 绘制它的工具调用、子智能体、待办列表和 `/settings` 页面，而 Tern 本身在一个 `block` 中绘制 shell 命令的透镜输出。聊天类类型绘制围绕这些工作的对话：消息（`message`）、答案背后的步骤与推理（`trace`）、带堆栈的错误（`stacktrace`）、接下来该问什么（`suggestions`），以及智能体反过来问什么（`questions`）。每一种类型也能在插件视图中渲染，本页说明在那里哪些部分可用。当你的插件展示同样的形态时就可以使用它们：一个带状态和输出正文的运行中步骤（`tool`）、一个带实时统计的工作者（`agent`）、一个分阶段的待办列表（`checklist`）、一个聊天，或一个设置页（`prefs`）。`block` 不用你自己构建：Tern 会把你的透镜视图包在其中一个。

| 类型 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`tool`](#tool) | `tern.ui.node("tool", …)` | 一个步骤：一个数据头部（图标、动词、目标、元信息、状态、计时器）位于一个有边框、可折叠的正文之上，或一个等待批准的步骤 |
| [`agent`](#agent) | `tern.ui.node("agent", …)` | 一行工作者，带实时状态和统计，以及可展开的内容 |
| [`trace`](#trace) | `tern.ui.node("trace", …)` | 智能体的步骤、一条思维链、一个带来源的推理区块 |
| [`stacktrace`](#stacktrace) | `tern.ui.node("stacktrace", …)` | 一个错误及其堆栈帧：点亮的应用帧、折叠的库帧、某一帧处的代码 |
| [`checklist`](#checklist) | `tern.ui.node("checklist", …)` | 一个分阶段的待办列表、一个带弹出层的停靠胶囊，或一条"仍待处理"提醒 |
| [`message`](#message) | `tern.ui.node("message", …)` | 一条聊天消息：作者、时间、头像、正文、表情回应、悬停操作和一行状态 |
| [`suggestions`](#suggestions) | `tern.ui.node("suggestions", …)` | 接下来可以问的提示，以胶囊、编号行或小卡片呈现 |
| [`questions`](#questions) | `tern.ui.node("questions", …)` | 一份问卷：分步、内联胶囊或可折叠列表 |
| [`block`](#block) | 由 Tern 围绕透镜视图创建 | 一条命令的输出：透镜视图或原始输出、一个 Native/Raw 切换、复制 |
| [`prefs`](#prefs) | `tern.ui.node("prefs", …)` | 一个完整设置页或一个设置面板，由你的数据和你的按键驱动 |

这些类型都没有 `tern.ui` 构建器；请使用 `tern.ui.node(kind, props, children)`（见 [UI 构建器](../reference/ui.md)）。每个节点是一个 `<div class="sf sf-<kind>" data-id="<id>">`，并接受 [元素](index.md) 中描述的通用属性（`role`、`tone`、`hidden`、`actions` 等），只有两个例外：`tool` 和 `trace` 把 `title` 用作头部文本，而不是工具提示，而 `message` 把 `actions` 作为自己的按钮列表。

它们的样式表已内置，并在每个界面上加载：`omp-tools.css`（`tool`、`agent`、`checklist`）、`surface-trace.css`、`surface-stacktrace.css`、`surface-message.css`、`surface-suggestions.css` 和 `surface-questions.css`（每种类型一个）、`surface-lens.css`（`block`）、套件的 `prefs.css` 加 `omp-prefs.css`（`prefs`）。稳定的钩子是 `.sf-<kind>`、`[data-id]`、`[data-role]`、`[data-tone]`、`[data-state]`、`[data-variant]` 和区域 `[data-surface]`。下面列出的其他类是 Tern 的内部结构：它们被记录下来以便你定位，但它们是**内部的，可能随版本变化**。

## `tool`

工作的一个步骤：一个由 Tern 从数据绘制的头部，以及一个由你的子节点构成的正文。omp 每次工具调用发送一个（`bash`、`read`、`edit`、……）；在插件中它适合一个部署步骤、一次查询、一个构建阶段，任何带动词、目标、状态和输出的东西。

头部从左到右读取：左边缘的状态条、一个图标、`title` 动词、`target`、`meta` 事实、徽章、一个弹性间隙、`note`、一个 `exit N` 胶囊、一个计时器、一个状态字形、一个尖角和悬停操作按钮。正文按顺序容纳子节点。只要一个可见子节点的类型与它前面的可见子节点不同（先是代码，然后输出，然后表格），该子节点就会得到 `.sf-tool-hr`，样式表会在它上方画一条细线。两个 `code` 子节点之间的一个 `text` 是同一文件两段内容之间的间隙（omp 在行号跳跃处画的 `…`）：它得到 `.sf-tool-gap`，它上方的那段得到 `.sf-tool-cont`，且不画细线，这样样式表可以把各段及其间隙画成一个区块。正文里的任何东西都不画第二层边框：嵌套的 `card` 和 `tool` 子节点会失去它们的圆环和着色，作为无边框的区块绘制（嵌套卡片还会隐藏它的头部胶囊），而 `code` 和 `diff` 子节点会失去背景和边框（代码块还会隐藏它的头部），因此一个步骤永远不会出现框中框。

**边框。** `frame: "card"`（默认）在 `running`/`pending` 时绘制一个圆环和淡色着色，在 `error` 时绘制红色着色。`frame: "inline"` 去掉圆环、着色和状态条：一行头部加上正文，缩进在一条细线之后。

**状态。** `status` 是 `pending`、`running`、`done`、`error`、`cancelled`、`ask` 之一；其他任何值都按 `pending` 读取。`running` 显示一个旋转圆环作为字形和一条稳定的左条；`error` 显示一个 x 圆圈和一条红条；`cancelled` 显示一个斜线圆圈；`done` 和 `pending` 没有字形。`ask` 等待人的批准（见下面的批准一节）：没有字形，图标使用警告色。

**计时器。** 在 `running` 或 `pending` 时，`age`（发送时已经过去的毫秒数）会启动一个实时计时器：它从 `age` 加上自 `age` 上次到达以来的时间开始累加，所以一次不改动 `age` 的补丁不会重置它。否则计时器显示 `took`，否则显示 `age`，并冻结。冻结的时间少于一秒会得到 `.fast`（在悬停头部之前隐藏）。没有 `age`/`took`：没有计时器。

```lua
local ui = tern.ui

ui.node("col", { gap = "sm" }, {
	ui.node("tool", { name = "bash", title = "Deploy", status = "pending",
		target = "kubectl apply -f k8s/web.yaml", targetKind = "command",
		badges = { { text = "prod", tone = "info" } } }),
	ui.node("tool", { name = "bash", title = "Build", status = "running", age = 4200,
		target = "cargo build --release 2>&1 | tee build.log", targetKind = "command" }, {
		ui.node("ansi", { text = "Compiling stencil-css v0.1.0\n…" }),
	}),
	ui.node("tool", { name = "edit", title = "Edit", status = "done", took = 640,
		target = "src/deploy/plan.rs:13-36", targetKind = "path", meta = { "+8 −1" } }),
	ui.node("tool", { name = "bash", title = "Test", status = "error", took = 3100,
		exit = 101, note = "2 failed",
		target = "cargo test -p deploy", targetKind = "command" }, {
		ui.node("ansi", { text = "test plan::rollback ... \27[31mFAILED\27[0m\n…" }),
	}),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-tool.light.png" srcset="/figures/elements-work-tool.light.png 2x" alt="四个工具步骤：一个待处理的 Deploy，带 prod 徽章；一个运行中的 Build，带旋转指示器、实时计时器及其输出；一个已完成的 Edit，针对一个路径，带 +8 −1 的 diff 统计；以及一个失败的 Test，带红色着色和色条、一条 2 failed 备注、一个 exit 101 胶囊和一个 x 圆圈">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-tool.dark.png" srcset="/figures/elements-work-tool.dark.png 2x" alt="四个工具步骤：一个待处理的 Deploy，带 prod 徽章；一个运行中的 Build，带旋转指示器、实时计时器及其输出；一个已完成的 Edit，针对一个路径，带 +8 −1 的 diff 统计；以及一个失败的 Test，带红色着色和色条、一条 2 failed 备注、一个 exit 101 胶囊和一个 x 圆圈">
<figcaption>待处理、运行中、已完成和错误。Edit 的 640 毫秒不足一秒，所以它的计时器要等悬停才显示。</figcaption>
</figure>

**目标。** `targetKind` 决定字符串 `target` 的绘制方式：

| `targetKind` | 绘制为 |
| --- | --- |
| `command` | 一行 shell 被拆成若干段：`.cmd`（程序词）、`.flag`（`-x`）、`.str`（引号字符串）、`.var`（`$X`）、`.op`（`|`、`&&`、`;`、`>`、……），其余为纯文本。折叠时显示省略号，展开时换行。 |
| `path` | `.dir`（目录，暗淡）、`.name`（文件，强）、`.ln`（一个 `:12` / `:13-36` 后缀，安静） |
| `pattern`、`query` | 两个 `.q` 弯引号之间的文本 |
| `text`（默认） | 按给定的文本或 span |

Span（一个表，而不是字符串）总是作为 span 绘制。节点上有 `href` 时，目标的工具提示会写明链接，⌘ 点击工具上的任何位置都会打开它。

**元信息。** 每个 `meta` 条目是一个 `.sf-tool-meta` span。在纯字符串中，词 `+N` 被包在 `.add`（添加色）中，`-N` / `−N` 被包在 `.del`（删除色）中，所以 `"+8 −1"` 读起来像一个 diff 统计。

**折叠。** `collapsible: true` 让头部变成一个按钮（Enter 或 Space 切换；普通点击切换，⌘ 点击不切换）。状态是局部的，并在节点的兄弟节点之间按 `key` 记住（否则按 id），像卡片一样，而不是整个界面范围。删除并以新 id 和相同 key 在相同父节点下添加一个节点会保留折叠状态；相同 key 在另一个父节点下有独立状态。`collapsed` 设置初始状态；之后更改该属性会把记住的状态重置为它。折叠时：

- 使用 `preview: { lines = N }` 时，正文被钳制在它的前 N 行，置于底部渐隐之下，下方有一个"`K more lines · Show all ⌃O`"按钮；
- 使用 `preview: { tail = N }` 时，正文被钳制在它的最后 N 行，置于顶部渐隐之下，并带"`K earlier lines · Show all ⌃O`"（两者同时给出时尾预览优先）；
- 使用 `preview = "children"` 时，正文保持完整：不钳制，也没有全部显示按钮（类 `clamp-children`）。子节点自己的预览（`ansi`、`code`）反而会钳制，于是正文的每个区块各自显示它的少数几行；
- 没有预览时正文隐藏。

行数按绘制出来的行计算（一个换行的行算作多行），从正文的高度测量。钳制只在正文高于预览时生效。全部显示按钮在 `lines` 时位于被钳制正文的下方，在 `tail` 时位于头部和正文之间；它会把工具展开。`⌃O` 键帽只是一个标签：按键到达你的区块的 `key` 处理器，而不是工具。

可折叠工具是它内部预览的展开开关，像卡片一样：当它打开时，正文中 `ansi` 或 `code` 的 `preview` 让位，它们整体显示；当它折叠时（通过头部、程序的 `collapsed` 或全部显示按钮），它们又会被钳制。当它折叠时，它们的"N 行更多" / "N 行更早内容"按钮会打开整个工具（`toggle` 事件，如同点击头部），而不是只展开它们自己的区块。

**复制命令。** 有 `command` 属性时，或者当 `command` 缺失、而 `target` 是 `targetKind = "command"` 的字符串时，头部会提供一个 Copy command 按钮（悬停时出现，像操作按钮一样），它会整行复制那条原始命令行，不管头部怎样显示它。`command` 让一个工具在 `target` 显示别的东西（意图）时仍能复制它的命令。

```lua
ui.node("tool", {
	name = "bash", title = "Deploy", status = "done", took = 12400,
	target = "kubectl rollout status deploy/web", targetKind = "command",
	collapsible = true, collapsed = true, preview = { tail = 3 },
	tools = { { id = "copy", label = "Copy" }, { id = "rerun", label = "Rerun" } },
}, {
	ui.node("ansi", { text = rollout_log }), -- six lines
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-tool-preview.light.png" srcset="/figures/elements-work-tool-preview.light.png 2x" alt="一个折叠的工具，带尾预览：头部、一个'3 行更早内容 · 全部显示 ⌃O'按钮，然后是顶部渐隐下的最后三行输出">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-tool-preview.dark.png" srcset="/figures/elements-work-tool-preview.dark.png 2x" alt="一个折叠的工具，带尾预览：头部、一个'3 行更早内容 · 全部显示 ⌃O'按钮，然后是顶部渐隐下的最后三行输出">
<figcaption>使用 <code>preview = { tail = 3 }</code> 折叠。尖角以及 Copy 和 Rerun 按钮在悬停时显示。</figcaption>
</figure>

**折叠运行。** 打开 Tern 的 *Fold tool calls* 设置（默认关闭）时，`main` 的子节点中两个或更多连续的工作区块（`tool` 节点，以及 omp 的工具卡片和仅含思考的消息）会归入一个 `div.sf-work-head` 展开器，文字为"Worked for 12.3s · Deploy ×2 · Test"：先是累加的 `took`，然后每个 `title`（否则 `name`）及其计数。后面还跟着其他区块的一段开始时是折叠的；在 `main` 末尾仍在增长的一段开始时是展开的。一段中的区块得到 `.sf-work`，折叠的得到 `.sf-folded`。嵌套工具永不折叠。

**操作。** `tools` 列出在悬停或键盘聚焦时显示在头部中的按钮：`{ id, label, keys? }`，其中 `keys` 是一个键名列表，作为键帽绘制在按钮内。点击会把 `id` 作为操作在工具节点上运行：内置操作（`toggle`、`copy`、`open`、`select`、`activate`、`zoom`）做它们在任意节点上做的事（见 [元素](index.md)）；任何其他 id 发送 `action`。

**批准。** 工具可以在运行前等待人。设置 `status = "ask"`，Tern 会在头部和正文之间绘制一个批准面板；用 `ask` 描述它。只要一个步骤足够危险、需要人先说同意，就可以用它：删除文件、强制推送、部署，任何要花钱的事。一旦你的程序拿到答案，设置它运行时所处的状态（`running`、`done`、`cancelled`、……）和 `approved`：面板消失，头部的一个胶囊记录该决定（*Allowed once*、*Allowed this session*、*Always allowed* 为绿色，*Denied* 为红色；它在任何状态下都会显示）。

`confirm` 选择外观：

| `confirm` | 外观 | 按钮 |
| --- | --- | --- |
| `card`（默认） | 边框变为警告色（圆环和着色），头部显示一个脉动的 *Needs your approval* 胶囊，一条细线下方的脚部容纳按钮。用于那种人应当看全之后再说同意的一次调用。 | Deny 在左；Always 和 Allow ⏎ 在右 |
| `strip` | 头部下方一条紧凑的警告条，文字为 `ask.text`（*Allow this command?*）；边框保持朴素。用于一连串调用，那种情况下每次调用一张卡片会太吵。 | Deny · Allow |
| `scopes` | 问题（*Allow this?*）、一个范围的单选列表（同意持续多久），然后是按钮；边框保持朴素。没有 `ask.scopes` 时列表为 *Only this time*、*For this session*、*Always*（`once`、`session`、`always`）。 | Deny · Allow ⏎ |

点击按钮会发送 `action { id, act, value? }`，其中 `act` 为 `allow`、`deny` 或 `always`，`value` 是选中的范围（`ask.scope`，或人挑选的单选项；没有时缺失）。选择一个范围单选项不会发送任何东西：它立即显示为选中，并随下一个按钮的 `value` 一起带上。来自你的程序的 `ask.scope` 变化优先于人的挑选。面板永不获取焦点：Allow 上的 ⏎ 键帽是一个标签，所以请在你的区块的 `key` 处理器中绑定 Enter（以及 Escape 用于拒绝，如果你愿意），并像点击一样回应；要从键盘移动范围，请设置 `ask.scope`。以 `listen: false` 关闭或打开的界面会绘制面板但不发送任何东西，也不移动单选项。

```lua
local ui = tern.ui

ui.node("tool", {
	name = "bash", title = "Run", target = "rm -rf dist build", targetKind = "command",
	status = "ask", confirm = "scopes",
	ask = {
		text = "Let bash run rm -rf?",
		scopes = {
			{ id = "once", label = "Only this time" },
			{ id = "session", label = "For this session" },
			{ id = "repo", label = "Always, in this repo" },
		},
	},
})

-- after action { act = "allow", value = "once" }, the same tool once it ran:
ui.node("tool", {
	name = "bash", title = "Run", target = "rm -rf dist build", targetKind = "command",
	status = "done", approved = "once", took = 840,
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-tool-confirm.light.png" srcset="/figures/elements-work-tool-confirm.light.png 2x" alt="三个等待批准的 bash 工具调用：一张带警告圆环的卡片，带 Needs your approval 胶囊以及 Deny、Always 和 Allow 按钮；一个工具带一条警告条，文字为 Allow this command?，含 Deny 和 Allow；一个工具询问 Let bash run rm -rf?，带三个范围单选项以及 Deny 和 Allow">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-tool-confirm.dark.png" srcset="/figures/elements-work-tool-confirm.dark.png 2x" alt="三个等待批准的 bash 工具调用：一张带警告圆环的卡片，带 Needs your approval 胶囊以及 Deny、Always 和 Allow 按钮；一个工具带一条警告条，文字为 Allow this command?，含 Deny 和 Allow；一个工具询问 Let bash run rm -rf?，带三个范围单选项以及 Deny 和 Allow">
<figcaption>三种批准外观：<code>confirm = "card"</code>、<code>"strip"</code> 和 <code>"scopes"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-tool-confirm-resolved.light.png" srcset="/figures/elements-work-tool-confirm-resolved.light.png 2x" alt="四个工具调用，头部带批准胶囊：Allowed once、Allowed this session、Always allowed（绿色）和 Denied（红色）">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-tool-confirm-resolved.dark.png" srcset="/figures/elements-work-tool-confirm-resolved.dark.png 2x" alt="四个工具调用，头部带批准胶囊：Allowed once、Allowed this session、Always allowed（绿色）和 Denied（红色）">
<figcaption>得到答案之后：<code>approved</code> 在头部留下一个胶囊。</figcaption>
</figure>

**构建它：** `tern.ui.node("tool", { … }, { …body })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `name` | string | `""` | 工具名；通过 `omp.tool.<name>` 角色表选择图标（`bash`/`shell` 终端、`read` 文档、`edit` 笔、`write` 文件加号、`grep`/`glob`/`search` 搜索、`find` 星芒、`ls` 文件夹、`web`/`fetch`/`browser` 地球、`todo` 列表勾选、`task` 用户、`eval` 代码、`python`、`lsp` 花括号、`proc` 活动，……）。任何其他名字得到插头图标。 |
| `title` | text | `""` | 动词（"Deploy"、"Query"）。也是头部的无障碍名称，连同目标和状态。这里不是工具提示。 |
| `target` | text | 无 | 主要参数，等宽。 |
| `targetKind` | `"command"` \| `"path"` \| `"pattern"` \| `"query"` \| `"text"` | `"text"` | 字符串 `target` 的绘制方式（见上表）。同时作为 `data-tk` 设置在节点上，并作为 `.sf-tool-target` 上的一个类。 |
| `href` | string | 无 | 工具的链接：⌘ 点击打开它；显示在目标的工具提示中。 |
| `meta` | text 数组 | `[]` | 目标之后的简短事实。 |
| `badges` | `{ text, tone?, title? }` 数组 | `[]` | 头部的 `.sf-badge` 胶囊；`tone` 设置 `data-tone`，`title` 设置工具提示。 |
| `note` | text | 无 | 计时器之前的一条简短状态备注（"timed out"、"partial"）。 |
| `exit` | number | 无 | 非零代码会显示一个 `exit N` 胶囊（`.sf-chip.st-error.sf-tool-exit`）。 |
| `status` | `"pending"` \| `"running"` \| `"done"` \| `"error"` \| `"cancelled"` \| `"ask"` | `"pending"` | 状态：类 `st-<status>`、字形、着色、计时器模式；`"ask"` 等待批准并绘制面板。 |
| `age` | number（毫秒） | 无 | 发送时已过去的时间；运行/待处理时为实时计时器，之后为冻结的回退值。 |
| `took` | number（毫秒） | 无 | 落定后的最终时长。 |
| `intent` | string | 无 | 头部的工具提示。 |
| `frame` | `"card"` \| `"inline"` | `"card"` | 有圆环或无圆环。 |
| `collapsible` | boolean | `false` | 头部切换正文。 |
| `collapsed` | boolean | 无 | 初始折叠状态（仅与 `collapsible` 一起使用）。 |
| `preview` | `{ lines = N }` \| `{ tail = N }` \| `"children"` | 无 | 折叠正文的钳制；`"children"` 保持完整，把钳制留给子节点自己的预览。 |
| `command` | string | 无 | 头部的 Copy command 按钮所复制的原始命令行（否则是 `command` 目标的）。 |
| `tools` | `{ id, label?, keys? }` 数组 | `[]` | 悬停操作按钮。 |
| `confirm` | `"card"` \| `"strip"` \| `"scopes"` | `"card"` | `status` 为 `"ask"` 时的批准外观（见上表）。 |
| `ask.text` | string | `"Allow this command?"`（strip）、`"Allow this?"`（scopes）、无（card） | 问题。 |
| `ask.allow` | string | `"Allow"` | Allow 按钮的标签。 |
| `ask.deny` | string | `"Deny"` | Deny 按钮的标签。 |
| `ask.always` | string \| `false` | `"Always"` | Always 按钮的标签（仅 `card`）；`false` 隐藏它。 |
| `ask.scopes` | `{ id, label? }` 数组 | once / session / always | `confirm = "scopes"` 的单选项；`label` 默认是 `id`。 |
| `ask.scope` | string | 第一个范围（scopes 外观），否则无 | 选中的范围，作为按钮的 `value` 发送。来自你的程序的更改优先于人的挑选。 |
| `approved` | `"once"` \| `"session"` \| `"always"` \| `"denied"` | 无 | 答案，在任何状态下都显示为头部胶囊。 |
| `key` | string | 节点 id | 兄弟节点之间的身份；折叠在相同父节点下按此 key 记住。 |

**子节点：** 按顺序绘制在 `.sf-tool-body` 中（任意类型）。嵌套的 `card` 和 `tool` 子节点以无边框方式绘制。

**事件：** 用户翻转可折叠工具时发送 `toggle { id, collapsed, key? }`；来自 id 不是内置操作的操作按钮时发送 `action { id, act, mods? }`；来自批准按钮时发送 `action { id, act, value? }`，其中 `act` 为 `allow`、`deny` 或 `always`，`value` 为选中的范围。外加节点上的通用 `actions`。

**样式：**

```html
<div class="sf sf-tool card st-running collapsible [collapsed] [nopreview] [clamped] [tail] [clamp-children] [inline] [ask-card|ask-strip|ask-scopes]"
	data-id="…" data-tk="command">
	<i class="sf-tool-bar"></i>
	<div class="sf-tool-head" role="button" tabindex="0" aria-expanded="true">
		<span class="sf-tool-ic"><!-- icon --></span>
		<span class="sf-tool-line">
			<span class="sf-tool-title">Deploy</span>
			<span class="sf-tool-target command"><span class="cmd">kubectl</span> apply <span class="flag">-f</span> …</span>
			<span class="sf-tool-meta"><span class="add">+8</span> <span class="del">−1</span></span>
			<span class="sf-badge" data-tone="info">prod</span>
			<span class="sf-tool-sp"></span>
			<span class="sf-tool-note">partial</span>
			<span class="sf-chip st-error sf-tool-exit">exit 1</span>
			<span class="sf-tool-askchip"><i class="dot"></i>Needs your approval</span>
			<span class="sf-tool-approved" data-tone="ok"><svg class="ico">…</svg>Allowed once</span>
		</span>
		<span class="sf-tool-time [fast]" role="timer">1.2s</span>
		<span class="sf-tool-st"><i class="sf-tool-spin"></i></span>
		<span class="sf-chev"><!-- chevron --></span>
		<button class="sf-tool-copy [sf-hidden]" title="Copy command"><svg class="ico">…</svg></button>
		<span class="sf-tool-acts"><button class="sf-tool-act">Copy<span class="kbd">⌘C</span></button></span>
	</div>
	<div class="sf-tool-ask scopes [sf-hidden]"><!-- card: text and foot; strip: .sf-tool-ask-ic, text, .sf-tool-sp and the buttons in one row -->
		<div class="sf-tool-ask-text">Let bash run rm -rf?</div>
		<div class="sf-tool-scopes" role="radiogroup">
			<button class="sf-tool-scope on" role="radio" aria-checked="true"><i class="radio"></i><span class="label">Only this time</span></button>
		</div>
		<div class="sf-tool-ask-foot">
			<span class="sf-tool-sp"></span>
			<button class="sf-button sf-tool-ask-btn" data-variant="quiet"><span class="sf-btn-label">Deny</span></button>
			<button class="sf-button sf-tool-ask-btn" data-variant="primary"><span class="sf-btn-label">Allow</span><span class="sf-kbd"><span class="kbd">⏎</span></span></button>
		</div>
	</div>
	<div class="sf-tool-body"><!-- children; a child whose kind changes gets .sf-tool-hr, a text between two code runs .sf-tool-gap (the run above it .sf-tool-cont) --></div>
	<button class="sf-tool-more"><span class="n">12 more lines</span><span class="dot">·</span>Show all<span class="kbd">⌃O</span></button>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-tool` |
| 有边框 / 无边框 | `.sf-tool.card` / `.sf-tool.inline` |
| 某个状态 | `.sf-tool.st-pending`、`.st-running`、`.st-done`、`.st-error`、`.st-cancelled` |
| 目标类型 | `.sf-tool[data-tk='path']` |
| 折叠状态 | `.sf-tool.collapsible`、`.collapsed`、`.nopreview`（折叠且无预览）、`.clamped`（预览钳制生效）、`.tail`（尾预览）、`.clamp-children`（`preview = "children"`） |
| 左侧状态条 | `.sf-tool-bar`（内部，可能变化） |
| 头部、图标、行 | `.sf-tool-head`、`.sf-tool-ic`、`.sf-tool-line`（内部，可能变化） |
| 动词、目标、元信息 | `.sf-tool-title`、`.sf-tool-target.<kind>` 配合 `.cmd .flag .str .var .op` / `.dir .name .ln` / `.q`、`.sf-tool-meta .add` / `.del`（内部，可能变化） |
| 备注、退出、计时器、字形 | `.sf-tool-note`、`.sf-tool-exit`、`.sf-tool-time`（`.fast`）、`.sf-tool-st`、`.sf-tool-spin`（内部，可能变化） |
| 尖角 | `.sf-tool-head > .sf-chev`（内部，可能变化） |
| 操作按钮 | `.sf-tool-acts`、`.sf-tool-act`、`.sf-tool-act .kbd`（内部，可能变化） |
| 复制命令 | `.sf-tool-copy`、`.sf-tool-copy.sf-hidden`（无可复制内容）（内部，可能变化） |
| 正文、分隔线 | `.sf-tool-body`、`.sf-tool-body > .sf-tool-hr`（内部，可能变化） |
| 代码段之间的间隙、其上方的那段 | `.sf-tool-body > .sf-tool-gap`、`.sf-tool-body > .sf-code.sf-tool-cont`（内部，可能变化） |
| 全部显示按钮 | `.sf-tool-more` 含 `.n`、`.dot`、`.kbd`（内部，可能变化） |
| 等待批准，按外观 | `.sf-tool.st-ask`，配合 `.ask-card`、`.ask-strip`、`.ask-scopes` |
| 批准面板 | `.sf-tool-ask.card` / `.strip` / `.scopes`、`.sf-tool-ask-ic`、`.sf-tool-ask-text`、`.sf-tool-ask-foot`、`.sf-tool-ask-btn[data-variant]`（同时也是 `.sf-button`）（内部，可能变化） |
| 范围单选项 | `.sf-tool-scopes` > `.sf-tool-scope`（`.on`、`aria-checked`）含 `.radio`、`.label`（内部，可能变化） |
| 批准胶囊 | `.sf-tool-askchip`（`.dot`）、`.sf-tool-approved[data-tone='ok' \| 'bad']`（内部，可能变化） |

变量：钳制高度在 `.clamped` 期间以 `--sf-clamp` 内联设置在节点上。着色在定义时读取 `--sf-tint-pending` 和 `--sf-tint-error`，否则读取 `--live` / `--sf-bad`；`--sf-run-a` 是运行着色的 alpha（深色 0.04，浅色 0.05）。批准卡片的圆环和着色、警告条以及胶囊的圆点读取 `--warn`。颜色是 Tern 的语义 token 颜色（见 [CSS 变量](../styles/variables.md)）。旋转指示器、状态条和头部动效、批准面板的入场以及胶囊的脉动在减少动效时和在静止视图（`.sf-still`）中停止。

```lua
local ui = tern.ui

local function step(s)
	return ui.node("tool", {
		key = "deploy." .. s.env,
		name = "bash",
		title = "Deploy",
		target = "kubectl apply -f " .. s.file,
		targetKind = "command",
		badges = { { text = s.env, tone = "info" } },
		status = s.status, -- "running", "done", "error"
		age = s.status == "running" and s.elapsed or nil,
		took = s.took,
		exit = s.exit,
		collapsible = true,
		collapsed = s.status == "done",
		preview = { tail = 6 },
		tools = { { id = "copy", label = "Copy" }, { id = "rerun", label = "Rerun" } },
	}, {
		ui.node("ansi", { text = s.output }),
	})
end
```

点击 Rerun 会向你的区块的 `event` 发送 `action { id = <tool id>, act = "rerun" }`。

## `agent`

一个工作者作为一行：一个状态字形、它的名字、徽章、一行任务，以及右对齐的统计（模型、工具调用、请求、进度、上下文计量或 token、费用、计时器）。第二行显示它现在运行什么（工具图标、工具名、一条闪烁的意图和工具自己的计时器）或一次重试倒计时。子节点是它展开后的内容。omp 每个子智能体发送一个；在插件中它适合任何作业或工作者池：CI 运行器、爬虫、同步工作者。

**状态。** `status` 是 `pending`、`running`、`done`、`failed`、`aborted`、`idle`、`parked` 之一（其他任何值都按 `pending` 读取）。字形是一个实时脉动（`running`）、一个勾（`done`）、一个 x（`failed`）、一条斜线（`aborted`），或一个空心圆环（其余）。

**统计。** 从 `stats` 读取；每一部分只在设置时显示：

| 字段 | 绘制为 |
| --- | --- |
| `model`（节点属性） | `.model` 胶囊，显示名字最后一个 `/` 之后的段；完整名字作为工具提示。带 `thinking`（例如 `thinkingLow` 这样的 token）时，一个圆点使用该 token 的语义色。 |
| `stats.tools` | `.tools`：扳手图标和计数（大于 0 时） |
| `stats.requests` | `.req`：`N req`（大于 0 时） |
| `stats.done` | `.done`：一个小圆环和 `N%`（0–1，四舍五入），仅在 `running` 时 |
| `stats.context` | `.sf-agent-meter`：一条表示比例的条（0–1，或大于 1 的百分数），75% 时为 `.warn`，90% 时为 `.bad`；工具提示和标签为 `contextLabel` 或 `N% context` |
| `stats.tokens` | `.tok`：紧凑计数（`12K`、`1.2M`），仅在 `context` 缺失时 |
| `stats.cost` | `.cost`：`$0.42`，或 `<$0.01`（大于 0 时） |
| `stats.age` / `stats.took` | `.time`：`running`/`pending` 时从 `age` 起的实时计时器；否则为冻结的 `took`（否则 `age`） |

像 `tool` 的 `age` 一样，`stats.age`、`tool.age` 和 `retry.age` 从它们到达之时起继续累加，所以一次改动其他属性的补丁会让它们继续运行。因为它们位于一个对象内部，所以 `stats`（或 `tool`、`retry`）以相同的 `age` 再次到达时，比如说为了更新 `tools`，计数也会继续运行；不同的 `age` 会从该值重新开始。

**第 2 行。** 设置 `retry` 时它显示 `↻ retry A/M in <countdown>`（倒计时 `delay - age` 毫秒），`error` 作为工具提示。否则，在 `running` 且设置了 `tool` 时，它显示工具的图标（与 [`tool`](#tool) 相同的表）、它的名字、它的意图（span 会得到 `shimmer` 效果，除非它们自行设置）以及一个从 `tool.age` 起的实时计时器。该行为空时隐藏。

**折叠。** 与 `tool` 一样：`collapsible` 让该行成为按钮（点击、Enter、Space；⌘ 点击不翻转），状态是局部的，并在兄弟节点之间按 `key` 记住（否则按 id），`collapsed` 设置它，而 `.collapsed` 隐藏子节点。

**深度。** `depth`（0–6）在节点上设置 `--sf-depth`；样式表把该行缩进 `depth × 22px`，用于以一个工作者树按兄弟节点绘制的情形。

```lua
ui.node("col", { gap = "xs" }, {
	ui.node("agent", { name = "runner-3", agent = "linux", task = "Build and test main",
		status = "running", model = "anthropic/opus", thinking = "thinkingHigh",
		stats = { tools = 14, done = 0.4, context = 0.78, cost = 0.42, age = 72000 },
		tool = { name = "bash", intent = "Running the test suite", age = 8000 } }),
	ui.node("agent", { name = "runner-4", agent = "linux", task = "Lint the workspace",
		status = "done", stats = { tools = 6, tokens = 19400, cost = 0.08, took = 41000 } }),
	ui.node("agent", { name = "runner-5", agent = "macos", task = "Sign the app bundle",
		status = "failed", badges = { { text = "flaky", tone = "warning" } },
		stats = { tools = 3, took = 12000 } }),
	ui.node("agent", { name = "crawler-1", task = "Fetch the changelog", status = "running",
		depth = 1, stats = { requests = 2, age = 5000 },
		retry = { attempt = 2, max = 5, delay = 30000, age = 12000, error = "429 Too Many Requests" } }),
	ui.node("agent", { name = "runner-6", task = "Waiting for a slot", status = "idle" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-agent.light.png" srcset="/figures/elements-work-agent.light.png 2x" alt="五行智能体：一个运行中的 runner，带脉动、模型胶囊、工具计数、40% 圆环、一个琥珀色上下文计量、费用和计时器，下方一行说明它运行的 bash 步骤；一个已完成的 runner，带勾、token 和费用；一个失败的 runner，带 x 和 flaky 徽章；一个缩进的 crawler，正在重试倒计时；一个空闲的 runner，带空心圆环">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-agent.dark.png" srcset="/figures/elements-work-agent.dark.png 2x" alt="五行智能体：一个运行中的 runner，带脉动、模型胶囊、工具计数、40% 圆环、一个琥珀色上下文计量、费用和计时器，下方一行说明它运行的 bash 步骤；一个已完成的 runner，带勾、token 和费用；一个失败的 runner，带 x 和 flaky 徽章；一个缩进的 crawler，正在重试倒计时；一个空闲的 runner，带空心圆环">
<figcaption>上下文计量在 75% 时变为琥珀色。</figcaption>
</figure>

**构建它：** `tern.ui.node("agent", { … }, { …content })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `name` | string | `""` | 显示名称；连同状态，是该行的无障碍名称。 |
| `agent` | string | 无 | 类型，显示为第一个 `.sf-badge`（无色调）。 |
| `badges` | `{ text, tone? }` 数组 | `[]` | 更多 `.sf-badge` 胶囊。 |
| `task` | text | 无 | 一行任务；省略显示，完整文本作为工具提示，除非该智能体有 `hovercard`。 |
| `status` | 见上 | `"pending"` | 类 `st-<status>`、字形、计时器模式。 |
| `model` | string | 无 | 模型胶囊。 |
| `thinking` | string | 无 | 模型胶囊圆点的 span token。 |
| `stats` | `{ tools?, requests?, done?, context?, contextLabel?, tokens?, cost?, age?, took? }` | 无 | 上面的统计。没有 `stats` 就没有计时器。 |
| `tool` | `{ name, intent?, age? }` | 无 | 现在运行的工具（第 2 行，仅 `running`）。 |
| `retry` | `{ attempt?, max?, delay?, age?, error? }` | 无 | 第 2 行的重试倒计时（优先于 `tool`）；`attempt`/`max` 默认为 1。 |
| `depth` | integer | `0` | 嵌套深度，上限为 6。 |
| `collapsible` | boolean | `false` | 该行切换子节点。 |
| `collapsed` | boolean | 无 | 初始折叠状态。 |
| `key` | string | 节点 id | 兄弟节点之间的身份；折叠在相同父节点下按此 key 记住。 |

**子节点：** 按顺序绘制在 `.sf-agent-kids` 中（没有子节点或折叠时隐藏）。

**悬停卡片：** 通用的 `hovercard` 只在该行上方打开，不在子节点上方打开。omp 把子智能体的整个任务说明作为一张 `md` 卡片发送，该行的 `task` 是它的一行摘要。

**事件：** 用户翻转可折叠行时发送 `toggle { id, collapsed, key? }`。外加通用的 `actions`。

**样式：**

```html
<div class="sf sf-agent st-running collapsible [collapsed]" data-id="…" style="--sf-depth: 1">
	<div class="sf-agent-row" role="button" tabindex="0" aria-expanded="true">
		<span class="sf-agent-g"><i class="live"></i></span>
		<span class="sf-agent-name">runner-3</span>
		<span class="sf-badge">linux</span>
		<span class="sf-agent-task">Build and test main</span>
		<span class="sf-sp"></span>
		<span class="sf-agent-stats">
			<span class="model"><i class="dot"></i>opus</span>
			<span class="tools"><!-- wrench -->14</span>
			<span class="req">9 req</span>
			<span class="done"><!-- ring -->40%</span>
			<span class="sf-agent-meter warn"><i class="fill"></i></span>
			<span class="cost">$0.42</span>
			<span class="time" role="timer">1m 12s</span>
		</span>
	</div>
	<div class="sf-agent-now">
		<span class="ic"><!-- icon --></span><span class="tn">bash</span>
		<span class="intent">Running tests</span><span class="time">8s</span>
	</div>
	<div class="sf-agent-kids"><!-- children --></div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-agent` |
| 某个状态 | `.sf-agent.st-running`、`.st-done`、`.st-failed`、`.st-aborted`、`.st-idle`、`.st-parked`、`.st-pending` |
| 折叠 | `.sf-agent.collapsible`、`.sf-agent.collapsed` |
| 行、字形 | `.sf-agent-row`、`.sf-agent-g`（`.live`、`.hollow`、图标）（内部，可能变化） |
| 名称、任务 | `.sf-agent-name`、`.sf-agent-task`（内部，可能变化） |
| 统计 | `.sf-agent-stats` 含 `.model`、`.model .dot`、`.tools`、`.req`、`.done`、`.tok`、`.cost`、`.time`（内部，可能变化） |
| 上下文计量 | `.sf-agent-meter`（`.warn`、`.bad`）、`.sf-agent-meter .fill`（内部，可能变化） |
| 第 2 行 | `.sf-agent-now` 含 `.ic`、`.tn`、`.intent`、`.time`、`.retry`（内部，可能变化） |
| 内容 | `.sf-agent-kids`（内部，可能变化） |

变量：`--sf-depth`（按节点设置）。脉动和计量填充会动画，并在减少动效时和在静止视图中停止。

```lua
local ui = tern.ui

local function worker(w)
	return ui.node("agent", {
		key = "w." .. w.id,
		name = w.id,
		agent = w.pool,
		task = w.job,
		status = w.state, -- "running", "idle", "done", "failed"
		stats = { tools = w.steps, cost = w.cost, age = w.elapsed, took = w.took },
		tool = w.state == "running" and { name = "bash", intent = w.step, age = w.step_age } or nil,
		collapsible = true,
		collapsed = true,
	}, {
		ui.node("md", { text = w.log_summary }),
	})
end
```

## `trace`

以数据形式呈现的智能体步骤：每一行是一个步骤（一个按状态着色的图标、一个标题、一个等宽目标，例如命令或路径、一条可选的详情行、它的时间以及它读取的来源），任何一行都可以就地打开，显示它产生了什么。在需要智能体的跟踪或思维链、一个带来源的推理区块、一个作业队列时使用它；对于一次带自身正文的工具调用请用 [`tool`](#tool)，对于一行工作者请用 [`agent`](#agent)，对于一份计划请用 [`checklist`](#checklist)。

**变体。** `variant` 选择外观：

| 变体 | 外观 | 头部 | 默认打开 |
| --- | --- | --- | --- |
| `rail`（默认） | 位于一条垂直细线轨道上的行，每个步骤一个字形；运行中的行闪烁并带实时计时器；有内容的行在它所在行下方就地打开。 | 仅在有 `title` 时，作为说明文字（不折叠） | 总是打开 |
| `summary` | 一行，`Worked for 12s · 5 steps ⌄`（除非设置了 `summary`，否则由 `status` 和 `took`/`age` 推导），它展开成一个没有轨道的紧凑列表。 | 摘要行；点击会折叠 | 折叠 |
| `card` | 一张朴素的卡片：一个头部（`title`，否则在运行时为 `Reasoning`，落定后为 `Thought for 4s`），运行中闪烁并带一个已用时钟（`0:04`），一个位于细线上的散文正文（子节点），一行来源胶囊。 | 头部；点击会折叠 | 打开 |

**状态。** 每一行上和跟踪本身的 `status` 是 `pending`、`running`、`done`、`error` 之一（其他任何值都按 `pending` 读取）。字形是该行的 `icon`，按状态着色（`pending` 暗淡、`running` 用实时色、`done` 次要色、`error` 红色）；没有图标时，是一个旋转圆环（`running`）、一个绿色勾（`done`）或一个空心点（`pending`）。`error` 行在一个圆圈中显示一个 ✕，标题为红色。圆环、勾和闪烁与 [`tool`](#tool) 及 [`agent`](#agent) 中的相同。

**时间。** 一行 `running` 显示一个从其 `age` 起累加的实时计时器（发送时已经过去的毫秒数；再次发送相同的 `age` 会让它继续计数）。落定的行显示暗淡的 `took`（否则 `age`）；`pending` 行不显示。跟踪自己的 `age`/`took` 驱动头部：`running`/`pending` 时为实时计时器，否则为冻结的时间（`rail` 头部总是显示它；`summary` 和 `card` 头部只在运行时显示，落定的则用文字说明）。

**内容。** 一个 `key`（否则 id）等于某行 `id` 的子节点是该行展开后的内容：该行得到一个尖角，它的行变成按钮，内容在该行打开时显示在它下方。其他每个子节点都是正文：`card` 的散文，在 `rail` 和 `summary` 中位于各行下方。

**来源。** 行上的 `sources` 在它下方绘制胶囊；跟踪上的 `sources` 在脚部绘制一行 `Sources`（`card` 外观）。一个胶囊显示 `site`（否则显示 `href` 的主机名并去掉 `www.`），前面有一个圆点，其颜色从站点中选取，`title` 和 `href` 作为工具提示；点击会像任何界面链接一样打开 `href`。

**打开状态。** 仅限指针、局部且立即生效，像卡片的折叠一样：点击一个有内容的行（或 `summary`/`card` 头部）会立刻翻转它，选择按行 id 记住（头部的选择记在无 id 之下），随后发送一个 `toggle` 事件。从上次绘制以来发生变化的程序 `open` 会再次胜出（行的 `open`，头部的跟踪 `open`）。⌘ 点击不翻转。当界面关闭或以 `listen: false` 打开时是惰性的：它会绘制，但从不翻转也不发送任何东西（来源胶囊仍然会打开它们的链接）。

**键盘。** 节点永不获取焦点；程序通过 `open`（在跟踪上和每一行上）驱动打开状态，并再次发送跟踪。

```lua
local ui = tern.ui

ui.node("trace", {
	lines = {
		{ id = "think", icon = "clock", title = "Thought for 5s", status = "done", took = 5000 },
		{ id = "v", icon = "terminal", title = "Ran", target = "pnpm --version", status = "done", took = 420 },
		{ id = "diff", icon = "terminal", title = "Ran", target = "git diff --stat HEAD~1",
			status = "done", took = 180, open = true },
		{ id = "inst", icon = "terminal", title = "Failed", target = "pnpm install --frozen-lockfile",
			status = "error", took = 3100, detail = "ERR_PNPM_OUTDATED_LOCKFILE" },
		{ id = "src", icon = "globe", title = "Used 2 sources", status = "done", sources = {
			{ title = "pnpm install", href = "https://pnpm.io/cli/install", site = "pnpm.io" },
			{ title = "Frozen lockfile in CI", href = "https://github.com/pnpm/pnpm/issues/1890", site = "github.com" },
		} },
	},
}, {
	ui.node("code", { key = "diff", lang = "text",
		text = "package.json | 2 +-\n1 file changed, 1 insertion(+), 1 deletion(-)" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-trace.light.png" srcset="/figures/elements-work-trace.light.png 2x" alt="两条轨道跟踪。第一条已落定：一行时钟 Thought for 5s，两行终端的 Ran，带等宽命令和暗淡时间，第二行在它的 git diff 输出上方打开，一行红色的失败安装，带错误详情，以及一行地球的 Used 2 sources，下方两个来源胶囊。第二条是实时的：说明文字 Fixing the lockfile 带运行中的计时器，一行已完成的搜索，一行闪烁的运行中内容带实时计时器和紫色圆环，以及两行待处理内容带空心点">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-trace.dark.png" srcset="/figures/elements-work-trace.dark.png 2x" alt="两条轨道跟踪。第一条已落定：一行时钟 Thought for 5s，两行终端的 Ran，带等宽命令和暗淡时间，第二行在它的 git diff 输出上方打开，一行红色的失败安装，带错误详情，以及一行地球的 Used 2 sources，下方两个来源胶囊。第二条是实时的：说明文字 Fixing the lockfile 带运行中的计时器，一行已完成的搜索，一行闪烁的运行中内容带实时计时器和紫色圆环，以及两行待处理内容带空心点">
<figcaption>默认的轨道：有内容的行就地打开；运行中的行闪烁并计数。</figcaption>
</figure>

推理区块是同一个节点，带 `variant = "card"`：它的子节点是散文，`sources` 是它脚部的胶囊。

```lua
ui.node("trace", {
	variant = "card",
	status = thinking and "running" or "done",
	age = thinking and elapsed or nil,
	took = not thinking and took or nil,
	sources = { { title = "pnpm install", href = "https://pnpm.io/cli/install", site = "pnpm.io" } },
}, {
	ui.node("text", { text = "The frozen install fails because the lockfile was not updated after the version bump." }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-trace-summary.light.png" srcset="/figures/elements-work-trace-summary.light.png 2x" alt="三条摘要跟踪：一行折叠的 Worked for 12s · 2 steps，带绿色勾；一行展开的 Failed after 12s · 5 steps，位于一个紧凑列表上方，列表含一条红色失败命令和两个来源胶囊；一行运行中的 Working，闪烁并带实时计时器，位于它的各步骤上方">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-trace-summary.dark.png" srcset="/figures/elements-work-trace-summary.dark.png 2x" alt="三条摘要跟踪：一行折叠的 Worked for 12s · 2 steps，带绿色勾；一行展开的 Failed after 12s · 5 steps，位于一个紧凑列表上方，列表含一条红色失败命令和两个来源胶囊；一行运行中的 Working，闪烁并带实时计时器，位于它的各步骤上方">
<figcaption><code>variant = "summary"</code> 从状态和时间推导它的行。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-trace-card.light.png" srcset="/figures/elements-work-trace-card.light.png 2x" alt="三张推理卡片：一张运行中的，带闪烁的 Reasoning 头部和一个 0:04 时钟，位于细线上的斜体散文之上，以及一行两个胶囊的 Sources；一张已落定的，头部为 Thought for 4s；一张折叠的，只显示它的头部">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-trace-card.dark.png" srcset="/figures/elements-work-trace-card.dark.png 2x" alt="三张推理卡片：一张运行中的，带闪烁的 Reasoning 头部和一个 0:04 时钟，位于细线上的斜体散文之上，以及一行两个胶囊的 Sources；一张已落定的，头部为 Thought for 4s；一张折叠的，只显示它的头部">
<figcaption><code>variant = "card"</code>：带来源的推理。</figcaption>
</figure>

**构建它：** `tern.ui.node("trace", { … }, { …content })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"rail"` \| `"summary"` \| `"card"` | `"rail"` | 外观（见上表）。 |
| `lines` | 行数组（见下） | `[]` | 各步骤，按顺序。 |
| `status` | `"pending"` \| `"running"` \| `"done"` \| `"error"` | `"pending"` | 整个跟踪的状态：头部字形、闪烁、计时器模式、推导的摘要。 |
| `title` | text | 无 | 头部文本（`card`：默认 `Reasoning` / `Thought for <took>`；`rail`：一段说明文字，没有它就没有头部）。这里不是工具提示。 |
| `summary` | text | 推导 | `summary` 头部的文本；推导值：`Working`（运行中）、`Queued`（待处理）、`Worked for 12s`（完成）、`Failed after 12s`（错误）。 |
| `icon` | string（图标名） | `card` 上为 `lightbulb`，其他为无 | 不在运行或失败时的头部字形。 |
| `age` | number（毫秒） | 无 | 发送时已过去的时间；运行或待处理时头部的实时计时器。 |
| `took` | number（毫秒） | 无 | 落定后的总时间（否则 `age`）。 |
| `open` | boolean | `summary` 上为 `false`，其他为 `true` | 头部折叠是否打开（`summary`、`card`）；变化优先于用户的选择。 |
| `sources` | 来源数组（见下） | `[]` | 跟踪在脚部的 `Sources` 行。 |
| `key` | string | 节点 id | 兄弟节点之间的身份。 |

一行：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `id` | string | 它的索引 | 身份：作为它的内容子节点的 key、它的打开状态以及 `toggle` 事件的 `item`。 |
| `icon` | string（图标名） | 无 | 它的字形（`clock`、`terminal`、`globe`、`search`、……），按状态着色。 |
| `title` | text（span） | 无 | 用文字表示的该步骤；`running` 时闪烁。 |
| `target` | text | 无 | 它作用于什么，等宽（命令、路径、查询）；省略显示，完整文本作为工具提示。 |
| `detail` | text | 无 | 该行下方的一条暗淡文本。 |
| `status` | `"pending"` \| `"running"` \| `"done"` \| `"error"` | `"pending"` | 类 `st-<status>`、字形、计时器。 |
| `age` | number（毫秒） | 无 | 发送时已过去的时间；`running` 时为实时计时器。 |
| `took` | number（毫秒） | 无 | 落定后它的时间（否则 `age`）。 |
| `open` | boolean | `false` | 它的内容是否显示；变化优先于用户的选择。没有内容时忽略。 |
| `sources` | 来源数组 | `[]` | 该行下方的胶囊。 |

一个来源：`{ title?, href?, site? }`（`site` 默认为 `href` 的主机名并去掉 `www.`）。

**子节点：** 一个 `key`（否则 id）是某行 `id` 的子节点会被放在该行下方；其余子节点按顺序构成正文（`.sf-trace-prose`，为空时隐藏）。

**事件：** 用户翻转一行时发送 `toggle { id, item?, open }`（`item` = 它的 id），翻转头部时也发送（没有 `item`）。来源胶囊请求宿主打开它的 `href`（没有事件）。外加节点上的通用 `actions`。

**样式：**

```html
<div class="sf sf-trace rail st-running open" role="group" data-id="…">
	<div class="sf-trace-head" role="button" aria-expanded="true"><!-- summary, card, titled rail -->
		<span class="sf-trace-g"><!-- glyph --></span>
		<span class="sf-trace-title">Worked for 12s</span>
		<span class="sf-trace-n">· 5 steps</span>
		<span class="sf-trace-sp"></span>
		<span class="sf-trace-time" role="timer">0:04</span>
		<span class="sf-chev"></span>
	</div>
	<div class="sf-trace-fold"><div class="sf-trace-in">
		<div class="sf-trace-lines" role="list">
			<div class="sf-trace-line st-done has-body open [last]" role="listitem">
				<div class="sf-trace-row" role="button" aria-expanded="true">
					<span class="sf-trace-g"><!-- icon, i.sf-trace-spin, i.hollow; .tick --></span>
					<span class="sf-trace-t">
						<span class="sf-trace-title">Ran</span>
						<span class="sf-trace-target">git diff --stat HEAD~1</span>
					</span>
					<span class="sf-trace-time" role="timer">0.1s</span>
					<span class="sf-chev"></span>
				</div>
				<div class="sf-trace-detail">…</div>
				<div class="sf-trace-srcs">
					<button class="sf-trace-src" data-hue="2"><i class="dot"></i>pnpm.io</button>
				</div>
				<div class="sf-trace-body"><div class="sf-trace-in"><!-- the line's children --></div></div>
			</div>
		</div>
		<div class="sf-trace-prose"><!-- the body --></div>
		<div class="sf-trace-srcs"><span class="sf-trace-srcs-l">Sources</span><!-- chips --></div>
	</div></div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-trace` |
| 某个变体 | `.sf-trace.rail`、`.summary`、`.card` |
| 某个状态 | `.sf-trace.st-running`、`.st-done`、`.st-error`、`.st-pending`（以及 `.sf-trace-line` 上） |
| 打开 | `.sf-trace.open`、`.sf-trace-line.open`、`.sf-trace-line.has-body` |
| 头部 | `.sf-trace-head` 含 `.sf-trace-g`、`.sf-trace-title`、`.sf-trace-n`、`.sf-trace-time`、`.sf-chev`（内部，可能变化） |
| 一行 | `.sf-trace-line`（`.last`）、`.sf-trace-row`、`.sf-trace-g`（`.tick`、`.sf-trace-spin`、`.hollow`）、`.sf-trace-title`、`.sf-trace-target`、`.sf-trace-time`、`.sf-trace-detail`（内部，可能变化） |
| 轨道 | `.sf-trace-line::before`（内部，可能变化） |
| 内容、正文 | `.sf-trace-body`、`.sf-trace-prose`（内部，可能变化） |
| 来源 | `.sf-trace-srcs`、`.sf-trace-srcs-l`、`.sf-trace-src[data-hue]`（0–5）、`.sf-trace-src .dot`（内部，可能变化） |

圆环、闪烁和折叠会动画，并在减少动效时和在静止视图（`.sf-still`）中停止；计时器仍会走动。

## `stacktrace`

一个错误和抛出它的堆栈，从数据绘制。发送错误的类型和消息，以及从最内层开始的各帧；Tern 会点亮你代码中的帧，把位于它们之间的库帧折叠起来，并在双击时打开某一帧的文件到它的行。在任何一次运行、测试或智能体工具调用因异常而失败时使用它：测试运行器的失败、崩溃报告、服务器日志条目。对于纯文本日志，请用 `ansi` 或 `code`。

**变体。** `variant` 选择外观：

- **`frames`**（默认）：一张错误卡片。头部显示一个错误图标、错误色的类型以及它下方的消息，完整换行。每个应用帧是两行：等宽的函数名，然后是暗淡的目录和强的 `file:line`。每一段库帧（`app = false`）折叠成一行安静的"▸ N library frames"；点击会在原地展开它（局部视图状态，从不发送）。选中的库帧会展开它所在的那一段。
- **`split`**：错误在一行上，位于帧列表上方（函数在左，`file:line` 在右），旁边是选中帧的代码摘录，用 Tern 的高亮器高亮，如同 `code` 一样，错误行按错误色着色并带竖条。窄宽度时，代码移到列表下方。没有 `code` 的帧显示"No source for this frame"。
- **`mono`**：一个紧凑的井，`at fn (file:line:col)` 各行位于 `Type: message` 行下方，都用错误色，选中的帧带错误色竖条点亮，库帧暗淡，脚部有一个 Copy 按钮。

| 变体 | 外观 | 适用场景 |
| --- | --- | --- |
| `frames` | 一张错误卡片：图标、类型、消息；应用帧为函数位于 `dir/file:line` 之上；库帧段折叠 | 转录或结果视图中的一次失败 |
| `split` | 错误行位于帧列表上方，旁边是选中帧的高亮代码，错误行有标记 | 当你有源码时类似调试器的视图 |
| `mono` | 一个等宽井，`at fn (file:line:col)` 各行，选中帧点亮，脚部有 Copy | 用户会粘贴到别处的紧凑日志条目 |

**选择。** 点击一帧会立即选中它（在 `split` 中还会显示它的代码）并发送 `select`；双击发送 `activate` 并把文件打开到该帧的行和列，如同一个链接的 `path` span 那样（`src/a.ts#L42C13`；宿主会相对于窗格目录解析相对路径）。在你设置 `selected` 之前，第一个应用帧被选中。当 `selected` 变化时它优先于局部挑选。

**复制。** Copy 按钮，或节点上的 `copy` 操作，会把整个跟踪作为文本放进剪贴板：

```text
TypeError: Cannot read properties of undefined (reading 'id')
    at resolveUser (src/auth/session.ts:42:13)
    at Layer.handle (node_modules/express/lib/router/layer.js:95:5)
```

```lua
tern.ui.node("stacktrace", {
	key = "crash",
	variant = "split",
	lang = "typescript",
	error = { type = "TypeError", message = "Cannot read properties of undefined (reading 'id')" },
	frames = {
		{ fn = "resolveUser", file = "src/auth/session.ts", line = 42, col = 13,
			code = { start = 40, lines = {
				"  const s = await load(token);",
				"  if (!s) return null;",
				"  return users.get(s.user.id);",
				"}",
			} } },
		{ fn = "Layer.handle", file = "node_modules/express/lib/router/layer.js", line = 95, col = 5, app = false },
		{ fn = "main", file = "src/index.ts", line = 8, col = 3 },
	},
	selected = state.frame,
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace.light.png" srcset="/figures/elements-work-stacktrace.light.png 2x" alt="一张错误卡片：一个红色的 TypeError 头部及其消息，两个应用帧，函数名位于暗淡目录和强的 file:line 之上，以及它们之间一行折叠的 '2 library frames'">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace.dark.png" srcset="/figures/elements-work-stacktrace.dark.png 2x" alt="一张错误卡片：一个红色的 TypeError 头部及其消息，两个应用帧，函数名位于暗淡目录和强的 file:line 之上，以及它们之间一行折叠的 '2 library frames'">
<figcaption><code>frames</code>：应用帧点亮，库帧折叠。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-open.light.png" srcset="/figures/elements-work-stacktrace-open.light.png 2x" alt="错误卡片，它的库帧已展开，选中的库帧带着色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-open.dark.png" srcset="/figures/elements-work-stacktrace-open.dark.png 2x" alt="错误卡片，它的库帧已展开，选中的库帧带着色">
<figcaption>一个被选中的库帧会展开它所在的那一段。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-long.light.png" srcset="/figures/elements-work-stacktrace-long.light.png 2x" alt="一张位于无衬线区域中的错误卡片，其很长的数据库错误消息换成三行">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-long.dark.png" srcset="/figures/elements-work-stacktrace-long.dark.png 2x" alt="一张位于无衬线区域中的错误卡片，其很长的数据库错误消息换成三行">
<figcaption>很长的消息会完整换行。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-split.light.png" srcset="/figures/elements-work-stacktrace-split.light.png 2x" alt="一个帧列表，resolveUser 处于选中状态，旁边是带高亮的 TypeScript 第 39 到 43 行，第 42 行红色着色并带红色竖条">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-split.dark.png" srcset="/figures/elements-work-stacktrace-split.dark.png 2x" alt="一个帧列表，resolveUser 处于选中状态，旁边是带高亮的 TypeScript 第 39 到 43 行，第 42 行红色着色并带红色竖条">
<figcaption><code>split</code>：帧列表位于选中帧处的代码旁边。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-split-narrow.light.png" srcset="/figures/elements-work-stacktrace-split-narrow.light.png 2x" alt="一个窄的拆分视图：帧列表位于第二帧的代码摘录上方">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-split-narrow.dark.png" srcset="/figures/elements-work-stacktrace-split-narrow.dark.png 2x" alt="一个窄的拆分视图：帧列表位于第二帧的代码摘录上方">
<figcaption>窄宽度时，代码移到列表下方。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-mono.light.png" srcset="/figures/elements-work-stacktrace-mono.light.png 2x" alt="一个紧凑的等宽井：红色的 TypeError 行，at 各行中第一个应用帧点亮、库帧暗淡，脚部有一个 Copy 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-mono.dark.png" srcset="/figures/elements-work-stacktrace-mono.dark.png 2x" alt="一个紧凑的等宽井：红色的 TypeError 行，at 各行中第一个应用帧点亮、库帧暗淡，脚部有一个 Copy 按钮">
<figcaption><code>mono</code>：紧凑的行和 Copy。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-mono-long.light.png" srcset="/figures/elements-work-stacktrace-mono-long.light.png 2x" alt="一个窄的等宽跟踪，其很长的错误消息换行">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-stacktrace-mono-long.dark.png" srcset="/figures/elements-work-stacktrace-mono-long.dark.png 2x" alt="一个窄的等宽跟踪，其很长的错误消息换行">
<figcaption><code>mono</code> 中的长消息。</figcaption>
</figure>

**构建它：** `tern.ui.node("stacktrace", { error = …, frames = … })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `error` | `{ type?, message? }` | 无 | 错误。头部显示类型和消息（`mono`：`Type: message`）。 |
| `frames` | 帧数组 | `[]` | 堆栈，最内层在前。 |
| `frames[].fn` | string | `""` | 函数（为空时是 `<anonymous>`）。 |
| `frames[].file` | string | `""` | 文件路径，按程序所知的方式；相对路径会相对于窗格目录打开。 |
| `frames[].line` | integer | 无 | 从 1 开始的行。 |
| `frames[].col` | integer | 无 | 从 1 开始的列（`mono`、`split` 的代码头部以及打开链接会显示它）。 |
| `frames[].app` | boolean | `true` | 你的代码（`true`）还是库的（`false`：在 `frames` 中折叠，其他地方暗淡）。 |
| `frames[].code` | `{ start?, lines, line? }` | 无 | `split` 的源码摘录：它的第一行行号（默认 1）、它的各行，以及要标记的行（默认是该帧的 `line`）。 |
| `selected` | integer | 第一个应用帧 | 选中帧的索引。变化优先于用户上一次的挑选。 |
| `lang` | string | 按第一段摘录的文件名 | 摘录高亮所用的语言（`typescript`、`rust`、……）。 |
| `variant` | `"frames"` \| `"split"` \| `"mono"` | `"frames"` | 外观。 |

**子节点：** 无（忽略）。

**事件：** 点击帧 `item` 时发送 `select { id, item }`（它的索引；它会立即显示为选中）；双击时发送 `activate { id, item }`，就像 Tern 把它的文件打开到它的行一样。库折叠和 Copy 是局部的，不发送任何东西。在以 `listen: false` 打开（或关闭）的界面上，点击不会选中也不会发送任何东西；折叠、Copy 和打开文件仍然有效。外加节点上的通用 `actions`。

**键盘：** 跟踪永不获取焦点。通过设置 `selected`（用 ↑↓ 遍历各帧）从你的按键驱动选择，并在 Enter 时自己打开一帧（发送宿主的 open，或复用你为 `activate` 做的事）。

**样式：**

```html
<div class="sf sf-stacktrace" data-id="…" data-variant="frames">
	<div class="sf-st-head" data-variant="frames">
		<span class="sf-st-ic" aria-hidden="true"><svg class="ico">…</svg></span>
		<div class="sf-st-title">
			<span class="sf-st-type">TypeError</span>
			<span class="sf-st-msg">Cannot read properties of undefined</span>
		</div>
		<button class="sf-st-copy sf-button" data-variant="quiet" data-size="sm" data-act="copy" aria-label="Copy trace"></button>
	</div>
	<div class="sf-st-body">
		<!-- frames -->
		<div class="sf-st-frames" role="listbox">
			<div class="sf-st-frame [sel]" data-frame="0" role="option" aria-selected="true">
				<span class="sf-st-fn">resolveUser</span>
				<span class="sf-st-loc"><span class="dir">src/auth/</span><span class="name">session.ts</span><span class="pos">:42</span></span>
			</div>
			<div class="sf-st-fold [open]">
				<div class="sf-st-fold-head" role="button" data-fold="1" aria-expanded="false">
					<span class="sf-chev"></span><span class="sf-st-fold-label">2 library frames</span>
				</div>
				<div class="sf-st-fold-body"><div class="sf-st-frame lib" data-frame="1">…</div></div>
			</div>
		</div>
		<!-- split -->
		<div class="sf-st-split">
			<div class="sf-st-list" role="listbox">
				<div class="sf-st-frame [lib] [sel]" data-frame="0"><span class="sf-st-fn"></span><span class="sf-st-at">session.ts:42</span></div>
			</div>
			<div class="sf-st-code">
				<div class="sf-st-nocode [sf-hidden]">No source for this frame</div>
				<div class="sf-st-pane [sf-hidden]" data-pane="0">
					<div class="sf-st-path"><span class="sf-st-loc">…</span></div>
					<div class="sf-st-lines">
						<div class="sf-st-ln [err]"><span class="sf-st-gut">42</span><span class="sf-st-lt"><span class="tk-keyword">return</span> …</span></div>
					</div>
				</div>
			</div>
		</div>
		<!-- mono -->
		<div class="sf-st-frame mono [lib] [sel]" data-frame="0">at resolveUser (src/auth/session.ts:42:13)</div>
	</div>
	<div class="sf-st-foot"><!-- mono: the Copy button --></div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-stacktrace`、`[data-variant='frames' \| 'split' \| 'mono']` |
| 头部 | `.sf-st-head`、`.sf-st-ic`、`.sf-st-title`、`.sf-st-type`、`.sf-st-msg`、`.sf-st-copy`（内部，可能变化） |
| 一帧 | `.sf-st-frame[data-frame='<index>']` 配合 `.sel`、`.lib`、`.mono`；`.sf-st-fn`、`.sf-st-loc`（`.dir`、`.name`、`.pos`）、`.sf-st-at`（内部，可能变化） |
| 库折叠 | `.sf-st-frames`、`.sf-st-fold`（`.open`）、`.sf-st-fold-head`、`.sf-st-fold-label`、`.sf-st-fold-body`（内部，可能变化） |
| 分栏 | `.sf-st-split`、`.sf-st-list`、`.sf-st-code`、`.sf-st-nocode`、`.sf-st-pane`、`.sf-st-path`、`.sf-st-lines`、`.sf-st-ln`（`.err`）、`.sf-st-gut`、`.sf-st-lt` 配合高亮器的 `.tk-*`（内部，可能变化） |
| 脚部 | `.sf-st-foot`（内部，可能变化） |

变量：节点上的 `--st-row` 是一行 `mono` 以及一行库折叠的高度（24px）。折叠和 `split` 代码面板以动画入场；在减少动效时和在静止视图（`.sf-still`）中停止。

## `checklist`

一个按阶段组织的待办列表，以三种呈现之一从数据绘制。omp 用它作为待办工具（`full`）、编辑器上方的胶囊（`hud`）以及回合结束提醒（`reminder`）。在插件中它适合一份发布清单、一个迁移计划、任何分阶段的进度。

**条目。** 每个条目有一个 `status`：`pending`（一个空心圆环）、`active`（圆环中一个脉动的点，文本强调）、`done`（一个勾，文本删除线）、`dropped`（一条横线，删除线，暗淡）或 `blocked`（一个警告三角形；它的备注用警告色）。未知状态按 `pending` 绘制。一个阶段的进度统计 `done` 和 `dropped` 条目。

**`full`**（默认）。每个阶段是一行，带一个进度圆环、它的标题和 `done/total`，然后是它的条目。一个没有标题的单一阶段会去掉它的行。已完成的阶段折叠到它那一行；阶段上的 `collapsed` 会覆盖这一点。点击（或 Enter/Space）一个阶段行会在局部折叠或展开它，在节点存在期间按阶段 id 记住。没有 `id` 的阶段共享一个折叠状态。

**`hud`。** 右边缘的一个胶囊按钮：总体圆环、第一个 `active` 条目的文本（否则第一个 `pending`；否则"All done"或"Todos"）以及 `done/total`。点击会在胶囊上方打开或关闭一个弹出层（`.sf-ck-pop`），其中容纳 `full` 列表，并发送 `activate { id, item = "hud" }`。

**`reminder`。** 一个头部按钮：一个警告图标、"`N todos still open`"（未完成指 `pending`、`active` 或 `blocked`）、`note` 和一个尖角。点击只展开那些未完成的条目。

自上次绘制以来变为 `done` 的条目会得到一次 `.fresh`：勾会缩放进入，删除线会画出，之后的再次重绘不会重复。把更新作为新的 `phases` 发送到同一节点上以保持这一点。

**构建它：** `tern.ui.node("checklist", { mode = …, phases = { … } })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `phases` | 阶段数组 | `[]` | 列表。 |
| `phases[].id` | string | `""` | 阶段 id；作为局部折叠的 key。 |
| `phases[].title` | text | 无 | 阶段标题。 |
| `phases[].items` | 条目数组 | `[]` | 条目（没有 `id` 的条目会被跳过）。 |
| `phases[].collapsed` | boolean | 完成时折叠 | 初始折叠状态。 |
| `items[].id` | string | 必需 | 条目 id；作为 `.fresh` 动画的 key。 |
| `items[].text` | text | `""` | 条目文本。 |
| `items[].status` | `"pending"` \| `"active"` \| `"done"` \| `"dropped"` \| `"blocked"` | `"pending"` | 条目状态。 |
| `items[].note` | text | 无 | 条目下方的一行。 |
| `mode` | `"full"` \| `"hud"` \| `"reminder"` | `"full"` | 呈现方式；同时也是节点上的一个类。 |
| `note` | text | 无 | 仅 `reminder`：计数之后的文本（"reminder 1/3"）。 |

**子节点：** 无（忽略）。

**事件：** 点击 `hud` 胶囊时发送 `activate { id, item = "hud" }`。阶段折叠和提醒展开是局部的，不发送任何东西。

**样式：**

```html
<!-- full -->
<div class="sf sf-checklist full" data-id="…" role="group" aria-label="Todos, 3 of 7 done">
	<div class="sf-ck-phase [done] [folded]">
		<div class="sf-ck-ph" role="button" tabindex="0" aria-expanded="true">
			<svg class="sf-ring [full]"><circle class="tr"/><circle class="fl"/></svg>
			<span class="t">Ship</span><span class="n">2/3</span>
		</div>
		<div class="sf-ck-items">
			<div class="sf-ck-item st-done [fresh]">
				<span class="sf-ck-g"><!-- check / dash / warn / <i class="dot"> --></span>
				<span class="sf-ck-t">Tag the release</span>
				<div class="sf-ck-note">waiting on CI</div>
			</div>
		</div>
	</div>
</div>
<!-- hud -->
<div class="sf sf-checklist hud [open]">
	<button class="sf-ck-pill" aria-expanded="false"><svg class="sf-ring">…</svg><span class="t">Tag the release</span><span class="n">3/7</span></button>
	<div class="sf-ck-pop [sf-hidden]"><!-- the full list --></div>
</div>
<!-- reminder -->
<div class="sf sf-checklist reminder [open]">
	<div class="sf-ck-rh" role="button" tabindex="0"><span class="ic"><!-- warn --></span><span class="t">4 todos still open</span><span class="n">reminder 1/3</span><span class="sf-chev"></span></div>
	<div class="sf-ck-items"><!-- open items --></div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-checklist` |
| 呈现 | `.sf-checklist.full`、`.hud`、`.reminder`；`.open`（弹出层或提醒打开） |
| 阶段 | `.sf-ck-phase`（`.done`、`.folded`）、`.sf-ck-ph` 含 `.t`、`.n`（内部，可能变化） |
| 进度圆环 | `.sf-ring`（完成时为 `.full`）、`.sf-ring .tr`、`.sf-ring .fl`（内部，可能变化） |
| 条目 | `.sf-ck-items`、`.sf-ck-item.st-<status>`、`.sf-ck-item.fresh`（内部，可能变化） |
| 条目的各部分 | `.sf-ck-g`（活动时带 `.dot`）、`.sf-ck-t`、`.sf-ck-note`（内部，可能变化） |
| HUD | `.sf-ck-pill` 含 `.t`、`.n`；`.sf-ck-pop`（内部，可能变化） |
| 提醒 | `.sf-ck-rh` 含 `.ic`、`.t`、`.n`、`.sf-chev`（内部，可能变化） |

圆环的填充是一个内联设置的 `stroke-dasharray`。弹出、划出、弹出层和活动点的动效在减少动效时和在静止视图中停止。

```lua
local ui = tern.ui

local phases = {
	{ id = "build", title = "Build", items = {
		{ id = "b1", text = "Compile", status = "done" },
		{ id = "b2", text = "Test", status = "done" },
	} },
	{ id = "ship", title = "Ship", items = {
		{ id = "s1", text = "Write the changelog", status = "done" },
		{ id = "s2", text = "Tag the release", status = "active" },
		{ id = "s3", text = "Publish", status = "blocked", note = "waiting on approval" },
		{ id = "s4", text = "Announce", status = "pending" },
		{ id = "s5", text = "Update the old docs", status = "dropped" },
	} },
}

ui.node("col", { gap = "md" }, {
	ui.node("checklist", { mode = "full", phases = phases }),
	ui.node("checklist", { mode = "hud", phases = phases }),
	ui.node("checklist", { mode = "reminder", note = "reminder 1/3", phases = phases }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-checklist.light.png" srcset="/figures/elements-work-checklist.light.png 2x" alt="同一份待办列表的三种呈现方式：一个完整列表，含一个已折叠且完成的 Build 阶段和一个打开的 Ship 阶段，显示 done、active、blocked、pending 和 dropped 条目；一个 HUD 胶囊，文字为 Tag the release 4/7；以及一条提醒行，文字为 3 todos still open, reminder 1/3">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-checklist.dark.png" srcset="/figures/elements-work-checklist.dark.png 2x" alt="同一份待办列表的三种呈现方式：一个完整列表，含一个已折叠且完成的 Build 阶段和一个打开的 Ship 阶段，显示 done、active、blocked、pending 和 dropped 条目；一个 HUD 胶囊，文字为 Tag the release 4/7；以及一条提醒行，文字为 3 todos still open, reminder 1/3">
<figcaption>同一批阶段的 <code>full</code>、<code>hud</code> 和 <code>reminder</code>。Build 已完成，所以折叠到它那一行。</figcaption>
</figure>

## `message`

对话中的一条消息。节点绘制一条聊天消息的框架（谁写的、什么时候、他们的头像、人们留下的表情回应、一行悬停操作以及一行状态），它的子节点是正文：一段散文用 `md`，一个代码块用 `code`，图像、一张 `tool` 卡片，任何东西。一个类型覆盖聊天的三种外观，由 `variant` 选择：

- **`auto`**（默认）是智能体聊天，正如 omp 的 Reader 绘制的那样：本地用户的消息（`side = "end"`）位于右侧，在一个强调色着色的气泡中；其他人的消息以纯散文横贯整行，位于一个小头像、名字和时间之下。
- **`bubble`** 是信使：两侧都有气泡，起始侧的气泡旁边有头像，气泡下方是表情回应胶囊，本地用户的消息下方是状态。
- **`flat`** 是团队话题（Slack、Linear 评论）：每一行都从左侧开始，带一个 32px 头像、名字和时间，文本在它们下方；该行在指针悬停时着色，它的操作浮动在行的右上角。

当一侧是智能体时用 `auto`，当人们互相对话时用 `flat`，对于类似手机信使的场景用 `bubble`。把消息放在一个没有间隙的 `col` 中：每条消息与它前一条保持自己的距离（12px，`continued` 时为 2px）。

| 变体 | 外观 | 适用场景 |
| --- | --- | --- |
| `auto` | 结束侧：右侧一个强调色着色的气泡（浅色 13%，深色 24%），宽度最多为 78% 或 560px，圆角 18，带一个 6px 的尾角。起始侧：纯正文横贯宽度，位于一个 20px 头像、名字（字重 550）和等宽 `--t3` 的时间之下 | 智能体聊天：用户提问，智能体用散文、代码和工具卡片作答 |
| `bubble` | 两侧都有气泡：结束侧在右侧，强调色着色，起始侧是柔和的灰色（`--t1` 在 6.5%/8.5%），旁边是一个 28px 头像，名字在它上方；气泡下方是表情回应；连续的气泡收紧它们那一侧的圆角 | 信使、支持聊天、任何类似手机的场景 |
| `flat` | 行从左侧开始：一个 32px 头像、名字和时间，正文在它们下方；该行在指针悬停时着色（`--sf-shade`）；连续的行在悬停时于边栏显示它们的时间；操作浮动在行右上角一个小型 `--pop-bg` 工具栏中 | 团队话题、评论、评审讨论 |

**侧。** `side = "end"` 标记本地用户的消息。在 `auto` 和 `bubble` 中它们占右侧并带一个强调色着色的气泡，不显示头部（用户知道他们是谁），并把 `time` 放进脚部，除非有 `status` 取而代之。在 `flat` 中侧不改变任何东西：每一行都从左侧读取。

**连续段。** `continued = true` 表示这条消息与前一条作者相同：它去掉头部和头像（列仍在，所以整段保持对齐），比前一条低 2px，并在 `bubble` 中收紧它那一侧气泡的圆角。在 `flat` 中，连续的行在悬停时于头像边栏显示它的 `time`。

**头像。** `avatar` 指定节点的某个子节点（一个 [`avatar`](data.md#avatar) 节点，或一个 `icon` 或 `image`）；它被绘制在头像槽中，大小由变体决定（`auto` 中 20px，`bubble` 中 28px，`flat` 中 32px），并且不属于正文。在 `auto` 中该槽位于名字旁边；在 `bubble` 和 `flat` 中它位于左列顶部。`auto` 和 `bubble` 中的结束侧消息会隐藏它。

**表情回应。** `reactions` 列出正文下方的胶囊：`text`（一个 emoji 或字形，也是该表情回应的身份）、`count`（有多少人回应，包含本地用户）和 `on`（本地用户是其中之一）。点击会立刻翻转胶囊，把用户计入或移出，并发送 `change { value = text, on }`；翻转按节点的 `key` 和胶囊的文本记住，所以它能在以新 id 重建后幸存，直到你的下一帧改动该表情回应的 `on`，那会再次胜出。请把事件镜像到 `on` 和 `count`。

**操作。** `actions` 是这个类型自己的图标按钮列表，位于脚部（在 `flat` 中是一个浮动在行右上角的小工具栏），而不是通用的 `{ click, menu }` 对象。它们在指针位于消息上时显示，或在使用 `reveal = "always"` 时总是显示（智能体聊天中最新的一条回答）。点击会像点击操作那样运行该 act（见 [元素](index.md)）：`copy` 复制消息的文本（即其子节点的文本：`md` 为 Markdown 源码）并显示 Copied，内置操作（`open`、`toggle`、`zoom`、`select`、`activate`）的行为与它们在别处一样，任何其他 act 发送 `action { act }`。没有 `icon` 时，一个 act 绘制它通常的图标（`copy`、`retry`/`regenerate`/`refresh` ↻、`edit`、`share`、`rewind`，其他任何为 `more` ⋯）；没有 `title` 时，工具提示是首字母大写的 act。

**状态。** `status` 是消息下方一行安静的等宽文本（"Read 14:03"、"Delivered"、"Edited"）。`pending = true` 会让它闪烁，并在结束侧使气泡变暗：这条消息还在路上。

```lua
local ui = tern.ui

local function message(m, prev)
	local same = prev and prev.author == m.author
	local kids = {}
	if not same and m.author ~= me then
		kids[#kids + 1] = ui.node("avatar", { id = m.id .. ".av", text = m.author, size = "sm" })
	end
	kids[#kids + 1] = ui.node("md", { text = m.text })
	return ui.node("message", {
		key = m.id,
		side = m.author == me and "end" or "start",
		author = m.author,
		time = m.time,
		continued = same,
		avatar = (not same and m.author ~= me) and (m.id .. ".av") or nil,
		reactions = m.reactions, -- { { text = "♥", count = 2, on = true } }
		actions = m.author == "omp" and {
			{ act = "copy" },
			{ act = "retry", title = "Regenerate" },
		} or nil,
		reveal = m.last and "always" or nil,
		status = m.author == me and m.read and ("Read " .. m.read) or nil,
		pending = m.sending,
	}, kids)
end

-- in the block's event handler
if ev.ev == "change" and ev.id:match("^msg") then
	toggle_reaction(ev.id, ev.value, ev.on)
elseif ev.ev == "action" and ev.act == "retry" then
	regenerate(ev.id)
end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-message.light.png" srcset="/figures/elements-work-message.light.png 2x" alt="一个智能体聊天：用户的问题在右侧一个强调色着色的气泡中；omp 的回答以纯散文位于它的小标志、名字和时间之下；一条连续的回答带一个 shell 代码块，以及一行复制、重新生成和更多按钮；然后是用户在气泡中的回复，下方是一个闪烁的 Sending…">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-message.dark.png" srcset="/figures/elements-work-message.dark.png 2x" alt="一个智能体聊天：用户的问题在右侧一个强调色着色的气泡中；omp 的回答以纯散文位于它的小标志、名字和时间之下；一条连续的回答带一个 shell 代码块，以及一行复制、重新生成和更多按钮；然后是用户在气泡中的回复，下方是一个闪烁的 Sending…">
<figcaption><code>auto</code>：用户在右侧的气泡中，智能体以纯散文呈现并带其操作。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-message-bubble.light.png" srcset="/figures/elements-work-message-bubble.light.png 2x" alt="一个信使：Sarah 的头像旁边两个灰色气泡，第一个下方一个带 2 的爱心胶囊，第二个下方是点赞和庆祝胶囊，庆祝胶囊以高亮显示为用户自己的；然后在右侧两个强调色着色的气泡，第二个的圆角作为续接而收紧，下方是 Read 14:03">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-message-bubble.dark.png" srcset="/figures/elements-work-message-bubble.dark.png 2x" alt="一个信使：Sarah 的头像旁边两个灰色气泡，第一个下方一个带 2 的爱心胶囊，第二个下方是点赞和庆祝胶囊，庆祝胶囊以高亮显示为用户自己的；然后在右侧两个强调色着色的气泡，第二个的圆角作为续接而收紧，下方是 Read 14:03">
<figcaption><code>bubble</code>：两侧都有气泡，表情回应以及一个已读状态。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-message-flat.light.png" srcset="/figures/elements-work-message-flat.light.png 2x" alt="一个团队话题：Sarah Moss 的头像、名字和时间位于两行文本之上；然后是 omp 的标志、名字和时间，位于一行 Markdown 和一个代码块之上，下方两个表情回应胶囊，行右上角一个浮动工具栏，含添加回应、回复、复制和更多">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-message-flat.dark.png" srcset="/figures/elements-work-message-flat.dark.png 2x" alt="一个团队话题：Sarah Moss 的头像、名字和时间位于两行文本之上；然后是 omp 的标志、名字和时间，位于一行 Markdown 和一个代码块之上，下方两个表情回应胶囊，行右上角一个浮动工具栏，含添加回应、回复、复制和更多">
<figcaption><code>flat</code>：按作者分组的行，操作浮动在行上方。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-message-mono.light.png" srcset="/figures/elements-work-message-mono.light.png 2x" alt="终端等宽字体下的智能体聊天：右侧气泡中一个问题，然后是 omp 的回答，含一个项目符号列表以及复制和重新生成按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-message-mono.dark.png" srcset="/figures/elements-work-message-mono.dark.png 2x" alt="终端等宽字体下的智能体聊天：右侧气泡中一个问题，然后是 omp 的回答，含一个项目符号列表以及复制和重新生成按钮">
<figcaption>在等宽区域中，消息在终端的字体里保持它们的形态。</figcaption>
</figure>

**构建它：** `tern.ui.node("message", { … }, { avatar, …body })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"auto"` \| `"bubble"` \| `"flat"` | `"auto"` | 外观（见上表）。未知值按 `auto` 读取。 |
| `side` | `"start"` \| `"end"` | `"start"` | `end` 是本地用户：在 `auto` 和 `bubble` 中为右侧和强调色气泡。 |
| `author` | string | 无 | 头部中的名字。 |
| `time` | string | 无 | 头部中的时间，等宽（`"14:02"`、`"Yesterday"`）；在结束侧的 `auto`/`bubble` 消息上，没有 `status` 时它显示在脚部；在连续的 `flat` 行中，它在悬停时显示于边栏。 |
| `avatar` | string | 无 | 绘制在头像槽中的子节点的 id（一个 `avatar` 节点，或一个 `icon` 或 `image`）。找不到 id 时不绘制头像，并把该子节点留在正文中。 |
| `continued` | boolean | `false` | 与前一条消息作者相同：没有头部，没有头像，距离它 2px。 |
| `reactions` | `{ text, count?, on? }` 数组 | `[]` | 表情回应胶囊：`text` 一个 emoji 或字形（它的身份；没有它的条目会被跳过）、`count`（整数 ≥ 0，默认 0；为 0 时隐藏）包括本地用户在内有多少人回应、`on`（布尔，默认 `false`）本地用户是否已回应。 |
| `actions` | `{ act, icon?, title? }` 数组 | `[]` | 悬停时显示的图标按钮：`act` 点击时运行的操作（没有它的条目会被跳过）、`icon` 任何 Tern 图标名（否则是该 act 自己的，见操作一节）、`title` 工具提示和无障碍名称（否则是首字母大写的 act）。 |
| `reveal` | `"hover"` \| `"always"` | `"hover"` | 操作何时显示；`always` 让它们保持显示（最新的一条回答）。 |
| `status` | string | 无 | 消息下方一行安静的等宽文本（"Read 14:03"、"Delivered"）。 |
| `pending` | boolean | `false` | 还在路上：状态闪烁，结束侧的气泡变暗。 |
| `key` | string | 节点 id | 兄弟节点之间的身份；表情回应的翻转在相同父节点下按此 key 记住。 |

**子节点：** `avatar` 子节点进入头像槽；其他每个子节点都是正文，按顺序绘制，彼此间隔 8px（任意类型：`md`、`code`、`image`、`tool`、由 `attachment` 组成的 `row`）。没有正文字节点的消息只绘制它的头部和胶囊。

**事件：** 用户翻转一个表情回应胶囊时发送 `change { id, value, on }`（`value` 是胶囊的文本）；当用户点击一个 act 不是内置操作的操作时发送 `action { id, act, value?, mods? }`（`name=value` 形式的 act 会把 `value` 单独发送，和到处一样）。`copy` 不发送任何东西：Tern 复制消息的文本。以 `listen: false` 关闭或打开的界面会绘制胶囊和按钮，但既不翻转也不发送任何东西。

**键盘：** 无；消息永不获取焦点，它的按钮把按键留给程序。通过属性驱动键盘所做的事：把你用某个按键切换的表情回应放进 `reactions`（`on`、`count`），用 `reveal = "always"` 显示你光标所在消息的操作。

**样式：**

```html
<div class="sf sf-message [continued] [has-av] [reveal] [pending]" data-id="…"
	data-variant="auto" data-side="start" role="article">
	<div class="sf-msg-av">
		<div class="sf-msg-pic"><!-- the avatar child --></div>
		<span class="sf-msg-stamp" aria-hidden="true">14:02</span>
	</div>
	<div class="sf-msg-head">
		<span class="sf-msg-author">omp</span>
		<span class="sf-msg-time">14:02</span>
	</div>
	<div class="sf-msg-body"><!-- the other children --></div>
	<div class="sf-msg-reacts" role="group" aria-label="Reactions">
		<button class="sf-msg-react on" aria-pressed="true" aria-label="🎉 3" data-i="0">
			<span class="sf-msg-emoji">🎉</span><span class="sf-msg-count">3</span>
		</button>
	</div>
	<div class="sf-msg-foot">
		<div class="sf-msg-acts" role="toolbar" aria-label="Message actions">
			<button class="sf-msg-act" data-act="copy" title="Copy" aria-label="Copy"><svg class="ico">…</svg></button>
		</div>
		<span class="sf-msg-status [sf-fx-shimmer]">Read 14:03</span>
	</div>
</div>
```

没有内容可显示的部分带 `.sf-hidden`。

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-message`、`[data-variant='auto' \| 'bubble' \| 'flat']`、`[data-side='start' \| 'end']` |
| 状态 | `.sf-message.continued`、`.has-av`（绘制了头像子节点）、`.reveal`（操作总是显示）、`.pending` |
| 头像列、槽、边栏时间 | `.sf-msg-av`、`.sf-msg-pic`、`.sf-msg-stamp`（内部，可能变化） |
| 头部、名字、时间 | `.sf-msg-head`、`.sf-msg-author`、`.sf-msg-time`（内部，可能变化） |
| 正文（`auto`/`bubble` 中的气泡） | `.sf-msg-body`（内部，可能变化） |
| 表情回应胶囊 | `.sf-msg-reacts`、`.sf-msg-react`（`.on`）、`.sf-msg-emoji`、`.sf-msg-count`（内部，可能变化） |
| 脚部、操作、状态 | `.sf-msg-foot`、`.sf-msg-acts`、`.sf-msg-act[data-act]`、`.sf-msg-status`（内部，可能变化） |

节点上的变量：`--msg-bubble`（结束侧气泡的填充）、`--msg-other`（`bubble` 中起始侧气泡的填充）、`--msg-av`（头像列的宽度和头像的大小）。消息以一段短暂的上升和淡入到达；它、悬停淡入以及待处理的闪烁在减少动效时和在静止视图（`.sf-still`）中停止。

## `suggestions`

用户接下来可以问的东西，每一个都通过一次点击发送：在智能体答案下方、在空聊天中、在错误之后。节点绘制这些条目并说明哪一个被点击了；程序把文本放进编辑器或直接发送它。

**变体。** `variant` 选择外观：

- `chips`（默认）：可换行的胶囊，每个前面有一个星芒（或该条目的 `icon`）。用于少数几个短提示。条目的 `detail` 是它的工具提示。
- `rows`：整宽的行，前面是一个 `›`（或该条目的 `icon`），`detail` 以柔和色跟在文本之后，右侧有一个数字键帽 1–9（或该条目自己的 `keys`）。用于程序同时把提示绑定到按键的场景。
- `cards`：一个两列的小卡片网格，文本位于柔和的 `detail` 之上（选择它的理由）。条目的 `icon` 显示在它的左上角。

条目交错到达，并在指针悬停时略微抬起（两者在减少动效时都没有）。长文本以省略号结束：在胶囊和行中在一行之后，在卡片中在两行之后。

```lua
local ui = tern.ui

ui.node("suggestions", {
	id = "next",
	variant = "rows",
	items = {
		{ id = "explain", text = "Explain this error" },
		{ id = "test", text = "Write a test for resolveUser" },
		{ id = "lint", text = "Fix the 3 lint warnings", detail = "src/user.ts" },
	},
})

-- in the block's event handler
if ev.ev == "activate" and ev.id == "next" then
	send(prompts[ev.item])
end
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-suggestions.light.png" srcset="/figures/elements-work-suggestions.light.png 2x" alt="三组建议。带蓝色星芒的胶囊：Explain this error、Write a test、Fix lint、Summarize。以尖角开头、右侧带数字键帽 1、2、3 的行：Explain this error、Write a test for resolveUser、Fix the 3 lint warnings，带柔和的 src/user.ts。一个两列卡片网格，标题位于柔和的理由之上：Explain the TypeError、Write a test for resolveUser、Fix lint 3 warnings、Open PR branch is ahead 2">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-suggestions.dark.png" srcset="/figures/elements-work-suggestions.dark.png 2x" alt="三组建议。带蓝色星芒的胶囊：Explain this error、Write a test、Fix lint、Summarize。以尖角开头、右侧带数字键帽 1、2、3 的行：Explain this error、Write a test for resolveUser、Fix the 3 lint warnings，带柔和的 src/user.ts。一个两列卡片网格，标题位于柔和的理由之上：Explain the TypeError、Write a test for resolveUser、Fix lint 3 warnings、Open PR branch is ahead 2">
<figcaption><code>chips</code>、<code>rows</code> 和 <code>cards</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-suggestions-long.light.png" srcset="/figures/elements-work-suggestions-long.light.png 2x" alt="长文本的三种外观：一个胶囊，其长问题以省略号结束，旁边是短的 Retry 和 Show the stack trace 胶囊；一些行，其长文本和路径被截断，其中一个带 Command R 键帽；一些卡片，其长标题和理由换成两行，其中一个带分支图标">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-suggestions-long.dark.png" srcset="/figures/elements-work-suggestions-long.dark.png 2x" alt="长文本的三种外观：一个胶囊，其长问题以省略号结束，旁边是短的 Retry 和 Show the stack trace 胶囊；一些行，其长文本和路径被截断，其中一个带 Command R 键帽；一些卡片，其长标题和理由换成两行，其中一个带分支图标">
<figcaption>等宽区域中的长文本和短文本，带一个条目自己的 <code>keys</code> 和 <code>icon</code>。</figcaption>
</figure>

**构建它：** `tern.ui.node("suggestions", { variant = …, items = { … } })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"chips"` \| `"rows"` \| `"cards"` | `"chips"` | 外观（见上表）。 |
| `items` | `{ id?, text, detail?, icon?, keys? }` 数组 | `[]` | 这些建议，按顺序。没有 `text` 的条目会被跳过。 |
| `items[].id` | string | 条目的 `text` | `activate` 所指的名称。 |
| `items[].text` | string | 必需 | 显示出来的提示。 |
| `items[].detail` | string | 无 | `rows`：以柔和色跟在文本之后；`cards`：它下方的柔和色行；`chips`：工具提示。 |
| `items[].icon` | string（图标名） | `sparkles`（chips）、`›`（rows）、无（cards） | 前置图标。 |
| `items[].keys` | 键名数组 | `rows`：条目的编号，1–9 | 仅 `rows`：右侧的键帽，按 `kbd` 的方式绘制；`[]` 表示没有。 |

**子节点：** 无（忽略）。

**事件：** 点击一个条目时发送 `activate { id, item }`（`item` = 它的 `id`，否则它的 `text`）。界面关闭或以 `listen: false` 打开时不发送。外加节点上的通用 `actions`。

**键盘：** 节点永不获取焦点。提供按键的程序（`rows` 的数字）自己绑定它们并像 `activate` 那样行动；键帽只是显示它们。

**样式：**

```html
<div class="sf sf-suggestions" data-id="…" data-variant="rows" role="list">
	<div class="sf-sug" role="listitem" data-item="lint" style="--i: 2">
		<span class="sf-sug-ic"><svg class="ico">…</svg></span>
		<span class="sf-sug-body">
			<span class="sf-sug-text">Fix the 3 lint warnings</span>
			<span class="sf-sug-detail">src/user.ts</span>
		</span>
		<span class="sf-sug-keys kbds"><span class="kbd">3</span></span>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-suggestions`、`[data-variant='chips' \| 'rows' \| 'cards']` |
| 一个条目 | `.sf-sug[data-item='<id>']` |
| 图标、文本、详情 | `.sf-sug-ic`、`.sf-sug-body`、`.sf-sug-text`、`.sf-sug-detail`（内部，可能变化） |
| 键帽（`rows`） | `.sf-sug-keys.kbds > .kbd`（内部，可能变化） |

变量：条目上的 `--i` 是它的索引（最多 12），用于让入场交错。入场和抬起在减少动效时和在静止视图（`.sf-still`）中停止。

## `questions`

一份问卷：带选项的问题，一次一步地回答。当一个程序或智能体在继续之前需要做出决定时使用它：接下来构建什么、包含哪些部分、一个截止日期。转录中一个带若干选项的单一问题用 `variant = "inline"`；一份简短的调查用 `steps`（默认）或 `list`。对于自由形式的表单请用 `el` 控件；对于一个是/否的问题，用两个按钮。

**条目。** 每个问题有一个 `id`、一个 `prompt`、一个可选的 `description`、`choices`（`{ value, label, detail? }`，或一个裸字符串同时作为值和标签），以及三个标志：`multi`（可选多个：用勾选框而不是单选项）、`required`（没有 Skip；Next 和 Submit 等待答案）和 `other`（`{ placeholder }`：一个自由文本答案）。前九个选项会把它们的编号显示为键帽，这样程序可以从键盘接收 `1`–`9`。

**其他。** 自由文本答案是一个 `input` 子节点，`key = "<question id>.other"`，在问题的选项显示期间绘制在它们下方（否则不绘制）。程序像对待任何 `input` 一样拥有它的文本，并把它镜像到 `answers`（一个不匹配任何选项值的文本答案会在摘要中按该文本绘制）。

**变体。** `variant` 选择外观：

| 变体 | 外观 | 适用场景 |
| --- | --- | --- |
| `steps` | 每个问题一张卡片，进度、选项卡片、Back / Skip / Next | 一份能获得用户注意力的简短调查 |
| `inline` | 提示、带键的胶囊、提示行，位于流程之中 | 智能体在转录中途提出的一个快速问题 |
| `list` | 每个问题都显示；已回答的折叠为"✓ prompt · answer" | 若干个用户可按任意顺序回答的问题 |

- **`steps`**（默认）：每个问题一张卡片。分段进度和"2 of 4"、提示（必答时带一个红色 `*`）和描述、选项卡片（一个单选框或勾选框、标签、详情、键帽）、Other 字段，然后是 Back、Skip（仅在非必答时）和 Next，在最后一步会变成 Submit（或 `submit` 标签）。
- **`inline`**：紧凑，位于流程之中。一个星芒和提示（有更多问题时显示"2/3"）、带键的胶囊（`multi` 时在已选项的标签后加一个勾）、Other 字段以及一行提示（`hint`，否则推导："1–3 picks · or type an answer · skip to leave it"）。没有按钮：程序接收按键。
- **`list`**：按顺序列出每个问题。当前的那个（`step`）显示它的胶囊和 Other 字段；已回答的折叠为一行，一个绿色勾、提示和答案（"Delegation"，或标签以", "连接）；未回答的显示它们的编号。点击一个折叠的问题会打开它。脚部在 Submit 旁边统计"2 of 4 answered"。

**局部状态。** 像 `el` 控件一样，指针立即行动，程序随后得知：一次挑选立即显示，Back / Next / Skip 移动步骤，列表行打开。节点在它被绘制期间记住这些。程序从上次发送的值改动的 `step` 或答案会优先于用户的。在关闭的界面上或以 `listen: false` 打开的界面上，什么也不翻转，什么也不发送。

```lua
local ui = tern.ui

ui.node("questions", {
	id = "plan",
	step = 1,
	answers = { dir = "deleg" },
	items = {
		{ id = "dir", prompt = "Direction", required = true,
			choices = { { value = "deleg", label = "Delegation" }, { value = "ask", label = "Question prompts" } } },
		{ id = "detail", prompt = "What should we prototype next?", description = "Pick one, or write your own.",
			other = { placeholder = "Another answer…" },
			choices = {
				{ value = "deleg", label = "Delegation", detail = "Work moving to a specialist" },
				{ value = "ask", label = "Question prompts", detail = "Choices while the UI waits" },
			} },
	},
}, {
	ui.node("input", { key = "detail.other", placeholder = "Another answer…" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-questions.light.png" srcset="/figures/elements-work-questions.light.png 2x" alt="一张问卷卡片，处于第 4 步中的第 2 步：四个进度段中两个已填，提示为 What should we prototype next?，一张选中的 Delegation 选项卡片和一张 Question prompts 卡片带编号键帽，一个空的 Another answer 字段，以及 Back、Skip 和 Next 按钮。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-questions.dark.png" srcset="/figures/elements-work-questions.dark.png 2x" alt="一张问卷卡片，处于第 4 步中的第 2 步：四个进度段中两个已填，提示为 What should we prototype next?，一张选中的 Delegation 选项卡片和一张 Question prompts 卡片带编号键帽，一个空的 Another answer 字段，以及 Back、Skip 和 Next 按钮。">
<figcaption><code>steps</code>：中途的一次单一选择。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-questions-multi.light.png" srcset="/figures/elements-work-questions-multi.light.png 2x" alt="问卷的最后一步：SDK API 和 Book page 已勾选，Lua builders 未勾选，Other 字段内容为 Gallery example，以及 Back、Skip 和 Submit。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-questions-multi.dark.png" srcset="/figures/elements-work-questions-multi.dark.png 2x" alt="问卷的最后一步：SDK API 和 Book page 已勾选，Lua builders 未勾选，Other 字段内容为 Gallery example，以及 Back、Skip 和 Submit。">
<figcaption>最后一步的 <code>steps</code>：一个带 Other 答案的 <code>multi</code> 问题。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-questions-inline.light.png" srcset="/figures/elements-work-questions-inline.light.png 2x" alt="两个内联问题：一个星芒和一个提示位于带键的胶囊之上，Delegation 已选中，还有一行提示；然后是一个必答的 multi 问题，两个胶囊已勾选。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-questions-inline.dark.png" srcset="/figures/elements-work-questions-inline.dark.png 2x" alt="两个内联问题：一个星芒和一个提示位于带键的胶囊之上，Delegation 已选中，还有一行提示；然后是一个必答的 multi 问题，两个胶囊已勾选。">
<figcaption><code>inline</code>：一次带 Other 的单一选择，以及一次必答的 <code>multi</code> 选择。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-questions-list.light.png" srcset="/figures/elements-work-questions-list.light.png 2x" alt="一个包含四个问题的列表：Direction 已回答并折叠为一个勾和 Delegation，How much detail? 打开且 Complete flow 已选中并有一个自由文本字段，Scope 和 Deadline 带编号且等待回答，脚部显示 2 of 4 answered 和 Submit。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-questions-list.dark.png" srcset="/figures/elements-work-questions-list.dark.png 2x" alt="一个包含四个问题的列表：Direction 已回答并折叠为一个勾和 Delegation，How much detail? 打开且 Complete flow 已选中并有一个自由文本字段，Scope 和 Deadline 带编号且等待回答，脚部显示 2 of 4 answered 和 Submit。">
<figcaption><code>list</code>：已回答的问题折叠为一行。</figcaption>
</figure>

**构建它：** `tern.ui.node("questions", { items = { … }, step = …, answers = { … } }, { …other inputs })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `items` | 问题数组 | `[]` | 这些问题（没有 `id` 的会被跳过）。 |
| `items[].id` | string | 必需 | 问题 id：它的事件中的 `item` 以及它在 `answers` 中的 key。 |
| `items[].prompt` | string | `""` | 问题。 |
| `items[].description` | string | 无 | 提示下方的一行。 |
| `items[].choices` | `{ value, label?, detail? }` 数组或字符串 | `[]` | 选项；`label` 默认是 `value`。 |
| `items[].choices[].detail` | string | 无 | 选项卡片上的第二行（仅 `steps`）。 |
| `items[].multi` | boolean | `false` | 多个选择：答案是一个值的数组。 |
| `items[].other` | `{ placeholder? }` \| boolean | 无 | 接受来自 `key` 为 `<id>.other` 的 `input` 子节点的自由文本答案。 |
| `items[].required` | boolean | `false` | 没有 Skip；Next 等待它的答案，Submit 等待每个必答项的答案。 |
| `step` | number | `0` | 当前问题的索引，从 0 开始（钳制到条目范围内）。 |
| `answers` | id → 字符串 \| 字符串数组的对象 | `{}` | 答案：一个选项值、一个值的数组（`multi`）或文本（Other）。 |
| `variant` | `"steps"` \| `"inline"` \| `"list"` | `"steps"` | 外观。 |
| `hint` | string | 推导 | `inline` 的提示行（`""` 隐藏它）。 |
| `submit` | string | `"Submit"` | 最后一步（以及 `list`）的提交标签。 |

**子节点：** 仅限那些正在显示选项的问题的 `input`，其 `key` 为 `<question id>.other`，每个放置在其问题的 Other 槽中；其他子节点不绘制。

**事件：**

| 事件 | 载荷 | 何时 |
| --- | --- | --- |
| `change` | `{ id, item, value }`：`item` 为问题 id，`value` 为新答案（一个选项值，或 `multi` 时的一个数组） | 点击一个选项会挑选（或翻转）一个选项。 |
| `action` | `{ id, act, item }`：`act` = `next`、`back` 或 `skip`，`item` 为它离开的问题 | 点击 Next、Back 或 Skip。 |
| `action` | `{ id, act = "submit", value }`：`value` 为每个答案，用户的答案覆盖 `answers` | 在每个必答问题都已回答时点击 Submit。 |
| `select` | `{ id, item }`：`item` 为问题 id | 在 `list` 中点击另一个问题。 |

**键盘：** 节点永不获取焦点。程序通过属性驱动它：`1`–`9` 挑选当前问题的选项（设置 `answers`），Enter / Tab 移动 `step`，输入进入 Other 的 `input`（`autofocus`、`cursor`）。把 `change` 镜像到 `answers`、把 `action` 镜像到 `step`，以保持程序是所有者。

**无障碍。** 节点是一个 `form`；选项是一组 `radio` 组成的 `radiogroup`（或一组 `checkbox` 组成的 `group`），带 `aria-checked`；`steps` 的进度是一个带 `aria-valuenow` 的 `progressbar`；一个列表问题是一个由其提示命名的 `group`。

**样式：**

```html
<div class="sf sf-questions" data-id="…" data-variant="steps" role="form">
	<div class="q-body">
		<div class="q-top">
			<div class="q-progress" role="progressbar" aria-valuenow="2"><i class="q-seg on"></i><i class="q-seg on"></i><i class="q-seg"></i></div>
			<span class="q-count">2 of 3</span>
		</div>
		<div class="q-head">
			<span class="q-prompt">What should we prototype next?<span class="q-req">*</span></span>
			<span class="q-desc">Pick one, or write your own.</span>
		</div>
		<div class="q-choices" role="radiogroup">
			<div class="q-choice on" role="radio" aria-checked="true">
				<span class="q-mark q-dot"><i class="q-pip"></i></span>
				<span class="q-text"><span class="q-label">Delegation</span><span class="q-detail">Work moving to a specialist</span></span>
				<span class="q-key">1</span>
			</div>
		</div>
		<div class="q-other"><!-- the input keyed detail.other --></div>
		<div class="q-foot"><button class="sf-button">Back</button><span class="q-fill"></span><button class="sf-button">Skip</button><button class="sf-button">Next</button></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-questions`、`[data-variant='steps' \| 'inline' \| 'list']` |
| 主体、进度 | `.q-body`、`.q-top`、`.q-progress`、`.q-seg`（`.on`）、`.q-count`（内部，可能变化） |
| 问题 | `.q-head`、`.q-prompt`、`.q-req`、`.q-desc`、`.q-spark`（`inline`）（内部，可能变化） |
| 选项 | `.q-choices`、`.q-choice`（`.on`；`inline` 和 `list` 中为 `.q-chip`）、`.q-mark`（`.q-dot` 含 `.q-pip`，`.q-box`）、`.q-tick`、`.q-text`、`.q-label`、`.q-detail`、`.q-key`（内部，可能变化） |
| 其他、提示 | `.q-other`、`.q-hint`（内部，可能变化） |
| 一个 `list` 问题 | `.q-q`（`.open`、`.done`）、`.q-num`、`.q-ok`、`.q-sum`（内部，可能变化） |
| 脚部 | `.q-foot`、`.q-fill`；按钮是 `.sf-button`（内部，可能变化） |

选项的过渡在减少动效时和在静止视图（`.sf-still`）中停止。

## `block`

Tern 的命令透镜区块：一条 shell 命令的输出，从终端网格中分流出来，由透镜读取。Tern 创建它；它是为终端设计的，不是为插件视图。你为某个[透镜](../reference/api-host.md)编写的内容是它内部的视图：Tern 把你的视图包在一个 id 为 `native` 的 `col` 中，并把它作为该区块的第一个子节点插入，位于 `raw`（一个带捕获字节的 `ansi` 节点）之前。

当存在 `native` 且 设置 › 终端 › **Native command output** 打开时，区块显示 `native`，否则显示 `raw`；打开或关闭该设置会切换已经显示的区块。用 Native/Raw 切换某个区块会为该区块覆盖该设置：一个局部的、按区块的选择，在节点的兄弟节点之间按 `key` 记住（否则按 id），而不是整个界面范围。删除并以新 id 和相同 key 在相同父节点下添加一个区块会保留该选择；相同 key 在另一个父节点下有独立状态。只有被显示的子节点会被挂载，所以切换会重绘区块。外框保持安静，让区块读起来像命令输出：

- 一条淡淡的 2px 左边缘：悬停时更亮，运行时着为 `--live`，退出失败后着为 `--sf-bad`；
- 右上角一个工具栏（在显示内容的右上角，仅当区块高于窗格时）在悬停或键盘聚焦时出现：透镜标签（图标加上程序，对 `git`、`cargo`、`docker`、`npm`、`kubectl` 等还包括它的子命令，跳过 `NAME=value` 赋值以及 `sudo`、`env`、`time`、`npx`、`uvx` 等包装器），工具提示为输入的 `cmd`；Native/Raw 分段控件（没有原始视图时隐藏）；一个 Copy 按钮；
- 一行柔和的脚部文本，带一个 `exit N` 徽章（非零退出，完成后）以及时长（`took`，完成后，超过一秒）。两者都缺失时脚部隐藏。

复制会运行 `copy` 操作：它把原始输出作为纯文本复制，如同一条捕获宽度的终端所显示的那样。

**构建它：** 由 Tern 构建。它的属性，供参考：

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `cmd` | string | `""` | 输入的那一行；透镜标签的工具提示。 |
| `line` | string | `cmd` | 被识别的那一行；标签由它推导。 |
| `cwd` | string | 无 | 工作目录（Tern 在恢复时使用；不绘制）。 |
| `lens` | string | `""` | 透镜 id（`git.log`、`plugin.k8s.get`）；`data-role` 变为 `lens.<lens>` 并选择图标。插件透镜（`lens.plugin.…`）得到终端图标。 |
| `role` | string | `lens.<lens>` | 覆盖 `data-role`。 |
| `state` | `"running"` \| `"done"` | `"done"` | 设置 `data-state`；除 `"running"` 外都是 `done`。 |
| `exit` | integer | 无 | 退出状态；非零（完成后）会添加 `.failed` 和退出徽章。 |
| `took` | number（毫秒） | 无 | 脚部中的时长（完成后，超过 1000 毫秒）。 |
| `age` | number（毫秒） | 无 | 由 Tern 携带，但区块不绘制它。 |
| `key` | string | 节点 id | 兄弟节点之间的身份；Native/Raw 选择在相同父节点下按此 key 记住。 |

**子节点：** `native`（你的透镜视图，包在一个 `col` 中，透镜还没有视图时缺失）和 `raw`（`ansi`）。原始子节点是 id 为 `raw` 的那个，否则最后一个 `ansi` 子节点；原生子节点是第一个其他子节点。只显示其中一个。

**事件：** 无。没有谁会监听一条已完成的命令，所以 Native/Raw 和 Copy 都是局部的。

**样式：** 这里正是透镜作者限定他们 CSS 作用范围的地方。

```html
<div class="sf sf-block [failed]" data-id="b" data-role="lens.plugin.k8s.get" data-state="done" data-view="native">
	<div class="sf-block-bar">
		<span class="sf-block-lens" title="kubectl get pods -A">
			<span class="sf-block-ic"><!-- icon --></span><span class="lbl">kubectl get</span>
		</span>
		<div class="sf-block-seg" role="group" aria-label="Output">
			<button class="sf-block-opt on" aria-pressed="true">Native</button>
			<button class="sf-block-opt" aria-pressed="false">Raw</button>
		</div>
		<button class="sf-block-copy" aria-label="Copy output"><!-- icon --></button>
	</div>
	<div class="sf-block-body">
		<div class="sf sf-col" data-id="native"><!-- your lens view --></div>
	</div>
	<div class="sf-block-foot">
		<span class="sf-badge" data-tone="error">exit 1</span><span class="sf-block-took">2.4s</span>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 你的透镜的区块 | `.sf-block[data-role='lens.plugin.<plugin>.<lens>']` |
| 运行中 / 已结束 | `.sf-block[data-state='running']` / `[data-state='done']` |
| 退出失败 | `.sf-block.failed` |
| 显示原生或原始 | `.sf-block[data-view='native']` / `[data-view='raw']` |
| 你的视图 | `.sf-block-body > [data-id='native'] > …`，或你在自己节点上设置的 `role` |
| 工具栏 | `.sf-block-bar`、`.sf-block-lens`、`.sf-block-ic`、`.sf-block-lens .lbl`（内部，可能变化） |
| Native/Raw | `.sf-block-seg`、`.sf-block-opt`、`.sf-block-opt.on`（内部，可能变化） |
| 复制 | `.sf-block-copy`（内部，可能变化） |
| 正文 | `.sf-block-body`（内部，可能变化） |
| 脚部 | `.sf-block-foot`、`.sf-block-foot > .sf-badge`、`.sf-block-took`（内部，可能变化） |

`surface-lens.css` 中有两条规则影响透镜视图：在区块内，卡片的正文缩进 12px（`.sf-block-body .sf-card-body`），而一个 `role = "output"` 的列表读起来像输出行（可选文本、无悬停、除非虚拟化否则换行）。正文的间隙是 `--sf-inner-gap`。

```css
/* A plugin sheet: highlight a failing kubectl lens, and dim it while it runs. */
.sf-block[data-role='lens.plugin.k8s.get'].failed .sf-table {
	box-shadow: inset 2px 0 0 var(--sf-bad);
}
.sf-block[data-role='lens.plugin.k8s.get'][data-state='running'] .sf-table {
	opacity: 0.7;
}
```

你可以把 `block` 节点放在你自己的区块视图中，但在那里没有用：它会绘制，但在终端的命令区块之外 Copy 会复制空字符串，因为原始文本来自区块界面。

## `prefs`

一个设置页，按套件的 Preferences 页面风格从你的数据绘制。omp 为 `/settings` 发送它。它是这里最丰富的类型：程序拥有每个设置和每个按键，页面把每个指针操作作为事件发送回来；你用新的属性作答。

**绘制位置。** 在 `main` 中它作为整页填满区域的主机部分：一个导航列（品牌、搜索、页分组）、滚动的文档以及右上角一个 Close 按钮。宽度低于 760px 时导航收拢为一个图标栏（`.pf.rail`）。在 `layer` 中它是套件的面板（`.pf.sheet`）：停靠在右边缘，宽度为 `--tv-aside`（宿主未预留时为 440px），关闭按钮在品牌行，各页为一条图标条。在终端的行内界面中，宿主会收窄面板旁边的转录（"aside"）；插件区块是一个屏幕界面，所以在那里它旁边不会有任何收窄：面板覆盖在区块内容之上。

**数据模型。** 页面由 `pages`（导航）、当前的 `page` 以及由行组成的 `sections` 构成。每一行有一个 `control`，其 `k` 是七种之一。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `title` | string | `"Settings"` | 品牌标题和页面的无障碍名称。 |
| `pages` | `{ id, label?, group?, icon?, disabled?, changed? }` 数组 | `[]` | 导航行。具有相同 `group` 的连续页面共享一个以它为标题的分组。`icon` 是一个[图标名](data.md#icon)（默认 `sliders`）。`disabled`（一个原因字符串）使该行变暗并成为它的工具提示；它无法被打开，无论是从它的导航行还是从它的搜索结果标题（标记为 `.off`，带相同工具提示）。`changed`（大于 0 的计数）显示一个"N changed from default"计数。 |
| `page` | string | `""` | 当前页面 id：在导航中高亮；头部显示 `NN · Label` 和标签。 |
| `lead` | string | 无 | 页面标题下方的一段。 |
| `sections` | 区块数组 | `[]` | 文档的区块（见下）。 |
| `query` | string | `""` | 搜索文本。非空（去除空白后）：文档显示结果，按每个区块的 `page` 分组在页标题之下，标签和提示中匹配的词放在 `<mark>` 中。Tern 不过滤：你只发送匹配的区块，每个带上它的 `page`。 |
| `cursor` | integer | 无 | 搜索字段中的 UTF-16 光标位置；当你的搜索字段拥有按键时设置。没有它时字段显示去除空白的查询，或"Search settings"。 |
| `focus` | string | 无 | 带焦点环（`.focus`）的行 id 或区块 id；页面会滚动到它（区块滚到顶部，行滚到最近的边缘）。 |
| `editing` | `{ row, option?, draft?, cursor? }` | 无 | 你正用键盘编辑的行（见编辑一节）。 |

一个区块是 `{ id?, title?, page?, rows }`。没有行的区块会被跳过（id 为 `status-line` 的除外，见子节点）。完全没有行的页面显示"Nothing to set here"；没有命中的搜索显示"No settings match …"。

一行：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `id` | string | 必需；该行的 `data-row` 以及它的事件中的 `item`。 |
| `label` | string | 标签（默认是 id）。 |
| `hint` | string | 标签下方的一行。 |
| `warning` | string | 标签前一个警告图标，以及它下方的文本（`.warn`）。 |
| `disabled` | string | 一个原因：显示在标签下方并作为工具提示；该行变暗（`.off`），它的控件什么也不做。 |
| `changed` | boolean | 标签左侧一个强调色圆点（工具提示"Changed from default: `defaultLabel`"，或只是"Changed from default"），以及控件之前一个 Reset 按钮（`action` 和 `keys` 行以及已禁用的行没有）。 |
| `defaultLabel` | string | 默认值，在圆点的工具提示中指明。 |
| `control` | object | 控件，由 `k` 决定（见下一张表）。 |

七种控件：

| `k` | 字段 | 绘制 | 点击时 |
| --- | --- | --- | --- |
| `switch` | `on` | `.pf-sw` 开关 | 立即翻转，发送 `change { value = bool }` |
| `choice` | `value`、`options`（`{ value, label?, detail? }`）、`style`（`"auto"` \| `"segmented"` \| `"menu"`）、`mono` | 当 `segmented` 时，或使用 `auto` 且选项为 2–4 个、标签总计不超过 28 个字符时，绘制 `.pf-seg` 分段；否则是一个显示当前标签的 `.pf-pick` 弹出按钮。`detail` 是一个分段的工具提示，或一个菜单选项的第二行。 | 分段：立即选择，发送 `change { value = string }`。弹出：发送 `activate`；当你在该行上设置 `editing` 时它显示菜单；挑选一个选项会发送 `change { value }`。 |
| `number` | `value`、`min`、`max`、`step`（默认 1）、`unit`、`labels`（`{ ["<n>"] = label }`） | `.pf-step`：− 值 + | 发送 `change { value = number }`，值为下一个值：有 `labels` 时是它的下一个键，否则是 `value ± step` 并钳制到 `min`/`max`。没有可去之处的按钮会被禁用。值显示它的 `labels` 条目，否则显示数字和 `unit`。 |
| `text` | `value`、`placeholder`（默认 "Not set"）、`secret`、`mono` | `.pf-in`：一种字段外观，不是输入框 | 发送 `activate`；编辑时它显示 `editing.draft`，光标位于 `editing.cursor`。`secret` 显示圆点。 |
| `keys` | `keys`（和弦数组，每个和弦是一个键名数组） | 键帽分组（`.pf-chord > .kbd`）；该行得到 `.pf-key` | 无（没有控件操作） |
| `multi` | `values`、`options`、`ordered` | 切换胶囊（`.pf-chips > .pf-chip`），或在使用 `ordered` 时是一个可重排的列表（`.pf-order > .pf-oi`：抓手、位置、标签、开关），启用的在前，按 `values` 顺序 | 发送 `change { value = { …enabled values in order } }`。在有序列表中，把一个抓手拖到另一个条目上会把它移到该条目之前（落在它下半部分时移到之后），启用它，并发送新的顺序。 |
| `action` | `act`（默认 `"edit"`）、`label`（默认 "Edit…"） | 一个小按钮 | 发送 `action { act, value = row }` |

**编辑。** 按键永不到达页面；它们到达你的区块的 `key` 处理器。你通过属性驱动键盘使用：`focus` 移动焦点环；`editing = { row }` 打开一个 choice 行的菜单（`option` 高亮，默认是当前值）、把一个 multi 行的高亮放在 `option` 上，或显示一个 text 行的 `draft` 并在 `cursor` 处显示光标。清除 `editing` 以关闭。

**更新。** 文档只在其结构变化时重建（页面、查询、区块、行 id、控件种类和选项；页面或查询的变化还会滚动到顶部并重放入场动效）。否则各行就地打补丁，所以一个开关会滑动而不是重绘。

**子节点：** 按 `role` 放置。role 为 `omp.prefs.preview.status` 的子节点放在 `status-line` 区块之后（当该区块未显示时不绘制）。role 为 `omp.prefs.editor` 的子节点，或任何 `picker`，进入 `.pf-editor`，一张覆盖在页面上的玻璃卡片（用于没有原生控件的编辑器，或一个大型选项的子菜单）。其他任何子节点按顺序放在各区块之后的 `.pf-extra` 中。

**事件：** 全部携带 `id` = prefs 节点的 id。

| 用户动作 | 事件 |
| --- | --- |
| 点击一个导航行或一个搜索结果的页标题 | `action { act = "page", value = <page id> }`（禁用的页面二者都不产生） |
| 点击 Close（或面板的 x） | `action { act = "close" }` |
| 翻转一个开关、一个分段、一个菜单选项、一个步进器、一个胶囊，重排，或按下 Reset | `change { item = <row>, value }`：开关为 `bool`，choice 为 `string`，number 为 `number`，multi 为按顺序的 `string[]`，Reset 为 `null` |
| 点击一个弹出按钮或一个文本字段 | `activate { item = <row> }` |
| 再次点击一个已打开弹出的按钮，或点击打开菜单之外的任何位置 | `action { act = "close", value = <row> }` |
| 指向一个菜单选项 | `select { item = "<row>=<value>" }`，每个选项一次（用于实时预览） |
| 点击一个 `action` 按钮 | `action { act = <control.act>, value = <row> }` |
| 点击一行上控件之外的区域 | `select { item = <row> }` |
| 焦点在页面之外的字段中时点击页面 | 先 `focus`，然后上述事件 |

页面自身没有 Escape 处理：Escape 到达你的 `key` 处理器，在那里你关闭页面（或当前打开的编辑器）。所有这些事件都到达插件区块的 `event`。

**样式：**

```html
<div class="sf sf-prefs" data-id="…">
	<div class="pf on [rail] [sheet]" aria-label="Settings">
		<nav class="pf-nav">
			<div class="pf-brand"><span class="pf-mark"></span><span class="pf-brand-t">Settings</span><button class="icon-btn pf-close"></button></div>
			<div class="pf-search"><!-- icon --><span class="q [ph]"><span class="pre"></span><span class="pf-caret"></span><span class="post"></span></span></div>
			<div class="pf-groups">
				<div class="nav-group pf-group"><div class="nav-head">General</div>
					<div class="pf-items"><button class="nav-row [on] [off]" data-v="look"><!-- icon --><span class="lbl">Look</span><span class="meta pf-changed">2</span></button></div>
				</div>
			</div>
		</nav>
		<div class="pf-scroll"><div class="pf-doc [arrive]">
			<header class="pf-head [pf-found]"><div class="pf-eyebrow mono">01 · Look</div><h1 class="pf-title">Look</h1><p class="pf-lead">…</p></header>
			<section class="pf-sec" data-sec="theme"><h2 class="pf-sec-t">Theme</h2>
				<div class="pf-rows">
					<div class="pf-row [changed] [warn] [off] [editing] [stack] [focus]" data-row="dark">
						<span class="pf-dot"></span>
						<div class="pf-lbl"><div class="t">Dark mode</div><div class="h">…</div></div>
						<div class="pf-ctl"><button class="pf-reset">Reset</button><button class="pf-sw on" role="switch"><i class="knob"></i></button></div>
					</div>
				</div>
				<div class="pf-preview"></div>
			</section>
			<div class="pf-extra"></div>
		</div></div>
		<div class="pf-top"><button class="btn sm quiet"><span class="kbd">esc</span>Close</button></div>
		<div class="pf-editor [on]"></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-prefs`；在 layer 中为 `.sf-layer .sf-prefs` |
| 页面、图标栏、面板 | `.pf`、`.pf.rail`、`.pf.sheet`（套件类，内部，可能变化） |
| 导航 | `.pf-nav`、`.pf-brand`、`.pf-close`、`.pf-search .q`（`.ph`、`.pf-caret`）、`.pf-groups`、`.nav-group`、`.nav-head`、`.nav-row`（`.on`、`.off`）、`.pf-changed`（内部，可能变化） |
| 文档 | `.pf-scroll`、`.pf-doc`（`.arrive`）、`.pf-head`（搜索时为 `.pf-found`）、`.pf-eyebrow`、`.pf-title`、`.pf-lead`、`.pf-part`、`.pf-part-h`（`.off`）、`.pf-part-b`、`.pf-none`（内部，可能变化） |
| 区块 | `.pf-sec[data-sec='<id>']`（`.focus`）、`.pf-sec-t`、`.pf-rows`、`.pf-preview`、`.pf-extra`、`.pf-editor.on`（内部，可能变化） |
| 行 | `.pf-row[data-row='<id>']` 配合 `.changed`、`.warn`、`.off`、`.editing`、`.stack`（multi）、`.focus`、`.pf-key`（keys）；`.pf-dot`、`.pf-lbl .t`、`.pf-lbl .h`、`.pf-warn`、`.pf-why`、`.pf-ctl`、`.pf-reset`、`mark`（内部，可能变化） |
| 控件 | `.pf-sw`（`.on`、`.sm`、`.knob`）；`.pf-seg > button.on`；`.pf-pop`、`.pf-pick`、`.pf-menu`（`.still`）、`.mi`（`.cur`、`.sel`、`.two`）、`.pf-check`、`.pf-ml .t`、`.pf-ml .d`；`.pf-step`、`.pf-step .v`；`.pf-in`（`.mono`、`.editing`、`.v`、`.ph`、`.secret`）；`.pf-chord .kbd`；`.pf-chips`、`.pf-chip`（`.on`、`.sel`）；`.pf-order`、`.pf-oi`（`.on`、`.sel`、`.drag`）、`.pf-grip`、`.pf-oi .n`（内部，可能变化） |

变量：`--tv-aside`（面板宽度）、`--sf-zoom`、`--pf-room`（在打开的菜单上内联设置：它的宽度预算，让长选项在行内换行），以及套件的 `--accent`、`--accent-ink`、`--accent-fill`。页面把自身高度设置为其主机的高度。

```lua
local ui = tern.ui

local function settings(state)
	return ui.node("prefs", {
		title = "Deploy settings",
		lead = "How and where your pushes deploy.",
		pages = {
			{ id = "general", label = "General", icon = "sliders" },
			{ id = "targets", label = "Targets", icon = "server", changed = state.changed },
			{ id = "keys", label = "Shortcuts", icon = "keyboard" },
		},
		page = state.page,
		focus = state.focus,
		editing = state.editing,
		sections = {
			{ id = "run", title = "Runs", rows = {
				{ id = "auto", label = "Deploy on push", hint = "Every push to main starts a deploy.",
					control = { k = "switch", on = state.auto } },
				{ id = "env", label = "Environment", changed = state.env ~= "dev", defaultLabel = "Dev",
					control = { k = "choice", value = state.env, options = {
						{ value = "dev", label = "Dev" },
						{ value = "staging", label = "Staging" },
						{ value = "prod", label = "Prod" },
					} } },
				{ id = "jobs", label = "Parallel jobs", control = { k = "number", value = state.jobs, min = 1, max = 8 } },
				{ id = "token", label = "API token", control = { k = "text", value = state.token, secret = true } },
				{ id = "notify", label = "Notify", control = { k = "multi", values = state.notify, options = {
					{ value = "slack", label = "Slack" },
					{ value = "email", label = "Email" },
					{ value = "pager", label = "Pager" },
				} } },
				{ id = "logs", label = "Clear logs", hint = "Deletes the logs of finished runs.",
					control = { k = "action", act = "clear-logs", label = "Clear" } },
			} },
		},
	})
end

-- In the block's event(state, ev, cx):
-- ev.ev == "change" and ev.item == "auto" -> state.auto = ev.value
-- ev.ev == "action" and ev.act == "page"  -> state.page = ev.value
-- ev.ev == "activate" and ev.item == "token" -> state.editing = { row = "token", draft = state.token, cursor = #state.token }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-work-prefs.light.png" srcset="/figures/elements-work-prefs.light.png 2x" alt="一个 560 像素宽的设置页：一个图标栏，含品牌标记和三个页面图标，General 页面头部及其引导语，以及一张 Runs 卡片，带一个开关、一个聚焦的 Environment 行，显示改动圆点、Reset 和 Dev/Staging/Prod 分段、一个值为 4 的步进器、一个隐藏的 token 字段、Slack 和 Email 胶囊开启、Pager 关闭，以及一个 Clear 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-work-prefs.dark.png" srcset="/figures/elements-work-prefs.dark.png 2x" alt="一个 560 像素宽的设置页：一个图标栏，含品牌标记和三个页面图标，General 页面头部及其引导语，以及一张 Runs 卡片，带一个开关、一个聚焦的 Environment 行，显示改动圆点、Reset 和 Dev/Staging/Prod 分段、一个值为 4 的步进器、一个隐藏的 token 字段、Slack 和 Email 胶囊开启、Pager 关闭，以及一个 Clear 按钮">
<figcaption>使用 <code>page = "general"</code>、<code>focus = "env"</code>、<code>env = "prod"</code>、<code>changed = 2</code>。在 560px 时导航是一个图标栏；图中限制了页面的高度，页面否则会填满它的主机。</figcaption>
</figure>

随后的文本编辑发生在你的 `key` 处理器中：按键逐个更新 `editing.draft` 和 `editing.cursor`，Enter 时提交，Escape 时清除 `editing`。
