# 样式化视图

Tern 把每个视图节点都绘制为受 CSS 样式表样式化的普通元素。你的插件可以
添加自己的样式表，并为自己绘制的任何东西重新设定样式：区块的区域、一个
透镜视图、一个带 `role` 的单个节点。本页涵盖样式表从何而来、它们如何层叠、
视图产生的 DOM、你可以定位的每一个类和属性，以及常见重设样式的配方。

相关页面：

- [CSS 变量](variables.md)：用于着色的主题变量和界面变量，以及亮色和
  暗色如何工作。
- [支持的 CSS](css.md)：Tern 所理解的属性、取值、选择器和 at 规则。
- 各元素页面（`../elements/*.md`）：每种节点种类的确切 DOM，从
  [元素](../elements/index.md)开始。
- [Chrome 与样式](../guides/chrome.md#global-css)：从插件安装样式表，以及为
  状态分段设定样式。

## 样式表从何而来

### 插件样式表

插件的样式表是**全局的**：它们作用于整个窗口，而不仅是你的视图。Tern 会
原样安装它们，不做任何作用域限制。
你写的每一个选择器都必须自己限定作用域，通常用你区块的
`[data-surface]` 或你节点的 `[data-role]`。

| 来源 | 样式表名称 | 到达 |
| --- | --- | --- |
| 清单 `styles` | `plugin:local:<id>:styles` | 这台机器上的每个窗口。在加载时安装，早于窗口入口运行，并在窗口入口失败时保留。空的 styles 不安装任何样式表。 |
| 窗口端的 `tern.css(name, source)` | `plugin:local:<id>:<name>` | 这台机器上的每个窗口。`name` 是字母、数字、`_` 和 `-`，不能是 `styles`；其他任何名称都会抛错。用相同名称再次调用会就地替换该样式表；空的 source 会留下一个空样式表。 |
| 已附着的远程主机的 Ready 插件，清单 `styles` | `plugin:<slot>:<id>:styles` | 你附着到该主机的窗口。只有清单样式会传播；`tern.css` 在窗口端运行，而窗口端不为远程主机运行。 |
| Web 标签页 | `plugin:0:<id>:styles` | Web 标签页不运行任何 Lua，因此它安装为它服务的守护进程的 Ready 插件的清单 `styles`。`tern.css` 样式表永远不会到达它。 |

名称、限制和重新加载顺序见
[Chrome 与样式](../guides/chrome.md#global-css)。解析错误不会
抛错：Tern 会记录 `plugin style sheet has errors` 以及该样式表的名称，丢弃
坏的规则和声明，并应用其余部分。

插件样式表中的 `@keyframes` 名称也是全局的：定义了一个已定义名称的样式表
会为所有人替换那些关键帧。请用你的插件 id 作为前缀（`todo-pulse`）。

### 程序样式表（TSP `s`）

不是插件的程序（omp，或在 pty 上使用 Tern 界面协议的任何工具）用 `s` 动词
发送样式表
（[样式表](../protocol/theme.md#stylesheets)）：

```text
ESC _ tsp;s;{"sf":"s1","name":"main","css":"…"} ESC \
```

这些样式表**被限制在界面内**。每个视图都有一个作用域令牌
`sf<N>`，设置在其三个区域上作为 `data-scope`。Tern 把该样式表安装为
`tsp:<token>:<name>`，并为每个选择器加上一个前导的
`[data-scope="sf<N>"]` 祖先，这不增加特异性。因此 `.ask label` 只在该界面
的 `main`、`dock` 和 `layer` 内部匹配。规则匹配区域的严格后代，而绝不是
区域元素本身：程序样式表无法重新设定 `.sf-main` 的样式。

限制还会丢弃每一条可能触及界面之外的声明：任何包含 `url()` 的值（背景、
遮罩、`filter: url(#…)`、自定义属性）、`position: fixed`，以及
`position: var(…)`。该样式表自己的 `@keyframes` 对它来说是私有的：它的
`animation-name` 能找到它们，其他样式表则找不到，而它未定义的名称会在全局
解析。

解析错误和被丢弃的声明会每个样式表版本一次地回传给程序，并在一个事件中用
`; ` 连接：

```text
{"ev":"error","sf":"s1","sheet":"main","msg":"3:1: position: fixed dropped: position outside the surface; 3:1: url() dropped: background-image outside the surface"}
```

| | 插件样式表 | 程序样式表（`s`） |
| --- | --- | --- |
| 作用域 | 整个窗口 | 一个界面的区域内部 |
| 谁限定选择器的作用域 | 你，用 `[data-surface]` / `[data-role]` | Tern，用 `[data-scope]` |
| `url()`、`position: fixed` | 允许 | 丢弃 |
| `@keyframes` | 全局 | 对该样式表私有 |
| 错误 | 由 Tern 记录 | 向程序发送 `error` 事件 |
| 生命周期 | 直到插件重新加载或被移除 | 随界面存在，会被重放进回滚缓冲区和快照 |

插件永远不会发送 `s`：它的视图作为 Tern 为它制作的界面到达窗口，而它的
样式则通过清单 `styles` 和 `tern.css` 完成。

## 层叠

Tern 按如下顺序排列作者规则：

1. `!important` 优先于普通声明。
2. 特异性（id，然后是类、属性和伪类，然后是标签）。
3. 样式表顺序：在相同特异性下，靠后的样式表胜过靠前的。
4. 在样式表中的位置：靠后的规则获胜。

元素的内联样式位于每个样式表的普通规则之后，只有样式表的 `!important`
声明能胜过它。视图会为常见的布局 props（`grow`、`shrink`、`basis`、`min`、
`max`）以及区域的缩放和网格变量写入内联样式，因此从样式表重新设定这些
需要 `!important`。

Tern 窗口中的样式表顺序：

1. 套件的样式表（`theme.css`、`highlight.css`、`motion.css` 以及其余的），
   然后是终端视图的 `termview.css`。
2. 界面样式表，按此顺序：`surface.css`、
   `surface-content.css`、`surface-data.css`、`surface-list.css`、
   `surface-input.css`、`surface-lens.css`、`surface-el.css`，然后是 omp 的
   `omp.css`、`omp-pickers.css`、`omp-prefs.css`、`omp-transcript.css`、
   `omp-tools.css`、`omp-composer.css`、`omp-panels.css`、`omp-apps.css`、
   `omp-chat-reader.css`、`omp-chat-spine.css`、`omp-chat-console.css`。
3. Tern 自己的窗口样式表（标签页、窗格、设置），然后是文件编辑器的。
4. 插件样式表和程序样式表，各自在其名称第一次被安装时放到最后。

按名称替换样式表会保持它在层叠中的位置。插件重新加载会移除每个
`plugin:local:*` 样式表并再次安装它们（先是清单样式，然后是 `tern.css`
样式表），因此插件之间的顺序可能会变动。不要依赖它：用特异性取胜。

因为你的样式表在 Tern 的之后，相同特异性的规则会获胜。Tern 的大多数规则
是一到两个类（`.sf-badge`、`.sf-card.inset >
.sf-card-body`），因此一个以你区块的区域开头的选择器，
`.sf-main[data-surface='plugin.<p>.<b>']`，就已经胜过它们了。

## DOM 模型

一个视图是三层元素。

```html
<!-- a region: one per main, dock and layer -->
<div class="sf-region sf-main sf-chat-reader sf-h-annotated"
	data-scope="sf3" data-surface="plugin.todo.list" data-role="todo.main">
	<!-- a node element: one per node -->
	<div class="sf sf-card" data-id="n4" data-role="todo.group" data-tone="accent">
		<!-- inner parts: the kind's own structure -->
		<div class="sf-card-head">…</div>
		<div class="sf-card-body">
			<div class="sf sf-row" data-id="n5">…</div>
		</div>
	</div>
</div>
```

**区域。** 每个界面都有 `.sf-region.sf-main`、`.sf-region.sf-dock`
和 `.sf-region.sf-layer`。在插件区块中，`main` 填满窗格并自行滚动，`dock`
位于它之下，而 `layer` 是一个绝对定位、指针穿透的层，用于浮层（`overlay`、
`toast`、选择器）。区域的根节点会被绘制为它的子节点：它的 `role` 会作为
`data-role` 落到区域元素上，而它自己的元素不会被绘制。

**节点元素。** 每个节点都是 `<tag class="sf sf-<kind>" data-id="<id>">`，
外加下面的通用属性。标签取决于种类（`div`、`span`、
`button`，或 `el` 的 HTML 标签）。

**内部部件。** 每种种类在其元素内部构建自己的结构
（`.sf-card-head`、`.sf-tbl-c`、`.sf-ck-item`）。这些类列在每个元素页面上，
并且是 Tern 的实现：它们可能在版本之间改变。

一个透镜视图是绘制在终端命令区块内的一个节点，
`.sf-block[data-role='lens.plugin.<plugin>.<lens>']`。该区块的界面是输出，
而不是屏幕，因此它的区域不带有聊天皮肤。

## 稳定的钩子

定位这些。它们是协议的一部分
（[样式表](../protocol/theme.md#stylesheets)），并在各版本之间保持不变。

| 钩子 | 位于 | 设置自 |
| --- | --- | --- |
| `.sf-main`、`.sf-dock`、`.sf-layer`（配合 `.sf-region`） | 区域元素 | 始终 |
| `[data-surface='<role>']` | 区域元素 | 界面的角色：对于插件区块是 `plugin.<plugin>.<block>` |
| `.sf-<kind>`（配合 `.sf`） | 每个节点元素 | 节点的种类：`.sf-card`、`.sf-table`、`.sf-badge` |
| `[data-id='<id>']` | 每个节点元素 | 节点的 id（除非你设置，否则为生成的） |
| `[data-role='<role>']` | 节点元素，或区域根节点对应的区域 | 节点的 `role` prop |
| `[data-tone='<tone>']` | 节点元素 | 节点的 `tone` prop |
| `[data-mark='<mark>']` | 节点元素 | 节点的 `mark` prop |
| `[data-href='<target>']` | 节点元素 | 节点的 `href` prop；`[data-href^='http']` 区分 URL 和路径 |
| `[title]` | 节点元素 | 节点的 `title` prop（也是工具提示）。少数种类改为把 `title` 当作内容读取（`tool` 的动词、`picker` 的标题）；参见它们的页面 |
| `[aria-label]` | 节点元素 | 节点的 `aria` prop |
| `el` 标签和类 | `el` 节点 | `el` 节点的 `tag` 和 `class` props（[el](../elements/el.md)） |
| `.sf-t-<token>` | span | span 的 `s` 令牌（[见下文](#span-token-classes)） |
| `.sf-block[data-role]`、`[data-state]`、`[data-view]`、`.failed` | 透镜区块 | 透镜 id、命令的状态、所显示的视图和退出（[透镜区块](#lens-blocks)） |

`data-role` 和 `data-surface` 不同：区块的种类以 `data-surface` 的形式放在
区域上；`data-role` 属于节点并携带它们的 `role` props。

## 状态类和属性

视图会在事物变化时切换这些。
样式表可以读取它们；不要设置它们。

### 在区域上

| 类 | 含义 |
| --- | --- |
| `.sf-region` | 三个区域中的任意一个。设置终端字体、字号和行高，以及一个中性的 `--tc`。 |
| `.sf-sans` | 界面以 `font: "sans"` 打开：UI 字体（`13px/18px` Geist），机器字符串用等宽字体（[界面](../protocol/surfaces.md#open-and-close)）。 |
| `.sf-main` / `.sf-dock` / `.sf-layer` | 是哪个区域。 |
| `.sf-chat-reader` / `.sf-chat-spine` / `.sf-chat-console` | Tern 的聊天样式设置。行内和屏幕界面（omp 会话、插件区块）会带有；流式输出和透镜区块不带。参见[聊天皮肤](#chat-skins)。 |
| `.sf-still` | 减少动态效果已开启：循环停止，闪烁变朴素，不确定进度条静止。 |
| `.sf-paused` | 窗格被隐藏：循环暂停并在原处恢复。 |
| `.sf-unfocused` | 窗格不是正在输入的那个：光标保持静止。 |
| `.sf-folded` | 窗格不是正在输入的那个，且 Tern 的"保持编辑器打开"设置（`settings.json` 中的 `keep_composer_open`）处于关闭状态（默认）：omp 的编辑器折叠为一行。 |
| `.sf-h-annotated` | Markdown 标题保持正文大小，带一个暗淡的 `#` 标记（Tern 的 Markdown 标题设置关闭，即默认）。 |
| `.sf-thoughts-open` | Tern 的"展开思考"设置已开启：omp 的思考永不折叠；一个已完成的思考会丢掉它的头部并与答案紧贴。 |
| `.sf-covered` | 当选择器、模态或全屏浮层位于 `layer` 中时，作用于 `main` 和 `dock`：它们的动画在变暗之下暂停。 |
| `data-scope="sf<N>"` | 视图用于程序样式表的作用域令牌。 |
| `data-surface` | 界面的角色。 |
| `data-role` | 区域根节点的 `role`。 |

视图还会在每个区域上设置内联变量：`--sf-fs`、`--sf-lh`、
`--sf-cw`（终端字号、行高和单元格宽度）、`--sf-tab`
（每个制表位的列数）、`--sf-zoom`，以及把 13px 设计缩放到 UI 字号的 CSS
`zoom`。参见 [CSS 变量](variables.md)。

### 在节点元素上

| 类或属性 | 含义 |
| --- | --- |
| `.sf` | 每个节点元素。 |
| `.sf-hidden` | 节点的 `hidden` prop 为 true。`display: none !important`。 |
| `.sf-void` | 一个 `col` 或 `row` 没有可见内容可显示（每个子节点都被隐藏或为空，且它不增长）。不占空间，也没有间隙。 |
| `.sf-clip` | 节点有一个 `max.h` 边界：`overflow: hidden`，因此超出它的内容会被裁掉。 |
| `.sf-act` | 节点有 `click` 或 `dblclick` 操作：手形光标，即使位于文本之上。视图中其他所有可点击的东西也会显示它（按钮、可选表格行、标签页、列表项、可折叠头部、链接、`el` 标签和控件）；禁用和忙碌的控件显示箭头。不要自己设置 `cursor`。 |
| `.sf-back` | 一个被回滚进虚拟化 `main` 的区块：它的到达动画一开始就处于完成状态。 |
| `.sf-hit` | 持有"查找"当前匹配项的节点，当该匹配项无法在文本中被框出时。 |
| 种类状态类 | 按种类：`.collapsed`、`.collapsible`、`.on`、`.st-<status>`、`.fresh`、`.done`，…… 列在每个元素页面上。 |

### 装饰

Tern 会添加几个不是节点的元素。它们都带有 `.sf-deco`，因此
`:not(.sf-deco)` 会跳过它们。

| 元素 | 是什么 |
| --- | --- |
| `div.sf-deco.sf-find > div.sf-find-mark` | "查找"在当前匹配项上的高亮框。 |
| `div.sf-deco.sf-work-head` | 在 `main` 中一段折叠工作的头部（Tern 的折叠工作设置）。 |
| `span.sf-deco.sf-thought-sum` | omp 转录中一串思考的第一个头部上的摘要。 |
| `.sf-deco.sf-caption`（`.sf-drafted`、`.sf-caption-name`、`.sf-caption-draft`） | 未聚焦的 omp 窗格中折叠编辑器的标题。 |
| `div.sf-deco.sf-brand` | omp 的应用标记。 |

## 色调

节点的 `tone` 设置 `data-tone`，并通过它设置 `--tc`：每种种类的 chrome 所
读取的色调颜色（`surface.css`）。用 `var(--tc)` 重新设定样式，你的规则就会
跟随节点所拥有的任何色调。

| 色调 | `--tc` |
| --- | --- |
| `neutral` | `var(--sf-neutral)` |
| `accent` | `var(--sf-accent, var(--accent))` |
| `info` | `var(--sf-info)` |
| `success` | `var(--sf-ok)`（Tern 的 `--ok`） |
| `warning` | `var(--sf-warn)`（Tern 的 `--warn`） |
| `error` | `var(--sf-bad)`（Tern 的 `--bad`） |
| `pending` | `var(--live)` |
| `muted` | `var(--sf-muted)` |
| `user` | `var(--sf-user)`（Tern 的 `--ink-pen`） |

其他任何 `tone` 值都会被丢弃（没有 `data-tone`）。没有色调时，节点从父节点
继承 `--tc`，而区域把它设为 `--sf-neutral`；一个没有色调的 `card` 会把它
重置为 `--sf-neutral` 而不是继承。种类用它着色为
`rgb(from var(--tc) r g b/10%)`；`card` 在设置时还会采用
填充 `--sf-tint-<tone>`。`--sf-ok`、`--sf-info` 以及其余变量的值在
[CSS 变量](variables.md)中。

## Span 令牌类

span 的 `s` 是一个以空格分隔的令牌列表。每个已知的语义令牌都会在 span 上
变成一个类 `.sf-t-<token>`。
未知的令牌会被丢弃。

| 令牌 | 类 | 效果 |
| --- | --- | --- |
| `muted` | `.sf-t-muted` | `color: var(--sf-c-muted)` |
| `dim` | `.sf-t-dim` | `color: var(--sf-c-dim)` |
| `strong` | `.sf-t-strong` | 粗体 |
| `em` | `.sf-t-em` | 斜体 |
| `accent` | `.sf-t-accent` | `color: var(--sf-c-accent)` |
| `success` | `.sf-t-success` | `color: var(--sf-c-success)` |
| `warning` | `.sf-t-warning` | `color: var(--sf-c-warning)` |
| `error` | `.sf-t-error` | `color: var(--sf-c-error)` |
| `info` | `.sf-t-info` | `color: var(--sf-c-info)` |
| `code` | `.sf-t-code` | `color: var(--sf-c-code)`（文本颜色），位于带细外环的标签背景上 |
| `mono` | `.sf-t-mono` | 表格数字（视图已经使用终端的等宽字体） |
| `path` | `.sf-t-path` | `color: var(--sf-c-path)`；其中的 `.dir` 部分为弱化色 |
| `key` | `.sf-t-key` | `color: var(--sf-c-key)`，键帽外观 |
| `link` | `.sf-t-link` | `color: var(--sf-c-link)` |
| `num` | `.sf-t-num` | `color: var(--sf-c-num)`，表格数字 |
| `ins` | `.sf-t-ins` | `color: var(--sf-c-ins)` |
| `del` | `.sf-t-del` | `color: var(--sf-c-del)`，带删除线 |
| `mark` | `.sf-t-mark` | 高亮，如同搜索匹配项 |
| `typo` | `.sf-t-typo` | 标记为拼写错误 |
| `icon` | `.sf-t-icon` | 一个图标字形，`aria-hidden`。当下一个文本不是以空格开头时会添加 `.gap`，并在其后设置一个外边距 |
| `hide` | `.sf-t-hide` | 隐藏 |

omp 的主题令牌（`toolTitle`、`statusLineModel`、`syntaxString`，……）在 `s`
中也有效：各自映射到最近的语义令牌类。完整映射在
[文本](../elements/text.md)中，那里也涵盖 span。

## 聊天皮肤

Tern 的聊天样式设置（Reader，默认；Spine；Console）会把
`.sf-chat-reader`、`.sf-chat-spine` 或 `.sf-chat-console` 放到窗格中每个行内
和屏幕界面的区域上，包括插件区块。流式输出和透镜区块不带。`omp-chat-*.css`
样式表绘制每种皮肤。它们的多数规则定位 omp 角色（`[data-role^='omp.']`）；
少数会塑造 `main` 本身：

| 皮肤 | 它对行内界面的 `main`（omp 的转录）做什么 |
| --- | --- |
| Reader | 把 `main` 的子节点居中于 720px 的宽度上，间隔 20px，内边距为 `24px 16px 0`。 |
| Spine | 一列，最宽 920px，居中，带一条由 `main::before` 绘制的轨道。 |
| Console | 一列，最宽 1040px，居中，带 3 个单元格宽的左侧沟槽，子节点间隔 0.75 行。 |

插件区块是一个**屏幕**界面：它的区域挂载在窗格的覆盖层
（`.tv-cover`）中，而每种皮肤在那里都会关闭其宽度，因此 `main`
横跨窗格、直到边缘，没有轨道或沟槽。仍然会到达它的内容：

| 皮肤 | 到达插件区块 `main` 的内容 |
| --- | --- |
| Reader、Spine | `padding: 6px 0` 和 `gap: var(--sf-block-gap)`，与没有皮肤时相同 |
| Console | `main` 子节点之间 0.75 行的 `gap`，表格数字 |

那些覆盖规则深入四个类和属性
（`.tv-cover .sf-chat-reader.sf-main:not([data-surface='omp.rewind'])`），
因此 `.sf-main[data-surface='…']` 在 `padding` 和 `gap` 上会输给它们。用
`!important` 设置你自己 `main` 的间距：

```css
.sf-main[data-surface='plugin.todo.list'] {
	gap: 10px !important;
	padding: 8px 12px !important;
}
```

## 亮色与暗色

Tern 会在文档根上为所显示的主题设置 `data-theme='light'` 或
`data-theme='dark'`。有两种方式跟随它：

- 在任意颜色值中使用 `light-dark(<light>, <dark>)`，正如 Tern 自己的样式表
  所做的那样（`--sf-info: light-dark(#0e89a8, #35c7e6)`）。
- 对于任何不是颜色的东西，使用 `[data-theme='dark'] <selector>`。

`@media (prefers-color-scheme: …)` 也与所显示的主题匹配。更好的做法是，用
Tern 的变量（`--t1`…`--t4`、`--accent`、`--ok`、`--sf-c-*`、
`--tc`）来着色，它们已经会切换。参见 [CSS 变量](variables.md)。

## 减少动态效果与隐藏的窗格

Tern 运行所有动态效果，并以两种方式尊重"减少动态效果"：

- 当该设置开启时，在区域上设置 `.sf-still`。Tern 的样式表会在它之下停止
  加载指示器、闪烁、脉动和投入弧线。
- `@media (prefers-reduced-motion: reduce)`，Tern 支持它。

`.sf-paused`（一个隐藏的窗格）和 `.sf-covered`（窗格之上的一个面板）会暂停
动画而不重置它们。如果你添加自己的动画，请在 `.sf-still` 之下停止它，并在
`.sf-paused` 之下暂停它。

用普通的缓动编写无限动画；Tern 会为其设定节奏。动态效果
（变换、位置、尺寸、背景位置）以显示器的刷新率运行。仅就地重绘的无限动画
（不透明度、颜色、阴影、滤镜）在外部电源下也是如此，而当机器靠电池运行或
处于低电量模式时，Tern 会按它 50 ms 的节拍采样它及其自己的指示器，并在
其间休眠。把 `steps()` 留给本来就该跳变的东西，比如闪烁：

```css
.sf-main[data-surface='plugin.build.status'] [data-role='build.live'] {
	animation: build-pulse 1.2s ease-in-out infinite;
}
.sf-still [data-role='build.live'] {
	animation: none;
}
.sf-paused [data-role='build.live'] {
	animation-play-state: paused;
}
@keyframes build-pulse {
	from { opacity: 1; }
	50% { opacity: 0.5; }
	to { opacity: 1; }
}
```

## 透镜区块

一个透镜视图位于命令区块中：

```html
<div class="sf sf-block failed" data-id="…"
	data-role="lens.plugin.disk.du" data-state="done" data-view="native">
	<div class="sf-block-bar">
		<span class="sf-block-lens"><span class="sf-block-ic"></span><span class="lbl">du</span></span>
		<div class="sf-block-seg"><button class="sf-block-opt on">Native</button><button class="sf-block-opt">Raw</button></div>
		<button class="sf-block-copy">Copy</button>
	</div>
	<div class="sf-block-body"><!-- your lens view's node --></div>
	<div class="sf-block-foot"><span class="sf-badge" data-tone="error">exit 1</span><span class="sf-block-took">2.3s</span></div>
</div>
```

工具栏在悬停或键盘聚焦时显示。底部只在退出码非零或运行超过一秒时显示。

| 目标 | 选择器 |
| --- | --- |
| 你透镜的区块 | `.sf-block[data-role='lens.plugin.<plugin>.<lens>']` |
| 命令运行期间 | `[data-state='running']` |
| 命令完成后 | `[data-state='done']` |
| 非零退出之后 | `.failed` |
| 显示你的视图，或原始输出 | `[data-view='native']`、`[data-view='raw']` |
| 左边缘 | `::before` |
| 工具栏、主体、底部 | `.sf-block-bar`、`.sf-block-body`、`.sf-block-foot`（内部，可能改变） |

## 最佳实践

- **先找 prop，再找样式表。** 按钮、可选表格、面板
  头部、分段标签页、统计槽和无衬线字体都是已经看起来像 Tern 的种类和
  props；[设计视图](../guides/design.md)为每项工作映射到一种。为 prop 未
  覆盖的内容编写 CSS，并且绝不要设置
  `cursor`。
- **为节点在你的插件 id 下赋予 role**（`role = "todo.row"`），并
  按 `[data-role]` 设定样式。Role 名称属于你，不会与 Tern 的或
  另一个插件的冲突。
- **限定每条规则的作用域。** 你的样式表是全局的。让选择器以
  `.sf-main[data-surface='plugin.<p>.<b>']`、透镜区块的 `data-role`，或
  你的某个 role 开头。一个裸的 `.sf-card { … }` 会重设每个窗格中每张卡片的
  样式，包括 omp 的。
- **用变量着色**：`--tc`、`--t1`…`--t4`、`--accent`、
  `--accent-fill`（用于强调色上的白色文本）、`--ok`、`--warn`、`--bad`、
  `--sf-c-<token>`。它们会跟随亮色、暗色和用户的主题。
- **当 `tone` 和 span 令牌能表达你的意思时，优先使用它们而不是 CSS。**
  它们携带主题可以重新着色的含义。
- **避免内部类。** `.sf-card-head`、`.sf-tbl-c`、`.sf-ck-item` 以及
  类似的是 Tern 的结构，可能会改变。当你必须使用一个时，把它锚定
  到一个稳定的钩子上，并预期要重新审视它。
- **不要跟布局 props 对抗。** `grow`、`basis`、`min` 和 `max` 是
  内联样式。把它们作为 props 设置，而不是在 CSS 中。
- **尺寸使用 px。** 视图会按 UI 字号 / 13 缩放每个区域，
  因此普通的 px 会跟随界面；`var(--sf-fs)` 会跟随终端字体。

## 配方

### 重设一个区块的卡片样式

```lua
local ui = tern.ui

local card = ui.node("card", { head = "Today", role = "todo.day" }, {
	ui.node("text", { spans = { "3 open" } }),
})
```

```css
.sf-main[data-surface='plugin.todo.list'] .sf-card[data-role='todo.day'] {
	border-radius: 10px;
	background: rgb(from var(--tc) r g b/6%);
	box-shadow: inset 0 0 0 1px var(--l2);
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-index-card.light.png" srcset="/figures/styles-index-card.light.png 2x" alt="两张并排的卡片：左边是 Tern 的默认卡片，右边是 todo.day 卡片，圆角更圆、填充更淡，带一圈细外环">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-index-card.dark.png" srcset="/figures/styles-index-card.dark.png 2x" alt="两张并排的卡片：左边是 Tern 的默认卡片，右边是 todo.day 卡片，圆角更圆、填充更淡，带一圈细外环">
<figcaption>左边是没有该 role 的卡片；右边是 <code>todo.day</code> 卡片。</figcaption>
</figure>

### 紧凑表格

```css
.sf-block[data-role='lens.plugin.disk.du'] .sf-table {
	font-variant-numeric: tabular-nums;
}
/* .sf-tbl-h and .sf-tbl-c are inner parts: anchored to the lens, may change */
.sf-block[data-role='lens.plugin.disk.du'] .sf-tbl-h {
	height: 20px;
	line-height: 20px;
}
.sf-block[data-role='lens.plugin.disk.du'] .sf-tbl-c {
	padding-top: 0;
	padding-bottom: 0;
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-index-table.light.png" srcset="/figures/styles-index-table.light.png 2x" alt="两个带相同表格的透镜区块：左边是默认的行，右边 disk.du 区块中的表头和行更紧凑">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-index-table.dark.png" srcset="/figures/styles-index-table.dark.png 2x" alt="两个带相同表格的透镜区块：左边是默认的行，右边 disk.du 区块中的表头和行更紧凑">
<figcaption>左边是另一个透镜的表格；右边是 <code>disk.du</code> 透镜的。</figcaption>
</figure>

### 在你自己的视图中改变某个色调的颜色

`--tc` 由同一元素上的 `[data-tone]` 设置，因此在那里、在你自己的节点上
覆盖它：

```css
.sf-main[data-surface='plugin.ci.runs'] [data-role^='ci.'][data-tone='pending'] {
	--tc: light-dark(#0f8a8a, #3fd0c9);
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-index-tone.light.png" srcset="/figures/styles-index-tone.light.png 2x" alt="左边是 Tern 紫色的 pending 徽章和进度条，右边是同样一对，呈青色">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-index-tone.dark.png" srcset="/figures/styles-index-tone.dark.png 2x" alt="左边是 Tern 紫色的 pending 徽章和进度条，右边是同样一对，呈青色">
<figcaption>左边是没有 <code>ci.</code> role 的 <code>pending</code> 节点；右边是有一个的。</figcaption>
</figure>

### 自定义徽章外观

```lua
local ui = tern.ui

local badge = ui.node("badge", { text = "beta", tone = "accent", role = "todo.flag" })
```

```css
.sf-badge[data-role='todo.flag'] {
	height: 16px;
	padding: 0 5px;
	border-radius: 4px;
	font-family: var(--mono);
	text-transform: uppercase;
	color: white;
	background: var(--accent-fill);
	box-shadow: none;
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-index-badge.light.png" srcset="/figures/styles-index-badge.light.png 2x" alt="一个写着 beta 的强调色徽章，以及 todo.flag 徽章：一个方形、填满蓝色的标签，用白字写着 BETA">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-index-badge.dark.png" srcset="/figures/styles-index-badge.dark.png 2x" alt="一个写着 beta 的强调色徽章，以及 todo.flag 徽章：一个方形、填满蓝色的标签，用白字写着 BETA">
<figcaption>左边是 <code>ui.badge("beta", "accent")</code>；右边是 <code>todo.flag</code> 徽章。</figcaption>
</figure>

### 淡化已完成的清单项

`checklist` 的一项一行带有 `.st-<status>`（`pending`、`active`、`done`、
`dropped`、`blocked`）；参见 [Agent、聊天与任务种类](../elements/work.md#checklist)。

```css
.sf-checklist[data-role='todo.steps'] .sf-ck-item.st-done {
	opacity: 0.5;
}
```

对于你自己的行（`list`/`item`），请自己标记它们：设置 `mark = "done"`
并定位 `[data-mark='done']`，它是稳定的。

```css
.sf-main[data-surface='plugin.todo.list'] .sf-item[data-mark='done'] .sf-t-del {
	opacity: 0.6;
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-index-done.light.png" srcset="/figures/styles-index-done.light.png 2x" alt="两个清单和两条带删除线的列表项：右边，todo.steps 清单的已完成项和被标记的项都被淡化了">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-index-done.dark.png" srcset="/figures/styles-index-done.dark.png 2x" alt="两个清单和两条带删除线的列表项：右边，todo.steps 清单的已完成项和被标记的项都被淡化了">
<figcaption>左边是 Tern 的默认；右边是 <code>todo.steps</code> 清单和一个带 <code>mark = "done"</code> 的项。</figcaption>
</figure>

### 按状态为透镜区块设定样式

```css
.sf-block[data-role='lens.plugin.build.make'][data-state='running']::before {
	background: var(--accent);
}
.sf-block[data-role='lens.plugin.build.make'].failed .sf-block-body {
	background: rgb(from var(--bad) r g b/6%);
	border-radius: 6px;
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-index-lens.light.png" srcset="/figures/styles-index-lens.light.png 2x" alt="两个 make 区块：一个正在运行，左边缘是强调色；一个已失败，其输出位于一层淡淡的红色填充上，上方是一个 exit 2 徽章">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-index-lens.dark.png" srcset="/figures/styles-index-lens.dark.png 2x" alt="两个 make 区块：一个正在运行，左边缘是强调色；一个已失败，其输出位于一层淡淡的红色填充上，上方是一个 exit 2 徽章">
<figcaption>一个运行中的区块，然后是一个在 4.2 s 后以 2 退出的区块。</figcaption>
</figure>

### 在运行时切换样式表

一个 `item` 行至少有一行加上 6px 高（`min-height`），没有
垂直内边距；紧凑样式表会去掉额外的 6px。

```lua
local compact = false

tern.command({
	id = "compact",
	title = "Toggle compact rows",
	run = function(_cx)
		compact = not compact
		tern.css("density", if compact
			then ".sf-main[data-surface='plugin.todo.list'] .sf-item { min-height: var(--sf-lh); }"
			else "")
	end,
})
```

## 调试样式

带控制端点运行一个窗口并向它询问
（[调试](../guides/debugging.md#driving-a-window-from-a-script)）：

```sh
tern --control /tmp/tern-ctl.sock ~/src/my-plugin &
tern ctl --control /tmp/tern-ctl.sock css
tern ctl --control /tmp/tern-ctl.sock tree "[data-surface='plugin.todo.list'] [data-role='todo.day']"
```

- `css` 按层叠顺序列出已安装的样式表。查找
  `plugin:local:<id>:styles` 和你的 `tern.css` 名称，并检查你的在界面
  样式表之后。
- `tree SEL` 显示选择器所匹配的可见元素，以及它们的
  类和属性。没有匹配意味着选择器错了（通常是
  在应当用 `data-surface` 的地方用了 `data-role`）。
- 解析错误在日志中以 `plugin style sheet has errors` 出现，带有
  该样式表的名称（[日志文件](../guides/debugging.md#log-files)）。

当一条规则匹配但输了时，将特异性与 Tern 对同一元素的规则
（元素页面的选择器）比较，
并向你的规则添加一个稳定的钩子。