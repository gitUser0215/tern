# 文本与代码

这些种类把文字放到屏幕上：样式化跨度、Markdown、高亮代码、差异、原始终端输出和
公式。用 `text` 表示你逐跨度设置样式的标签和短行，用 `md` 表示任何人在
Markdown 中写的内容，用 `code` 表示文件或片段，用 `diff` 表示更改，用 `ansi` 表示程序输出在终端中
显示的样子，用 `math` 表示一个 TeX 公式。

| 种类 | 构建器 | 绘制 |
| --- | --- | --- |
| [`text`](#text) | `tern.ui.text(spans)` | 可换行、截断或截断的样式化跨度 |
| [`md`](#md) | `tern.ui.md(text)` | omp 方言的 Markdown：标注、表格、任务、数学、mermaid |
| [`code`](#code) | `tern.ui.code(text, lang?, start?)` | 一个带可选行号和标记的高亮代码块 |
| [`diff`](#diff) | `tern.ui.diff(text, path?)` | 一个带词级强调的统一或并排差异 |
| [`ansi`](#ansi) | `tern.ui.ansi(text)` | 迷你终端中的程序输出（SGR 颜色、OSC 8 链接） |
| [`rows`](#rows) | `tern.ui.node("rows", …)` | 固定宽度下预渲染的终端行（迁移回退） |
| [`math`](#math) | `tern.ui.node("math", …)` | 一个排版后的 TeX 公式，内联或显示 |

它们都不绘制子节点：你给它们的子节点会被忽略。每个节点元素是
`<div class="sf sf-<kind>" data-id="…">`，并且[通用属性](index.md)（`key`、`tone`、`role`、`title`、
`min`/`max`、`actions`、……）对每一个都有效。这些种类中的文本以终端等宽字体在
`--sf-fs`/`--sf-lh` 下排布，且可选择。

你的样式表的稳定钩子：`.sf-<kind>`、`[data-id]`、`[data-role]`、`[data-tone]`、`[data-mark]`、
`[data-href]`、`.sf-t-<token>` 跨度类、`.sf-link`、`.sf-fx-*`、`.tk-*`，以及区域的
`[data-surface]`。下文所有其他类都是 Tern 的内部结构：列出它们是为了让你能设置样式，但
它们是内部的，可能在版本之间更改。作用域和级联参见[样式化视图](../styles/index.md)，
`--sf-c-*`、`--t1`…`--t4`、`--code-bg` 及类似变量参见
[CSS 变量](../styles/variables.md)，样式表可以使用什么参见
[支持的 CSS](../styles/css.md)。

## 文本种类与文本操作

`text`、`md`、`code`、`ansi` 和 `math` 是*文本种类*：它们的主文本是 `text` 属性，协议的
`text` 和 `splice` 操作作用于它（`editor`、`input`、`shimmer` 和 `el` 也是如此；参见
[输入](input.md)、[运动](motion.md)和 [`el`](el.md)）。`diff` 和 `rows` 不是文本种类。

| 操作 | 效果 |
| --- | --- |
| `text append <s>` | 将 `s` 追加到 `text` 字符串（当 `text` 缺失或不是字符串时设置它） |
| `text replace <s>` | 将 `text` 设为 `s` |
| `splice <at> <del> <s>` | 用 `s` 替换 `text` 中偏移 `at` 处的 `del` 个 UTF-16 单元；超出文本的范围或拆分代理对是错误 |

你从不从插件发送操作。你返回整个视图；当一个文本种类的 `text` 属性自上次视图以来按后缀增长时，Tern 将其作为追加发送给渲染器（参见 [UI 构建器](../reference/ui.md#text-and-code)）。
渲染器使追加变得廉价：`md` 只从最后更改的顶层区块重新解析，`code` 保留未更改行的高亮，`ansi` 只将新尾部送入其终端。流式写入 `text` 仅对 `text` 属性有效：带 `spans` 的 `text` 节点绘制其跨度并忽略 `text`。

## `text`

绘制一串样式化跨度。文本默认按词换行；它可以任意处换行、留在单行、被
截断到若干行，或在末尾、开头或中间截断。换行是 CSS。截断和
截断由 Tern 在布局后根据元素的宽度计算：截断以 `…` 结尾，截断的节点
获得完整文本作为其工具提示（`title`），除非你自己设置了 `title`。当宽度改变时，Tern 再次显示
完整跨度，测量，并重新截断。跨度可以引用其来源（[引用](#citations)）。

**构建它：** `tern.ui.text(spans)`（参见 [UI 构建器](../reference/ui.md#nodes-and-spans)），它发出
`{k = "text", p = {spans = …}}`。用 `tern.ui.span`、`tern.ui.link` 和 `tern.ui.path` 构建跨度。
或者 `tern.ui.node("text", { text = "One style", wrap = "none" })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `spans` | `Spans`（跨度表和字符串的列表） | 无 | 样式化片段。当 `spans` 是列表时它优先于 `text` |
| `text` | string | `""` | 纯文本，一个未样式化的跨度。仅在 `spans` 不是列表时使用 |
| `wrap` | `"word"` \| `"char"` \| `"none"` | `"word"` | `word` 在词之间断开（比行长更长的词按字符断开）；`char` 任意处断开；`none` 保持每个 `\n` 分隔的行在一行上。未知值读作 `word` |
| `truncate` | `"end"` \| `"start"` \| `"middle"` | `"end"` | 溢出的文本在哪里截断：`end` 保留开头（`abcd…`），`start` 保留末尾（`…wxyz`），`middle` 保留两端（`ab…yz`）。未知值读作 `end`。没有 `wrap` 或 `lines` 的 `truncate` 保持文本在一行 |
| `lines` | integer | 无 | 截断到此视觉行数，最后一行以 `…` 结尾。`0` 表示不截断。`1` 保持一行 |
| `measure` | `"prose"` | 无 | `prose` 将行长度限制在 80 个单元格以实现可读的段落；否则文本填充其宽度 |
| `cite` | `"chip"` \| `"pill"` \| `"note"` | `"chip"` | 被引用的跨度看起来如何（参见[引用](#citations)）。未知值读作 `chip` |
| `sources` | boolean | `note` 为 `true`，否则 `false` | 在文本下方绘制编号的来源列表。当文本被适配（`truncate`、`lines`、`wrap = "none"`）时不绘制 |

当适配运行时：

- 一行（`wrap = "none"`、`lines = 1`，或裸 `truncate`）：Tern 只在文本真正溢出时截断，并按 `truncate` 截断。
- `lines = N` 且带换行：Tern 按 `wrap` 会断开的方式计算每行的单元格数（字体是等宽的），保留 N 行内放得下的部分，丢弃尾部空格并以 `…` 结尾（在最后一行内：满的最后一行会让出其最后一个字符给它）。`truncate` 在此不适用：截断总是在
  末尾截断。
- `truncate = "middle"` 且第一个跨度为 `path` 样式时，先丢弃该跨度整个前导目录
  （`Edited …/src/routes/users.ts`），如果那还不够，再截断整个文本的中间。
- 落在跨度内的截断保留该跨度的样式，包括省略号。

```lua
local s = "Indexing the workspace for symbols and references"
ui.node("text", { truncate = "end", spans = { ui.span("end    ", "dim"), s } })
ui.node("text", { truncate = "start", spans = { ui.span("start  ", "dim"), s } })
ui.node("text", { truncate = "middle", spans = { ui.span("middle ", "dim"), s } })
ui.node("text", { truncate = "middle", spans = {
	ui.span("path   ", "dim"), ui.span("Edited ", "muted"),
	ui.span("app/server/src/routes/users.ts", "path"), ui.span(" +12", "ins num"),
} })
ui.node("text", { lines = 2, spans = { ui.span("lines=2 ", "dim"),
	s .. ", then warming the type cache for every open file." } })
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-fit.light.png" srcset="/figures/elements-text-fit.light.png 2x" alt="同一句话在末尾、开头和中间被截断；一行路径缩短为 …/routes/users.ts；以及一段被截断到两行并以省略号结尾的段落">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-fit.dark.png" srcset="/figures/elements-text-fit.dark.png 2x" alt="同一句话在末尾、开头和中间被截断；一行路径缩短为 …/routes/users.ts；以及一段被截断到两行并以省略号结尾的段落">
<figcaption>288px 下的五个节点：<code>start</code> 也截断标签，因为整个文本都被截断；路径行在其他之前先丢弃目录。</figcaption>
</figure>

### 跨度

一个跨度是一个表；跨度列表中的纯字符串是一个未样式化的跨度。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `t` | string | 文本。空的 `t` 什么也不绘制 |
| `s` | string | 空格分隔的样式标记（见下文）。缺失或 `""` 是普通。未知标记不绘制类（但参见程序标记） |
| `href` | string | 使跨度成为链接（见下文） |
| `fx` | `"shimmer"` \| `"pulse"` \| `"none"` | 一个效果。`shimmer` 在字符上扫过一道高亮；`pulse` 使跨度淡入淡出。其他任何值都是无 |
| `cite` | 来源表，或它们的列表 | 此片段引用的来源（参见[引用](#citations)）；标记跟随该片段。`t` 为空的被引用跨度只绘制标记 |

`tern.ui.span(t, s)` 和 `tern.ui.link(t, href, s)` 构建 `t`、`s` 和 `href`；在返回的表上
自己设置 `fx`。跨度被 `text` 以及每个接受跨度属性的种类使用（`card` 和 `section` 头、`kv`、
`table` 单元格、`badge`……），因此这里的一切在那里也适用。

### 跨度样式标记

每个语义标记在跨度上绘制为类 `.sf-t-<token>`：

| 标记 | 绘制 |
| --- | --- |
| `muted` | 安静文本：`--sf-c-muted` |
| `dim` | 更安静的文本：`--sf-c-dim` |
| `strong` | 主文本颜色（`--t1`）中权重 600 |
| `em` | 斜体 |
| `accent` | `--sf-c-accent` |
| `success` | `--sf-c-success` |
| `warning` | `--sf-c-warning` |
| `error` | `--sf-c-error` |
| `info` | `--sf-c-info` |
| `pending` | `pending` 色调的颜色（`--live`），用于一个等待某人、在 pending 点或徽章旁边的词 |
| `title` | 页头行中页面的标题：`550 15px/1.3` sans（Geist），收紧 `-0.014em`，在 `--t1` 中 |
| `code` | 一个内联代码芯片：`--chip-bg` 上的 `--sf-c-code`，一圈细线环，圆角 |
| `mono` | 表格数字（`font-variant-numeric: tabular-nums`）；在 sans 区域中，也是 mono 字体 |
| `path` | 一个文件路径：`--sf-c-path`。带 `/` 的跨度拆分为 `span.dir`（目录，到最后一个 `/`，在 `--sf-c-muted` 中）和文件名。`truncate = "middle"` 按目录缩短它 |
| `key` | 一个键帽：带内边距，在 `--l1` 上，在 `--sf-c-key` 中。没有空格的键 id（`ctrl+r`、`shift+enter`、`f5`）绘制为其平台键帽（`⌃R`），id 作为工具提示 |
| `link` | 链接颜色（`--sf-c-link`）而不使其成为链接；用 `href` 表示真正的链接 |
| `num` | 代码中的一个数字：`--sf-c-num` 中的表格数字，代码数字颜色。对于 `kv` 值和文本中的数字，使用 `mono` |
| `ins` | 插入的文本：`--sf-c-ins` |
| `del` | 删除的文本：`--sf-c-del`，带删除线 |
| `mark` | 一个高亮（一个搜索匹配、一个选中的行）：带色调的背景，设置时为 `--sf-mark-bg` |
| `typo` | 一个拼错的词：`--spelling-error-color` 中的虚线点下划线，如 Tern 的文本字段标记的那样 |
| `icon` | 图标度量的 Nerd Font 字形（1.2em 宽，Nerd 补丁的 mono 字体，`aria-hidden`）。当下一个非空跨度不以空白开头时，它也会获得 `.gap`（一个小右外边距） |
| `hide` | 不绘制（`display: none`），但仍在文本中 |

在以 [`font: "sans"`](../protocol/surfaces.md#open-and-close) 打开的界面区域中，`mono`、`code`、
`num`、`path` 和 `key` 跨度（以及 Markdown 内联代码）以 12.5px 的终端 mono 字体绘制：这是在 sans 文本中保持
id、版本、大小、时间和路径为 mono 的方式。`title` 跨度无论区域如何都以 sans 字体绘制。

你可以组合标记：`"strong error"`、`"muted path"`。即使两个标记映射到它，一个标记也只出现一次。
文本带空格或不是 `+` 连接 id 的 `key` 跨度（`Esc to cancel`）按原样绘制其文本。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-tokens.light.png" srcset="/figures/elements-text-tokens.light.png 2x" alt="五行文本节点，每个词按其所命名的跨度标记设置样式：muted、dim、strong、em、accent、link、success、warning、error、info、ins、del、num、mono、code、一个 ctrl+r 键帽、一个带 dim 目录的路径、mark、typo、一个图标和 strong error">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-tokens.dark.png" srcset="/figures/elements-text-tokens.dark.png 2x" alt="五行文本节点，每个词按其所命名的跨度标记设置样式：muted、dim、strong、em、accent、link、success、warning、error、info、ins、del、num、mono、code、一个 ctrl+r 键帽、一个带 dim 目录的路径、mark、typo、一个图标和 strong error">
<figcaption>每个词是一个按其所命名标记设置样式的跨度：<code>{t = "ctrl+r", s = "key"}</code>、<code>{t = "src/routes/users.ts", s = "path"}</code>、一个带 <code>s = "icon"</code> 的文件夹字形。</figcaption>
</figure>

**任何文本中的图标。** 没有 `icon` 的跨度中的私有使用区码点（U+E000–U+F8FF，平面 15 和 16：Nerd Font 图标）会被拆分成它自己的跨度，带有该跨度的样式加上 `icon`。在 `md` 散文
和编辑器中也是如此，因此 Nerd 字形从不与它之后的文本重叠。

### 程序（主题）标记

omp 主题标记名称也作为跨度标记工作。每个以主题为其自己的颜色绘制
（`--omp-<token>`，参见[主题标记颜色](../styles/variables.md#theme-token-colors)），否则以
它映射到的语义标记的颜色绘制。omp 的 `accent`、`dim`、`muted`、`error`、`success` 和 `warning` 已经是语义
标记。

| 标记 | 映射到 |
| --- | --- |
| `text`、`customMessageText`、`syntaxVariable`、`toolOutput`、`userMessageText` | 普通（无类） |
| `borderAccent`、`customMessageLabel`、`mdListBullet`、`statusLineModel`、`syntaxFunction`、`thinkingMedium` | `accent` |
| `borderMuted`、`statusLineSep`、`thinkingOff` | `dim` |
| `border`、`mdCodeBlockBorder`、`mdHr`、`mdLinkUrl`、`mdQuote`、`mdQuoteBorder`、`statusLineOutput`、`statusLineSpend`、`statusLineUntracked`、`syntaxComment`、`syntaxOperator`、`syntaxPunctuation`、`thinkingText`、`thinkingMinimal`、`toolDiffContext` | `muted` |
| `thinkingXhigh`、`thinkingMax`、`toolDiffRemoved` | `error` |
| `statusLineCost`、`statusLineGitClean`、`statusLineStaged`、`syntaxString` | `success` |
| `bashMode`、`statusLineDirty`、`statusLineGitDirty`、`thinkingHigh` | `warning` |
| `pythonMode`、`statusLineContext`、`statusLineSubagents`、`syntaxKeyword`、`syntaxType`、`thinkingLow` | `info` |
| `mdCode` | `code` |
| `mdCodeBlock` | `mono` |
| `mdHeading`、`toolTitle` | `strong` |
| `mdLink` | `link` |
| `statusLinePath` | `path` |
| `syntaxNumber` | `num` |
| `toolDiffAdded` | `ins` |
| `customMessageBg`、`selectedBg`、`statusLineBg`、`toolErrorBg`、`toolPendingBg`、`toolSuccessBg`、`userMessageBg` | 无：填充从不给文本着色 |

Tern 不知道的标记（`s = "myTone"`）不获得类也不获得颜色。跨度中没有原始颜色。

### 链接

带 `href` 的跨度绘制为 `span.sf-link[data-href]`（链接颜色、指针光标、悬停下划线），带有
工具提示 `<href>  ⌘-click to open`。⌘-点击打开它。在 Tern 的“用……打开链接”设为普通点击时，普通点击
也打开它，除非按住 ⇧ 或点击结束了文本选择。

| `href` | 打开 |
| --- | --- |
| 带方案的 URL（`https://…`、`mailto:…`） | 通过窗口的链接处理，先是 `tern.route.link`（参见[路由](../guides/routing.md)） |
| `file://…` | 该文件，在文件区块中，通过 Tern 的系统集成 |
| 无方案：一个路径（`./README.md`、`docs/a.md:12`、`../b.md#L3`、`src/a.rs:10-20`、`src/a.rs#L10-L20`、`~/x`、`C:\x`） | `%XX` 解码后；相对路径在窗格的工作目录、在窗格的主机上解析；它像 `file://` 链接一样在文件区块中打开，位于该行（范围位于其第一行）。此机器上不存在的路径会显示一个提示解析后路径的吐司 |

`tern.ui.path(p, cwd)` 构建一个链接到绝对 `file://` URL 的 `path` 跨度。

### 引用

一个跨度可以引用其词来自何处。给它一个 `cite`（一个来源或它们的列表），Tern 在该片段
之后绘制一个标记：默认是一个小的编号芯片，药丸中的来源域名，或带
上标数字的虚线点下划线以及文本下方的编号来源列表。当智能体答案或摘要依赖
网页、问题或文档，且读者应能在不离开窗格的情况下检查它们时，使用它。

| 来源字段 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `href` | string | 必需 | 来源所在处；点击时打开。没有它的来源被忽略 |
| `title` | string | `""` | 来源的标题（悬停卡片、来源列表、可访问名称） |
| `n` | integer ≥ 1 | 按出现 | 显示的数字。没有它的来源按首次出现顺序取下一个空闲数字 |
| `site` | string | `href` 的主机，去掉 `www.` | 药丸显示的名称 |
| `snippet` | string | 无 | 悬停卡片中显示的引文（最多两行） |

来源按 `href` 首次出现的顺序对每个 `text` 节点编号（相同的 `href` 保留其编号）；来源
自己的 `n` 优先。节点的 `cite` 属性选择外观：

| `cite` | 外观 | 悬停卡片在 |
| --- | --- | --- |
| `chip`（默认） | 片段之后的一个小编号 accent 芯片，每个来源一个 | 每个芯片（其来源） |
| `pill` | 第一个来源的域名在带彩色点的药丸中，更多时为 `+N` | 药丸（所有来源） |
| `note` | 片段以点下划线，其后是上标数字；下方是来源列表 | 被引用的片段（所有来源） |

对标记、被引用的片段（`note`）或来源行的普通点击通过与
[链接](#links)相同的处理打开 `href`，不向你的程序发送事件（⇧-点击和结束文本选择的点击不打开任何东西）。将
指针停在悬停卡片的主机上会打开一张带来源标题、URL 和片段的卡片。复制文本（其
`copy` 操作或一个选择）在每个被引用片段后保留 `[1]` 样式的标记。没有 `cite` 的跨度不受影响。

引用仅限指针：节点不接受焦点。想要键盘访问的程序自己列出来源
（或打开 `sources`）并从自己的按键打开它们。

```lua
tern.ui.node("text", {
	cite = "chip",
	spans = {
		{
			t = "The lockfile drifted from package.json",
			cite = {
				title = "pnpm install — frozen lockfile",
				href = "https://pnpm.io/cli/install",
				snippet = "CI fails when the lockfile needs an update.",
			},
		},
		" after the bump, and ",
		{ t = "CI refuses frozen installs", cite = {
			{ title = "Frozen lockfile errors", href = "https://github.com/pnpm/pnpm/issues/7019" },
			{ title = "pnpm install", href = "https://pnpm.io/cli/install" },
		} },
		".",
	},
})
```

在 TSX 中相同，作为带来源列表的脚注：

```tsx
<text
   cite="note"
   spans={[
      { t: 'The lockfile drifted', cite: { title: 'pnpm install', href: 'https://pnpm.io/cli/install' } },
      ' after the bump.',
   ]}
/>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-citations.light.png" srcset="/figures/elements-text-citations.light.png 2x" alt="一段话三次：被引用片段后有编号 accent 芯片、有域名药丸（一个读作 +1）、以及带点下划线和上标数字">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-citations.dark.png" srcset="/figures/elements-text-citations.dark.png 2x" alt="一段话三次：被引用片段后有编号 accent 芯片、有域名药丸（一个读作 +1）、以及带点下划线和上标数字">
<figcaption>三种外观：<code>chip</code>、<code>pill</code> 和 <code>note</code>（此处没有其列表）。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-citations-sources.light.png" srcset="/figures/elements-text-citations-sources.light.png 2x" alt="一段带点状编号引用的段落，以及一条细线下的编号来源列表">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-citations-sources.dark.png" srcset="/figures/elements-text-citations-sources.dark.png 2x" alt="一段带点状编号引用的段落，以及一条细线下的编号来源列表">
<figcaption><code>cite = "note"</code> 在文本下方绘制编号来源。</figcaption>
</figure>

### 效果

`fx = "shimmer"` 在跨度上扫过一条光带，如 [`shimmer`](motion.md#shimmer) 种类所做的那样
（`--sh-lo`、`--sh-hi`、`--sh-mid` 设置三种颜色，默认为 `--t3`、`--t1`、`--t2`）。`fx = "pulse"`
添加 `.sf-fx-pulse`（不透明度 1 → 0.45 → 1，历时 1.6 秒）。两者都携带 `.sf-fx-<fx>` 并在重绘时保持文档时钟的
相位。在减弱动态效果（`.sf-still`）和窗格隐藏（`.sf-paused`）时它们停止；
静止的 shimmer 以自身颜色显示其文本。

**子节点：** 无（忽略）。

**事件：** 自身无；`actions` 像在任何节点上一样工作。链接和引用点击由 Tern 处理，不会到达你的 `event`。

**样式化：**

```html
<div class="sf sf-text nowrap" data-id="…" title="full text when cut">
	plain text
	<span class="sf-t-muted">Edited </span>
	<span class="sf-t-path sf-link" data-href="file:///…" title="file:///…  ⌘-click to open">
		<span class="dir">app/src/routes/</span>users.ts
	</span>
	<span class="sf-t-icon gap" aria-hidden="true"></span>
	<span class="sf-t-key" title="ctrl+r">⌃R</span>
	<span class="sf-fx-shimmer">Working…</span>
</div>
<div class="sf sf-text cite-chip" data-id="…">
	<span class="sf-cite" data-href="https://pnpm.io/cli/install">
		<span class="run">The lockfile drifted</span>
		<span class="mk">
			<span class="cp">[1]</span>
			<span class="n" role="link" data-href="https://pnpm.io/cli/install" aria-label="Source 1: pnpm install">1</span>
			<span class="pill" role="link" data-href="…" aria-label="Source: pnpm.io"><span class="dot" data-c="…"></span><span class="site">pnpm.io</span></span>
		</span>
	</span>
	after the bump.
	<div class="sf-cite-list" role="list"><div class="src" data-href="…"><span class="n">1</span><span class="url">…</span><span class="ttl">…</span></div>…</div>
</div>
```

没有 `href` 也没有效果的未样式化跨度是裸文本节点，而不是 `span`。

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-text` |
| 一行（`wrap = "none"` 或 `lines = 1`） | `.sf-text.nowrap` |
| 字符换行 | `.sf-text.char` |
| 散文字数限制 | `.sf-text.prose` |
| 一个样式化跨度 | `.sf-t-<token>` |
| 一个链接跨度 | `.sf-link`、`[data-href]`、`[data-href^="http"]` |
| 路径的目录、其位置（`:12`、`#L3`） | `.sf-t-path .dir`、`.sf-t-path .ln`（内部，可能更改） |
| 一个后跟文本的图标 | `.sf-t-icon.gap` |
| 效果 | `.sf-fx-shimmer`、`.sf-fx-pulse` |
| 引用外观 | `.sf-text.cite-chip`、`.cite-pill`、`.cite-note` |
| 一个被引用的跨度：其词、其标记 | `.sf-cite[data-href]`、`.sf-cite .run`、`.sf-cite .mk`（内部，可能更改） |
| 仅复制的 `[1]` 文本（不可见） | `.sf-cite .cp`（内部，可能更改） |
| 一个编号芯片或上标 | `.sf-cite .n[data-href]`（内部，可能更改） |
| 域名的药丸 | `.sf-cite .pill`、`.pill .dot[data-c]`、`.pill .site`、`.pill .more`（内部，可能更改） |
| 引用悬停卡片 | `.sf-hovercard.sf-cite-card`、`.src`、`.head`、`.dot`、`.ttl`、`.url`、`.snip`（内部，可能更改） |
| 来源列表 | `.sf-cite-list`、`.src[data-href]`、`.n`、`.url`、`.ttl`（内部，可能更改） |

变量：每个有色标记的 `--sf-c-<token>`（`muted`、`dim`、`accent`、`success`、`warning`、`error`、
`info`、`code`、`path`、`key`、`link`、`num`、`ins`、`del`）、`--sf-mark-bg`、`--spelling-error-color`、
`--sh-lo`/`--sh-mid`/`--sh-hi`。参见 [CSS 变量](../styles/variables.md)。

```lua
local ui = tern.ui

local function header(run)
	local file = ui.path(run.file, run.cwd)
	local line = ui.text({
		ui.span("Edited ", "muted"),
		file,
		ui.span(" +" .. run.added, "ins num"),
		ui.span(" −" .. run.removed, "del num"),
	})
	local p = line.p or {}
	p.truncate = "middle" -- one line; drops directories of the path first
	line.p = p
	return line
end

local busy = ui.span("Indexing…", "muted")
busy.fx = "shimmer"
return ui.col({ header(state.run), ui.text({ busy }) })
```

## `md`

通过 kit 的 Markdown 视图以 omp 的方言绘制 Markdown，以终端 mono 字体排布。源被
拆分为顶层区块，每个绘制为它自己的 `div.md`；更新只重新解析源
更改的区块（当链接引用定义更改时是全部）。长文档保持廉价：远离
视口的区块不布局，并保持它最后的
高度（在它曾被显示之前的估算值），长代码围栏的行组和长列表的项（一旦它停止流式传输）也是如此。查找和
复制仍然看到整个源。

**图像。** 一个 `![alt](src)` 图像通过 Tern 解析，而不是程序：窗格旁的文件（或
绝对路径、`file://`、`~/`）、一个 `data:` URI 或一个 `http(s)` 地址在 UI 线程之外读取和解码
并在原处按其天然大小显示，从不宽于列（另一主机上的文件通过
该主机读取）。Tern 无法读取的源保留芯片——一个图像图标和替代文本，以源为标题。

**构建它：** `tern.ui.md(text)`（参见 [UI 构建器](../reference/ui.md#text-and-code)），或
`tern.ui.node("md", { text = src, stream = true })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | Markdown 源 |
| `stream` | bool | `false` | 源仍在到达：最后一个区块是暂定的（`.streaming`），它可能是一个未闭合的围栏或列表。其最后一个元素以 86% 不透明度绘制，尾部段落、标题或列表项以脉冲的 accent 光标结尾。保持打开的 mermaid 围栏显示为代码，直到它关闭或 `stream` 关闭，因此半写的图从不布局 |
| `marks` | `Spans` | 无 | 在散文中出现处替代其字面文本绘制的跨度。在每个点最早的匹配获胜，平局时最长者获胜。omp 用它表示已发送提示中的芯片、技能和提及 |

### 方言

| 特性 | 语法 | 绘制 |
| --- | --- | --- |
| CommonMark | 标题、段落、强调、链接、图像、列表、引用、分隔线、代码 | 通常的元素。原始 HTML 保持为字面文本（区块为 `div.md-html`） |
| 标题 5 和 6 | `#####`、`######` | `h4.h5`、`h4.h6`（没有 `h5`/`h6`） |
| 换行 | 段落内的每个行尾，如 omp 在终端中绘制 Markdown（CommonMark 会合并各行）；行尾的两个空格或 `\` 也是如此 | `span.br` |
| GFM 表格 | 竖线、`:---:` 对齐 | `div.tbl > table > thead + tbody`；对齐作为内联 `text-align` |
| 严重性药丸 | 恰好是 `high`、`medium` 或 `low`（任意大小写）的表格单元格 | `span.sev.<level> > i + text` |
| 任务列表 | `- [ ]`、`- [x]` | `ul.tasks > li.task`（勾选时为 `.done`，其文本带删除线），只读框 `span.cb[role=checkbox]`（勾选时为 `.on`） |
| 删除线、自动链接 | `~~x~~`、裸 URL（`http://`、`https://`、`file://`、`www.`）和电子邮件 | `del`、链接 |
| 标注 | 第一行是 `[!NOTE]`、`[!TIP]`、`[!IMPORTANT]`、`[!WARNING]` 或 `[!CAUTION]`（任意大小写）的引用 | `div.callout.<kind> > .co-ic + div.co-body`；warning 和 caution 用 `--warn` 和一个警告图标着色，其余用 `--accent` 和一个信息图标 |
| 数学 | `$…$`、`\(…\)` 内联；`$$…$$`、`\[…\]`、`\begin{env}…\end{env}` 区块显示 | `span.math`（`.display`）或 `div.math-display` 包围在 `currentColor` 中排版的 `svg`；失败的公式显示 `code.math-err`，以错误为标题。包装器在 `data-tex` 中保存 TeX，文本选择将其复制为 `$tex$` / `$$tex$$` |
| 代码围栏 | ```` ```lang ```` | `div.code > div.code-head（语言 + Copy）+ pre > code` 在 `--code-bg` 上，每行一个跨度，用 `.tk-*` 类高亮（参见 [`code`](#code)）。头部仅在悬停或聚焦时显示，位于区块右上方。标签是小写的围栏语言，没有时为 `text` |
| Mermaid | ```` ```mermaid ```` | `figure.mfig[data-m] > div.mfig-head（图标、"mermaid · <kind>"、Source、Copy、Open）+ div.mfig-body`，图按天然大小；宽图横向滚动 |
| 颜色色块 | 代码跨度中的十六进制颜色 | 其前面的一个 `span.chip` 颜色芯片 |
| 文件路径 | 散文中或作为整个代码跨度的路径，带可选位置：`` `crates/x/y.rs:10-20` ``、`src/a.ts#L4`、`./b.md:3:7` | 一个链接的 `path` 跨度，`span.sf-t-path.sf-link[data-href]`（目录 `.dir` 和位置 `.ln` 安静，文件名 strong），像路径 `href` 一样在行处打开文件。只有读起来像文件的才链接：一个分隔符或一个位置，以及一个扩展名（`src/a.rs`、`keys.rs:12`；不是 `ui.now`、`and/or`、`styles/*.css`）。Markdown 链接内的文本保持在该链接 |
| Nerd 图标 | 私有使用区码点 | `icon` 跨度（参见[跨度样式标记](#span-style-tokens)） |

散文（段落、标题、列表项、单元格内的文本）通过与 `text` 相同的跨度路径绘制。

**用户设置。**“Markdown 标题”（默认 Annotated）是 Tern 的，不是属性。Annotated：每个标题都是
正文大小、权重 600、在 `mdHeading` 颜色中，位于安静的 `#`…`######` 标记之后（`::before`、`--t4`）。
Annotated 向区域添加 `.sf-h-annotated`。Sized：`h1`–`h3` 是 20/17/15px sans 标题。“用……打开链接”
决定普通点击是否打开链接，与跨度相同。

**复制。** 代码块的 Copy 按钮（`.code-copy`，在悬停或聚焦时显示的头部中）将
代码放到剪贴板。mermaid 图形的 Open 按钮（`.mfig-open`）或点击其绘图会以大尺寸显示图；
点击完整 SVG 图形的绘图也会以其绘制的大尺寸显示它。对于 SVG、3D 和 mermaid
图形，一旦其围栏完整，Source（`.mfig-source`）在绘图的位置显示围栏的代码（`pre.mfig-src`），直到再次按下，Copy（`.mfig-copy`）将该代码放到剪贴板。文本选择
复制为 Markdown 支持的文本，数学为其 TeX。

**运行。** 在 `main` 中，当 Tern 可以运行程序的命令时（此机器上的程序，不是通过 `ssh` 到达的，在 macOS 和 Linux 上），`sh`、`shell`、`bash` 或 `zsh` 围栏在 Copy 之前有一个 Run 按钮（`.code-run`）。
Run 用该 shell（`sh -c …`）在窗格的目录中启动代码，其输入为空，其输出
通过管道（没有分页器，没有终端提示），输出在代码下流式显示：一个迷你终端
显示最后 16 行（其上方的“N earlier lines”显示其余部分）位于一个带状态和时间的脚行上。运行期间
按钮是 Stop，它中断命令（`SIGINT`，然后在两秒内未结束时 kill）。一旦结束，脚行说明方式（Done、`exit N`、Stopped）
及其持续时间和一个 Clear 按钮；Run
在旧输出的位置再次运行它。仍在到达的围栏（流式尾部）尚不提供 Run。输出是 Tern 独有的：程序看不到它，当区块离开转录时它消失（运行中的命令那时也结束）。

**子节点：** 无（忽略）。

**事件：** 自身无；`actions` 像在任何节点上一样工作。Copy、Open、Run 和链接点击是 Tern 的。

**样式化：**

```html
<div class="sf sf-md" data-id="…">
	<div class="md">
		<h2 id="h-…">Setup</h2>
		<p>Run <code>make</code> first.</p>
	</div>
	<div class="md streaming">
		<div class="callout warning"><svg class="co-ic">…</svg><div class="co-body"><p>…</p></div></div>
		<div class="code">
			<div class="code-head"><span>rust</span><button class="btn sm quiet code-copy">Copy</button></div>
			<pre><code><span><span class="tk-keyword">fn</span> main() {}</span></code></pre>
		</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-md` |
| 一个顶层区块（块） | `.sf-md .md`（内部，可能更改） |
| 暂定的流式尾部 | `.sf-md .md.streaming` |
| 标题 | `.sf-md .md :is(h1, h2, h3, h4)`、`h4.h5`、`h4.h6` |
| 标注的标题 | `.sf-h-annotated .sf-md .md h2` |
| 列表、任务 | `ul`、`ol`、`li > .li-t`、`ul.tasks`、`li.task`、`li.task.done`、`.cb`、`.cb.on` |
| 表格 | `.tbl`、`table`、`th`、`td`、`.sev.high`/`.medium`/`.low` |
| 标注 | `.callout`、`.callout.note`/`.tip`/`.important`/`.warning`/`.caution`、`.co-ic`、`.co-body` |
| 代码围栏 | `.code`、`.code-head`、`.code-copy`、`pre code`、`.tk-*` |
| 围栏的运行 | `.code.runnable`、`.code.ran`、`.code.running`、`.code.failed`、`.code-run`、`.code-out`、`.code-out-foot`、`.code-out-state[data-tone]`、`.code-out-time`、`.code-out-clear` |
| Mermaid | `.mfig`、`.mfig-head`、`.mfig-open`、`.mfig-body` |
| 数学 | `.math`、`.math.display`、`.math-display`、`code.math-err` |
| 图像 | `.md-img`、`.md-img.framed`、`.md-img-frame`、`.md-img-alt` |
| 内联代码、色块 | `code`、`.chip`、`.swatch` |

所有内部选择器都是 kit 的 Markdown DOM（内部，可能更改）。区块相隔 `0.5 × --sf-lh`
（`.sf-md` 上的 `gap`）。变量：`--code-bg`、`--chip-bg`、`--t1`…`--t4`、`--accent`、`--warn`、
`--tk-*` 颜色。

````lua
local ui = tern.ui

local doc = ui.node("md", {
	text = [[
## Release

> [!WARNING]
> Tag only from `main`.

- [x] changelog, see [notes](https://example.com)
- [ ] tag `v1.4.0`

| Check | Risk |
| --- | :---: |
| Migrations | high |
| Docs | low |

Energy: $E = mc^2$, accent `#7c5cff`.

```rust
fn main() { println!("ship"); }
```
]],
	stream = state.generating,
})
return { main = ui.col({ doc }) }
````

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-md.light.png" srcset="/figures/elements-text-md.light.png 2x" alt="一个标注的 ## Release 标题、一个警告标注、一个带一项勾选并带删除线的任务列表、一个带 high 和 low 严重性药丸的表格、带颜色色块芯片的内联数学，以及一个高亮的 Rust 围栏">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-md.dark.png" srcset="/figures/elements-text-md.dark.png 2x" alt="一个标注的 ## Release 标题、一个警告标注、一个带一项勾选并带删除线的任务列表、一个带 high 和 low 严重性药丸的表格、带颜色色块芯片的内联数学，以及一个高亮的 Rust 围栏">
<figcaption><code>stream</code> 关闭时。围栏的语言标签和 Copy 按钮在悬停时出现。</figcaption>
</figure>

## `code`

用 Tern 的高亮器绘制一个代码块，带可选行号和标记行。高亮在
后台对整个文本运行，因此多行字符串和注释着色正确；行在颜色
落定之前显示为普通。不换行的行在区块内横向滚动。代码块始终具有其完整源高度，
但只有视口附近的行被挂载。没有 `wrap` 时行高为一行；有 `wrap` 时它们保持
其换行后的高度。长于 4,096 字节的行只绘制其前 4,096（在字符边界处截断），
然后是一个 dim 的“… N more characters”（`span.sf-elided`）；只有绘制的部分被高亮和标记。

**预览。** `preview = { lines = N }` 将高于 N 个绘制行的区块（换行行计为多行）截断为
其前 N 行，位于底部渐隐下（类 `clamped`），带一个 `button.sf-code-more` 在主体之后，读作“K more
lines”（“1 more line”）。只有截断范围内的行被挂载（带通常的超扫描）；其余在
它解除时挂载，不换行的行仍横向滚动。该按钮就地将区块展开（“Show less”再次折叠它）；
新的 `preview` 值重置该状态。在可折叠卡片、节或工具内，预览仅在
该展开折叠时适用：打开时，区块完整显示且按钮隐藏；折叠时，按钮打开
展开（`toggle` 事件，如点击头部），而不是只展开区块。

**洗色。** 标记的 `wash`（一个数字列表）在与其 `heat` 相同的十级琥珀到红
渐变上为其行洗色，每个值是一个截断到 0–1 的分数（不是数字的值读作 0）。一个值给行平铺洗色；
多个值在行上从左到右运行渐变，每个值一个均匀间隔的停止点，因此一行可以并排显示两个
评分者。它替换 `heat` 的平铺洗色和该行的色调着色；`heat` 仍在概览条中设置行的
条和折叠迷你线。空列表什么也不绘制，全为 0 的分数即使在 `heat` 下也让行
保持裸露。带 `wash` 且没有 `tone` 的标记不绘制色调条。

**折叠。** 每个 `folds`（`from`/`to`，沟槽编号中的首行和末行）将其行绘制为
一行（`.sf-fold`）：代码字体中的 `label`（默认 `… [lines {from}-{to}]`，单行时为 `… [line {from}]`）、
折叠行的标记 `heat` 的迷你线，然后是 `note`（一个字符串或跨度）。点击折叠行
就地打开折叠，各行带其标记绘制（标记仅在打开后适用）在一个头部行
（`.sf-fold.open`，先命名行，然后命名 `label`，如果给定了）之下，点击它会再次折叠它们
（在聚焦的折叠行上按 Enter 或 Space 也会切换）；打开的折叠的绘制行携带 `.folded`（闭合
折叠的行不绘制）。闭合折叠内的查找匹配会打开它。每个折叠的打开状态是 Tern 的，由其第一行在
`text` 或 `folds` 的更新之间保持；`open = true` 只打开之前未绘制过的折叠（之前没有
从该行开始的）。与更早的折叠重叠或落在文本之外的折叠被丢弃。
`tone = "error"` 为行着色；任何色调都为 note 着色。`hovercard` 是在
指针停在折叠行上时显示为卡片的一个节点树，如通用 [`hovercard`](index.md) 属性。

**概览。** `overview = true` 在行上方绘制一个条（`.sf-code-map`）：每行一个条，其高度为
行的标记 `heat`，其颜色为标记的色调；其下一条带覆盖折叠之外的行；以及
一个覆盖视野内行的括号，跟随滚动。点击或拖动条会滚动区块到该行。

**摘录。** `nums` 自己为每行编号（`text` 每行一个整数，严格递增），代替
从 `start` 计数，用于从更长文件中挑选的行，例如带上下文的搜索命中。数字不跟随
前一个的行会在其上方得到一个 `…` 行（`.sf-gap`），在沟槽中与数字对齐，
因此摘录保持为一个整体横向滚动的区块。标记和折叠按这些数字命名行。与文本行数不同、
或非递增的 `nums` 被忽略，行从 `start` 计数。

**构建它：** `tern.ui.code(text, lang, start)`（参见 [UI 构建器](../reference/ui.md#text-and-code)）；带
`start` 时它还会设置 `numbers = true`。或者 `tern.ui.node("code", { text = src, path = "src/main.rs", wrap = true })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | 代码 |
| `lang` | string | 无 | 按语言名或扩展名的语法（`"rust"`、`"lua"`、`"ts"`）。优先于 `path`。没有 `lang` 和 `path` 时代码是普通 |
| `path` | string | 无 | 一个文件路径：当 `lang` 缺失时按文件名挑选语法，并显示一个带文件图标、dim 目录和文件名的头部（工具提示：路径）。没有 `path` 时没有头部 |
| `numbers` | bool | `false` | 显示行号沟槽 |
| `start` | integer | `1` | 第一行的编号 |
| `nums` | 整数列表 | 无 | 每行的编号，严格递增，代替 `start`，在它们跳跃处有一个 `…` 行（参见摘录） |
| `marks` | `{line, tone?, heat?, wash?, ranges?}` 的列表 | 无 | 标记行。`line` 按沟槽编号计数（从 `start` 或 `nums`）；`start` 之前的行或 `nums` 中缺失的行被忽略。`tone` 是[色调](index.md)之一（默认 `accent`；未知色调读作 `accent`）；行获得一个色调条及其数字以该色调显示，除 `accent` 外的任何色调也会为行着色。`accent` 标记（搜索匹配）无论主题的 accent 如何都保持 muted，因此一连串的它们从不读作差异，区块的未标记行反而淡到一半不透明度。`heat` 是一个 0 到 1 的分数（截断），在从未着色到强烈的琥珀到红的渐变上洗色该行，分十级，代替色调的着色（`wash`，见洗色，取代它）；带 `heat` 或 `wash` 且没有 `tone` 的标记不绘制条，在有 `accent` 标记的区块中只有其文本淡化，而不是洗色。`ranges` 是 `{{start, end}, …}` 该行中的字节范围（末端不包含），以更强的色调绘制，例如搜索匹配 |
| `wrap` | bool | `false` | 软换行长行而不是横向滚动 |
| `preview` | `{lines = N}` | 无 | 在渐隐下截断到前 N 个绘制行，带一个“K more lines”按钮（参见预览）。小数 `lines` 被截断；低于 1 或其他形状的任何值表示无预览 |
| `folds` | `{from, to, label?, note?, tone?, open?, hovercard?}` 的列表 | 无 | 绘制为一行直到打开的行段（参见折叠）。排序且不重叠 |
| `overview` | bool | `false` | 在行上方显示概览条（参见概览） |

高亮标记类，来自 kit 的高亮器：

| 类 | 颜色变量 | 典型标记 |
| --- | --- | --- |
| `.tk-comment` | `--tk-comment` | 注释 |
| `.tk-doc` | `--tk-doc` | 文档注释（`///`、`/** */`、docstring） |
| `.tk-keyword` | `--tk-keyword` | 关键字 |
| `.tk-function` | `--tk-function` | 函数名 |
| `.tk-macro` | `--tk-macro` | 宏、属性、装饰器（`println!`、`#[derive]`、`@sealed`） |
| `.tk-variable` | `--tk-variable` | 变量 |
| `.tk-property` | `--tk-property` | 字段、属性、对象和配置键、标记属性名 |
| `.tk-string` | `--tk-string` | 字符串、内联代码 |
| `.tk-escape` | `--tk-escape` | 字符串中的转义和格式占位符、标记实体 |
| `.tk-number` | `--tk-number` | 数字 |
| `.tk-constant` | `--tk-constant` | `true`、`None`、`nil`、命名常量、枚举成员 |
| `.tk-type` | `--tk-type` | 类型 |
| `.tk-tag` | `--tk-tag` | 标记标签名（HTML、JSX、XML） |
| `.tk-heading` | `--tk-heading` | 标记标题 |
| `.tk-link` | `--tk-link` | 标记链接文本和目标 |
| `.tk-operator` | `--tk-operator` | 操作符 |
| `.tk-punct` | `--tk-punct` | 标点 |
| `.tk-inserted` | `--tk-inserted` | 插入的行（差异语法） |
| `.tk-deleted` | `--tk-deleted` | 删除的行（差异语法） |

相同的类为 `md` 围栏、`diff` 和 `editor` 代码着色。覆盖 `--tk-*` 变量以一次性重新着色
一切。

**子节点：** 无（忽略）。

**事件：** 自身无；`actions` 像在任何节点上一样工作。预览的展开是 Tern 的本地状态。

**样式化：**

```html
<div class="sf sf-code numbers wrap clamped" data-id="…" style="--sf-gw:…">
	<div class="sf-code-head"><svg class="ico">…</svg><span class="sf-code-path" title="src/main.rs"><span class="dir">src/</span><span class="name">main.rs</span></span></div>
	<div class="sf-code-body">
		<div class="sf-code-lines">                   <!-- the mounted lines only -->
			<div class="sf-ln mk" data-tone="warning">
				<span class="sf-gut" aria-hidden="true">12</span>
				<span class="sf-lt"><span class="tk-keyword">let</span> x = <span class="sf-em">42</span>;</span>
			</div>
		</div>
	</div>
	<button class="sf-code-more" title="Show all lines" aria-expanded="false">14 more lines<svg class="ico chev">…</svg></button>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-code` |
| 带编号、换行 | `.sf-code.numbers`、`.sf-code.wrap` |
| 带 `accent` 标记（其未标记行淡化） | `.sf-code.matches` |
| 头部（没有 `path` 时隐藏） | `.sf-code-head`、`.sf-code-head.sf-hidden`（内部，可能更改） |
| 头部中的路径 | `.sf-code-path`、`.sf-code-path .dir`、`.sf-code-path .name`（内部） |
| 滚动主体、行 | `.sf-code-body`、`.sf-code-lines`（内部） |
| 预览截断 | `.sf-code.clamped > .sf-code-body`（`max-height: var(--sf-clamp)`，内容盒，底部渐隐） |
| 更多/更少按钮 | `.sf-code-more`、`.sf-code-more.open`（展开）、`.sf-code-more.sf-hidden`（内部） |
| 一行 | `.sf-ln`（内部） |
| 一个标记行 | `.sf-ln.mk`、`.sf-ln[data-tone="error"]` |
| 一行的热级（`0`–`10`；它可能没有 `.mk`） | `.sf-ln[data-heat="7"]` |
| 一个洗色的行（按 `wash`，或高于 0 的 `heat`；其背景是 `--wash`） | `.sf-ln.wash` |
| `nums` 跳跃处的 `…` 行 | `.sf-ln.sf-gap`（内部） |
| 沟槽、行文本 | `.sf-gut`、`.sf-lt`（内部） |
| 截断行的注释 | `.sf-elided`（内部） |
| 标记的范围 | `.sf-ln.mk .sf-em` |
| 折叠的行、打开（其头部） | `.sf-fold`、`.sf-fold.open`、`.sf-fold[data-tone="error"]`（内部） |
| 打开的折叠的一行 | `.sf-ln.folded`（内部） |
| 概览条 | `.sf-code-map`（内部） |
| 标记 | `.tk-*` |

变量：`--sf-gw`（沟槽宽度，根据数字位数内联设置）、`--sf-clamp`（截断行的高度，内联
设置在 `.sf-code-body` 上）、`--tc`（色调颜色，来自 `data-tone`）、
`--code-bg`（区块背景）、`--l1`（环和头部分隔线）、`--t3`/`--t4`、`--sf-lh`、`--sf-tab`
（每个制表位列数）、`--tk-*`。

```lua
local ui = tern.ui

local block = ui.code(state.source, nil, 40) -- numbers from 40
block.p.path = "src/server.lua"
block.p.marks = {
	{ line = 42, tone = "error", ranges = { { 16, 21 } } }, -- `sockt`
	{ line = 45, tone = "warning" },
}
return { main = ui.col({ block }) }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-code.light.png" srcset="/figures/elements-text-code.light.png 2x" alt="一个以文件图标和 src/server.lua 为头的 Lua 代码块，编号 40 到 46；第 42 行有一个红色条和着色，词 sockt 着色更强，第 45 行一个黄色条和着色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-code.dark.png" srcset="/figures/elements-text-code.dark.png 2x" alt="一个以文件图标和 src/server.lua 为头的 Lua 代码块，编号 40 到 46；第 42 行有一个红色条和着色，词 sockt 着色更强，第 45 行一个黄色条和着色">
<figcaption>带七行 <code>state.source</code> 的示例。语法来自 <code>path</code>，因为 <code>lang</code> 为 nil。</figcaption>
</figure>

带折叠、洗色和概览条的评分行：

```lua
local ui = tern.ui

local block = ui.code(state.output, nil, 1)
block.p.overview = true
block.p.marks = {
	{ line = 1, tone = "accent", heat = 0.9, wash = { 0.9, 0.3 } },
	{ line = 2, heat = 0.2, wash = { 0.2, 0.6 } },
	{ line = 7, heat = 0.7 }, -- folded below, still hot
}
block.p.folds = {
	{
		from = 3, to = 9, label = "… [lines 3-9]", note = "7 lines below the cutoff", tone = "error",
		hovercard = ui.text("Line 7 scored 0.9, under the cutoff of 1"),
	},
}
return { main = ui.col({ block }) }
```

## `diff`

绘制带词级强调和两侧语法高亮的差异。它不绘制自己的头部：将其
放在一个 `card` 中，其头部命名文件。在 `card` 内它齐平放置（没有自己的环或背景）。没有更改的
差异显示“No changes”。

**构建它：** `tern.ui.diff(text, path)`（参见 [UI 构建器](../reference/ui.md#text-and-code)），或
`tern.ui.node("diff", { hunks = …, path = …, mode = "split" })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | 无 | 一个统一差异：`@@ -a,b +c,d @@` 块。`diff --git`、`---`/`+++` 和 `index` 头部被容忍并命名文件。完全没有块头的文本读作一个 `+`/`-`/` ` 行的块 |
| `hunks` | `{oldStart?, newStart?, lines}` 的列表 | 无 | 直接给出的块；当它是列表时优先于 `text`。`oldStart`/`newStart` 默认为 `1`；`lines` 是以 `+`、`-` 或空格开头的字符串（任何其他行，以及空行，读作上下文，完整的）。以 `\` 开头的行（`\ No newline at end of file`）被跳过 |
| `path` | string | 头部命名的文件 | 当 `lang` 缺失时挑选语法。不绘制 |
| `lang` | string | 无 | 按语言名的语法；优先于 `path` |
| `mode` | `"unified"` \| `"split"` \| `"auto"` | `"auto"` | `unified`：一列，每行编号一次（删除的行按旧编号，其余按新编号）。`split`：旧 \| 新并排，不成对行的缺失侧留空。缺失、`auto` 或任何其他值：用户的设置。无论哪种方式，长行在其行（或其半侧）内其文本下换行；差异从不横向滚动 |

**Edits 设置。** 对于除 `unified` 和 `split` 外的任何 `mode`，Tern 的“Edits”设置决定：Inline（默认）绘制
统一；Split 在区块宽于 112 个单元格时并排绘制，否则统一，并随
宽度改变重新决定。显式 `mode` 优先于该设置。

长于 4,096 字节的行如 [`code`](#code) 那样截断，包括其注释。

成对的行（一个更改的第 i 个 `-` 和第 i 个 `+`）在更改的词上获得词级强调（`.sf-em`），
除非任一行超过 1000 字节或两侧大部分被重写。在块之间，一个折叠行说
`⋯ N unchanged lines`（间隙未知时只有 `⋯`）以及来自下一个块 `@@`
头的包围函数；第一个块的头部文本不绘制。在缩进 2 个或更多单元格的添加和删除行上，
微弱的参考线标记每个缩进单元（制表符为制表位，4 个空格的倍数为 4 个单元格，否则为 2），穿过
前导空白。超过 64 行（所示布局中）的差异将它们放入 `div.sf-dgrp` 组，每组
64 行，仅在视口附近布局（在此之前每个以其行的估计高度代替）。

**Tab width 设置。** 这里的制表符、[`code`](#code) 和 Markdown 代码中每 N 列停止，N 是
Tern 的“Tab width”设置（设置 › 外观 › 程序，默认 3；区域上的 `--sf-tab`）。

**子节点：** 无（忽略）。

**事件：** 自身无；`actions` 像在任何节点上一样工作。

**样式化：**

```html
<div class="sf sf-diff split" data-id="…" style="--sf-gw:…">
	<div class="sf-diff-body">
		<div class="sf-dsep">⋯ 12 unchanged lines<span class="fn">fn main()</span></div>
		<!-- unified -->
		<div class="sf-dl del"><span class="sf-dg">4</span><span class="sf-dm">-</span><span class="sf-dt">let x = <span class="sf-em">1</span>;</span></div>
		<!-- split -->
		<div class="sf-dr">
			<div class="sf-dl half del">…</div>
			<div class="sf-dl half add">…</div>
		</div>
		<!-- over 64 rows: the rows in groups of 64 -->
		<div class="sf-dgrp" style="content-visibility:auto;contain-intrinsic-height:auto …px">…</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-diff`、`.sf-diff.split` |
| 主体 | `.sf-diff-body`（内部，可能更改） |
| 空 | `.sf-diff-empty`（内部） |
| 长差异的行组 | `.sf-dgrp`（内部，仅在视图附近布局） |
| 块之间的折叠行 | `.sf-dsep`、`.sf-dsep .fn`（内部） |
| 一行 | `.sf-dl.ctx`、`.sf-dl.add`、`.sf-dl.del`（内部） |
| 分割行和半侧 | `.sf-dr`、`.sf-dl.half`、空白侧的 `.nil`（内部） |
| 编号、标记、文本 | `.sf-dg`、`.sf-dm`、`.sf-dt`（内部） |
| 更改的词 | `.sf-dl.add .sf-em`、`.sf-dl.del .sf-em` |
| 缩进参考线 | `.sf-dt.ind`（内部） |
| 标记 | `.tk-*` |

变量：`--sf-gw`、`--ok`（添加）、`--bad`（删除）、`--code-bg`、`--l1`、`--l2`（缩进参考线）、`--t4`、
`--sf-cw`、`--sf-tab`、`--sf-shade`（空白侧）、`--ind`/`--ind-unit`（内联设置在 `.sf-dt.ind` 上）、
`--tk-*`。

```lua
local ui = tern.ui

local change = ui.diff(state.patch, "src/app.lua")
return ui.card({ ui.path("src/app.lua", state.cwd) }, { change })
```

同一补丁两种方式绘制，在卡片之外：

```lua
local patch = [[
@@ -3,4 +3,4 @@ function start(cfg)
 local port = cfg.port
local host = cfg.host
 log("on " .. port)
return serve(host, tls)
@@ -20,2 +20,3 @@ return {
 start = start,
stop = stop,
 }]]
return ui.col({
	ui.node("diff", { text = patch, path = "src/app.lua", mode = "unified" }),
	ui.node("diff", { text = patch, path = "src/app.lua", mode = "split" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-diff.light.png" srcset="/figures/elements-text-diff.light.png 2x" alt="同一两块的 Lua 差异统一显示，带旧行和新行号以及着色的更改词，并分为旧列和新列，添加的行空白侧；块之间的折叠行读作 13 unchanged lines, return {">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-diff.dark.png" srcset="/figures/elements-text-diff.dark.png 2x" alt="同一两块的 Lua 差异统一显示，带旧行和新行号以及着色的更改词，并分为旧列和新列，添加的行空白侧；块之间的折叠行读作 13 unchanged lines, return {">
<figcaption><code>mode = "unified"</code>（上）和 <code>mode = "split"</code>（下）。成对的行只给更改的词着色。</figcaption>
</figure>

## `ansi`

在迷你终端中绘制原始程序输出：SGR 颜色和样式、OSC 8 超链接、`\r` 和 `\b`。输出
在区块宽度处换行并在它改变时重新流动；裸 `\n` 移到下一行的开头，如 pty
会做的那样。区块与输出一样高，但只有视野内的行（两侧各加 24）被绘制。ANSI
颜色来自终端主题（`--ansiN`）；背景透明。

仅增长的文本（一个 `text append`，或一个 `text` 增加了后缀的视图）只送入新尾部；任何其他
更改重新启动终端。

**构建它：** `tern.ui.ansi(text)`（参见 [UI 构建器](../reference/ui.md#text-and-code)），或
`tern.ui.node("ansi", { text = out, follow = true, preview = { lines = 8 } })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | 输出，带转义序列 |
| `cols` | integer | 无 | 最大列数：当区块更宽时在此宽度换行 |
| `preview` | `{lines = N}` | 无 | 在渐隐下截断到 N 行，带一个就地展开的按钮（“Show less”再次折叠它）。前 N 行下方带“K more lines”，或带 `follow` 时最后 N 行上方带“K earlier lines”（“1 earlier line”）。新的 `preview` 值重置展开。在可折叠卡片、节或工具内，它仅在该展开折叠时适用，按钮改为打开它（见下文） |
| `follow` | bool | `false` | 保持尾部在视野中。带 `preview` 时，截断显示尾部。带 `max.h` 界限时，区块保持滚动到底部，直到用户从它滚开，并在他们滚回底部后再次跟随 |
| `max` | `{h = …}` | 无 | 通用大小界限。在 `ansi` 上，`max.h`（`"10lines"`）使区块垂直滚动（`.scroll`）而不是裁剪 |

⌘-点击 OSC 8 链接打开它（普通点击也打开，在“用……打开链接”的普通点击设置下，除非按住 ⇧，
或点击结束了选择）。

鼠标像在终端中一样选择输出：拖动从按下处逐行选择单元格；双击
选择一个词，三击选择一行，⇧-点击扩展选择。Tern 的复制（Copy 快捷键、
上下文菜单的 Copy、选择时复制）取选中的文本，每个输出行末尾一个换行，
一行文本后的空白单元格被略过。在别处的任何按下都结束选择。

**子节点：** 无（忽略）。

在可折叠卡片、节或工具（树中最近的）内，当该展开打开时预览让位：
区块完整显示且按钮隐藏。当它折叠时，按钮打开它（`toggle`
事件，如点击头部），而不是只展开区块。

**事件：** 自身无；`actions` 像在任何节点上一样工作。更多按钮是 Tern 的本地状态。

**样式化：**

```html
<div class="sf sf-ansi scroll" data-id="…">
	<div class="sf-term-clip clamped fade-bottom" style="--sf-clip:…">
		<div class="tv-mini">…</div>
	</div>
	<button class="sf-ansi-more" title="Show all output" aria-expanded="false">12 more lines<svg class="ico chev">…</svg></button>
</div>
<!-- a tail preview (`follow`): the button, with .tail, comes before the clip -->
<div class="sf sf-ansi" data-id="…">
	<button class="sf-ansi-more tail" title="Show all output" aria-expanded="false">12 earlier lines<svg class="ico chev">…</svg></button>
	<div class="sf-term-clip clamped fade-top" style="--sf-clip:…">…</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-ansi` |
| 滚动（`max.h`） | `.sf-ansi.scroll` |
| 裁剪 | `.sf-term-clip`、`.sf-term-clip.clamped`、`.fade-top`（跟随）、`.fade-bottom`（内部，可能更改） |
| 终端 | `.tv-mini`（内部） |
| 更多/更少按钮 | `.sf-ansi-more`、`.sf-ansi-more.open`（展开）、`.sf-ansi-more.tail`（尾部预览的，在裁剪之前）、`.sf-ansi-more.sf-hidden`（内部） |

变量：`--sf-clip`（截断高度）、`--sf-lh`、来自终端主题的 `--ansi0`…`--ansi15`。

```lua
local ui = tern.ui

local log = ui.ansi(state.output)
log.p.follow = true
log.p.max = { h = "12lines" }
return { main = ui.col({ ui.text("Build output"), log }) }
```

一个失败构建的预览：八行 SGR 着色的输出，一个 OSC 8 链接，截断到七行。

```lua
local E = "\27"
local out = table.concat({
	E .. "[1;32m   Compiling" .. E .. "[0m tern-core v0.9.2",
	E .. "[1;32m   Compiling" .. E .. "[0m tern-ui v0.9.2",
	E .. "[1;33mwarning" .. E .. "[0m" .. E .. "[1m: unused variable: `port`" .. E .. "[0m",
	"  " .. E .. "[34m-->" .. E .. "[0m src/server.rs:42:9",
	E .. "[1;31merror[E0308]" .. E .. "[0m" .. E .. "[1m: mismatched types" .. E .. "[0m",
	"  " .. E .. "[34m-->" .. E .. "[0m src/app.rs:17:5",
	E .. "[2mFor more information, see" .. E .. "[0m "
		.. E .. "]8;;https://doc.rust-lang.org/error_codes/E0308.html" .. E .. "\\E0308" .. E .. "]8;;" .. E .. "\\",
	E .. "[1;31merror" .. E .. "[0m: could not compile `tern-ui`",
}, "\n")
return ui.node("ansi", { text = out, preview = { lines = 7 } })
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-ansi.light.png" srcset="/figures/elements-text-ansi.light.png 2x" alt="终端颜色中的 Cargo 输出：绿色 Compiling 行、一个黄色警告、一个红色错误、蓝色箭头；第七行在一个 1 more line 按钮上方渐隐">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-ansi.dark.png" srcset="/figures/elements-text-ansi.dark.png 2x" alt="终端颜色中的 Cargo 输出：绿色 Compiling 行、一个黄色警告、一个红色错误、蓝色箭头；第七行在一个 1 more line 按钮上方渐隐">
<figcaption>颜色来自终端主题。没有 <code>follow</code> 时，预览保留前几行并在底部渐隐。</figcaption>
</figure>

## `rows`

迁移回退：程序已为终端渲染的行，以恰好 `cols` 列显示，不重新换行，每行都显示，
并在角落有一个 dim 的 `fallback` 标记用于调试。它存在是为了迁移到协议的程序；
插件应优先使用 `ansi`，它会重新流动。

**构建它：** `tern.ui.node("rows", { lines = { … }, cols = 80 })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `lines` | 字符串列表 | `{}` | 行，带转义序列；非字符串被跳过 |
| `cols` | integer | `80` | 精确的列宽 |

**子节点：** 无（忽略）。

**事件：** 自身无；`actions` 像在任何节点上一样工作。

**样式化：**

```html
<div class="sf sf-rows" data-id="…">
	<span class="sf-rows-mark" title="Fallback rows (3)" aria-label="Fallback rows (3)">fallback</span>
	<div class="sf-term-clip"><div class="tv-mini">…</div></div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-rows` |
| 标记 | `.sf-rows-mark`（内部，可能更改） |
| 裁剪、终端 | `.sf-term-clip`、`.tv-mini`（内部） |

```lua
return tern.ui.node("rows", { lines = { "\27[1mname\27[0m  size", "a.txt     12" }, cols = 40 })
```

## `math`

用与 `md` 数学相同的引擎排版一个 TeX 公式：默认内联，或作为显示区块。

**构建它：** `tern.ui.node("math", { text = "e^{i\\pi} + 1 = 0", display = true })`。

| 属性 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `text` | string | `""` | TeX，不带分隔符 |
| `display` | bool | `false` | 显示样式，作为在节点宽度中居中的区块。显示数学丢弃空行（它们会结束区块）；内联数学是一行（换行读作空格）并位于节点开头 |

不排版的公式显示其源为 `code.math-err`，以错误为标题。

**子节点：** 无（忽略）。

**事件：** 自身无；`actions` 像在任何节点上一样工作。

**样式化：**

```html
<div class="sf sf-math display" data-id="…">
	<div class="md">
		<div class="math-display" data-tex="…"><svg>…</svg></div>
	</div>
</div>
<!-- inline: <div class="md"><p><span class="math" data-tex="…"><svg>…</svg></span></p></div> -->
```

| 目标 | 选择器 |
| --- | --- |
| 节点 | `.sf-math`、`.sf-math.display` |
| 公式 | `.sf-math .math`、`.sf-math .math-display`（内部，可能更改） |
| 失败的公式 | `.sf-math code.math-err`（内部） |

svg 以 `currentColor` 绘制，内部元素将其设为 `--t1`（`.md`，对于显示数学还有
`.math-display`），因此 `.sf-math` 本身的 `color` 不会到达它。用
`.sf-math :is(.math, .math-display) { color: … }` 重新着色公式。

```lua
local ui = tern.ui

return ui.col({
	ui.text("The identity:"),
	ui.node("math", { text = "e^{i\\pi} + 1 = 0", display = true }),
	ui.node("math", { text = "\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-text-math.light.png" srcset="/figures/elements-text-math.light.png 2x" alt="文本 The identity:，然后 e 的 i pi 次方加 1 等于 0 作为显示数学居中，然后一个内联求和公式在左边缘">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-text-math.dark.png" srcset="/figures/elements-text-math.dark.png 2x" alt="文本 The identity:，然后 e 的 i pi 次方加 1 等于 0 作为显示数学居中，然后一个内联求和公式在左边缘">
<figcaption>一个显示公式（居中）和一个内联公式（文本样式：上下限在求和旁，一个小分数）。</figcaption>
</figure>