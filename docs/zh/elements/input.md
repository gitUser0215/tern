# 输入框与按钮

有两类控件绘制文本字段，字段里的文本归你的程序所有：`editor` 用于多行文本（输入区、消息框、代码草稿），`input` 用于单行（过滤器、表单字段），后者还可以携带图标、凹槽、按钮和步进器。Tern 绘制文本、光标、选区和装饰；它从不自行编辑文本。按键到达你的程序，你的程序用新的 `text` 和 `cursor` 属性作答。`otp` 以同样方式绘制一次性验证码，每个字符一个格子。

其余控件持有的是值而不是文本：`select` 从一组选项中挑一个，`calendar` 和 `date` 挑选一天或一个范围，`slider` 沿轨道设定数值，`switch` 打开或关闭某项设置。它们只响应指针：一次点击立刻显示结果并发出事件，按键仍归你的程序，你下一次给的属性优先于用户的选择。`button` 是它们旁边的动作：Tern 自己的按钮外观，配上执行同一动作的按键键帽；`buttons` 把几个按钮绘制为一个控件。`field` 为其中任何一个加上标签、帮助文本和错误提示。

| 类型 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`editor`](#editor) | `tern.ui.node("editor", …)` | 多行字段：软换行、可选行数上限、代码高亮 |
| [`input`](#input) | `tern.ui.node("input", …)` | 横向滚动的单行字段，可为朴素样式，或用图标、凹槽、按钮和步进器框起 |
| [`otp`](#otp) | `tern.ui.node("otp", …)` | 一次性验证码，每字符一格：分离格子、单一连体字段或下划线 |
| [`select`](#select) | `tern.ui.node("select", …)` | 从菜单中选取的值：字段、低调触发器或可搜索的组合框 |
| [`calendar`](#calendar) | `tern.ui.node("calendar", …)` | 月网格，或预设项配一周条带，用于选择某天或某个范围 |
| [`date`](#date) | `tern.ui.node("date", …)` | 在其下方打开月历的日期字段 |
| [`slider`](#slider) | `tern.ui.node("slider", …)` | 沿轨道拖动的值或范围 |
| [`switch`](#switch) | `tern.ui.node("switch", …)` | 开/关设置：设置行、紧凑开关或「关 \| 开」分段控件 |
| [`button`](#button) | `tern.ui.button(text, props?)` | 按钮：标签、图标、键帽、变体和尺寸 |
| [`buttons`](#buttons) | `tern.ui.node("buttons", …, buttons)` | 绘制为一个控件的按钮：连体、拆分或工具栏凹槽 |
| [`field`](#field) | `tern.ui.node("field", …, controls)` | 带标签的表单行：标签、控件、帮助文本或错误 |

只有 `button` 有自己的构建器；其余请使用 [`tern.ui.node`](../reference/ui.md#node)。`tern.canvas` 拒绝这两种文本字段：kind 为 `editor` 或 `input`（或 `image`）的画布节点会失败并报 `canvas kind "editor" is not supported`。请在区块的视图中使用它们。

## 程序拥有文本

字段是你的状态的画像。在你视图发出新的 `text` 之前，任何键入都不会改变它：

1. 用户在你的区块所在窗格获得焦点时按下按键。该按键进入你区块的 `key` 处理器（见 [区块](../guides/blocks.md#keys-and-paste)），绝不会作为 DOM 事件进入字段。
2. 你的处理器改变状态（插入字符、移动光标）并返回。
3. 你下一次 `view` 返回带有新 `text` 和 `cursor` 的字段；Tern 重绘发生变化的部分，并让光标保持在视野内。

偏移量（`cursor`、`anchor`、`decor` 边界）以 **UTF-16 代码单元**计，与 JavaScript 字符串一致。在 Luau 中字符串是字节，需要换算：ASCII 文本两种计法相同；其他文本按 UTF-16 单元计数（`0xFFFF` 以上的 `utf8.codepoint` 计为 2）。落在代理对内部的偏移量向下取整到它劈开的那个字符；超出末尾的偏移量钳制到末尾。

## 焦点与光标

光标是一条 2 px 的光束（`span.sf-caret`），不占空间。它出现在每个字段上，以变暗状态（`opacity: 0.3`）显示，`readonly` 字段除外；只有在拥有界面 **焦点** 的字段上才以全强度闪烁（获得焦点的 `readonly` 字段也会显示）。焦点是 TSP 的 `focus` 帧操作（`["focus", id]` 或 `["focus", null]`）；它指明拥有光标与输入法的节点。视图 diff 从不发送它，因此区块要用原始操作设置它：

```lua
cx:frame({ { "focus", "main.query" } })
```

`id` 是节点在视图中的 id（`main` 中键为 `query` 的子节点即 `main.query`；见 [区块](../guides/blocks.md)）。原始操作绕过 diff，焦点会一直保留，直到另一个 `focus` 操作改变它。请给字段一个稳定的 `key`，这样它的 id 不会移动。获得焦点的字段上，节点会带上 `.focused`（焦点环），光标闪烁；在减弱动态效果下、在隐藏的窗格中以及在未被键入的窗格中，它保持静止（祖先上的 `.sf-still`、`.sf-paused`、`.sf-unfocused`）。

焦点只决定哪个字段显示活动光标。无论哪个字段获得焦点，按键仍然进入你的 `key` 处理器；用你自己的状态来路由它们（把获得焦点字段的键与它的文本一起放在状态里）。

在不是焦点（也不是 `readonly`）的字段中主键点击，会发送 `focus` 事件，而不是放置光标：

```lua
ev = { ev = "focus", id = "main.query" }
```

通过把你自己的焦点移到那里并发送 `focus` 操作来响应它，或者忽略它（模态覆盖层可能会保留按键）。只有开启原生编辑（见下）时，在已聚焦字段中的点击才会放置光标：对区块而言，只有选择了 `edit` 特性的区块才行。

## 原生编辑、`edit` 与 `undo`

TSP 允许终端在已绘制的文本上保有自己的选区（⇧ 加方向键、⌘A、⌘C、拖动），对选区应用编辑并以 `edit` 事件发送（`{ev = "edit", id, from, to, text, cursor, len}`，把 `from..to` 替换为 `text`，光标位于 `cursor`，`len` 是计算时所依据的文本长度），并把 ⌃Z 作为 `undo` 事件接收（`{ev = "undo", id}`）。拼写检查器在 `typo` 装饰上的上下文菜单也会以 `edit` 事件作答。

Tern 只对 `hello` 中列出 `edit` 特性（⌃Z 还需 `undo`）的程序开启此功能，只在没有 `mode` 且非 `readonly` 的字段上开启，且只在用户的 设置 › 终端 › 原生编辑区编辑 打开时开启。区块的 hello 在其定义的 `features` 中列出特性（[`BlockDef`](../reference/api-host.md#blockdef)）；不列（默认）时：

- 每个按键，包括 ⇧ 加方向键、⌘A 和 ⌃Z，都进入你的 `key` 处理器；
- 没有原生选区：你自己用 `anchor` 绘制一个；
- 不会收到 `edit` 或 `undo` 事件，在已聚焦字段中点击没有效果，`typo` 上下文菜单也不提供候选词。

选择加入的区块在其 `event` 处理器中应用 `edit` 事件：

```lua
tern.block.define("notes", {
	features = { "edit", "undo" },
	-- init, view, key …
	event = function(state, ev)
		if ev.ev == "edit" and ev.len == utf16_len(state.text) then
			state.text = splice16(state.text, ev.from, ev.to, ev.text)
			state.cursor = ev.cursor
		elseif ev.ev == "undo" then
			undo(state)
		end
	end,
})
```

（`utf16_len`、`splice16` 和 `undo` 由你实现：如上所述，偏移量是 UTF-16。）开启 `edit` 后，在已聚焦字段中点击会发送一个不替换任何内容、只移动光标的 `edit`（`from == to`、`text = ""`），拖动或双击、三击会选中，已绘制行之间的 ↑/↓ 以及到已绘制行两端的 ⌘←/⌘→ 也以移动光标的 `edit` 到达。当 Tern 的选区显示时，键入、删除和剪切用一个 `edit` 替换它。其余一切仍然进入 `key`：没有选区时的键入与删除、第一行上的 ↑ 与最后一行上的 ↓、Enter、Tab 和 Escape。

## 输入法

Tern 在自己的隐藏文本区中组合输入法输入，并把组合窗口放在已聚焦字段的光标处（光标元素就是输入法定位所依据的元素），然后把组合完成的文本作为键入文本提交给程序。字段必须是 `focus`，组合才会出现在它的光标处。区块的 `key` 处理器像接收键入一样接收提交的文本：每个字符一个按键，各自带有自己的 `text`。

## `editor`

多行字段。文本软换行（`white-space: pre-wrap`，任意位置断行），因此长行永不横向滚动；`nowrap` 则像终端行一样裁剪长行。没有 `maxLines` 时它随文本增长；`maxLines = N` 时增长到 N 行然后在内部滚动，每帧后让光标保持在视野内；`topline` 把滚动交给程序掌控（该行置于顶部，光标不再滚动它）。`gutter` 片段（行号、标记）绘制在每行开头，`virt` 片段（内联提示、诊断）绘制在每行末尾；两者随文本一起布局但不属于文本，因此 `cursor`、`decor` 和原生编辑永远看不到它们。配合 `lang`，文本即代码：Tern 的高亮器在后台为它着色（被编辑的行在新颜色到位前保留旧颜色，因此键入时不会闪成朴素样式），字段加上 `.code`。每个界面本来就以等宽字体绘制，所以 `lang` 改变的是颜色，不是字体。

**构建：** `tern.ui.node("editor", { text = …, cursor = … })`。

对于程序拥有的代码视口，发送完整文本，并按逻辑行索引 `gutter` 和 `virt`（每项是一个字符串或片段数组）：

```lua
tern.ui.node("editor", {
	text = "local answer = 42\nprint(answer)\n",
	cursor = 6,
	lang = "lua",
	highlight = false,
	decor = { { from = 6, to = 12, s = "syntaxVariable" } },
	gutter = { "1 │ ", "2 │ ", "3 │ " },
	virt = { "  : number", "", "" },
	nowrap = true,
	maxLines = 2,
	topline = 1,
})
```

`topline` 从零开始计数；发送前请把缓冲区中从 1 开始的行号换算过来。在 `followCursor = false` 时省略 `topline` 会保留现有滚动，而不钉住某一行。`decor`、`gutter` 和 `virt` 中的颜色使用与普通文本相同的片段令牌。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | 文本。主文本：只追加的 diff 会发送追加操作 |
| `cursor` | number（UTF-16） | 文本末尾 | 光标位置。钳制到文本范围内 |
| `anchor` | number（UTF-16）或 nil | nil | 选区锚点；选区为 `anchor`..`cursor`，两种顺序皆可；相等或为 nil 时没有选区 |
| `decor` | `{ {from, to, s, fx?} }` | `{}` | 装饰：UTF-16 范围 `from`..`to` 用片段令牌 `s` 设定样式（空格分隔，见 [文本](text.md)）；`fx` 是片段效果（`shimmer`、`pulse`）。空范围被忽略；重叠项按顺序合并令牌。`typo` 标记拼写错误 |
| `ghost` | string | `""` | 内联补全后缀，以暗色绘制在光标之后 |
| `placeholder` | string 或 spans | `""` | `text` 为空（且没有 `ghost`）时显示的暗色文本；片段令牌可为其设定样式（`em` 表示斜体）。其纯文本同时也是 `aria-placeholder` |
| `prompt` | spans | 无 | 第一行之前的片段（`> `、shell 提示符） |
| `mode` | string | 无 | vim 模式标签：在模式胶囊中显示它（`title` 为 `Mode: <label>`），并在字段和胶囊上设置 `data-mode`（小写）；关闭原生编辑。胶囊是中性丸形；`insert` 胶囊带强调色。光标在任何模式下都保持光束形态 |
| `lang` | string | 无 | 文本是该语言的代码：除非 `highlight` 为 false 否则高亮，加 `.code` |
| `highlight` | boolean | `true` | 设为 false 以使用你程序的 `decor` 颜色而不使用 Tern 的语法高亮器，同时保留 `lang` 的代码呈现 |
| `readonly` | boolean | `false` | 不可编辑：除聚焦时外隐藏光标，默认鼠标指针，`aria-readonly`，点击时不发 `focus` 事件，无原生编辑，无 `send` |
| `sendable` | boolean | `false` | 所有者接受原子 `send` 进入此字段（[发送](../protocol/input.md#native-editing)，配合 `send` hello 特性）。Tern 会丢弃发往非 `sendable: true` 或 `readonly`、`disabled`、`hidden` 字段的 `send`。插件区块不声明 `send`，因此从区块发出无效 |
| `typeahead` | boolean | `false` | 你还无法读取输入：设置期间且字段获得焦点时，Tern 保留键入其中的文本，在光标处绘制它（`span.sf-ed-ahead`），并在你清除后把它作为键入写入 pty（[预输入](../protocol/input.md#typeahead)）。有 `mode` 或 `readonly` 时无效 |
| `maxLines` | number | 无 | 把高度限制为 N 行（`calc(N * var(--sf-lh))`）并在内部滚动；加 `.capped`。`0` 或缺省：不限制 |
| `nowrap` | boolean | `false` | 长行像终端行一样裁剪而不是软换行（`white-space: pre`）；加 `.nowrap`。受限字段仍可纵向滚动 |
| `topline` | number（从 0 开始的行） | 无 | 程序拥有滚动：该行位于顶部，光标不再滚动字段。缺省：Tern 让光标保持在视野内（配合 `maxLines`） |
| `followCursor` | boolean | `true` | 设为 false 时，光标移动不再改变滚动。无论此标志如何，提供的 `topline` 都是权威 |
| `gutter` | `{ TspText }`（每行一项） | `{}` | 位于共享的非换行凹槽列中的片段，与每条逻辑行的首个视觉行对齐，即使文本换行也如此（`span.sf-ed-gutter`、`aria-hidden`）。最宽的项决定列宽。不属于 `text`；缺失的项不绘制 |
| `virt` | `{ TspText }`（每行一项） | `{}` | 绘制在每行末尾的行末片段（`span.sf-ed-virt`），用于内联提示和诊断；最后一行的项也会绘制。不属于 `text`；缺失的项不绘制 |
| `variant` | `"well"` \| `"field"` | 有 `buttons` 时为 `"field"`，否则 `"well"` | `field` 以 kit 的文本字段外观为编辑器加框（见 [附加件](#addons)） |
| `buttons` | `{ Button }` | 无 | 编辑器右下角的按钮，默认的显示为低调的圆角图标：提示输入框的「附加」与「发送」（见 [附加件](#addons)） |
| `aria` | string | `"Message"` | 无障碍名称（通用属性） |

通用属性（`role`、`tone`、`hidden`、`grow`、`min`、`max`、`actions` 等）与其他节点一样有效；见 [元素](index.md)。

**子节点：** 无（被忽略）。

**事件：** `focus`（在未聚焦的可编辑字段中点击）。`edit` 与 `undo` 只对带有相应 hello 特性（区块的 `features`）的程序发送。`actions` 与其他节点一样有效。

**样式：**

```html
<div class="sf sf-editor focused code" data-id="main.draft" role="textbox"
     aria-multiline="true" data-mode="insert">
	<div class="sf-ed-scroll">
		<div class="sf-ed-text">
			<span class="sf-ed-prompt">…</span>
			<span class="sf-ed-gutter" aria-hidden="true">12 </span>
			plain run
			<span class="sf-ed-sel"><span class="tk-keyword">sel</span></span>
			<span class="sf-t-accent">@file</span>
			<span class="sf-caret"></span>
			<span class="sf-ed-ghost">suggested suffix</span>
			rest of the text
			<span class="sf-ed-virt" aria-hidden="true">◀ hint</span>
		</div>
	</div>
	<span class="sf-ed-mode on" data-mode="insert" title="Mode: INSERT">INSERT</span>
</div>
```

当文本为空且没有 ghost 时，`span.sf-ed-ph` 取代 ghost。当输入法在已聚焦字段中组合时，其标记文本以 `span.sf-ed-preedit`（带下划线）绘制在光标处，取代上述两者，光标位于其中输入法光标的位置；提交内容作为键入文本到达你处。

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-editor` |
| 拥有焦点 | `.sf-editor.focused` |
| 只读 | `.sf-editor.readonly` |
| 空文本 | `.sf-editor.empty` |
| 代码（`lang`） | `.sf-editor.code` |
| 高度受限（`maxLines`） | `.sf-editor.capped` |
| 永不换行（`nowrap`） | `.sf-editor.nowrap` |
| 显示原生选区 | `.sf-editor.selecting`（在区块中，只有带 `edit` 特性时） |
| Vim 模式 | `.sf-editor[data-mode='normal']` |
| 滚动器 | `.sf-ed-scroll`（内部，可能变化） |
| 文本流 | `.sf-ed-text`（内部，可能变化） |
| 提示符 | `.sf-ed-prompt`（内部，可能变化） |
| 凹槽片段 | `.sf-ed-gutter`（内部，可能变化） |
| 行末虚拟文本 | `.sf-ed-virt`（内部，可能变化） |
| 选中片段 | `.sf-ed-sel`（内部，可能变化） |
| 装饰片段 | `.sf-t-<token>`（稳定的令牌类，见 [文本](text.md)） |
| 高亮代码片段 | `.tk-<token>`（kit 高亮器） |
| 光标 | `.sf-caret`（内部，可能变化） |
| Ghost 后缀 | `.sf-ed-ghost`（内部，可能变化） |
| 占位符 | `.sf-ed-ph`（内部，可能变化） |
| 输入法组合 | `.sf-ed-preedit`（内部，可能变化） |
| 模式胶囊 | `.sf-ed-mode.on`、`.sf-ed-mode[data-mode='insert']`（内部，可能变化） |

稳定的钩子是 `.sf-editor`、`[data-id]`、`[data-role]`、`[data-tone]` 以及区域的 `[data-surface]`；上面的内部类属于 Tern 的结构。

外观：内边距 `6px 10px`，`--r-ctl` 圆角，顶部一条 `--l1` 细线，聚焦时有强调色焦点环。文本颜色 `var(--tv-fg, var(--t1))`；光标为 `var(--tv-cur, var(--accent))`：在窗格中，是终端主题的光标颜色，而不是强调色；选区为强调色 20 %（浅色）/ 34 %（深色）；提示符 `--t3`；ghost 与占位符 `--t4`。行高为 `--sf-lh`（见 [变量](../styles/variables.md)）。`.code` 字段看起来与其他字段一样：颜色变了，框没变。

omp 的输入区（位于 `omp.editor*` 角色内的编辑器）内联绘制其 Markdown（`.markdown` 配 `md-*` 片段），并有自己的 vim 外观：`insert` 胶囊隐藏，`normal` 带强调色，`visual` 为警告色，`normal` 和 `visual` 下为块状光标。这些外观只在那里生效，从不在插件视图中生效。

```lua
local ui = tern.ui

local function view(state)
	return {
		main = ui.col({ ui.text(state.sent or "") }),
		dock = ui.col({
			ui.node("editor", {
				key = "draft",
				text = state.draft,
				cursor = state.cursor,
				placeholder = "Write a note, Enter to save",
				prompt = { ui.span("› ", "muted") },
				maxLines = 6,
			}),
		}),
	}
end

local function key(state, k, cx)
	if k.name == "enter" and not k.shift then
		state.sent, state.draft, state.cursor = state.draft, "", 0
	elseif k.name == "backspace" and state.cursor > 0 then
		state.draft = state.draft:sub(1, state.cursor - 1) .. state.draft:sub(state.cursor + 1)
		state.cursor -= 1
	elseif k.name == "left" then
		state.cursor = math.max(0, state.cursor - 1)
	elseif k.name == "right" then
		state.cursor = math.min(#state.draft, state.cursor + 1)
	elseif k.text and not (k.ctrl or k.meta) then
		-- typed text, or a whole paste (name = "paste")
		state.draft = state.draft:sub(1, state.cursor) .. k.text .. state.draft:sub(state.cursor + 1)
		state.cursor += #k.text
	else
		return false
	end
end
```

在第一次按键之前，字段显示其提示符、变暗的光标和占位符：

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-placeholder.light.png" srcset="/figures/elements-input-placeholder.light.png 2x" alt="一个空编辑器：暗色的 › 提示符、变暗的光标，以及以浅淡文字显示的占位符 Write a note, Enter to save">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-placeholder.dark.png" srcset="/figures/elements-input-placeholder.dark.png 2x" alt="一个空编辑器：暗色的 › 提示符、变暗的光标，以及以浅淡文字显示的占位符 Write a note, Enter to save">
</figure>

此示例把偏移量当作字节，仅对 ASCII 文本正确。字段绘制完成后，从任何带有 `cx` 的处理器中聚焦字段，例如当 `focus` 事件到达时：

```lua
event = function(state, ev, cx)
	if ev.ev == "focus" then
		cx:frame({ { "focus", ev.id } })
	end
end
```

已聚焦，带文本、一个装饰以及在光标处建议的补全：

```lua
ui.node("editor", {
	key = "draft",
	text = "Ship the notes after @review",
	cursor = 28,
	ghost = " signs off",
	decor = { { from = 21, to = 28, s = "accent" } },
	placeholder = "Write a note, Enter to save",
	prompt = { ui.span("› ", "muted") },
	maxLines = 6,
})
-- and once: cx:frame({ { "focus", "dock.draft" } })
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-editor.light.png" srcset="/figures/elements-input-editor.light.png 2x" alt="一个带强调色焦点环的已聚焦编辑器：文本 Ship the notes after @review，其中 @review 为强调色，其后是实心光标，ghost 后缀 signs off 以浅淡文字显示">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-editor.dark.png" srcset="/figures/elements-input-editor.dark.png 2x" alt="一个带强调色焦点环的已聚焦编辑器：文本 Ship the notes after @review，其中 @review 为强调色，其后是实心光标，ghost 后缀 signs off 以浅淡文字显示">
<figcaption>焦点环和全强度光标来自 focus 操作，而不是属性。</figcaption>
</figure>

## `input`

位于染色凹槽中的单行字段。它接受与 `editor` 相同的属性并绘制相同的 DOM，区别如下：

- 文本永不换行（`white-space: pre`）；字段横向滚动（滚动条隐藏）并让光标保持在视野内。
- `maxLines` 被忽略。
- `aria-multiline="false"`；默认无障碍名称是 `placeholder`，没有则为 `"Search"`。
- 高度为一行加 8 px（`calc(var(--sf-lh) + 8px)`），内边距 `0 8px`，背景 `--l1`；聚焦时背景清除并显示强调色焦点环。这就是 `well` 外观；[附加件](#addons)（图标、清除 ×、凹槽、按钮、步进器、机密）则改为给字段加框。

**构建：** `tern.ui.node("input", { text = …, cursor = … })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text`、`cursor`、`anchor`、`decor`、`ghost`、`placeholder`、`prompt`、`mode`、`lang`、`readonly`、`sendable` | 同 [`editor`](#editor) | | |
| `variant`、`icon`、`keys`、`mono`、`clear`、`prefix`、`suffix`、`unit`、`stepper`、`secret`、`reveal`、`buttons` | 见 [附加件](#addons) | | |
| `aria` | string | `placeholder` 或 `"Search"`（`secret` 为 `"Password"`） | 无障碍名称 |

一个空闲字段紧挨着已聚焦字段，选区由 `anchor` 绘制：

```lua
ui.col({
	ui.node("input", {
		key = "filter",
		placeholder = "Filter",
		prompt = { ui.span("/", "muted") },
	}),
	ui.node("input", {
		key = "query",
		text = "deploy logs",
		cursor = 6,
		anchor = 0,
		placeholder = "Filter",
		prompt = { ui.span("/", "muted") },
	}),
})
-- focused with cx:frame({ { "focus", "main.query" } })
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-input.light.png" srcset="/figures/elements-input-input.light.png 2x" alt="两个输入字段：一个空闲字段位于染色凹槽中，显示 / 提示符和占位符 Filter；一个已聚焦字段带强调色焦点环，单词 deploy 被选中，光标在其后">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-input.dark.png" srcset="/figures/elements-input-input.dark.png 2x" alt="两个输入字段：一个空闲字段位于染色凹槽中，显示 / 提示符和占位符 Filter；一个已聚焦字段带强调色焦点环，单词 deploy 被选中，光标在其后">
</figure>

**子节点：** 无（被忽略）。

**事件：** 同 [`editor`](#editor)；附加件会发送 `action`（见 [附加件](#addons)）。

**样式：**

```html
<div class="sf sf-input focused" data-id="main.filter" role="textbox"
     aria-multiline="false" aria-placeholder="Filter">
	<div class="sf-ed-scroll">
		<div class="sf-ed-text">abc<span class="sf-caret"></span></div>
	</div>
	<span class="sf-ed-mode"></span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-input` |
| 状态 | `.sf-input.focused`、`.readonly`、`.empty`、`.code`、`.selecting`、`[data-mode]` |
| 部件 | `.sf-ed-scroll`、`.sf-ed-text`、`.sf-ed-prompt`、`.sf-ed-sel`、`.sf-caret`、`.sf-ed-ghost`、`.sf-ed-ph`、`.sf-ed-preedit`、`.sf-ed-mode`（内部，可能变化） |

列表上方的过滤字段，查询的匹配项在列表中标记出来：

```lua
local ui = tern.ui

local function view(state)
	return {
		main = ui.col({
			ui.node("input", {
				key = "filter",
				text = state.query,
				cursor = #state.query,
				placeholder = "Filter",
				prompt = { ui.span("/", "muted") },
			}),
			ui.node("list", { key = "rows", filter = state.query }, state.items),
		}),
	}
end
```

从你的样式表重新设定字段样式：

```css
[data-surface^='plugin.notes.'] .sf-input {
	background: transparent;
	box-shadow: inset 0 -1px 0 var(--l2);
	border-radius: 0;
}
[data-surface^='plugin.notes.'] .sf-input.focused {
	box-shadow: inset 0 -2px 0 var(--accent);
}
[data-surface^='plugin.notes.'] .sf-input .sf-caret {
	background: var(--accent);
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-restyle.light.png" srcset="/figures/elements-input-restyle.light.png 2x" alt="两个过滤字段被重新设定为裸下划线：空闲字段下方一条细线，已聚焦字段下方一条 2 px 强调色下划线和强调色光标">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-restyle.dark.png" srcset="/figures/elements-input-restyle.dark.png 2x" alt="两个过滤字段被重新设定为裸下划线：空闲字段下方一条细线，已聚焦字段下方一条 2 px 强调色下划线和强调色光标">
</figure>

第一条规则的优先级高于 Tern 的 `.sf-input.focused`（特异性相同，样式表更靠后），所以它同时去掉了焦点环；`.focused` 那条规则把焦点提示加了回来。

### 附加件

`input` 可以携带字段文本周围常见的东西：前置图标、说明如何到达它的键帽、清除 ×、持有值中固定部分的凹槽（`https://`、`.com`）、单位、⌃⌄ 步进器、附着在其环上的按钮（如「发送」）以及机密字段的眼睛图标。请用它们，而不是用 `row` 拼起图标、字段和按钮：它们位于同一个环内，在任何字号下都对齐，并且行动时不会夺走你程序的按键。

附加件以 Tern 的 **field** 外观绘制，即 kit 的加框文本字段：一个 30 px 凹槽（`--well`）配细线环和 8 px 圆角，字段聚焦时收紧为强调色环。任何附加件都会隐含它；`variant` 可以自己选外观：

| `variant` | 外观 |
| --- | --- |
| `"well"`（无附加件时的默认值） | 上面的染色单行凹槽：`--l1`，一行加 8 px，聚焦前没有环 |
| `"field"`（有附加件时的默认值） | kit 的加框字段：30 px、`--well`、细线环，聚焦时强调色环加 3 px 光晕 |

没有附加件也没有 `variant` 的字段保持凹槽外观。

在无衬线区域（`font: "sans"`）中，`field` 就是应用自己的控件：其文本和占位符采用 kit 的 13 px UI 字体，而不是终端的等宽字体，除非 `mono: true` 为机器值（URL、令牌、id）保留等宽字体。它的光标只在获得焦点时显示，空闲字段从起始处读取（长值只在聚焦时滚动到光标处），这与 kit 的字段一致；`well` 外观则保留其暗淡的空闲光标和滚动。

**字段内部。** `icon` 位于文本之前（`--t3`，聚焦时 `--t2`）。`keys` 在字段空闲且为空时于末尾绘制一个键帽表示快捷键（`["cmd","f"]` 显示为 ⌘F）——它说明如何到达该字段，所以字段获得按键或文本后它便离开。`clear: true` 在字段有文本且不是 `readonly` 时于末尾绘制一个填充的圆圈 ×；点击会发送 `action` `clear`，由你的程序清空 `text`。`unit` 是文本之后的等宽单词（`bytes`、`ms`、`MB`）。

**附着在环上。** `prefix` 和 `suffix` 是淡染色的等宽凹槽，延伸到环边，并以细线与文本分隔：这是值中固定的部分，不属于 `text`。`stepper: true` 在末尾附上一段 ⌃⌄；其上下两半分别发送 `action` `inc` 和 `dec`，由你的程序设置新的 `text`。`buttons` 附着动作：`default` 按钮是一段细线区（一个图标或一个短词），`primary`、`quiet` 和 `danger` 是环内嵌的小按钮（`input` 中 22 px，`editor` 中 24 px；一个 `primary` 的「发送」）。每次点击都发送 `action`，并带上按钮的 `act`；内置 act 与其他指针动作一样运行，因此 `copy` 复制字段的文本（机密字段复制其自身文本，而不是圆点）。

**机密。** `secret: true` 为 `text` 的每个 UTF-16 单元绘制一个 `•`（BMP 之外的 emoji 占两个），因此 `cursor`、`anchor`、`decor` 和 `edit` 的偏移量含义一如既往，并附上一只就地显示文本的眼睛图标。眼睛是局部的，像卡片的折叠一样：它立即翻转，不发送任何内容，并由节点的 `key` 在兄弟节点间记住（否则用其 id）。当你的 `reveal` 属性变化时，它重新归你掌控：发送 `reveal: true` 显示文本（如「显示密码」设置），`false` 隐藏。机密字段从不被高亮（`lang` 被忽略），不显示 `ghost`，复制其圆点的原生选区复制的是圆点；以 `typeahead` 保留的键入也绘制为圆点。其无障碍名称默认为 `"Password"`。

`editor` 接受 `variant` 和 `buttons`（提示输入框）：field 外观为它加框，其按钮位于右下角，默认的显示为低调的圆角图标。

顺序，自起点起：`prefix`、`icon`、文本、`unit`、×、`keys`、vim 模式胶囊，然后附着部分：`suffix`、眼睛图标、按顺序的 `buttons`、步进器。

```lua
local ui = tern.ui

local function view(state)
	return {
		main = ui.col({
			ui.node("input", {
				key = "find",
				text = state.query,
				cursor = #state.query,
				placeholder = "Find in table",
				icon = "search",
				keys = { "cmd", "f" },
				clear = true,
			}),
			ui.node("input", {
				key = "size",
				text = tostring(state.size),
				stepper = true,
				unit = "bytes",
			}),
			ui.node("input", {
				key = "token",
				text = state.token,
				secret = true,
				buttons = { { act = "copy", icon = "copy", title = "Copy token" } },
			}),
			ui.node("input", {
				key = "ask",
				text = state.draft,
				placeholder = "Ask anything…",
				buttons = { { act = "send", text = "Send", variant = "primary", keys = { "enter" } } },
			}),
		}),
	}
end

local function event(state, ev)
	if ev.ev == "action" and ev.act == "clear" then
		state.query = ""
	elseif ev.ev == "action" and ev.act == "inc" then
		state.size = state.size * 2
	elseif ev.ev == "action" and ev.act == "dec" then
		state.size = math.max(1, state.size // 2)
	elseif ev.ev == "action" and ev.act == "send" then
		send(state.draft)
	end
end
```

TSX（TypeScript SDK）中相同：

```tsx
<col>
   <input key="find" text={s.query} cursor={s.query.length} placeholder="Find in table"
          icon="search" keys={['cmd', 'f']} clear
          onAction={{ clear: () => { s.query = ''; render(); } }} />
   <input key="url" text={s.host} prefix="https://" suffix=".com" />
   <input key="size" text={String(s.size)} stepper unit="bytes"
          onAction={{ inc: () => step(2), dec: () => step(0.5) }} />
   <input key="token" text={s.token} secret
          buttons={[{ act: 'copy', icon: 'copy', title: 'Copy token' }]} />
   <input key="ask" text={s.draft} placeholder="Ask anything…"
          buttons={[{ act: 'send', text: 'Send', variant: 'primary', keys: ['enter'] }]}
          onAction={{ send: () => send(s.draft) }} />
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-input-addons.light.png" srcset="/figures/elements-input-input-addons.light.png 2x" alt="三列共六个加框字段。A：带放大镜、占位符 Find in table 和 ⌘F 键帽的搜索字段；同一个字段里是 alice，末尾有一个填充的圆圈 ×。B：deploy.acme 夹在 https:// 凹槽和 .com 凹槽之间；4096 带单位 bytes 和附着的上下步进器。C：Ask anything… 带一个内嵌的渐变「发送」按钮；一个以圆点显示的机密字段，附有眼睛图标和复制区段">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-input-addons.dark.png" srcset="/figures/elements-input-input-addons.dark.png 2x" alt="三列共六个加框字段。A：带放大镜、占位符 Find in table 和 ⌘F 键帽的搜索字段；同一个字段里是 alice，末尾有一个填充的圆圈 ×。B：deploy.acme 夹在 https:// 凹槽和 .com 凹槽之间；4096 带单位 bytes 和附着的上下步进器。C：Ask anything… 带一个内嵌的渐变「发送」按钮；一个以圆点显示的机密字段，附有眼睛图标和复制区段">
<figcaption>字段内部（A）、附着的凹槽与步进器（B）、附着的按钮与机密字段（C），均位于无衬线区域。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-input-addons-mono.light.png" srcset="/figures/elements-input-input-addons-mono.light.png 2x" alt="同样的六个字段位于默认等宽区域：文本和占位符为等宽，凹槽、键帽和按钮不变">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-input-addons-mono.dark.png" srcset="/figures/elements-input-input-addons-mono.dark.png 2x" alt="同样的六个字段位于默认等宽区域：文本和占位符为等宽，凹槽、键帽和按钮不变">
<figcaption>同样的字段位于默认等宽区域。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-input-addons-states.light.png" srcset="/figures/elements-input-input-addons-states.light.png 2x" alt="各种状态。左：带强调色环的已聚焦搜索字段，alice 及其清除 ×，键帽已消失；一个已显示的机密字段以等宽显示 «redacted:sk-…»，眼睛图标被划掉；一个只读的 512 MB 字段带变暗的步进器。右：一个带淡化「附加」区段和忙碌「发送」按钮的字段；一个带 ⌘K 键帽和低调过滤按钮的 Search issues 字段；一个长 URL 以等宽位于 https:// 凹槽之后，在字段末尾被截断，带一个 Open 区段。下方：一个多行编辑器以 field 外观加框，右下角有「附加」图标和带 ⏎ 键帽的「发送」按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-input-addons-states.dark.png" srcset="/figures/elements-input-input-addons-states.dark.png 2x" alt="各种状态。左：带强调色环的已聚焦搜索字段，alice 及其清除 ×，键帽已消失；一个已显示的机密字段以等宽显示 «redacted:sk-…»，眼睛图标被划掉；一个只读的 512 MB 字段带变暗的步进器。右：一个带淡化「附加」区段和忙碌「发送」按钮的字段；一个带 ⌘K 键帽和低调过滤按钮的 Search issues 字段；一个长 URL 以等宽位于 https:// 凹槽之后，在字段末尾被截断，带一个 Open 区段。下方：一个多行编辑器以 field 外观加框，右下角有「附加」图标和带 ⏎ 键帽的「发送」按钮">
<figcaption>焦点、<code>reveal</code>、<code>readonly</code>、<code>mono</code>、禁用、忙碌和低调按钮，以及一个带 <code>buttons</code> 的 <code>editor</code>。</figcaption>
</figure>

**属性**（附加在 `input` 的属性上；`editor` 接受 `variant` 和 `buttons`）：

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"well"` \| `"field"` | 有任何附加件时为 `"field"`，否则 `"well"` | 外观；未知值按默认值处理 |
| `icon` | string（图标名） | 无 | 前置图标；未知名称不绘制 |
| `keys` | string \| string[]（按键名） | 无 | 字段空闲且为空时在末尾绘制一个键帽表示快捷键（`["cmd","f"]` 显示 ⌘F） |
| `mono` | boolean | `false` | 在无衬线区域中，`field` 的文本保留终端的等宽字体（URL、令牌） |
| `clear` | boolean | `false` | 文本非空且字段非 `readonly` 时在末尾显示圆圈 ×；发送 `action` `clear` |
| `prefix` | string | 无 | 文本之前的等宽凹槽，附着在环上 |
| `suffix` | string | 无 | 文本之后的等宽凹槽，附着在环上 |
| `unit` | string | 无 | 文本之后的等宽单位，位于字段内部 |
| `stepper` | boolean | `false` | 附着的 ⌃⌄ 区段；发送 `action` `inc` / `dec`；`readonly` 时变暗且无响应 |
| `secret` | boolean | `false` | 为 `text` 的每个 UTF-16 单元绘制 `•`，并附一只就地显示它的眼睛图标 |
| `reveal` | boolean | `false` | 机密字段的显示状态；变化优先于眼睛图标 |
| `buttons` | `Button[]` | 无 | 附着按钮，按顺序，位于眼睛图标之后、步进器之前 |

`Button`：

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `act` | string | 必填 | 点击发送的 act（`"copy"` 复制文本；`"x=y"` 发送 `act` `x` 带 `value` `y`）；没有该字段的项被跳过 |
| `text` | string | 无 | 标签；没有时按钮只显示图标 |
| `icon` | string（图标名） | 无 | 前置图标 |
| `variant` | `"default"` \| `"primary"` \| `"quiet"` \| `"danger"` | `"default"` | `default`：附着的细线区段；其余：`button` 类型外观的内嵌 `sm` 按钮（`editor` 中 24 px） |
| `keys` | string[] | 无 | 标签之后的键帽（内嵌按钮） |
| `title` | string | 标签与键帽 | 工具提示；也是仅图标按钮的无障碍名称（否则用其 `act`） |
| `disabled` | boolean \| string | `false` | 淡化且无响应；字符串为工具提示中的原因 |
| `busy` | boolean | `false` | 在图标位置显示旋转指示（内嵌按钮），无响应 |

**事件：** 除 [`editor`](#editor) 的 `focus`、`edit` 和 `undo` 外：

| 事件 | 时机 | 载荷 |
| --- | --- | --- |
| `action` `clear` | 点击 × | `{ev = "action", id, act = "clear", mods?, values?}` |
| `action` `inc` / `dec` | 点击步进器的一半 | `{ev = "action", id, act = "inc"}` / `"dec"` |
| `action` `<act>` | 点击按钮 | `{ev = "action", id, act, value?, mods?, values?}`；内置 act（`copy`、`open` 等）作为指针动作运行 |

它们都不会请求焦点或移动光标，眼睛图标也不发送任何内容。在已关闭的界面上，或以 `listen = false` 打开的界面上，各部件照常绘制但不发送任何内容，眼睛图标也不翻转。

**键盘模型。** 附加件与 `button` 一样只响应指针：按下永不夺走你程序的按键。自己绑定按键并驱动属性：⌘F 聚焦字段（`focus` 操作；`keys` 只显示键帽），Esc 像 `clear` 那样清空 `text`，↑/↓ 像 `inc`/`dec` 那样改变值，Enter 像「发送」按钮那样发送，而「显示密码」快捷键设置 `reveal`。

**样式：**

```html
<div class="sf sf-input focused" data-id="main.find" data-variant="field" role="textbox"
     aria-multiline="false" aria-placeholder="Find in table">
	<span class="sf-in-pre sf-in-well">https://</span>
	<span class="sf-in-ic" aria-hidden="true"><svg class="ico">…</svg></span>
	<div class="sf-ed-scroll"><div class="sf-ed-text">alice<span class="sf-caret"></span></div></div>
	<span class="sf-in-unit">bytes</span>
	<button class="sf-in-x sf-in-act" data-act="clear" aria-label="Clear" title="Clear"><svg class="ico">…</svg></button>
	<span class="sf-kbd kbds sf-in-keys" aria-hidden="true"><span class="kbd">⌘F</span></span>
	<span class="sf-ed-mode"></span>
	<span class="sf-in-end">
		<span class="sf-in-suf sf-in-well">.com</span>
		<button class="sf-in-seg sf-in-act sf-in-eye only-ic" aria-label="Show" aria-pressed="false"><svg class="ico">…</svg></button>
		<button class="sf-in-seg sf-in-act only-ic" data-act="copy" aria-label="Copy key" title="Copy key"><svg class="ico">…</svg></button>
		<button class="sf-button sf-in-btn sf-in-act" data-act="send" data-variant="primary" data-size="sm"><span class="sf-btn-label">Send</span></button>
		<span class="sf-in-step" role="group">
			<button class="sf-in-stepb sf-in-act" data-act="inc" aria-label="Increment"><svg class="ico">…</svg></button>
			<button class="sf-in-stepb sf-in-act" data-act="dec" aria-label="Decrement"><svg class="ico">…</svg></button>
		</span>
	</span>
</div>
```

每个部件只在其属性要求时出现。

| 目标 | 选择器 |
| --- | --- |
| 外观 | `.sf-input[data-variant='field']`、`.sf-editor[data-variant='field']` |
| 状态 | `.sf-input.secret`、`.revealed`（机密字段显示其文本）、`.mono`，以及如上所述的 `.focused`、`.readonly`、`.empty` |
| 内部 | `.sf-in-ic`、`.sf-in-unit`、`.sf-in-x`、`.sf-in-keys` |
| 附着 | `.sf-in-well`（`.sf-in-pre`、`.sf-in-suf`）、`.sf-in-end`、`.sf-in-seg`（`.only-ic`、`.on`、`.disabled`、`.busy`）、`.sf-in-eye`、`.sf-in-btn`（一个 `.sf-button`）、`.sf-in-step`、`.sf-in-stepb` |
| 每个可动作部件 | `.sf-in-act[data-act]` |

## `otp`

一种短代码，每个格子输入一个字符：登录验证码的六位数字、配对 PIN、设备代码。每个字符占据自己的格子，组与组之间用短横分隔，下一个按键将进入的格子带上强调色环和闪烁光标，因此用户总能看出还剩多少。只要代码长度固定就用它；自由文本请用 [`input`](#input)。

与视图中的每个字段一样，代码归你所有：按键作为输入到达你的程序，你用 `text` 作答（当光标不在文本之后时还要给 `cursor`）。Tern 只绘制，从不编辑。格子永远不会获得键盘焦点。

**构建：** `tern.ui.node("otp", { text = …, length = 6 })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | 目前已键入的字符，每格一个。超出 `length` 的字符不绘制 |
| `length` | integer | `6` | 格子数量，钳制到 1–12 |
| `group` | integer | `3` | 每组格子数；组之间用短横（`.sf-otp-sep`）分隔。`0`，或不小于 `length` 的值，绘制为一组 |
| `cursor` | integer \| `false` | `text` 的长度 | 活动格子（从 0 开始）：强调色环，为空时还有光标。钳制到第一个空格子；等于 `length`（默认情况下即代码已满）、为负或 `false` 时不显示活动格子 |
| `variant` | `"cells"` \| `"joined"` \| `"underline"` | `"cells"` | 外观（见下）。其他值按 `cells` 处理 |
| `mask` | boolean \| string | `false` | 隐藏已键入内容：`true` 在每个已填格子中绘制圆点，字符串则绘制其首个字符（`"*"`） |
| `state` | `"error"` \| `"success"` | 无 | `error` 用 `--bad` 给格子加环、给提示上色并让代码抖动一次（减弱动态效果下不抖）；`success` 用 `--ok` 给它们加环。其他值按无处理 |
| `hint` | string | 无 | 格子下方的低调一行，12px `--t3`：代码发往何处、重发倒计时、错误信息。取状态的颜色 |
| `disabled` | boolean 或 string | `false` | 变暗，无活动格子，点击不发送任何内容；类 `disabled`，`aria-disabled="true"` |

通用属性同样有效：`title`、`aria`（组的名称；默认 "One-time code"）、`tone` 以及弹性布局属性。代码按格子定尺寸，从不拉伸（`align-self: flex-start`）。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `cells` | 在 `--card` 上分离的 34×40 方块，带 `--l2` 细线环（填满后为 `--l3`），18px 等宽数字，组间一个短横；活动格子获得 1.5px 强调色环和 3px 强调色光晕 | 默认：登录验证码、PIN |
| `joined` | 每组是一个字段（`--card`、`--l3` 环），由 `--l2` 细线分成 38×38 的格子；活动格子以强调色染色 | 密集表单与表格页，六个方块显得太吵的场合 |
| `underline` | 无框：数字位于 2px 横线之上（`--l3`，已填为 `--t4`，活动为强调色），提示在下方 | 安静流程、引导页、独立页面上的验证码 |

键入的字符在 .18 s 内升入其格子；悬停会加强格子的环（或横线），按下则稳定到 96%。光标像字段的一样闪烁，在减弱动态效果下、在暂停或未聚焦的窗格中保持静止。错误抖动（.32 s，左右几像素）在每次 `state` 变为 `"error"` 时播放，且在减弱动态效果下从不播放；期间设置另一个状态（或不设）即可再次抖动。

**子节点：** 无（被忽略）。

**事件：** 在代码启用且界面监听时，点击某个格子会立即把光标移到那里，并发送

```lua
{ ev = "action", id = "<the otp's id>", act = "focus", value = 2 }
```

`value` 是光标所去的格子：被点击的那个，或者当点击落在文本之后时，是第一个空格子（因此点击半输入代码的最后一个格子仍意味着「在这里输入」）。把你的焦点移到代码并把 `cursor` 设为其 `value`（或忽略它：模态覆盖层会保留按键）。本地光标保持，直到你下一次改变 `text` 或 `cursor`，后者优先。禁用的代码、已关闭的界面或以 `listen = false` 打开的界面不发送、也不移动任何内容。对格子的点击不会到达代码周围的节点。

**键盘模型。** 你的程序拥有每个按键；一种常见的映射：

| 按键 | 动作 |
| --- | --- |
| 代码接受的字符 | 替换 `cursor` 处的字符（在末尾则追加），然后前进：设置 `text`，仅当光标不在文本之后时才设 `cursor` |
| Backspace | 删除光标之前的内容（或当光标停在已填格子上时，删除该格子下的字符） |
| ← / → | 在文本范围内移动 `cursor` |
| 粘贴（括号包围） | 取接受的字符，最多 `length` 个，作为整个 `text` |
| Enter，或最后一个字符 | 提交；以 `state = "error"` 和一条 `hint` 作答，或 `"success"` |

用户再次键入时立即清除 `state`。

**样式：**

```html
<div class="sf sf-otp" data-id="main.code" data-variant="cells" data-state="error"
	role="group" aria-label="One-time code" aria-invalid="true" aria-disabled="false">
	<div class="sf-otp-row">
		<div class="sf-otp-group">
			<span class="sf-otp-cell filled" role="button" aria-label="Character 1 of 6: 4"><span class="sf-otp-ch">4</span></span>
			<span class="sf-otp-cell filled" role="button" aria-label="Character 2 of 6: 8"><span class="sf-otp-ch">8</span></span>
			<span class="sf-otp-cell filled" role="button" aria-label="Character 3 of 6: 1"><span class="sf-otp-ch">1</span></span>
		</div>
		<span class="sf-otp-sep" aria-hidden="true"></span>
		<div class="sf-otp-group">
			<span class="sf-otp-cell on" role="button" aria-current="true" aria-label="Character 4 of 6"><i class="sf-otp-caret" aria-hidden="true"></i></span>
			<span class="sf-otp-cell" role="button" aria-label="Character 5 of 6"></span>
			<span class="sf-otp-cell" role="button" aria-label="Character 6 of 6"></span>
		</div>
	</div>
	<div class="sf-otp-hint">That code didn’t work. Try again.</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-otp` |
| 变体 / 状态 | `.sf-otp[data-variant='joined']`、`.sf-otp[data-state='error']`（`[aria-invalid='true']`）、`[data-state='success']` |
| 禁用 / 已满 | `.sf-otp.disabled`（`[aria-disabled='true']`）、`.sf-otp.full`（每个格子都已填） |
| 一组（连体字段） | `.sf-otp-group` |
| 一个格子 | `.sf-otp-cell`，已填 `.filled`，活动 `.on`（`[aria-current='true']`） |
| 组间短横 | `.sf-otp-sep` |
| 字符 / 掩码圆点 / 光标 | `.sf-otp-ch`、`.sf-otp-dot`、`.sf-otp-caret`（内部，可能变化） |
| 下划线横线 | `.sf-otp[data-variant='underline'] .sf-otp-cell::after` |
| 提示 | `.sf-otp-hint` |

格子用 `box-shadow` 绘制其环（连体外观绘制在 `.sf-otp-group` 上），数字在任何区域（等宽或无衬线）都是 `500 18px` 等宽字体加表格数字。被掩码格子的标签说的是 "filled" 而不是那个字符。

```lua
local ui = tern.ui

return ui.col({
	ui.text({ ui.span("Enter the code we sent to •••• 42", "muted") }),
	ui.node("otp", {
		key = "code",
		text = state.code,
		cursor = state.cursor,
		state = state.wrong and "error" or nil,
		hint = state.wrong and "That code didn’t work. Try again." or ("Resend in 0:" .. state.wait),
	}),
})
```

TSX 中相同，其中 `onAction` 把 act 映射到处理器：

```tsx
<col gap="sm">
   <text>Enter the code we sent to •••• 42</text>
   <otp
      key="code"
      text={s.code}
      cursor={s.cursor}
      state={s.wrong ? 'error' : undefined}
      hint={s.wrong ? 'That code didn’t work. Try again.' : `Resend in 0:${s.wait}`}
      onAction={{ focus: ev => { s.cursor = ev.value as number; render(); } }}
   />
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-otp.light.png" srcset="/figures/elements-input-otp.light.png 2x" alt="四个一次性验证码，已键入 481：六个分离格子分成两组各三个，中间一个短横，第四个带强调色环和光标；一个由六个细线格子组成的连体字段，第四个被染色；两个连体字段各三个，中间一个短横；以及数字位于短横线上，第四条横线为强调色，下方提示为 Code sent to •••• 42 · resend in 0:24">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-otp.dark.png" srcset="/figures/elements-input-otp.dark.png 2x" alt="四个一次性验证码，已键入 481：六个分离格子分成两组各三个，中间一个短横，第四个带强调色环和光标；一个由六个细线格子组成的连体字段，第四个被染色；两个连体字段各三个，中间一个短横；以及数字位于短横线上，第四条横线为强调色，下方提示为 Code sent to •••• 42 · resend in 0:24">
<figcaption>三种外观：<code>cells</code>、<code>joined</code>（先一组，然后 3 – 3）以及带 <code>hint</code> 的 <code>underline</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-otp-states.light.png" srcset="/figures/elements-input-otp-states.light.png 2x" alt="各种状态下的代码：空，光标在第一个格子；部分，已键入 48；已满，481927 且无活动格子；错误，红色环和红色提示 That code didn’t work；成功，绿色环和提示 Verified；掩码，四个圆点；禁用且变暗；一个连体字段处于错误状态；一个四位下划线代码处于成功状态">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-otp-states.dark.png" srcset="/figures/elements-input-otp-states.dark.png 2x" alt="各种状态下的代码：空，光标在第一个格子；部分，已键入 48；已满，481927 且无活动格子；错误，红色环和红色提示 That code didn’t work；成功，绿色环和提示 Verified；掩码，四个圆点；禁用且变暗；一个连体字段处于错误状态；一个四位下划线代码处于成功状态">
<figcaption>空、部分、已满、<code>error</code>、<code>success</code>、<code>mask</code>、<code>disabled</code>，以及其他外观下的这些状态。</figcaption>
</figure>

## `select`

从菜单中挑选的值，采用 kit 的 select 外观：当前选项位于触发器上，打开后是一个玻璃菜单列出各选项，当前项带勾选。它涵盖 select、原生弹出按钮和组合框。当你需要从一组中选一个值，而分段选择会超过三四个选项时用它：模型、区域、分支、排序方式。

两种外观，由 `variant` 决定，外加一个行为属性：

- **`field`**（默认）是一个 30px 的卡片按钮，带细线环、值和箭头，用于表单与设置。其菜单会勾选当前选项，并在右侧以低调等宽字体绘制每个选项的 `detail`。
- **`quiet`** 没有环：值（位于低调 `label` 之后，如 "Model  Sonnet 4.5"）在一个丸形上，悬停和打开时显示，用于面板标题和栏。其菜单用强调色给当前选项染色而不是勾选它。
- **`search = true`** 让任一种外观成为组合框。打开时，`field` 的触发器变成搜索行（一个搜索图标、带光标的 `query`，以及像 `3 of 24` 这样的计数）；`quiet` 触发器保持其丸形，搜索行位于菜单顶部。标签中按 `list` 标记 `filter` 的方式标记查询的命中项，`group` 名称绘制为分区标题。

select 在 `col` 中保持 `align-self: flex-start`，并且在任何区域（等宽或无衬线）都以 Tern 的 UI 字体（Geist）绘制；详情和计数为等宽。菜单位于触发器下方 4px、在节点内部，因此周围的卡片或行不会裁剪它；完成布局后，如果窗格上方空间更多且菜单在下方放不下，它便改为在触发器上方打开，而当它要超出窗格右缘时与触发器的右缘对齐。一次大约显示十行 30px 的行；更多则在菜单内部滚动，并让高亮的选项保持在视野内。

**构建：** `tern.ui.node("select", props)`。没有专用构建器。

**指针与按键。** 与 `el` 控件一样，select 从不获得焦点：按键进入你的 `key` 处理器，由它通过属性驱动菜单。指针立即行动，之后再告知你：

- 点击触发器打开或关闭菜单并发送 `toggle`；
- 点击选项将其显示为值、关闭菜单并发送 `change`（当它是另一个值时），然后发送 `toggle`；
- 在打开的菜单及其触发器之外的任何地方按下，会关闭它并发送 `toggle`（轻触关闭）。

Tern 会在节点绘制期间记住那个打开状态和选择，并把它们覆盖在你的属性之上绘制，直到你的 `open` 或 `value` 与它上次绘制的不同：把 `change` 镜像进 `value`、把 `toggle` 镜像进 `open`，你就始终是所有者。点击已打开组合框的搜索行会保持其打开（按键在那里输入）。禁用的 select，以及已关闭或以 `listen = false` 打开的界面上的任何 select，照常绘制但不打开任何东西也不发送任何内容。

**在组合框中键入。** 搜索行是绘制出来的，不是原生字段，与 [`picker`](lists.md#picker) 的完全一样：你的 `key` 处理器保存查询及其光标，把它们作为 `query` 和 `cursor` 发回，并自行过滤 `options`（Tern 标记的也是同一段文本）。以 input 类型的[按键处理器](#input)为编辑查询的范本；搜索行不提供 ⌘C、选区和输入法组合。一种典型的键盘模型：

| 按键 | 关闭时 | 打开时 |
| --- | --- | --- |
| Enter、Space、↓ | `open = true`、`active = value` | Enter：`value = active`、`open = false` |
| ↑ / ↓ | | 在启用的选项间移动 `active` |
| Escape | | `open = false`（组合框还会清除 `query`） |
| 文本、Backspace、← → | | 组合框：编辑 `query` 和 `cursor`，重新过滤 `options`，`active` = 第一个匹配项 |

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | string | 无 | 当前选项的 `value`。没有时触发器显示 `placeholder`。没有任何选项具有的值（你的搜索缩小后的列表）按原样显示 |
| `options` | `{ string \| SelectOption }` | `{}` | 按顺序排列的选项。字符串即值和标签都是该字符串的选项。`SelectOption` 见下 |
| `variant` | `"field"` \| `"quiet"` | `"field"` | 外观（见上）。其他值按 `field` 处理 |
| `label` | string | 无 | 触发器上值之前的低调标签（"Model"），以及组合框的无障碍名称（除非 `aria` 给出了一个） |
| `placeholder` | string | `"Select…"`；搜索时为 `"Search…"` | 没有 `value` 时触发器的文本，以及没有 `query` 时搜索行的文本 |
| `size` | `"sm"` \| `"md"` | `"md"` | `field`：30px（`sm` 26px）。`quiet`：28px（`sm` 22px）。`sm` 菜单的行高 26px |
| `disabled` | boolean 或 string | `false` | 变暗且无响应：不打开、不发送，类 `disabled`，`aria-disabled="true"`。字符串为原因，作为触发器的工具提示 |
| `open` | boolean | `false` | 菜单显示（由你驱动的键盘状态）。变化优先于指针的打开或关闭 |
| `active` | string | 当前 `value` | 高亮选项的 `value`（键盘光标，类 `sel`）；变化时滚动到视野内。没有选项具有它时忽略 |
| `search` | boolean | `false` | 组合框（见上） |
| `query` | string | `""` | 在搜索行中绘制的搜索文本；其命中项在标签中标记 |
| `cursor` | number | `query` 末尾 | `query` 中的光标，以 UTF-16 单元计 |
| `total` | number | 无 | 整个集合的大小：有 `query` 时，计数显示为 `<options shown> of <total>`（没有时只显示数字） |
| `empty` | string | 有 `query` 时为 `"No matches"`，否则 `"No options"` | `options` 为空时菜单的文本 |

**`SelectOption`：**

| 字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | string | 必填 | `value`、`active` 和 `change` 所携带的内容。没有该字段的项被跳过 |
| `label` | string | `value` | 选项显示的内容，以及当前时触发器显示的内容 |
| `detail` | string | 无 | 选项右侧的低调等宽文本（`default`、`200k`、`$3 / $15`） |
| `icon` | 图标名 | 无 | [Tern 的图标集](data.md#icon-names)中的前置图标（`provider:anthropic` 表示某提供商的标志）；当前选项的图标也会出现在触发器上 |
| `group` | string | 无 | 分区标题，绘制在每组具有相同 group 的连续选项的第一个之上 |
| `disabled` | boolean | `false` | 绘制得极淡，永不可选 |

通用属性同样有效：`title`、`aria`（组合框的名称）、`key`、`tone`（为你的样式表设置 `--tc`）、`hidden` 以及弹性布局属性。

**变体。**

| `variant` | 触发器 | 菜单 | 用途 |
| --- | --- | --- | --- |
| `field` | kit 的 `.sel-btn`：`--card`（深色为 `--raise`）配 `--l2` 细线环；悬停环为 `--l3`；打开时 55% 强调色环和 3px 强调色光晕 | 玻璃 `.pop.sel-menu`：当前选项之前的强调色勾选、等宽详情 | 表单、设置、对话框 |
| `quiet` | 无填充、无环，值为字重 500，位于 `--t3` 标签之后；悬停 `--l1`，打开和按下 `--l2` | 当前选项以 `--accent-ink` 显示在 10% 强调色染色上，无勾选列 | 面板标题、栏、工具栏 |
| 任一，`search = true` | 打开时：`field` 在其强调色环内变为搜索行；`quiet` 保持其丸形 | `quiet`：搜索行以 `--l1` 丸形位于菜单顶部 | 超过十来个选项，或选项来自搜索 |

菜单以 kit 的 `popIn` 弹入（.22s）；按下会立即把触发器缩至 98.5%；悬停与选区的染色在 .12–.15s 内渐显。在 Tern 的减弱动态效果（`.sf-still`）或系统的减弱动态效果下，菜单无动效出现，光标停止闪烁。

**子节点：** 无（被忽略）。

**事件：**

```lua
{ ev = "change", id = "<the select's id>", value = "haiku" }  -- an option was picked
{ ev = "toggle", id = "<the select's id>", open = true }      -- the pointer opened or closed the menu
```

`change` 只在所选与显示的值不同时到来；选择总会关闭菜单，因此其后会跟随一个 `open = false` 的 `toggle`。与卡片的 `toggle` 不同，select 的携带的是 `open` 而不是 `collapsed`。在 `el` 表单内，select 不发送 `values`；请从你的状态中读取其值。

**样式：**

```html
<div class="sf sf-select open search" data-id="main.model" data-variant="field" data-size="md">
	<button class="sf-select-btn sel-btn" role="combobox" aria-haspopup="listbox" aria-expanded="false">
		<span class="sf-select-ic"><svg class="ico">…</svg></span>     <!-- the current option's icon -->
		<span class="sf-select-label">Model</span>
		<span class="sf-select-v v">Sonnet 4.5</span>                  <!-- .ph: the placeholder -->
		<svg class="ico sf-select-chev">…</svg>
	</button>
	<!-- a field combobox while open: the trigger is the search line -->
	<button class="sf-select-btn sel-btn searching" role="combobox" aria-expanded="true">
		<span class="sf-select-find-ic"><svg class="ico">…</svg></span>
		<span class="sf-select-field"><span class="sf-select-q">son</span><span class="sf-select-caret"></span></span>
		<span class="sf-select-count">3 of 24</span>
	</button>
	<div class="pop sel-menu sf-select-menu" role="listbox">       <!-- .up over the trigger, .end right-aligned -->
		<div class="sf-select-find">…the search line (quiet)…</div>
		<div class="sf-select-rows">
			<div class="mi-sec sf-select-group" role="presentation">Anthropic</div>
			<div class="mi sf-select-opt cur sel" role="option" aria-selected="true" data-i="0">
				<span class="mi-ck"><svg class="ico">…</svg></span>     <!-- field only -->
				<span class="sf-select-ic">…</span>
				<span class="sf-select-text"><mark class="sf-mark">Son</mark>net 4.5</span>
				<span class="sub">200k</span>
			</div>
			<div class="sf-select-empty">No matches</div>
		</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-select` |
| 外观 / 尺寸 | `.sf-select[data-variant='quiet']`、`[data-size='sm']` |
| 状态 | `.sf-select.open`、`.search`、`.disabled` |
| 触发器 | `.sf-select-btn`（打开时 `[aria-expanded='true']`，作为搜索行时 `.searching`） |
| 触发器部件 | `.sf-select-ic`、`.sf-select-label`、`.sf-select-v`（`.ph`）、`.sf-select-chev`（内部，可能变化） |
| 搜索行 | `.sf-select-find-ic`、`.sf-select-field`、`.sf-select-q`、`.sf-select-caret`、`.sf-select-ph`、`.sf-select-count`、`.sf-select-find`（内部，可能变化） |
| 菜单 | `.sf-select-menu`（`.up`、`.end`）、`.sf-select-rows` |
| 选项 | `.sf-select-opt`（`.cur` 当前值，`.sel` 活动项，`.dis`） |
| 选项部件 | `.mi-ck`、`.sf-select-text`、`.sub`、`mark.sf-mark`（内部，可能变化） |
| 分区标题 / 空文本 | `.sf-select-group`、`.sf-select-empty` |

触发器与菜单复用 kit 的类（`.sel-btn`、`.pop`、`.sel-menu`、`.mi`、`.mi-ck`、`.mi-sec`、`.sub`），因此它们看起来与 Tern 自己的 select 一致；请通过 `.sf-select…` 类重新设定样式，它们的优先级高于 kit。

面板标题中的模型选择器，quiet 外观，由键盘驱动：

```lua
local ui = tern.ui

local MODELS = {
	{ value = "sonnet", label = "Sonnet 4.5", detail = "$3 / $15" },
	{ value = "opus", label = "Opus 4.1", detail = "$15 / $75" },
	{ value = "haiku", label = "Haiku 4.5", detail = "$1 / $5" },
}

local function view(state)
	return {
		main = ui.col({
			ui.node("card", { key = "review", head = "Review", ["end"] = "main.review.model" }, {
				ui.node("select", {
					key = "model",
					variant = "quiet",
					label = "Model",
					value = state.model,
					options = MODELS,
					open = state.open,
					active = state.active,
				}),
				ui.text("Reads the diff and leaves comments on the lines it would change."),
			}),
		}),
	}
end

local function index(value)
	for i, m in MODELS do
		if m.value == value then
			return i
		end
	end
	return 1
end

local function key(state, k, cx)
	if not state.open then
		if k.name == "enter" or k.name == "space" or k.name == "down" then
			state.open, state.active = true, state.model
		else
			return false
		end
	elseif k.name == "up" or k.name == "down" then
		local i = index(state.active) + (k.name == "down" and 1 or -1)
		state.active = MODELS[math.clamp(i, 1, #MODELS)].value
	elseif k.name == "enter" then
		state.model, state.open = state.active, false
	elseif k.name == "escape" then
		state.open = false
	else
		return false
	end
end

local function event(state, ev, cx)
	if ev.ev == "change" then
		state.model = ev.value
	elseif ev.ev == "toggle" then
		state.open, state.active = ev.open, state.model
	end
end
```

TSX 中的组合框（TypeScript SDK）：程序负责过滤，Tern 负责标记：

```tsx
const shown = models.filter((m) => m.label.toLowerCase().includes(query.toLowerCase()))

<select
   variant="field"
   search
   value={model}
   options={shown.map((m) => ({ value: m.id, label: m.label, detail: m.context, group: m.provider }))}
   query={query}
   cursor={cursor}
   total={models.length}
   open={open}
   active={active}
   placeholder="Search models…"
   onChange={(ev) => setModel(ev.value)}
   onToggle={(ev) => setOpen(ev.open)}
/>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-select.light.png" srcset="/figures/elements-input-select.light.png 2x" alt="一个 field 外观的 select 显示 Sonnet 4.5，其玻璃菜单打开：Sonnet 4.5 以强调色勾选，default 以低调等宽显示，Opus 4.1 高亮并带 deep，Haiku 4.5 带 fast。旁边是关闭状态：一个标为 Model 的 select 带 Anthropic 标志显示 Opus 4.1，一个小 select 显示 eu-west-1，占位符 Choose a region… 以浅淡文字显示，以及一个淡化的禁用 select">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-select.dark.png" srcset="/figures/elements-input-select.dark.png 2x" alt="一个 field 外观的 select 显示 Sonnet 4.5，其玻璃菜单打开：Sonnet 4.5 以强调色勾选，default 以低调等宽显示，Opus 4.1 高亮并带 deep，Haiku 4.5 带 fast。旁边是关闭状态：一个标为 Model 的 select 带 Anthropic 标志显示 Opus 4.1，一个小 select 显示 eu-west-1，占位符 Choose a region… 以浅淡文字显示，以及一个淡化的禁用 select">
<figcaption><code>field</code> 外观：打开且 <code>active</code> 在 Opus 上，然后是带 <code>label</code> 和图标、<code>sm</code>、占位符以及 <code>disabled</code> 的形态。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-select-quiet.light.png" srcset="/figures/elements-input-select-quiet.light.png 2x" alt="一个 Review 卡片，其标题末尾是一个 quiet select，低调标签 Model 位于灰色丸形上的 Sonnet 4.5 之前，其菜单在下方打开，Sonnet 4.5 以强调色显示在染色行上，右侧是等宽价格。其下是一栏小的 quiet select：带分支图标的 main、Effort high，以及占位符 Run where?">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-select-quiet.dark.png" srcset="/figures/elements-input-select-quiet.dark.png 2x" alt="一个 Review 卡片，其标题末尾是一个 quiet select，低调标签 Model 位于灰色丸形上的 Sonnet 4.5 之前，其菜单在下方打开，Sonnet 4.5 以强调色显示在染色行上，右侧是等宽价格。其下是一栏小的 quiet select：带分支图标的 main、Effort high，以及占位符 Run where?">
<figcaption>卡片标题中的 <code>quiet</code> 外观（其菜单与触发器右缘对齐），以及栏中的 <code>sm</code> quiet select。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-select-search.light.png" srcset="/figures/elements-input-select-search.light.png 2x" alt="左：一个 field 组合框，其触发器是强调色环中的搜索行，带搜索图标、查询 son 和光标，右侧等宽显示 3 of 24；其菜单把 Sonnet 4.5 和 Sonnet 4 归在 Anthropic 下，把 Sonar Pro 归在 Perplexity 下，每个标签中 Son 都被标记。右：一个标为 Repo 的 quiet 组合框，其菜单顶部是搜索行，占位符 Find a repository…，下方是带文件夹图标的三个仓库">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-select-search.dark.png" srcset="/figures/elements-input-select-search.dark.png 2x" alt="左：一个 field 组合框，其触发器是强调色环中的搜索行，带搜索图标、查询 son 和光标，右侧等宽显示 3 of 24；其菜单把 Sonnet 4.5 和 Sonnet 4 归在 Anthropic 下，把 Sonar Pro 归在 Perplexity 下，每个标签中 Son 都被标记。右：一个标为 Repo 的 quiet 组合框，其菜单顶部是搜索行，占位符 Find a repository…，下方是带文件夹图标的三个仓库">
<figcaption><code>field</code> 上的 <code>search = true</code>（触发器即搜索行）以及 <code>quiet</code> select 上的（搜索行位于菜单顶部）。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-select-states.light.png" srcset="/figures/elements-input-select-states.light.png 2x" alt="一个组合框正在搜索 gpt-9，菜单显示 No matches；一个标为 Branch 的窄 select，其长值以省略号结尾；一个淡化的禁用 quiet select">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-select-states.dark.png" srcset="/figures/elements-input-select-states.dark.png 2x" alt="一个组合框正在搜索 gpt-9，菜单显示 No matches；一个标为 Branch 的窄 select，其长值以省略号结尾；一个淡化的禁用 quiet select">
<figcaption>查询没有选项、长值被省略号截断、禁用的 <code>quiet</code> select。</figcaption>
</figure>

## `calendar`

可供选择的日期。默认的 `month` 变体是月网格：星期字母、选中的日期为强调色圆盘、范围为两个圆盘由染色带连接、今天带环、周末淡化、你标记的日期上有圆点，还有 ‹ › 切换月份。`week` 变体用于较矮的窗格：一列预设（"Today"、"Last 7 days"）配一条七天的条带，范围在其上染色。当挑选日期就是视图本身时（排期、报表的时间窗口）使用日历；在表单中请用 [`date`](#date) 字段，它把同样的网格折进一个浮层。

一切都是数据优先：你发送 `value`（一个 `"YYYY-MM-DD"` 日期，或在 `range = true` 时一个 `[from, to]` 对）而 Tern 绘制它。点击立即显示，事件随后到来；你下一次的 `value` 优先于用户的选择。范围按任意顺序两次点击：第一次点击的一端单独显示，同时染色带在指针下预览，第二次点击发送一个 `change`，两端已排序。`min` 之前或 `max` 之后的日期变暗并拒绝点击，‹ › 停在不含任何允许日期的月份。

日期是用户日历上的日期，没有时间也没有时区。`today` 默认为系统的本地日期；当你的「今天」概念不同时（服务器的时区、测试）请发送它。

```lua
local ui = tern.ui

ui.node("row", { gap = "lg" }, {
	ui.node("calendar", {
		key = "trip",
		range = true,
		value = { "2026-10-12", "2026-10-16" },
		month = "2026-10",
	}),
	ui.node("calendar", {
		key = "deploy",
		value = "2026-10-21",
		min = "2026-10-06",
		max = "2026-10-27",
		weekStart = "sun",
		marks = { "2026-10-08", { date = "2026-10-14", tone = "warning" } },
		note = "Deploys run Tue–Thu · 3 scheduled",
	}),
})
```

TSX（TypeScript SDK）中相同：

```tsx
<row gap="lg">
   <calendar key="trip" range value={[from, to]} month="2026-10"
      onChange={(e) => setTrip(e.value)} />
   <calendar key="deploy" value={day} min="2026-10-06" max="2026-10-27"
      weekStart="sun" marks={deploys} note="Deploys run Tue–Thu · 3 scheduled"
      onChange={(e) => setDay(e.value)} />
</row>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-calendar.light.png" srcset="/figures/elements-input-calendar.light.png 2x" alt="两个 2026 年 10 月的月历。左：从 12 日到 16 日的范围，以两个蓝色圆盘由淡蓝带连接，30 日带环表示今天，周末为灰色。右：以周日为首的一月，21 日被选中，6 日之前和 27 日之后的日期变暗，标记日期下方有彩色圆点，网格下方有一条注释。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-calendar.dark.png" srcset="/figures/elements-input-calendar.dark.png 2x" alt="两个 2026 年 10 月的月历。左：从 12 日到 16 日的范围，以两个蓝色圆盘由淡蓝带连接，30 日带环表示今天，周末为灰色。右：以周日为首的一月，21 日被选中，6 日之前和 27 日之后的日期变暗，标记日期下方有彩色圆点，网格下方有一条注释。">
<figcaption>带今天的环的 <code>range</code>，以及带 <code>min</code>、<code>max</code>、<code>marks</code>、<code>weekStart = "sun"</code> 和 <code>note</code> 的单个日期。</figcaption>
</figure>

`week` 变体，带预设：

```lua
ui.node("calendar", {
	key = "window",
	variant = "week",
	range = true,
	value = { "2026-10-24", "2026-10-30" },
	preset = "7d",
	presets = {
		{ id = "today", label = "Today" },
		{ id = "yesterday", label = "Yesterday" },
		{ id = "7d", label = "Last 7 days" },
		{ id = "30d", label = "Last 30 days" },
		{ id = "custom", label = "Custom…" },
	},
	note = "7 days · 1,284 runs",
})
```

TSX 中相同：

```tsx
<calendar key="window" variant="week" range value={win} preset={preset}
   presets={PRESETS} note={`${days} days · ${runs} runs`}
   onSelect={(e) => applyPreset(e.item)} onChange={(e) => setWin(e.value)} />
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-calendar-week.light.png" srcset="/figures/elements-input-calendar-week.light.png 2x" alt="一列预设（Today、Yesterday、Last 7 days 以蓝色高亮、Last 30 days、Custom…），旁边是等宽标题 Oct 24 – 30 和一条七天条带，从 24 日星期六到 30 日星期五，两端为蓝色圆角方块由淡蓝带连接，下方是 7 days · 1,284 runs。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-calendar-week.dark.png" srcset="/figures/elements-input-calendar-week.dark.png 2x" alt="一列预设（Today、Yesterday、Last 7 days 以蓝色高亮、Last 30 days、Custom…），旁边是等宽标题 Oct 24 – 30 和一条七天条带，从 24 日星期六到 30 日星期五，两端为蓝色圆角方块由淡蓝带连接，下方是 7 days · 1,284 runs。">
<figcaption><code>variant = "week"</code>：预设位于七天旁边，条带以范围末端结束。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"month"` \| `"week"` | `"month"` | 月网格，或预设配一周条带 |
| `value` | `string` \| `[string, string \| null]` | 无 | 选区：一个 `"YYYY-MM-DD"` 日期，或在 `range` 下为 `[from, to]` 两端（顺序任意；`[from, null]` 表示等待另一端）。变化优先于用户的选择 |
| `range` | `boolean` | `false` | 选一个范围（两次点击）而不是一天 |
| `month` | `string` | `value` 起始日所在的月，否则 `today` 所在的月 | 显示的月份，`"YYYY-MM"`（`month` 变体）。‹ › 在本地切换；变化优先 |
| `today` | `string` | 系统的本地日期 | 带环标记为今天的日期，`"YYYY-MM-DD"` |
| `min` | `string` | 无 | 可选取的第一天；更早的日期变暗并拒绝点击 |
| `max` | `string` | 无 | 可选取的最后一天 |
| `weekStart` | `"mon"` \| `"sun"` | `"mon"` | 月网格的第一列 |
| `marks` | `(string \| {date: string, tone?: string})[]` | `[]` | 带圆点的日期，用强调色或该[色调](../styles/index.md#tones)的颜色 |
| `cursor` | `string` | 无 | 你的按键所在的日期，以焦点环绘制 |
| `presets` | `{id: string, label?: string}[]` | `[]` | `week` 变体的预设列（`label` 默认为 `id`）；没有则隐藏该列 |
| `preset` | `string` | 无 | 活动预设的 `id`。变化优先于用户的选择 |
| `note` | `string` | 无 | 日期下方的一行低调文本（计数、提示） |

| 变体 | 外观 | 适用 |
| --- | --- | --- |
| `month`（默认） | 标题、‹ ›、星期字母、7 列的圆形日期网格 | 当月份就是视图时挑选一天或一个范围 |
| `week` | 预设列；等宽范围标题、七个圆角方块日期、范围染色 | 矮窗格中的报表或日志时间窗口 |

**子节点：** 无（被忽略）。

**事件：**

| 事件 | 载荷 | 时机 |
| --- | --- | --- |
| `change` | `{ev = "change", id, value}`：一个 `"YYYY-MM-DD"` 字符串，或在 `range` 下排序后的 `[from, to]` | 用户选了一天，或选了范围的第二端 |
| `select` | `{ev = "select", id, item}`：预设的 `id` | 用户选了预设（`week`）。设置 `value`（以及 `preset`）以应用它 |
| `action` | `{ev = "action", id, act = "month", value = "YYYY-MM"}` | 用户用 ‹ › 切换到另一个月。若你绘制 `marks`，请加载该月的；把它镜像进 `month` 是可选的 |

`week` 变体中的一次选择也会在本地清除活动预设（此时范围是用户自己的了）；发送 `preset` 可再次设置它。

**键盘：** 日历从不获得焦点；你的程序拥有按键并驱动属性：用方向键移动 `cursor`（←→ 一天，↑↓ 一周），用 Page Up/Down 改变 `month`，按 Enter 设置 `value`。对于范围，第一次 Enter 后发送 `[from, null]`，第二次后发送 `[from, to]`。

**无响应界面：** 已关闭的界面或以 `listen = false` 打开的界面仍然绘制并可切换月份，但不选择任何内容也不发送任何内容。

**样式：**

```html
<div class="sf sf-calendar" data-id="main.trip" data-variant="month">
	<div class="sf-cal-month">
		<div class="sf-cal-head">
			<span class="sf-cal-title">October 2026</span>
			<span class="sf-cal-nav"><button class="sf-cal-step" data-nav="-1">…</button><button class="sf-cal-step" data-nav="1">…</button></span>
		</div>
		<div class="sf-cal-wds"><span class="sf-cal-wd">M</span>…</div>
		<div class="sf-cal-days" role="grid">
			<span class="sf-cal-pad"></span>…
			<span class="sf-cal-day from" data-day="2026-10-12" role="gridcell" aria-selected="true"><span class="n">12</span></span>…
		</div>
		<div class="sf-cal-note" hidden></div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点及其变体 | `.sf-calendar`、`[data-variant='week']` |
| 月份标题、切换 | `.sf-cal-title`、`.sf-cal-step`（超过 `min`/`max` 时 `.off`） |
| 星期字母 | `.sf-cal-wd` |
| 日期、其数字、其圆点 | `.sf-cal-day`、`.sf-cal-day .n`、`.sf-cal-day .dot` |
| 日期状态 | `.today`、`.wkend`、`.off`、`.cur`、`.sel`（单日）、`.from`、`.to`、`.in`（范围内部）、`.pre`（选择范围时悬停的一端；这些日期带 `.previewing`） |
| 一行的首 / 末日期 | `.sf-cal-day.l`、`.sf-cal-day.r` |
| 预设（`week`） | `.sf-cal-presets`、`.sf-cal-preset`（`.on` 为活动） |
| 注释 | `.sf-cal-note` |

日期在任何区域都是 `12.5px` 等宽字体加表格数字；标题、星期字母和预设为无衬线。月视图日期是 34 × 32px 的单元格配 28px 圆盘；周视图日期是 36 × 40px 配圆角方块。`.sf-calendar` 上的自定义属性 `--cal-w`、`--cal-h`、`--cal-n`（单元格宽、高、圆盘）以及 `--cal-band`（范围染色）可调整其尺寸和配色。

## `date`

一个日期字段：值以等宽显示（"Oct 30, 2026"）并带一个日历字形。点击在字段下方的一个浮层中打开月历；选择一天（或范围的第二端）会发送 `change` 并关闭它，点击外部也会关闭。在表单和设置中使用它，那里完整日历会占用太多空间。它接受与 `calendar` 月视图相同的日期属性，并绘制相同的网格。

```lua
ui.node("col", { gap = "md" }, {
	ui.node("date", { key = "due", value = "2026-10-30" }),
	ui.node("date", { key = "start", placeholder = "Start date", min = state.today }),
	ui.node("date", { key = "sprint", range = true, value = { "2026-10-19", "2026-10-30" } }),
})
```

TSX 中相同：

```tsx
<col gap="md">
   <date key="due" value={due} onChange={(e) => setDue(e.value)} />
   <date key="start" placeholder="Start date" min={today} onChange={(e) => setStart(e.value)} />
   <date key="sprint" range value={sprint} onChange={(e) => setSprint(e.value)} />
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-date.light.png" srcset="/figures/elements-input-date.light.png 2x" alt="三个关闭的日期字段：Oct 30, 2026；灰色的 Start date 占位符；以及范围 Oct 19 – 30, 2026。旁边是一个打开的字段，带蓝色焦点环，其下方一个玻璃浮层包含 2026 年 10 月，30 日填充为蓝色。">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-date.dark.png" srcset="/figures/elements-input-date.dark.png 2x" alt="三个关闭的日期字段：Oct 30, 2026；灰色的 Start date 占位符；以及范围 Oct 19 – 30, 2026。旁边是一个打开的字段，带蓝色焦点环，其下方一个玻璃浮层包含 2026 年 10 月，30 日填充为蓝色。">
<figcaption>关闭的字段（一天、<code>placeholder</code>、一个 <code>range</code>）以及带其日历的 <code>open</code> 字段。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | `string` \| `[string, string \| null]` | 无 | 同 `calendar`；字段显示 `"Oct 30, 2026"`，范围显示 `"Oct 19 – 30, 2026"` |
| `range` | `boolean` | `false` | 选择范围；浮层保持打开直到第二端 |
| `open` | `boolean` | `false` | 浮层显示。点击字段在本地翻转它；变化优先 |
| `placeholder` | `string` | `"Pick a date"`（`range` 时 `"Pick dates"`） | 没有 `value` 时在字段中显示 |
| `month`、`today`、`min`、`max`、`weekStart`、`marks`、`cursor`、`note` | | | 同 `calendar`，用于浮层中的月份 |

**子节点：** 无（被忽略）。

**事件：**

| 事件 | 载荷 | 时机 |
| --- | --- | --- |
| `toggle` | `{ev = "toggle", id, collapsed}`：打开时为 `false`，关闭时为 `true` | 点击字段、点击打开的浮层外部，或选择导致其关闭 |
| `change` | `{ev = "change", id, value}` | 同 `calendar`；随后跟一个 `collapsed = true` 的 `toggle` |
| `action` | `{ev = "action", id, act = "month", value = "YYYY-MM"}` | 同 `calendar` |

**键盘：** 字段从不获得焦点。要从键盘打开它，设 `open = true`，像 `calendar` 那样驱动 `cursor` 和 `month`，按 Enter 设置 `value`，按 Enter 或 Escape 设 `open = false`。

**样式：**

```html
<div class="sf sf-date open" data-id="main.due" data-variant="month">
	<button class="sf-date-box" aria-haspopup="dialog" aria-expanded="true">
		<span class="sf-date-val">Oct 30, 2026</span><svg class="sf-date-ic">…</svg>
	</button>
	<div class="sf-date-pop" role="dialog">
		<div class="sf-cal-month">…as calendar…</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点、打开状态 | `.sf-date`、`.sf-date.open` |
| 字段框 | `.sf-date-box`（环是它的 `box-shadow`） |
| 值、占位符 | `.sf-date-val`、`.sf-date-val.ph` |
| 字形 | `.sf-date-ic` |
| 浮层 | `.sf-date-pop` |
| 其中的月份 | 上面所有 `calendar` 选择器，位于 `.sf-date` 下 |

字段高 30px、至少 184px 宽，像 `input` 一样是 `--l1` 凹槽，打开时带强调色环。浮层是玻璃质感（`--pop-bg`，模糊），12px 圆角，位于字段下方 6px，其日期为 32 × 30px。

## `slider`

沿轨道拖动的值，或带两个滑块的 range。用于用户凭感觉设定而不是键入的数字：不透明度、字号、模型的 temperature、延迟窗口。值以等宽显示在轨道旁，按你指定的方式格式化（`72%`、`13 px`、`200 ms – 1.2 s`）。

两种外观。`default` 是 kit 的滑块，也就是 Tern 自己设置所用的那个：一条细的中性轨道填充到白色滑块，标签在左、值在右，一整行 28px，在设置的 `col` 中对齐。`accent` 用于某个视图所围绕的那一个控件：标签和值位于填充了强调色的轨道之上，步进处有刻度，两端值在其下方，当指针位于轨道上或拖动时，滑块上方会有一个气泡显示值。当 `value` 是一个对时，任一外观都变为 range。

滑块与 `el` 控件一样只响应指针：在轨道上按下会把最近的滑块移到那里，拖动跟随指针，立即绘制；它从不获得焦点，因此按键仍归你。松开时发送 `change` 和新值。用户设定的值会留在屏幕上，直到你程序的 `value` 改变，后者优先；把 `change` 镜像进 `value` 的程序始终保持所有权。

**构建：** `tern.ui.node("slider", { value = …, min = …, max = … })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | number 或 `{ number, number }` | `min` | 值。一个对（`{ lo, hi }`）绘制带两个滑块的 range；它会被排序。钳制到 `min`..`max` 并移到最近的步进值 |
| `min` | number | `0` | 低端 |
| `max` | number | `100` | 高端。低于 `min` 时按 `min` 处理 |
| `step` | number | 跨度数量级百分之一 | 值之间的距离，从 `min` 起算：绘制和发送的每个值都是 `min + n × step`。未指定时，0–1 跨度为 `0.01`，0–100 为 `1`，0–2000 为 `10`。不在步进上的 `max` 只有正好落在步进上才可达 |
| `label` | string | 无 | 左侧的名称（`accent` 中位于轨道之上）；滑块会朗读它（`aria-label`，range 上为 "`label`, minimum/maximum"） |
| `unit` | string | 无 | 写在数字之后：`%`、`°`、`×`、`x`、`‰`、`′`、`″` 紧贴它（`72%`），其他所有都在一个空格之后（`13 px`）。仅用于 `format: "number"` |
| `format` | `"number"` \| `"percent"` \| `"duration"` | `"number"` | 值的读取方式。`number`：值按步进的小数位（步进 `0.1` 时为 `0.6`），然后 `unit`。`percent`：把分数读作百分比（`0.9` → `90%`）。`duration`：毫秒读作 `0`、`200 ms`、`1.2 s`、`1 min 30 s` |
| `ticks` | boolean、number 或 `{ number }` | `accent`：你给的每个 `step`，当不超过 40 个时；`default`：无 | 轨道下方的刻度标记。`true` 在每个步进处放一个（最多 100 个），数字把轨道分成那么多等份（`4` → 0、25、50、75、100%），列表在其中的每个值处放一个。`false` 不绘制 |
| `variant` | `"default"` \| `"accent"` | `"default"` | 外观（见下）。其他值按 `default` 处理 |
| `disabled` | boolean 或 string | `false` | 变暗且无响应：滑块不动，不发送任何内容；类 `disabled`，`aria-disabled="true"`。字符串为原因，显示为轨道的工具提示 |

通用属性同样有效：`title`、`aria`、`tone`、`key`、`actions` 以及弹性布局属性。滑块填满给定的宽度；轨道占据标签和值剩下的部分（至少 96px）。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `default` | 一行：标签为 `--t2`，4px 的 `--l2` 轨道以 `--t3` 填充到 14px 的白色滑块，值以 `12px` 等宽 `--t2` 靠右（最小值时 `--t3`）。悬停时填充加深为 `--t2` | 设置、一列相关的值、与其他控件并排的任何地方 |
| `accent` | 标签（`--t1`）和值位于轨道之上；填充为 `--accent`，16px 滑块是 `--card` 圆盘配 2.5px 强调色环；刻度在轨道下方以 `--l4` 显示，两端值在其下以 `11.5px` 等宽 `--t3` 显示；悬停或拖动时在滑块上方升起一个反色气泡显示值 | 视图或步骤所围绕的那一个值：模型的 temperature、预算、时间窗口 |

被按住的滑块会略微胀大（到 114%，`accent` 中 112%）并一对一跟随指针；点击会让滑块和填充在 .14 s 内滑到那里。值列保持其最宽值的宽度（至少七个字符），因此拖动时轨道不会移动，一列值较短的滑块轨道也会对齐。在 range 上，离按下点更近的滑块接住它，并在另一个滑块处停下，永不越过它；两个滑块重合时，拖动会移动其行进方向一侧的那个。在 Tern 的减弱动态效果或系统的减弱动态效果下，没有任何滑动。

**子节点：** 无（被忽略）。

**事件：** 松开一次改变了值的拖动（或一次轨道的点击）会发送

```lua
{ ev = "change", id = "<the slider's id>", value = 0.6 }          -- one value
{ ev = "change", id = "<the slider's id>", value = { 200, 1200 } } -- a range
```

值按绘制时的方式钳制和步进；整数以整数形式到达。拖动期间不发送任何内容，松开时值未变也不发送。禁用的滑块，或位于已关闭或以 `listen = false` 打开的界面上的滑块，不发送任何内容也不移动。

**键盘：** 滑块从不获得焦点。要从键盘移动它，在你的程序中处理按键（←/→ 一个 `step`，Home/End 到两端）并设置 `value`；用按键图例展示这些键。

**样式：**

```html
<div class="sf sf-slider range ticked" data-id="main.latency" data-variant="accent">
	<span class="sf-slider-label">Latency</span>
	<div class="sf-slider-track">
		<div class="sf-slider-rail">
			<div class="sf-slider-fill"></div>
			<div class="sf-slider-ticks" aria-hidden="true"><i class="sf-slider-tick"></i>…</div>
			<span class="sf-slider-thumb lo" role="slider" aria-label="Latency, minimum"
				aria-valuemin="0" aria-valuemax="2000" aria-valuenow="200" aria-valuetext="200 ms">
				<span class="sf-slider-bubble" aria-hidden="true">200 ms</span>
			</span>
			<span class="sf-slider-thumb hi" role="slider" …><span class="sf-slider-bubble">1.2 s</span></span>
		</div>
		<div class="sf-slider-ends" aria-hidden="true"><span class="lo">0</span><span class="hi">2 s</span></div>
	</div>
	<span class="sf-slider-value" aria-hidden="true">200 ms – 1.2 s</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-slider` |
| 变体 | `.sf-slider[data-variant='accent']` |
| range / 带刻度 | `.sf-slider.range`、`.sf-slider.ticked` |
| 禁用 | `.sf-slider.disabled`（滑块 `[aria-disabled='true']`） |
| 拖动期间 | `.sf-slider.drag`，被按住的滑块 `.sf-slider-thumb.held` |
| 标签 / 值文本 | `.sf-slider-label`、`.sf-slider-value`（最小值时 `.min`） |
| 轨道（接收指针的） / 轨 / 填充 | `.sf-slider-track`、`.sf-slider-rail`、`.sf-slider-fill` |
| 滑块 | `.sf-slider-thumb`（`.lo`、`.hi`；`.hi` 仅在 range 上显示） |
| 刻度 | `.sf-slider-tick`（内部，可能变化） |
| 气泡 / 两端值 | `.sf-slider-bubble`、`.sf-slider-ends`（仅 `accent`；内部，可能变化） |

标签按区域的字体绘制（应用中为无衬线，默认区域中为等宽）；值、两端和气泡始终是等宽字体加表格数字。

```lua
local ui = tern.ui

return ui.node("col", { gap = "sm" }, {
	ui.node("slider", { label = "Opacity", value = 72, step = 1, unit = "%" }),
	ui.node("slider", { label = "Font size", min = 9, max = 24, step = 1, value = 13, unit = "px" }),
	ui.node("slider", {
		label = "Latency", min = 0, max = 2000, step = 50,
		value = { 200, 1200 }, format = "duration",
	}),
	ui.node("slider", {
		key = "temperature", label = "Temperature", variant = "accent",
		min = 0, max = 1, step = 0.1, value = state.temperature,
	}),
})
```

区块镜像该事件：

```lua
local function event(state, ev)
	if ev.ev == "change" and ev.id == "main.temperature" then
		state.temperature = ev.value
	end
end
```

TSX（TypeScript SDK）中相同：

```tsx
<col gap="sm">
   <slider label="Opacity" value={opacity} step={1} unit="%" onChange={(v) => setOpacity(v)} />
   <slider label="Latency" min={0} max={2000} step={50} value={[lo, hi]} format="duration"
      onChange={([a, b]) => setWindow(a, b)} />
   <slider variant="accent" label="Temperature" min={0} max={1} step={0.1} value={temperature}
      onChange={setTemperature} />
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-slider.light.png" srcset="/figures/elements-input-slider.light.png 2x" alt="一列四个滑块，每个左侧是标签，细灰色轨道填充到白色滑块，右侧是等宽值：Opacity 为 72%，Font size 为 13 px，Line height 为 1.45 且轨道下方有五个刻度，以及一个淡化禁用的 Volume 为 40；下方是 Latency 作为从 200 ms 到 1.2 s 的 range，带两个滑块">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-slider.dark.png" srcset="/figures/elements-input-slider.dark.png 2x" alt="一列四个滑块，每个左侧是标签，细灰色轨道填充到白色滑块，右侧是等宽值：Opacity 为 72%，Font size 为 13 px，Line height 为 1.45 且轨道下方有五个刻度，以及一个淡化禁用的 Volume 为 40；下方是 Latency 作为从 200 ms 到 1.2 s 的 range，带两个滑块">
<figcaption><code>default</code> 外观：带单位的值、<code>ticks</code>、一个禁用的滑块，以及带 <code>format: "duration"</code> 的 range。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-slider-accent.light.png" srcset="/figures/elements-input-slider-accent.light.png 2x" alt="三个 accent 滑块，每个的标签和值都在蓝色填充的轨道之上，带环滑块，轨道下方有刻度，刻度下方是两端值：Temperature 为 0.6，其滑块上方气泡显示 0.6，Top P 为 90%，以及 Latency 作为从 200 ms 到 1.2 s 的 range">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-slider-accent.dark.png" srcset="/figures/elements-input-slider-accent.dark.png 2x" alt="三个 accent 滑块，每个的标签和值都在蓝色填充的轨道之上，带环滑块，轨道下方有刻度，刻度下方是两端值：Temperature 为 0.6，其滑块上方气泡显示 0.6，Top P 为 90%，以及 Latency 作为从 200 ms 到 1.2 s 的 range">
<figcaption><code>accent</code> 外观：每步一个刻度、两端值、一个 range，以及悬停或拖动的滑块所带的气泡。</figcaption>
</figure>

## `switch`

Tern 外观的开/关设置，与 Tern 自己的设置所用的开关相同。点击开关或其标签会立即翻转并发送 `change`；你的程序保持状态并用 `on` 作答。当某个选择立即生效时（自动换行、跟随输出、遥测）用它；随表单提交的选择请用 [`el` 复选框](el.md)。

三种外观：`default` 是 kit 的 36×22 开关，配上 `label`（及其下方的 `hint`）时作为设置行填满整行：文字在左，开关在右。`compact` 是 26×15 的开关，标签在其右侧，用于密集列表和工具栏。`segment` 是两态分段控件，关 | 开，在等宽区域中也很好看；`labels` 可重命名两侧。

它与 `el` 控件一样只响应指针：从不获得焦点，因此按键仍归你。从键盘驱动它只需自己改变 `on`。

**构建：** `tern.ui.node("switch", { label = …, on = … })`。

```lua
local ui = tern.ui

ui.node("col", { gap = "sm" }, {
	ui.node("switch", { key = "wrap", label = "Wrap long lines",
		hint = "Soft-wrap instead of scrolling", on = state.wrap }),
	ui.node("switch", { key = "follow", variant = "compact",
		label = "Follow output", on = state.follow }),
	ui.node("switch", { key = "telemetry", variant = "segment",
		label = "Telemetry", on = state.telemetry }),
})
```

TSX（TypeScript SDK）中相同：

```tsx
<col gap="sm">
   <switch label="Wrap long lines" hint="Soft-wrap instead of scrolling" on={wrap} onChange={(v) => setWrap(v)} />
   <switch variant="compact" label="Follow output" on={follow} onChange={setFollow} />
   <switch variant="segment" label="Theme" labels={['Light', 'Dark']} on={dark} onChange={setDark} />
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-switch.light.png" srcset="/figures/elements-input-switch.light.png 2x" alt="三列开关：设置行 Wrap long lines（开，带提示 Soft-wrap instead of scrolling）、Show timestamps（关）以及一个变暗禁用的 Sync settings；紧凑开关 Follow output、Show hidden files、Group by status 以及一个禁用的 Locked；分段控件 Auto-update 开、Telemetry 关，以及 Theme Light | Dark 设为 Dark">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-switch.dark.png" srcset="/figures/elements-input-switch.dark.png 2x" alt="三列开关：设置行 Wrap long lines（开，带提示 Soft-wrap instead of scrolling）、Show timestamps（关）以及一个变暗禁用的 Sync settings；紧凑开关 Follow output、Show hidden files、Group by status 以及一个禁用的 Locked；分段控件 Auto-update 开、Telemetry 关，以及 Theme Light | Dark 设为 Dark">
<figcaption>三种外观：<code>default</code> 设置行、<code>compact</code> 列表开关和 <code>segment</code> 控件。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-switch-mono.light.png" srcset="/figures/elements-input-switch-mono.light.png 2x" alt="在等宽区域中：紧凑开关 --follow（开）和 --all（关），分段控件 cache 开以及 mode dry | live 设为 dry">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-switch-mono.dark.png" srcset="/figures/elements-input-switch-mono.dark.png 2x" alt="在等宽区域中：紧凑开关 --follow（开）和 --all（关），分段控件 cache 开以及 mode dry | live 设为 dry">
<figcaption>默认等宽区域中的 <code>compact</code> 与 <code>segment</code>。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `on` | boolean | `false` | 开关是否打开：类 `on`，`aria-checked="true"`。`on` 的变化优先于用户的本地翻转 |
| `variant` | `"default"` \| `"compact"` \| `"segment"` | `"default"` | 外观（见下）。其他值按 `default` 处理 |
| `label` | string | 无 | 设置的名称；也是开关的无障碍名称。带标签的开关填满整行（类 `row`） |
| `hint` | string | 无 | 标签下方的一行低调文本，按需换行 |
| `labels` | `{ string, string }` | `{ "Off", "On" }` | `segment` 两侧的词语，关在前。其他变体忽略 |
| `disabled` | boolean 或 string | `false` | 变暗且无响应：点击不翻转也不发送，类 `disabled`，`aria-disabled="true"`。字符串为原因，显示为工具提示（优先于 `title`） |

通用属性同样有效：`key`（本地翻转由它在兄弟节点间记住，否则用 id）、`title`、`tone`、`actions` 以及弹性布局属性。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `default` | 36×22 的丸形，关为 `--l3`（深色中 13% 白），开为 `--accent`，两个主题中都是白色圆钮；标签和提示在左，开关在右 | 设置页和偏好卡片 |
| `compact` | 26×15 的丸形，12px 圆钮，标签在其右侧；行高 22px | 密集列表、过滤器、工具栏 |
| `segment` | `--l1` 上的 28px 分段控件：关下方是抬起的卡片滑块，开下方是强调色染色和强调色文字；标签在左 | 用词语表达更清楚的设置，等宽区域 |

圆钮以弹簧动画滑动（`--out`，.32 s），按下时朝目的地伸展；分段控件的滑块以同样方式滑动。减弱动态效果、`.sf-still` 和 `.sf-paused` 下停止动效。禁用的开关以 45% 不透明度绘制。

**子节点：** 无（被忽略）。

**事件：** 点击开关或其标签（在 `segment` 上，点击它当前不在的一侧，或点击标签翻转）会发送

```lua
{ ev = "change", id = "<the switch's id>", value = true }  -- the new state
```

开关立即绘制新状态，并按 `key` 保留它，直到你的程序发送与上次绘制不同的 `on`；此后 `on` 优先。把 `value` 镜像进 `on`，你就始终是所有者。禁用的开关，以及已关闭或以 `listen = false` 打开的界面上的每个开关，不翻转也不发送任何内容。

**键盘：** 自身没有键盘处理。你的程序拥有按键：翻转你的状态并发送新的 `on`（例如在聚焦的行上按 Space）。

**样式：**

```html
<div class="sf sf-switch row on" data-id="main.wrap" data-variant="default"
	role="switch" aria-checked="true" aria-disabled="false" aria-label="Wrap long lines">
	<span class="sf-switch-text">
		<span class="sf-switch-label">Wrap long lines</span>
		<span class="sf-switch-hint">Soft-wrap instead of scrolling</span>
	</span>
	<span class="sf-switch-track" aria-hidden="true"><span class="sf-switch-knob"></span></span>
	<!-- segment: <span class="sf-switch-seg" aria-hidden="true">
		<span class="sf-switch-thumb"></span>
		<span class="sf-switch-opt off">Off</span><span class="sf-switch-opt on">On</span>
	</span> -->
</div>
```

`compact` 把轨道放在文本之前。

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-switch` |
| 变体 | `.sf-switch[data-variant='compact']`、`[data-variant='segment']` |
| 开 / 禁用 | `.sf-switch.on`（`[aria-checked='true']`）、`.sf-switch.disabled`（`[aria-disabled='true']`） |
| 带标签的行 | `.sf-switch.row` |
| 标签 / 提示 | `.sf-switch-label`、`.sf-switch-hint`（位于 `.sf-switch-text` 中） |
| 轨道 / 圆钮 | `.sf-switch-track`、`.sf-switch-knob` |
| 分段控件、滑块、两侧 | `.sf-switch-seg`、`.sf-switch-thumb`、`.sf-switch-opt.off`、`.sf-switch-opt.on` |

## `button`

Tern 外观的按钮：一个标签、一个可选的前置图标，以及执行同一动作的按键键帽。点击发送 `action` 事件；在你的程序作答之前不会发生别的事。视图中的每个动作都用它；[设计指南](../guides/design.md#buttons)说明了哪种变体和尺寸用在哪里。

按钮按内容定尺寸，从不拉伸，即使是 `col` 的子节点也是如此（除非你给它 `grow`，否则它保持 `align-self: flex-start`）。它与 `el` 控件一样只响应指针：从不获得焦点，因此按键仍归你，而 `keys` 向用户显示该按哪个键。

**构建：** `tern.ui.button(text, props?)`（见 [UI 构建器](../reference/ui.md#button)），或 `tern.ui.node("button", { text = …, variant = … })`。在 SDK 中，按钮的字符串子节点成为其 `text`，徽章也是如此。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | 标签。为空且有 `icon` 时绘制仅图标按钮：请给它 `title` 或 `aria` |
| `icon` | 图标名 | 无 | [Tern 的图标集](data.md#icon-names)中的前置图标：14px，`sm` 时 12px |
| `keys` | `{ string }` | 无 | 标签之后的键帽，命名方式同 [`kbd`](data.md#kbd)。仅显示：按键由你的程序处理。没有 `title` 时，工具提示是标签和按键（`Refresh  R`） |
| `variant` | `"default"` \| `"primary"` \| `"quiet"` \| `"danger"` | `"default"` | 外观（见下）。其他值按 `default` 处理 |
| `size` | `"sm"` \| `"md"` | `"md"` | `md` 高 28px，用于标题、栏和表单；`sm` 为 22px，用于行和内联用法 |
| `on` | boolean | `false` | 按下的切换态：类 `on`，`aria-pressed="true"`，以强调色染色绘制 |
| `disabled` | boolean 或 string | `false` | 变暗且无响应：不发送任何内容，类 `disabled`，`aria-disabled="true"`。字符串为原因，显示为工具提示（优先于 `title`） |
| `busy` | boolean | `false` | 旋转指示占据图标位置（或位于标签之前），按钮不发送任何内容并保持宽度；类 `busy`，`aria-busy="true"` |

通用属性同样有效：`title`、`aria`、`tone`（为你的样式表设置 `--tc`）、`actions` 以及弹性布局属性。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `default` | `--chip-bg` 上的 `--t2` 文本配 `--l2` 细线环；悬停时提升为 `--l2` 上的 `--t1` | 大多数动作 |
| `primary` | 品牌渐变（`--grad`）上的 `--grad-ink` 文本配柔和的强调色光晕；键帽取文本颜色 | 视图为之存在的那一个动作 |
| `quiet` | 无填充、无环，`--t2` 文本；悬停时染 `--l1` | 栏和标题中的次要动作、取消 |
| `danger` | 8% `--bad` 染色上的 `--bad` 文本配 22% `--bad` 环 | 破坏性动作本身 |

按下会立即把按钮缩至 98% 并在 .3 s 内回弹；悬停立即到达，并在 .15 s 内离开。禁用的按钮以 45% 不透明度绘制。光标为指向手形，禁用或忙碌时为箭头。

**子节点：** 无（被忽略）。

**事件：** 一次点击发送

```lua
{ ev = "action", id = "<the button's id>", act = "click" }
```

`act` 是有 `actions.click` 时按钮的该值，因此 `actions = { click = "deploy" }` 发送 `act = "deploy"`（对 `name=value` 动作还有 `value`，按住修饰键时带 `mods`，在 `el` 表单内带 `values`，与任何动作一样）。禁用或忙碌的按钮不发送任何内容，连它的 `dblclick` 也不发送。`dblclick` 和 `menu` 动作在其他方面与任何节点一样有效。复制视图时按钮写作 `[Label]`。

**样式：**

```html
<button class="sf sf-button" data-id="main.bar.deploy" data-variant="primary" data-size="md"
	title="Deploy  ⌘ ⏎">
	<span class="sf-btn-ic"><svg class="ico">…</svg></span>   <!-- busy: <span class="sf-orbit"><i></i></span> -->
	<span class="sf-btn-label">Deploy</span>
	<span class="sf-kbd kbds"><span class="kbd">⌘</span><span class="kbd">⏎</span></span>
</button>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-button` |
| 变体 / 尺寸 | `.sf-button[data-variant='primary']`、`[data-size='sm']` |
| 按下的切换态 | `.sf-button.on`、`[aria-pressed='true']` |
| 禁用 / 忙碌 | `.sf-button.disabled`（`[aria-disabled='true']`）、`.sf-button.busy`（`[aria-busy='true']`） |
| 仅图标 | `.sf-button.only-ic` |
| 图标 / 标签 | `.sf-btn-ic`、`.sf-btn-label`（内部，可能变化） |
| 忙碌旋转指示 | `.sf-button .sf-orbit`（内部，可能变化） |
| 键帽 | `.sf-button .kbd`（内部；高 16px，字号 10px） |

`md` 为 `500 12.5px` 无衬线，`padding: 0 10px`，间距 6px，圆角 8px；`sm` 为 `500 12px` 无衬线，`padding: 0 8px`，间距 5px，圆角 6px。两者在任何区域（等宽与否）都以无衬线绘制。按钮不携带 `.sf-act`；它由自己的规则显示指向手形。

```lua
local ui = tern.ui

return ui.col({
	ui.row({
		ui.button("Deploy", { variant = "primary", keys = { "cmd", "enter" }, actions = { click = "deploy" } }),
		ui.button("Refresh", { icon = "repeat", keys = { "r" }, actions = { click = "refresh" } }),
		ui.button("Follow", { variant = "quiet", on = true, actions = { click = "follow" } }),
		ui.button("Delete", { variant = "danger", actions = { click = "delete" } }),
	}),
	ui.row({
		ui.button("Approve", { size = "sm", actions = { click = "approve" } }),
		ui.button("Retry", { size = "sm", icon = "repeat" }),
		ui.button("Saving", { size = "sm", busy = true }),
		ui.button("Publish", { size = "sm", disabled = "Sign in to publish" }),
		ui.button("", { size = "sm", icon = "more", title = "More actions" }),
	}),
})
```

TSX（TypeScript SDK）中相同，那里处理器会为你设置 click 动作：

```tsx
<row>
   <button variant="primary" keys={['cmd', 'enter']} onClick={deploy}>Deploy</button>
   <button icon="repeat" keys={['r']} onClick={refresh}>Refresh</button>
   <button variant="quiet" on={follow} onClick={toggleFollow}>Follow</button>
   <button variant="danger" onClick={askDelete}>Delete</button>
</row>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-button.light.png" srcset="/figures/elements-input-button.light.png 2x" alt="两行按钮。中号：一个带 ⌘ ⏎ 键帽的渐变 Deploy 按钮，一个带图标和 R 键帽的带环 Refresh 按钮，一个以强调色染色绘制的低调 Follow 切换，以及一个红色染色的 Delete 按钮。小号：一个 Approve、一个带图标的 Retry、一个带旋转指示的 Saving、一个淡化的 Publish 以及一个仅图标的 More 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-button.dark.png" srcset="/figures/elements-input-button.dark.png 2x" alt="两行按钮。中号：一个带 ⌘ ⏎ 键帽的渐变 Deploy 按钮，一个带图标和 R 键帽的带环 Refresh 按钮，一个以强调色染色绘制的低调 Follow 切换，以及一个红色染色的 Delete 按钮。小号：一个 Approve、一个带图标的 Retry、一个带旋转指示的 Saving、一个淡化的 Publish 以及一个仅图标的 More 按钮">
<figcaption>四种变体在 <code>md</code> 下，然后在 <code>sm</code> 下，带 <code>busy</code>、<code>disabled</code> 和一个仅图标按钮。</figcaption>
</figure>

表格行内的按钮请用[按钮单元格](data.md#table)，它随动作一起发送该行。

## `buttons`

一组 [`button`](#button) 节点，绘制为一个控件。当动作彼此相关时用它：撤销与重做、上一 / 今天 / 下一、由 `on` 切换组成的视图切换、一个动作配其选项菜单，或窗格顶部的图标工具条。子节点仍是普通按钮：每个发送自己的 `action`，显示自己的工具提示，并可以是 `on`、`disabled` 或 `busy`。组只是把它们绘制在一起。

组按内容定尺寸，从不拉伸（在 `col` 中保持 `align-self: flex-start`）。它从不获得焦点；其按钮也不。

**构建：** `tern.ui.node("buttons", { variant = … }, { …buttons })`。

```lua
local ui = tern.ui

return ui.row({
	ui.node("buttons", { label = "History" }, {
		ui.button("Undo", { icon = "undo", actions = { click = "undo" } }),
		ui.button("Redo", { icon = "redo", actions = { click = "redo" } }),
	}),
	ui.node("buttons", { variant = "split" }, {
		ui.button("Deploy", { variant = "primary", icon = "rocket", actions = { click = "deploy" } }),
		ui.button("", { variant = "primary", icon = "chev", title = "Deploy options",
			actions = { click = "deploy-menu" } }),
	}),
	ui.node("buttons", { variant = "toolbar", label = "View" }, {
		ui.button("", { icon = "search", title = "Find", actions = { click = "find" } }),
		ui.button("", { icon = "eye", title = "Preview", on = state.preview,
			actions = { click = "preview" } }),
	}),
})
```

TSX（TypeScript SDK）中相同：

```tsx
<row>
   <buttons label="History">
      <button icon="undo" onClick={undo}>Undo</button>
      <button icon="redo" onClick={redo}>Redo</button>
   </buttons>
   <buttons variant="split">
      <button variant="primary" icon="rocket" onClick={deploy}>Deploy</button>
      <button variant="primary" icon="chev" title="Deploy options" onClick={openDeployMenu} />
   </buttons>
   <buttons variant="toolbar" label="View">
      <button icon="search" title="Find" onClick={find} />
      <button icon="eye" title="Preview" on={preview} onClick={togglePreview} />
   </buttons>
</row>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-buttons.light.png" srcset="/figures/elements-input-buttons.light.png 2x" alt="连体组 Undo | Redo、← | Today | →，以及三个视图图标且 Grid 为开；一个 primary 的 Deploy 拆分按钮带其箭头，一个 Run 拆分按钮，以及一个由四个图标组成的工具栏凹槽，眼睛图标染为强调色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-buttons.dark.png" srcset="/figures/elements-input-buttons.dark.png 2x" alt="连体组 Undo | Redo、← | Today | →，以及三个视图图标且 Grid 为开；一个 primary 的 Deploy 拆分按钮带其箭头，一个 Run 拆分按钮，以及一个由四个图标组成的工具栏凹槽，眼睛图标染为强调色">
<figcaption>三种变体：连体、拆分和工具栏。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-buttons-states.light.png" srcset="/figures/elements-input-buttons-states.light.png 2x" alt="一个连体组，含 Keep、红色的 Discard、变暗的 Commit 和忙碌的 Saving；小的 Bold/Italic/Mono 切换；危险、忙碌 primary 和禁用的拆分按钮；工具栏中含 primary、忙碌、开、禁用和危险图标">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-buttons-states.dark.png" srcset="/figures/elements-input-buttons-states.dark.png 2x" alt="一个连体组，含 Keep、红色的 Discard、变暗的 Commit 和忙碌的 Saving；小的 Bold/Italic/Mono 切换；危险、忙碌 primary 和禁用的拆分按钮；工具栏中含 primary、忙碌、开、禁用和危险图标">
<figcaption>子节点在每个组中都保留自己的变体和状态；<code>size = "sm"</code> 会缩小它们全部。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"joined"` \| `"split"` \| `"toolbar"` | `"joined"` | 外观（见下）。其他值按 `joined` 处理 |
| `size` | `"sm"` \| `"md"` | `"md"` | 子节点的尺寸，优先于它们自己的 `size`：`md` 高 28px（工具栏中 26px），`sm` 22px |
| `label` | string | 无 | 组的无障碍名称（`aria-label`），例如 `"History"` |

通用属性同样有效：`title`、`aria`、`tone` 以及弹性布局属性。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `joined` | 所有子节点外围一个 `--l2` 细线环和 8px 外圆角，其间为 `--l2` 细线分隔；子节点失去自己的环和内圆角。`on` 子节点染 `--accent` 12%，`danger` 的染 `--bad` 7%，`primary` 的保留渐变 | 相关动作（Undo/Redo）、步进器（← Today →）、由 `on` 切换组成的视图切换 |
| `split` | 两个子节点时的 `joined`：先是动作，然后是一个 28px（`sm` 时 22px）的菜单区，以 `--t3` 绘制，通常是一个仅图标的 `chev` 按钮。两个 `primary` 子节点看起来像一颗药丸：渐变跨越动作，菜单区保持其末端颜色，由 28% 的 `--grad-ink` 细线分隔 | 带选项的动作：Deploy ▾、Run ▾ |
| `toolbar` | 一个柔和的凹槽（`--t1` 5%，10px 圆角，3px 内边距）中放置相距 4px 的裸按钮：26px 方形图标按钮（`sm` 时 22px），`--t3` 图标，悬停 `--l2`；`on` 按钮以 14% 强调色染色上的 `--accent` 绘制 | 窗格的工具条：大纲、查找、预览、更多 |

每一段都有自己的悬停和按下染色（按下是染色而不是缩放，因此相邻项不会移动）；禁用的段以 45% 不透明度绘制（工具栏中 40%），忙碌的显示按钮的旋转指示。

**子节点：** `button` 节点，按顺序。其他类型的节点会绘制在行中但不会被重新设定样式。

**事件：** 自身没有。每个子节点像单独的 [`button`](#button) 那样发送其 `action`（`{ ev = "action", id = "<the button's id>", act = … }`）；禁用和忙碌的子节点不发送任何内容。

**键盘：** 组及其按钮从不获得焦点。你的程序拥有按键：用子节点的 `keys` 展示它们（工具提示会列出），并通过属性驱动状态（活动切换用 `on`，工作时 `busy`，带原因的 `disabled`）。

**无障碍：** `role="group"`（`toolbar` 为 `role="toolbar"`），`label` 作为 `aria-label`；子节点保留 `aria-pressed` / `aria-disabled` / `aria-busy`。请给仅图标的子节点一个 `title`。

**样式：**

```html
<div class="sf sf-buttons" data-id="main.bar.view" data-variant="toolbar" data-size="md"
	role="toolbar" aria-label="View">
	<button class="sf sf-button only-ic" data-variant="default" data-size="md" title="Find">…</button>
	<button class="sf sf-button only-ic on" aria-pressed="true" title="Preview">…</button>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-buttons` |
| 变体 / 尺寸 | `.sf-buttons[data-variant='split']`、`[data-size='sm']` |
| 一个区段 | `.sf-buttons > .sf-button` |
| 按下的区段 | `.sf-buttons > .sf-button.on` |
| 拆分菜单区 | `.sf-buttons[data-variant='split'] > .sf-button:last-child` |

## `field`

带标签的表单行：标签、控件（或几个控件），以及其下方的一行——在你的程序指出有问题之前，它是帮助文本。只要控件需要名称就用它：面板中的表单、设置列表、对话框的字段。它纯粹是布局和状态：子节点是普通控件（[`input`](#input)、[`editor`](#editor)、[`select`](#select)、[`date`](#date)、[`otp`](#otp)、[`switch`](#switch)、按钮、[`el`](el.md) 复选框），各自保留自己的属性和事件。field 只绘制它们周围的文字，并在 `error` 或 `warning` 时用红色或琥珀色给位于其中的控件加环，因此你永远不需要在控件本身上设置错误属性。

三种外观，每个 `variant` 一种：

- **`stacked`**（默认）：标签在控件之上，然后是帮助行，或在 `--bad` 中带警告图标的错误。文本字段填满宽度。这是列式表单的形状。
- **`row`**：设置行，像 Tern 自己的设置那样：标签及其提示在左，控件在右，垂直居中。连续的 `row` 字段之间绘制一条细线，因此一个 `col` 中的它们读起来像一个列表。警告或错误替换提示，取自己的色调，图标位于标签之前。
- **`grid`**：表单网格，像对话框的那样：控件之前是一列右对齐的标签（`labelWidth`，默认 12 个单元格），注释在控件下方。该列中每个字段的标签宽度相同，因此控件对齐；没有 `label` 的字段保留空列（用于其他字段下方孤立的复选框）。

标签是文本，不是 HTML 的 `<label>`：点击它不做任何事，因此按键留在你程序放置的地方（节点从不获得焦点）。把字段的名称放在 `label` 中；控件从字段的组获得无障碍名称（`role="group"`，由标签标记，由注释描述）。

**构建：** `tern.ui.node("field", { label = …, … }, { control })`。在 SDK 中，字段的子节点就是它的控件。

```lua
local ui = tern.ui

local port_error = nil
if state.port < 1 or state.port > 65535 then
	port_error = "Must be 1–65535"
end

return ui.node("col", { gap = "lg" }, {
	ui.node("field", { label = "Service name", hint = "Lowercase letters, digits and dashes", required = true }, {
		ui.node("input", { key = "name", text = state.name }),
	}),
	ui.node("field", { label = "Port", error = port_error }, {
		ui.node("input", { key = "port", text = tostring(state.port) }),
	}),
})
```

TSX（TypeScript SDK）中的设置列表和对话框网格：

```tsx
<col>
   <field variant="row" label="Auto-update" hint="Check daily, install on quit">
      <select key="update" value={update} options={['Never', 'Daily', 'Weekly']} />
   </field>
   <field variant="row" label="Endpoint" warning={reachable ? undefined : 'Unreachable: timed out'}>
      <input key="endpoint" text={endpoint} />
   </field>
   <field variant="row" label="Launch at login" hint="Start Tern when you sign in">
      <switch key="login" on={login} />
   </field>
</col>

<col gap="md">
   <field variant="grid" label="Name"><input key="name" text={name} /></field>
   <field variant="grid" label="Replicas" error={replicas > quota ? `Quota allows ${quota} replicas in this region` : undefined}>
      <input key="replicas" text={String(replicas)} />
   </field>
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-field.light.png" srcset="/figures/elements-input-field.light.png 2x" alt="三个 stacked 字段：Service name 带红色必填标记，其下输入框内容为 api-gateway，帮助行为 Lowercase letters, digits and dashes；Port 的输入框带红环，持键时带柔和红色光晕，其下是警告图标和红色的 Must be 1–65535；Region 带琥珀色环和琥珀色警告 eu-west-1 is near its quota">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-field.dark.png" srcset="/figures/elements-input-field.dark.png 2x" alt="三个 stacked 字段：Service name 带红色必填标记，其下输入框内容为 api-gateway，帮助行为 Lowercase letters, digits and dashes；Port 的输入框带红环，持键时带柔和红色光晕，其下是警告图标和红色的 Must be 1–65535；Region 带琥珀色环和琥珀色警告 eu-west-1 is near its quota">
<figcaption><code>stacked</code>：帮助文本、<code>required</code>、已聚焦输入框上的 <code>error</code> 以及一个 <code>warning</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-field-row.light.png" srcset="/figures/elements-input-field-row.light.png 2x" alt="一个由五条细线分隔的设置列表，标签和提示在左，控件在右：Auto-update 配 Daily 下拉；Retries 配减号、3、加号步进器；Endpoint 的标签前有琥珀色警告图标，带琥珀色行 Unreachable: timed out 和琥珀色环的输入框；Launch at login 配已打开的开关；Telemetry 带红色行 Blocked by your organization，其开关带红环">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-field-row.dark.png" srcset="/figures/elements-input-field-row.dark.png 2x" alt="一个由五条细线分隔的设置列表，标签和提示在左，控件在右：Auto-update 配 Daily 下拉；Retries 配减号、3、加号步进器；Endpoint 的标签前有琥珀色警告图标，带琥珀色行 Unreachable: timed out 和琥珀色环的输入框；Launch at login 配已打开的开关；Telemetry 带红色行 Blocked by your organization，其开关带红环">
<figcaption><code>row</code>：设置列表，一个 <code>warning</code> 和一个 <code>error</code> 取代提示。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-input-field-grid.light.png" srcset="/figures/elements-input-field-grid.light.png 2x" alt="一个表单网格，右对齐的标签在一列：Name 配内容为 users 的输入框；Region 配琥珀色环的 eu-west-1 下拉，其下为 Near its quota；Replicas 配红环的输入框，其下为红色的 Quota allows 2 replicas in this region；Public 配开关和提示 Anyone with the link can read；然后是一个无标签行，其 Back up nightly 复选框与控件对齐">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-input-field-grid.dark.png" srcset="/figures/elements-input-field-grid.dark.png 2x" alt="一个表单网格，右对齐的标签在一列：Name 配内容为 users 的输入框；Region 配琥珀色环的 eu-west-1 下拉，其下为 Near its quota；Replicas 配红环的输入框，其下为红色的 Quota allows 2 replicas in this region；Public 配开关和提示 Anyone with the link can read；然后是一个无标签行，其 Back up nightly 复选框与控件对齐">
<figcaption><code>grid</code>：一列标签，因此控件对齐；没有 <code>label</code> 的字段保留它。</figcaption>
</figure>

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `label` | text（字符串或片段） | 无 | 字段的名称。没有时 `stacked` 和 `row` 不绘制标签行；`grid` 保留空列 |
| `hint` | text | 无 | 帮助行：在控件下方（`stacked`、`grid`）或标签下方（`row`），颜色 `--t3`。显示 `error` 或 `warning` 时隐藏 |
| `error` | text 或 boolean | 无 | 有问题：注释以 `--bad` 显示它并带警告图标，里面的控件获得 `--bad` 环。`true` 设置状态（及环）但不显示一行；`""`、`false` 或缺省清除它。优先于 `warning` |
| `warning` | text 或 boolean | 无 | 值得注意但不算错误：同 `error`，用 `--warn`。设置 `error` 时被忽略 |
| `required` | boolean | `false` | 标签之后一个 `--bad` 的小 `*`（`title` 为 "Required"），类 `req`。仅显示：校验是你程序的事 |
| `labelWidth` | extent（`"14ch"`，或 `0.3` 这样的分数） | `"12ch"` | 仅 `grid`：标签列的宽度，以区域的单元格（`--sf-cw`）或字段的分数计。同一表单中每个字段请给相同的值 |
| `variant` | `"stacked"` \| `"row"` \| `"grid"` | `"stacked"` | 外观（见下）。其他值按 `stacked` 处理 |

通用属性同样有效（`title`、`aria`、`tone`、`actions`、弹性布局属性以及 `w`/`min`/`max`）。文本属性接受片段，因此提示可以携带 `code` 或 `path` 令牌。

**变体。**

| `variant` | 外观 | 用途 |
| --- | --- | --- |
| `stacked` | 标签（`500 12.5px` 无衬线，`--t1`）在控件之上，注释在其下，间距 6px；文本字段填满宽度 | 面板或卡片中的表单 |
| `row` | 网格：标签（`500 13px`）在左侧注释之上，控件在右并居中，间隔 24px，至少 52px 高，上下各 10px；跟随另一个 `row` 字段的每个 `row` 字段上方有 `--l1` 细线；文本字段宽 180px | 设置、偏好、切换 |
| `grid` | 右对齐的标签列（`400 13px`，`--t2`，`labelWidth`）位于控件之前 14px（行高 28px），注释在控件下方 4px | 对话框和含多个字段的密集表单 |

`error` 或 `warning` 以短暂的淡入下落出现（.22 s，减弱动态效果下无动效）；环跟随控件自身的过渡。当控件持有按键（`focused` 的 `input` 或 `editor`）或处于打开状态（`select`、`date`）时，环收紧为完整色调并增加 3px 光晕，取代强调色焦点环。

**子节点：** 控件，布局在一个相距 8px 的换行行中：`input` 和 `editor` 会增长填满它（`flex: 1 1 140px`；`row` 中固定 180px），其他所有都保持自己的宽度。字段内的单行 `input` 采用表单字段字体（28px、8px 圆角、`--card` 表面配 `--l2` 细线环），而不是其染色凹槽。子节点的 `row` 也可以。

**事件：** 自身没有。里面的控件像在其他地方一样发送它们的事件（`change`、`edit`、`action` 等）；点击标签或注释不发送任何内容，也不移动焦点。

**键盘：** 字段从不获得焦点。你的程序照常驱动控件的键盘状态（`focus` 操作、`cursor`、`open`、`value`），并通过 `error` / `warning` 驱动字段的状态：在 `edit` 或 `change` 时校验，并设置或清除它们。

**无障碍：** 字段是 `role="group"`，`aria-labelledby` 指向其标签，注释显示时 `aria-describedby` 指向它；错误或警告注释是 `role="alert"`，因此出现时会被朗读。图标为 `aria-hidden`。

**样式：**

```html
<div class="sf sf-field bad" data-id="main.port" data-variant="stacked" role="group"
	aria-labelledby="…-label" aria-describedby="…-note">
	<div class="sf-field-lbl" id="…-label">
		<span class="sf-field-ic" aria-hidden="true"><svg class="ico">…</svg></span>  <!-- row look only -->
		<span class="sf-field-t">Port</span>
		<span class="sf-field-req sf-hidden" title="Required">*</span>  <!-- shown with `required` -->
	</div>
	<div class="sf-field-ctl"><!-- the children --></div>
	<div class="sf-field-note" id="…-note" role="alert">
		<span class="sf-field-ic" aria-hidden="true"><svg class="ico">…</svg></span>
		<span class="sf-field-msg">Must be 1–65535</span>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-field` |
| 变体 | `.sf-field[data-variant='row']`、`[data-variant='grid']` |
| 错误 / 警告状态 | `.sf-field.bad`、`.sf-field.warn`；色调是节点上的 `--sf-field-tc` |
| 必填 / 无标签 / 无注释 | `.sf-field.req`、`.sf-field.nolbl`、`.sf-field.nonote` |
| 标签列 | `.sf-field-lbl`（其文本 `.sf-field-t`，标记 `.sf-field-req`） |
| 控件 | `.sf-field-ctl`（子节点的父级） |
| 注释 | `.sf-field-note`（其文本 `.sf-field-msg`） |
| 图标 | `.sf-field-ic`（内部，可能变化） |

环的规则设定在字段的类上，而不是控件上：它们会作用到 `.sf-field-ctl` 内的 `.sf-input`、`.sf-editor`、`.sf-select-btn`、`.sf-date-box`、`otp` 格子、`switch` 轨道、按钮和 `el` 复选框。你自己的控件可以通过
`.sf-field.bad .sf-field-ctl .mine { box-shadow: inset 0 0 0 1px var(--sf-field-tc) }` 跟随它们。

关于样式表如何划定作用域见 [为视图设定样式](../styles/index.md)，关于规则可以使用什么见 [受支持的 CSS](../styles/css.md)。
