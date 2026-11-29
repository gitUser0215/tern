# 进度与动效

这些类型用来展示进行中的工作和数量。Tern 自己运行每一个动画，所以你的插件从不发送帧：
它只发送一次 `spinner`、`shimmer` 或 `elapsed`，之后 Tern 会一直让它动下去，直到该节点发生变化或消失。
需要表达"忙碌"时用 `spinner` 或 `shimmer`，需要表示数据正在路上的视图形状时用 `skeleton`，
需要运行中的计时器时用 `elapsed`，需要吞吐量数字时用 `rate`，需要已知（或未知）的完成比例时用 `progress`，
需要表示用量或整体划分这类水平值时用 `meter`，需要表示序列或拆分时用 `chart`，
需要表示 omp 的思考强度字形时用 `effort`。

| 类型 | 构建器 | 绘制内容 |
| --- | --- | --- |
| [`spinner`](#spinner) | `tern.ui.node("spinner", …)` | 带可选标签的活动指示器 |
| [`shimmer`](#shimmer) | `tern.ui.node("shimmer", …)` | 带有扫过光带的文本 |
| [`skeleton`](#skeleton) | `tern.ui.node("skeleton", …)` | 内容仍在加载时的占位形状（文本行、头像、行、图块或一个区块） |
| [`elapsed`](#elapsed) | `tern.ui.node("elapsed", …)` | 实时计时器或倒计时（`12.3s`、`4:05`） |
| [`rate`](#rate) | `tern.ui.node("rate", …)` | 缓动到每个新值的数字（`42.3 tok/s`） |
| [`progress`](#progress) | `tern.ui.progress(value, label)` | 进度条，确定或不确定 |
| [`meter`](#meter) | `tern.ui.meter(value, label)` | 以条、环或区块网格表示的一个值或堆叠的几部分 |
| [`chart`](#chart) | `tern.ui.bars(…)`、`tern.ui.spark(…)` | 热力图、柱状图、迷你条形图、随时间变化的折线或面积图（单个或多个序列）或份额环形图 |
| [`effort`](#effort) | `tern.ui.node("effort", …)` | 按思考强度级别填充的圆环 |

所有这些类型都没有子节点：Tern 会忽略你传入的任何子节点。它们都接受通用的 props（`id`、`role`、`tone`、
`title`、`aria`、`actions`、……），详见 [元素](index.md)。

## Tern 如何驱动动效

时钟有两种。

- **CSS keyframes（关键帧）。** Spinner、shimmer、skeleton、不确定进度条、effort 火焰、图表入场
  和 meter 填充都是文档时钟上的 CSS 动画和过渡。每种类型的 keyframe 名称列在它的 **样式** 小节中。
  你可以重新设计它们，或用自己的 `@keyframes` 替换它们（参见
  [支持的 CSS](../styles/css.md)）。
- **视图的 tick。** `elapsed` 和 `rate` 改变的是*文本*，所以视图会为每个这样的节点保留一个时钟。它只在
  文本变化时重绘计时器：在 `short` 格式下低于一分钟时每 100 ms，否则每秒。在 rate 缓动期间，它大约每 16 ms
  重绘一次。一个已停止的计时器、一个已完成的倒计时或一个已稳定的 rate 完全不请求任何帧。

时间的传递方式是**age**，而不是挂钟时间戳。`elapsed.age` 是你在构建节点时已经流逝的毫秒数。Tern 把
起点设为"age 到达的时刻 − age"，所以重绘、迟到的挂载或重新附加后的重放仍然显示正确的时间。

### 隐藏、被覆盖与减弱动效

Tern 在每个区域（`.sf-main`、`.sf-dock`、`.sf-layer`）上放置状态类：

| 类 | 何时出现 | 对动效类型的效果 |
| --- | --- | --- |
| `.sf-paused` | 界面不可见 | Spinner、shimmer 和 effort 的 keyframes 停在原处；skeleton 显示其普通区块；Spindle 标记停在静止帧 |
| `.sf-still` | Tern 的 Reduce Motion（减弱动效）设置开启（它默认跟随系统；你可以强制开启或关闭） | 与 `.sf-paused` 相同，而且更多：见下表 |
| `@media (prefers-reduced-motion: reduce)` | 系统设置为开启 | 与 `.sf-still` 相同（Tern 的基础样式表还会把所有动画和过渡时长归零） |

有些东西不是 CSS，所以 Tern 在渲染时也读取 Reduce Motion。此时 `meter` 或 `effort` 会立刻绘制其
值，没有首次显示的扫过效果。

每种类型在减弱动效下的表现：

| 类型 | 减弱动效 |
| --- | --- |
| `spinner` | 指示器的第一帧保持静止；标签保留 |
| `shimmer` | 以自身颜色的普通文本，没有扫过效果 |
| `skeleton` | `shimmer` 和 `pulse` 显示普通的柔和区块，没有光带也没有呼吸；`wire` 本来就静止 |
| `elapsed` | 继续走时（它是文本，不是动效） |
| `rate` | 继续更新，且仍然缓动：缓动运行在视图的 tick 上，而不是 CSS 中 |
| `progress` | 确定：系统设置下填充立即移动（它把过渡归零）；仅 `.sf-still` 下它仍在 0.3 s 内缓动。不确定：一个 35% 不透明度的全宽填充 |
| `meter` | 没有首次显示的伸展；之后的条和环值直接跳变而非缓动（`transition: none`）。除非系统设置开启，区块单元仍在 0.3 s 内淡变 |
| `chart` | 热力图列、柱、线、面积、点、图例和环形段立即出现（没有 `omp-cell`/`omp-bar`/`sf-chart-*` 入场）；悬停点和线无缓动显示 |
| `effort` | 没有扫过或交叉淡变；在 `max` 时火焰显示但不闪烁 |

在 sheet（例如模态选择器）之下，Tern 会添加 `.sf-covered`。其下的每个动画都会保持其帧，直到
sheet 消失。

## `spinner`

一个内联活动指示器，后面可选地跟一个标签。它按内容定尺寸，且从不收缩（`flex: none`）。指示器由 `tone`
着色，没有 tone 时用强调色。标签使用文本颜色。

没有标签的 spinner 在指示器后面没有间隙，因为它的标签元素在有 span 之前一直隐藏（`.sf-hidden`）。如果你
不设置 `aria`，spinner 会得到 `role="img"`，且 `aria-label` 设为标签的纯文本，或没有标签时设为
`"Working"`。

**构建它：** `tern.ui.node("spinner", { style = "dots", label = "Fetching" })`。没有专用的构建器。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `style` | `"braille"` \| `"dots"` \| `"starburst"` \| `"orbit"` | `"braille"` | 指示器。未知值绘制 `braille` |
| `label` | Spans（字符串或 span 列表） | 无 | 指示器之后的文本。span token 和 `fx` 的用法同 [`text`](text.md) |
| `tone` | Tone | accent | 指示器的颜色（`[data-tone]`） |
| `aria` | string | 标签文本或 `"Working"` | 无障碍名称。设置它还会去掉自动的 `role="img"` |

样式：

| `style` | 绘制内容 | 循环 |
| --- | --- | --- |
| `braille` | `⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏`，在单行窗口内一次一个字形 | `sf-strip`，1 s，10 步 |
| `starburst` | `·✢✳✶✻✽✻✶✳✢`，omp 的思考字形 | `sf-strip`，1.2 s，10 步 |
| `dots` | 三个点依次脉动 | `sf-dot`，1.25 s，延迟 0 / 0.15 / 0.3 s |
| `orbit` | 一个点绕着一个暗淡的圆环旋转 | `sf-turn`，0.9 s，18 步 |

父节点具有 `role = "omp.working"`（omp 的工作行）的 `starburst` spinner 会改为绘制 Stencil Spindle 标记
（`span.sf-spindle`）。Tern 原生绘制那一个，而不是用 CSS keyframes。这是为 omp 准备的。插件可以通过
在父节点上使用该 role 来达到它，但你应该使用文档中记录的样式。

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<span class="sf sf-spinner" data-id="…" data-tone="info" role="img" aria-label="Fetching">
	<!-- braille / starburst -->
	<span class="sf-spin braille" aria-hidden="true">
		<span class="strip"><span>⠋</span><span>⠙</span>…</span>
	</span>
	<!-- dots:     <span class="sf-dots" aria-hidden="true"><i></i><i></i><i></i></span> -->
	<!-- orbit:    <span class="sf-orbit" aria-hidden="true"><i></i></span> -->
	<!-- Spindle:  <span class="sf-spindle" aria-hidden="true"></span> -->
	<span class="lbl">Fetching</span>
</span>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-spinner` |
| 按 tone | `.sf-spinner[data-tone='success']` |
| 帧窗口（braille、starburst） | `.sf-spin`、`.sf-spin.braille`、`.sf-spin.starburst`（内部，可能变化） |
| 帧条带，被动画的元素 | `.sf-spin .strip`（内部，可能变化） |
| 点 | `.sf-dots > i`（内部，可能变化） |
| 轨道环及其圆点 | `.sf-orbit`、`.sf-orbit > i`（内部，可能变化） |
| Spindle 标记 | `.sf-spindle`（内部，可能变化） |
| 标签 | `.sf-spinner .lbl`（内部，可能变化） |

keyframes 是 `sf-strip`（把条带向上平移 100%）、`sf-dot` 和 `sf-turn`。指示器读取
`--tc`（tone 颜色）或 `--accent`。标签读取 `--tv-fg`，以 `--t1` 作为回退。帧窗口宽
`1.2em`、高 `--sf-lh`。Spindle 标记以 `currentColor` 绘制，`--sf-spindle: still` 保持其静止
帧。

```lua
local ui = tern.ui

return ui.col({
	ui.node("row", { gap = "lg" }, {
		ui.node("spinner", { label = "braille" }),
		ui.node("spinner", { style = "starburst", label = "starburst" }),
		ui.node("spinner", { style = "dots", label = "dots" }),
		ui.node("spinner", { style = "orbit", label = "orbit" }),
	}),
	ui.node("spinner", { style = "dots", tone = "info", label = { ui.span("Syncing ", ""), ui.span("3 repos", "muted") } }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-spinner.light.png" srcset="/figures/elements-motion-spinner.light.png 2x" alt="四种 spinner 样式（braille、starburst、dots 和 orbit），每种都以自己的名称作为标签，用强调色绘制；下方是一个 info 色调的 dots spinner，标签为 Syncing 3 repos">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-spinner.dark.png" srcset="/figures/elements-motion-spinner.dark.png 2x" alt="四种 spinner 样式（braille、starburst、dots 和 orbit），每种都以自己的名称作为标签，用强调色绘制；下方是一个 info 色调的 dots spinner，标签为 Syncing 3 repos">
<figcaption>每种样式，捕捉在其循环的某一瞬间，以及一个带色调、带样式标签的 spinner。</figcaption>
</figure>

## `shimmer`

一个带有单束光从左到右扫过的标签。用于"正在工作"的消息。无论标签多长，光带都在 2 s 内扫过整个
标签，然后重新开始。文本保留其空白（`white-space: pre`）。节点的 `aria-label` 是纯文本。

同样的效果也可在任何 span 上通过 `fx = "shimmer"` 获得（参见 [文本](text.md)）。

**构建它：** `tern.ui.node("shimmer", { text = "Thinking…" })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `spans` | span 列表 | 无 | 带样式的文本。当它是数组时优先于 `text` |
| `text` | string | 无 | 纯文本，当 `spans` 不是数组时使用 |
| `mode` | `"classic"` \| `"kitt"` | `"classic"` | `classic` 从左到右扫过并重新开始。`kitt` 来回弹动（`animation-direction: alternate`，类 `.kitt`） |
| `palette` | `{ low?, mid?, high? }`，值为 span token | 主题文本颜色 | 三种扫过颜色。每个值的第一个 span token 把 `--sh-lo` / `--sh-mid` / `--sh-hi` 设为 `var(--sf-c-<token>)`。请使用颜色 token（`muted`、`dim`、`accent`、`info`、`success`、……）；omp 主题 token 会映射到它们对应的 token（`toolDiffAdded` → `ins`）。缺失的键、未知的 token 或不表示任何颜色的 token（`strong`）会回退到默认值 |

每个 span 的样式 token 会变成围绕该 span 文本的包装元素上的 `sf-t-<token>` 类。扫过效果会绘制
文本，所以 span 上的颜色 token 在运行时不可见（在减弱动效下可见）。其他 token（如 `strong`）仍然
生效。

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<span class="sf sf-shimmer kitt" data-id="…" aria-label="Thinking…">
	<span class="sf-fx-shimmer">
		<span class="sf-t-strong">Thinking…</span>
	</span>
</span>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-shimmer` |
| 弹动模式 | `.sf-shimmer.kitt` |
| 扫过效果 | `.sf-shimmer .sf-fx-shimmer`（内部，可能变化） |

扫过效果是一个由 keyframe `sf-sh`（2 s，linear，无限）移动的 `background-clip: text` 渐变，
与 OpenAI Codex 的扫过效果相同：一条约十个字符宽的光带（`--sh-band`，默认 `5em`），其颜色沿着
余弦从边缘的 `--sh-lo` 经 `--sh-mid` 升到中间的 `--sh-hi`，从文本前一个带宽处开始，到文本后
同样远处结束。颜色默认为 `--t3`、`--t2` 和 `--t1`（参见
[变量](../styles/variables.md)）。你可以从自己的样式表中设置 `--sh-lo`、`--sh-mid`、`--sh-hi` 和 `--sh-band`，
而不是使用 `palette`：

```css
[data-role='plugin.deploy.status'] .sf-shimmer {
	--sh-hi: var(--accent);
}
```

```lua
local ui = tern.ui

return ui.node("shimmer", {
	text = "Deploying to staging…",
	mode = "kitt",
	palette = { low = "muted", mid = "info", high = "accent" },
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-shimmer.light.png" srcset="/figures/elements-motion-shimmer.light.png 2x" alt="文本 Deploying to staging… 以柔和的灰色显示，扫过的 info 和强调色正经过它的最后一个词">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-shimmer.dark.png" srcset="/figures/elements-motion-shimmer.dark.png 2x" alt="文本 Deploying to staging… 以柔和的灰色显示，扫过的 info 和强调色正经过它的最后一个词">
<figcaption>扫过效果的一瞬间：高亮前后方的字符处于低颜色。</figcaption>
</figure>

## `skeleton`

尚未到达的内容的形状：在文本、头像、表格行或统计图块将要出现的位置放置柔和的占位区块。用它来
代替数据正在路上的视图，尺寸与该视图一致，这样数据落地时不会有任何跳动：给它该视图的 `key`，
并在同一位置把节点换成真正的那个。对于有名字的工作（"Fetching services…"），[`shimmer`](#shimmer)
或 [`spinner`](#spinner) 能表达更多；对于 `picker` 内的列表，使用它的
[`state = "loading"`](lists.md#picker)。

`shape` 选择它所代表的东西：

- `text`（默认）：`lines` 条参差不齐的行，每行一行文本高，最后一行为短行。
- `avatar`：一个 32px 的圆盘，旁边是一条名称行，下面是一条更短的行。
- `rows`：`rows` 条类似表格的行：一个点、一条条和右边缘的一个短值，之间有细线。
- `card`：`tiles` 个统计图块并排（一个标签、一个值、一个子行），如 [`stats`](data.md#stats) 绘制的那样；
  它们会换行而不是被挤压。
- `block`：一个填充节点的圆角矩形（一张图片、一个图表、一个编辑器）：除非通用的 `min` /
  `max` 指定其尺寸（`min = { h = "8lines" }`），否则高 72px。

每个宽度都从节点的 id 绘制，所以同一个节点在每一帧、每次重绘和重新挂载时都保持相同的参差边缘。

三种外观，由 `variant` 选择：

| 变体 | 外观 | 用于 |
| --- | --- | --- |
| `shimmer`（默认） | 柔和的区块，一束光带在 [`shimmer`](#shimmer) 标签的时钟（2 s，从左到右）和颜色下扫过整个骨架。每个形状显示同一条光带中属于自己的那一片 | 加载任何内容 |
| `pulse` | 相同的区块缓慢呼吸（2 s） | 更平静的加载状态，同时有多个骨架 |
| `wire` | 虚线细线轮廓，无填充无动效：布局的线框图 | 等待用户而不是等待网络的视图（尚未选择任何内容），印刷风格草图 |

在减弱动效下（Tern 的设置、系统的设置），在隐藏副本中以及暂停时，`shimmer` 和 `pulse` 会
静止为普通的柔和区块。

`tone` 给形状着色（为选中项的卡片使用一个 `accent` 骨架）。设置 shimmer 的 `--sh-lo` / `--sh-mid` / `--sh-hi`
的程序样式表也会给骨架着色。

**构建它：** `tern.ui.node("skeleton", { shape = "rows", rows = 6 })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `variant` | `"shimmer"` \| `"pulse"` \| `"wire"` | `"shimmer"` | 外观（见上）。其他任何值都按 `shimmer` 读取 |
| `shape` | `"text"` \| `"avatar"` \| `"rows"` \| `"card"` \| `"block"` | `"text"` | 它所代表的东西。其他任何值都按 `text` 读取 |
| `lines` | 整数，1–24 | `3` | 仅 `text`：多少行。会被钳制；0 绘制一行 |
| `rows` | 整数，1–50 | `4` | 仅 `rows`：多少行。会被钳制 |
| `tiles` | 整数，1–8 | `3` | 仅 `card`：多少个统计图块。会被钳制 |
| `tone` | Tone | 无 | 用 tone 的颜色给形状（以及 `wire` 轮廓）着色 |
| `aria` | string | `"Loading"` | 无障碍名称 |

通用的 `min` 和 `max` 为 `block` 指定尺寸；`max.w` 让任何形状窄于其列。

```lua
local ui = tern.ui

return ui.node("col", { gap = "lg" }, {
	ui.node("skeleton", { shape = "avatar" }),
	ui.node("skeleton", { lines = 3 }),
	ui.node("skeleton", { shape = "card", tiles = 3 }),
})
```

TSX 中的相同写法：

```tsx
<skeleton key="services" shape="rows" rows={6} variant="pulse" />
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton.light.png" srcset="/figures/elements-motion-skeleton.light.png 2x" alt="三个堆叠的骨架：一个灰色圆盘旁边是一条长行和一条短行，三条参差的文本行其中最后一条为短行，以及三个统计图块各有一个标签、一个值和一个子条；一条柔和的光带在同一位置穿过它们全部">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton.dark.png" srcset="/figures/elements-motion-skeleton.dark.png 2x" alt="三个堆叠的骨架：一个灰色圆盘旁边是一条长行和一条短行，三条参差的文本行其中最后一条为短行，以及三个统计图块各有一个标签、一个值和一个子条；一条柔和的光带在同一位置穿过它们全部">
<figcaption>默认的 <code>shimmer</code>：<code>shape: "avatar"</code>、<code>"text"</code> 和 <code>"card"</code>，一条光带穿过它们全部。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-pulse.light.png" srcset="/figures/elements-motion-skeleton-pulse.light.png 2x" alt="同样的头像、文本和统计图块骨架，作为普通柔和的灰色区块，没有光带">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-pulse.dark.png" srcset="/figures/elements-motion-skeleton-pulse.dark.png 2x" alt="同样的头像、文本和统计图块骨架，作为普通柔和的灰色区块，没有光带">
<figcaption><code>variant: "pulse"</code>：区块缓慢地淡入淡出。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-wire.light.png" srcset="/figures/elements-motion-skeleton-wire.light.png 2x" alt="同样的头像、文本和统计图块骨架，绘制为无填充的灰色虚线轮廓：一个虚线圆、虚线药丸形线条和包含虚线条的虚线图块">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-wire.dark.png" srcset="/figures/elements-motion-skeleton-wire.dark.png 2x" alt="同样的头像、文本和统计图块骨架，绘制为无填充的灰色虚线轮廓：一个虚线圆、虚线药丸形线条和包含虚线条的虚线图块">
<figcaption><code>variant: "wire"</code>：即将到来的布局的静态线框图。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-rows.light.png" srcset="/figures/elements-motion-skeleton-rows.light.png 2x" alt="三列分别标注为 shimmer、pulse 和 wire，每列四行类似表格的行：一个小点、一条长度不等的条和右边缘的一条短条，填充行之间有细线">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-rows.dark.png" srcset="/figures/elements-motion-skeleton-rows.dark.png 2x" alt="三列分别标注为 shimmer、pulse 和 wire，每列四行类似表格的行：一个小点、一条长度不等的条和右边缘的一条短条，填充行之间有细线">
<figcaption>每种变体中的 <code>shape: "rows"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-block.light.png" srcset="/figures/elements-motion-skeleton-block.light.png 2x" alt="三个高耸的圆角区块并排，分别为 shimmer、pulse 和 wire；下面是一个蓝色调的区块，旁边是三条蓝色调的文本行">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-block.dark.png" srcset="/figures/elements-motion-skeleton-block.dark.png 2x" alt="三个高耸的圆角区块并排，分别为 shimmer、pulse 和 wire；下面是一个蓝色调的区块，旁边是三条蓝色调的文本行">
<figcaption>每种变体中由 <code>min: { h: "5lines" }</code> 定尺寸的 <code>shape: "block"</code>；下方是带 <code>max: { w: 0.3 }</code> 的 <code>tone: "accent"</code>。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-still.light.png" srcset="/figures/elements-motion-skeleton-still.light.png 2x" alt="头像、两条文本行和三行作为普通柔和的灰色区块，没有光带">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-skeleton-still.dark.png" srcset="/figures/elements-motion-skeleton-still.dark.png 2x" alt="头像、两条文本行和三行作为普通柔和的灰色区块，没有光带">
<figcaption>在减弱动效下，<code>shimmer</code> 静止为普通区块。</figcaption>
</figure>

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**键盘：** 该节点从不获取焦点，也没有可驱动的东西；数据到达时程序会用真正的视图替换它。

**无障碍：** 该节点是 `role="status"`，带 `aria-busy="true"` 和名称 `Loading`（或它的 `aria`）；
形状对辅助技术隐藏。

**样式：**

```html
<div class="sf sf-skeleton" data-id="…" data-variant="shimmer" data-shape="avatar" role="status" aria-busy="true" aria-label="Loading">
	<div class="sk-in" aria-hidden="true" style="--sk-run: …; --sk-band: …">
		<i class="sk-b sk-av" style="--sk-x: …"></i>
		<div class="sk-col">
			<div class="sk-line"><i class="sk-b sk-name"></i></div>
			<div class="sk-line"><i class="sk-b sk-meta"></i></div>
		</div>
	</div>
</div>
<!-- text: <div class="sk-line"><i class="sk-b sk-t"></i></div>…
     rows: <div class="sk-row"><i class="sk-b sk-dot"></i><i class="sk-b sk-bar"></i><i class="sk-b sk-end"></i></div>…
     card: <div class="sk-tile"><i class="sk-b sk-lbl"></i><i class="sk-b sk-val"></i><i class="sk-b sk-sub"></i></div>…
     block: <i class="sk-b sk-blk"></i> -->
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-skeleton` |
| 变体 / 形状 / tone | `.sf-skeleton[data-variant='wire']`、`[data-shape='rows']`、`[data-tone]` |
| 形状框 | `.sf-skeleton .sk-in`（内部，可能变化） |
| 任何形状 | `.sf-skeleton .sk-b`（内部，可能变化） |
| 文本行 | `.sk-line`、`.sk-t`（内部，可能变化） |
| 头像圆盘及其线条 | `.sk-av`、`.sk-col`、`.sk-name`、`.sk-meta`（内部，可能变化） |
| 行及其各部分 | `.sk-row`、`.sk-dot`、`.sk-bar`、`.sk-end`（内部，可能变化） |
| 图块及其各部分 | `.sk-tile`、`.sk-lbl`、`.sk-val`、`.sk-sub`（内部，可能变化） |
| 区块 | `.sk-blk`（内部，可能变化） |

变量：`--sk-fill`（区块）、`--sk-mid` / `--sk-hi`（光带）和 `--sk-wire`（轮廓），全部派生自
`--sh-lo` / `--sh-mid` / `--sh-hi`；`.sk-in` 上的 `--sk-run` 和 `--sk-band`（扫过的运行和光带宽）
以及 `--sk-x`（一个形状在其中的偏移），由 Tern 在布局后设置。Keyframes：`sk-sweep` 把光带移过每个
形状（2 s，linear，无限），`sk-pulse` 让 `pulse` 变体呼吸（2 s，ease-in-out，无限）。

## `elapsed`

一个从 age 往上计数的实时计时器，或向下计数到零。文本使用等宽数字，不换行，以
`--t3` 绘制。它具有 `role="timer"`。

**构建它：** `tern.ui.node("elapsed", { age = ms })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `age` | number（ms） | `0` | 你构建节点时已经流逝的毫秒数。负的 age 是一个倒计时，在到达后那么多 ms 结束 |
| `stopped` | number（ms） | 无 | 把显示冻结在此毫秒数。计时器不再走时 |
| `format` | `"short"` \| `"clock"` | `"short"` | 时间的读法。未知值按 `short` 读取 |

格式（负值显示为零）：

| 显示时间 | `short` | `clock` |
| --- | --- | --- |
| 不到 1 分钟 | `12.3s`（十分位，向下取整所以从不超前） | `0:12` |
| 不到 1 小时 | `4m 05s` | `4:05` |
| 1 小时或以上 | `1h 02m` | `1:02:03` |

age 的工作方式：

- 正的 `age` 显示 `age` 加上自该 `age` 值到达以来流逝的时间。每个到达的 `age`（在新节点中
  或在包含它的 `set` 中）都会重新锚定计数，即使数字未变。其他 props 的 `set` 会让计数
  继续运行。所以每当你发送 `age` 时，从你自己的开始时间计算它
  （`(os.clock() - started) * 1000`，或来自你插件时间源的等价写法）。
- 负的 `age` 从 `-age` ms 倒计时，并在 `0:00` / `0.0s` 停止。它锚定方式相同：它在该 `age` 值
  到达后 `-age` ms 结束，其他 props 的 `set` 让它继续运行，而新的 `age`（即使数字相同）会
  让它重新开始。一旦到达零，它就停在那里。
- `stopped` 显示一个固定时长，例如已完成作业的最终时间。

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<span class="sf sf-elapsed" data-id="…" role="timer">4m 05s</span>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-elapsed` |

它没有 keyframes。减弱动效不会让它停止。

```lua
local ui = tern.ui

-- a running job, a finished one and a countdown
return ui.col({
	ui.row({ ui.text("build"), ui.node("elapsed", { age = 12345 }) }),
	ui.row({ ui.text("tests"), ui.node("elapsed", { stopped = 18400 }) }),
	ui.row({ ui.text("retry in"), ui.node("elapsed", { age = -30000, format = "clock" }) }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-elapsed.light.png" srcset="/figures/elements-motion-elapsed.light.png 2x" alt="三行：build 13.8s、tests 18.4s、retry in 0:28">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-elapsed.dark.png" srcset="/figures/elements-motion-elapsed.dark.png 2x" alt="三行：build 13.8s、tests 18.4s、retry in 0:28">
<figcaption>在帧到达约 1.5 s 后绘制：运行的计时器和倒计时已经从它们的 age 前进；停止的那个没有。</figcaption>
</figure>

## `rate`

一个缓动到每个新值而不是跳变的数字。用于吞吐量，例如每秒 token 数。当你发送新的 `value` 时，
显示会在 420 ms 内从当前所显示的值缓动到新值（ease-out 三次曲线）。第一个值立即显示。文本在
低于 100 时有一位小数，从 100 起没有小数，后面在设置了 `unit` 时跟一个空格和 `unit`
（`42.3 tok/s`、`1234`）。

**构建它：** `tern.ui.node("rate", { value = 42.26, unit = "tok/s" })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | number | `0` | 目标值 |
| `unit` | string | 无 | 在一个空格之后追加 |

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<span class="sf sf-rate" data-id="…">42.3 tok/s</span>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-rate` |

它使用等宽数字，不换行，以 `--t2` 绘制。节点需要一个稳定的 `id` 才能缓动：具有新 id 的节点会从
其值重新开始。

```lua
local ui = tern.ui

return ui.row({ ui.text("download"), ui.node("rate", { id = "dl-rate", value = state.mbps, unit = "MB/s" }) })
```

## `progress`

一个水平条，后面可选地跟一个标签。带有 `value` 时，填充显示该比例，并在 0.3 s 内移动到新
值。没有它（`nil`/`null`）时，条是**不确定的**：一个 30% 宽的填充滑过轨道。
该节点具有 `role="progressbar"`，`aria-valuemin` 为 0，`aria-valuemax` 为 100。`aria-valuenow` 是
四舍五入的百分比，在不确定时缺失。轨道增长以填满该行（最小 40 px）。标签在为空时
隐藏。

**构建它：** `tern.ui.progress(value, label)`（参见 [UI 构建器](../reference/ui.md#progress)），或
`tern.ui.node("progress", { value = 0.4, label = "40%" })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | number 0–1，或 `nil` | `nil`（不确定） | 完成比例。钳制到 0–1 并四舍五入到整数百分比 |
| `label` | Spans | 无 | 条之后的文本，使用等宽数字 |
| `tone` | Tone | accent | 填充颜色。`neutral` 也使用强调色 |

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<div class="sf sf-progress indeterminate" data-id="…" role="progressbar" aria-valuemin="0" aria-valuemax="100">
	<div class="track"><div class="fill"></div></div>
	<span class="lbl">Uploading…</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-progress` |
| 不确定 | `.sf-progress.indeterminate` |
| 轨道 | `.sf-progress .track`（内部，可能变化） |
| 填充 | `.sf-progress .fill`（内部，可能变化） |
| 标签 | `.sf-progress .lbl`（内部，可能变化） |

keyframe 是 `sf-indet`（1.3 s，`translateX(-100%)` → `translateX(340%)`）。轨道在 `--l2` 上高 4 px。
填充使用 `--tc`，没有 tone 时用 `--accent`。在减弱动效下，不确定条变成一个
35% 不透明度的全宽填充。

```lua
local ui = tern.ui

return ui.col({
	ui.progress(0.4, "40%"),
	ui.node("progress", { value = 0.85, tone = "success", label = "85%" }),
	ui.progress(nil, "Preparing…"), -- indeterminate
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-progress.light.png" srcset="/figures/elements-motion-progress.light.png 2x" alt="三个进度条：一个 40% 的强调色填充，一个 85% 的绿色成功填充，以及一个不确定条，其短填充位于轨道起点附近，标签为 Preparing…">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-progress.dark.png" srcset="/figures/elements-motion-progress.dark.png 2x" alt="三个进度条：一个 40% 的强调色填充，一个 85% 的绿色成功填充，以及一个不确定条，其短填充位于轨道起点附近，标签为 Preparing…">
<figcaption>确定、带色调和不确定。每条轨道取其标签留下的宽度。</figcaption>
</figure>

## `meter`

一个绘制为**条**（默认）、**环**或**区块网格**的水平值。它显示一个 `value`，或堆叠的 `parts`
来划分一个整体（例如已用 / 缓存 / 空闲）。阈值使它着色为 `warn` 或 `bad`。刻度（`marks`）可以
在轨道上指出一个限制。

形状来自 `style`。Tern 从不根据值来选择它：

| `style` | 形状 | `size` `sm` / `md` / `lg` |
| --- | --- | --- |
| `bar`（默认，也是任何未知值） | 一条沿其行增长的圆角轨道（`flex: 1 1 60px`；在列中拉伸） | 高 4 / 6 / 10 px |
| `ring` | 一个 16 单位的 SVG 环，从 12 点钟方向顺时针填充 | 12 / 16 / 24 px |
| `blocks` | 一个 8 px 方块的网格，10 列。带 `steps` 时，改为一行那么多条细条 | 2 / 5 / 10 行（20 / 50 / 100 格） |

首次显示时，条或环的填充会在 0.6 s 内从零增长（`meter-fill`，一个 Web Animation，不是 CSS keyframe）。
之后的值在 0.4 s 内缓动（`width`/`left` 上的 CSS 过渡，环则用 `stroke-dasharray`）。区块单元
不增长；它们在 0.3 s 内变色。在减弱动效下它立即绘制值。

**构建它：** `tern.ui.meter(value, label)`（参见 [UI 构建器](../reference/ui.md#meter)），或
`tern.ui.node("meter", { … })` 以使用下面的 props。`tern.ui.test_summary(…)` 构建一个带堆叠 meter
的行（参见 [UI 构建器](../reference/ui.md#test_summary)）。表格单元格也接受 meter（`tern.ui.meter_cell`、
`meter_parts_cell`，参见 [数据](data.md)）。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `value` | number 0–1 | 无 | 水平值。钳制到 0–1。给定 `parts` 时忽略用于绘制，但仍用于 `thresholds` |
| `parts` | `{ { value, token?, label?, hatch? } }` | 无 | 堆叠的部分，从左到右（环上顺时针）。见下文 |
| `thresholds` | `{ warn?: number, bad?: number }` | 无 | `value ≥ bad` 设置 `data-level="bad"`，否则 `value ≥ warn` 设置 `data-level="warn"`。需要 `value` |
| `style` | `"bar"` \| `"ring"` \| `"blocks"` | `"bar"` | 形状 |
| `size` | `"sm"` \| `"md"` \| `"lg"` | `"sm"` | 见形状表。其他任何值都按 `sm` 读取 |
| `steps` | 整数 1–20 | 无 | 仅 `blocks`：一行恰好这么多格（`data-steps`）。超出范围的值被忽略 |
| `marks` | `{ { at, tone?, title?, icon? } }` | 无 | 位于 `at` 的刻度（0–1，必需）。见下文 |
| `label` | Spans | 无 | 形状之后的文本，通常是值（`72%`） |
| `total` | Spans | 无 | 标签之后的文本，通常是整体（`200K`），更暗 |
| `tone` | Tone | accent | 填充颜色。优先于阈值级别（`neutral` 不会） |
| `title` | string | 部分摘要 | 工具提示。没有它时，带有标签部分的 meter 会得到 `used 42% · cache 8%` |

`parts` 条目：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `value` | number | 该部分在整体中的份额。各部分按顺序钳制，使它们的总和不超过 1：会溢出的部分被截断，后面的部分得到 0 |
| `token` | string | 颜色：一个 span token（`success`、`error`、`muted`、……）或一个 omp 主题 token（`toolDiffAdded`、……），后者映射到其语义 token。填充取用该 token 绘制文本时的颜色。`"track"` 是一个间隙：该部分保留其位置但绘制为空轨道 |
| `label` | string | 该部分的工具提示，也用于 meter 的默认 `title` |
| `hatch` | boolean | 填充上的斜线阴影，用于预留或估算的部分 |

`marks` 条目：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `at` | number 0–1 | 轨道上的位置，钳制到 0–1。没有 `at` 的刻度被丢弃 |
| `tone` | Tone | 刻度颜色（刻度上的 `data-tone`） |
| `title` | string | 工具提示（仅条刻度） |
| `icon` | 图标名称 | 仅条。在轨道上绘制图标并在其周围断开轨道和填充，宽为 `--sf-mt-gap`（默认 14 px）。图标名称见 [数据中的 `icon`](data.md) |

在环上，刻度是短的径向刻度。区块网格忽略刻度。在区块网格中，各部分按顺序填充单元。
每个部分得到其四舍五入的份额，总数与四舍五入的总和相匹配。

该节点具有 `role="meter"`，`aria-valuemin` 为 0，`aria-valuemax` 为 100。`aria-valuenow` 是
`value`（或各部分之和）的四舍五入百分比。它还在节点上把 `--sf-meter` 设为该值（0–1），这样样式表
可以绘制自己的 meter。没有 `value` 或 `parts` 时，节点得到类 `unknown` 和一条虚线轨道。

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<div class="sf sf-meter" data-id="…" data-style="bar" data-size="sm" data-level="warn"
     role="meter" aria-valuenow="78" style="--sf-meter: 0.78">
	<div class="sf-mt-track gapped">
		<div class="sf-mt-rail"></div>                <!-- only with icon marks -->
		<div class="sf-mt-fill"></div>                <!-- one value -->
		<!-- or per part: <div class="sf-mt-part first hatch" title="cache"></div> … <div class="sf-mt-part last gap"></div> -->
		<div class="sf-mt-mark icon" data-tone="warning" title="compacts here"><svg>…</svg></div>
	</div>
	<!-- ring:   <svg class="sf-mt-ring" viewBox="0 0 16 16"><circle class="track"/><circle class="arc"/>…<line class="mark"/></svg> -->
	<!-- blocks: <div class="sf-mt-blocks"><i class="on"></i><i class="on hatch"></i><i></i>…</div> -->
	<span class="sf-mt-lbl">78%</span>
	<span class="sf-mt-total">200K</span>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-meter` |
| 形状 / 大小 / 分步 | `.sf-meter[data-style='ring']`、`[data-size='lg']`、`[data-steps]` |
| 级别 | `.sf-meter[data-level='warn']`、`[data-level='bad']` |
| 无值 | `.sf-meter.unknown` |
| 条轨道、轨道线 | `.sf-mt-track`、`.sf-mt-track.gapped`、`.sf-mt-rail`（内部，可能变化） |
| 单个填充、部分 | `.sf-mt-fill`；带 `.first`、`.last`、`.hatch`、`.gap` 的 `.sf-mt-part`（内部，可能变化） |
| 条刻度 | `.sf-mt-mark`、`.sf-mt-mark.icon`、`.sf-mt-mark[data-tone]`（内部，可能变化） |
| 环 | `.sf-mt-ring`、`.sf-mt-ring .track`、`.sf-mt-ring .arc`（为空时 `.gap`、`.sf-hidden`）、`.sf-mt-ring .mark`（内部，可能变化） |
| 区块网格、单元 | `.sf-mt-blocks`、`.sf-mt-blocks i`、`i.on`、`i.hatch`（内部，可能变化） |
| 标签、总数 | `.sf-mt-lbl`、`.sf-mt-total`（内部，可能变化） |

变量：`--mt` 是填充颜色。它默认是 `--accent`，按级别是 `--warn` 或 `--bad`，当节点具有非中性 tone
时是 `--tc`。覆盖 `--mt` 可以一次性重着色所有形状。轨道使用 `--l2`（环和分步单元用 `--l3`）。
标签是 `--t3`，总数是 `--t4`。`--sf-mt-gap` 设置图标刻度断开的宽度。
`--sf-meter` 是值，由 Tern 设置。meter 规则位于 `omp-composer.css` 样式表中，但它们不
限于 omp，适用于每个界面。

```lua
local ui = tern.ui

return ui.col({
	ui.node("meter", {
		value = 0.84,
		thresholds = { warn = 0.8, bad = 0.95 },
		label = "84%",
		total = "512G",
		marks = { { at = 0.9, tone = "warning", title = "quota" } },
	}),
	ui.node("row", { gap = "lg" }, {
		ui.node("meter", {
			style = "ring",
			size = "md",
			parts = {
				{ value = 0.42, token = "info", label = "used" },
				{ value = 0.08, token = "muted", label = "cache", hatch = true },
			},
			label = "50%",
		}),
		ui.node("meter", { style = "blocks", value = 0.6, label = "60%" }),
		ui.node("meter", { style = "blocks", steps = 5, value = 0.6 }),
	}),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-meter.light.png" srcset="/figures/elements-motion-meter.light.png 2x" alt="一个 84% 的条 meter 用警告色绘制，90% 处有一个警告刻度，标签为 84% 512G；下方是一个小环，分为蓝色的已用部分和灰色的斜线缓存部分，标签为 50%，一个 20 格区块网格其中 12 格点亮，标签为 60%，以及一行五个细的分步条其中三个点亮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-meter.dark.png" srcset="/figures/elements-motion-meter.dark.png 2x" alt="一个 84% 的条 meter 用警告色绘制，90% 处有一个警告刻度，标签为 84% 512G；下方是一个小环，分为蓝色的已用部分和灰色的斜线缓存部分，标签为 50%，一个 20 格区块网格其中 12 格点亮，标签为 60%，以及一行五个细的分步条其中三个点亮">
<figcaption>一个超过其 <code>warn</code> 阈值并带刻度的条，一个两部分的环，一个 <code>sm</code> 区块网格（20 格）和 <code>steps = 5</code>。</figcaption>
</figure>

## `chart`

由 Tern 绘制的序列数据：一个**热力图**（日历风格的单元网格）、一个**柱状**图、一个由细条组成的**迷你**图、
一个随时间的**折线**或**面积**图（单个或多个序列）或一个份额**环形**图。该节点具有
`role="figure"`。带有 `summary` 时，其纯文本成为 `aria-label`，并在图表下方出现一行摘要。

| `kind` | 绘制内容 | 适用于 |
| --- | --- | --- |
| `heatmap`（默认） | 一个日历风格的单元网格，用四种深浅的 `--chart-c` 绘制 | 跨周或跨年的活动（运行、部署） |
| `bars` | 每个条目一根柱，共享该行的宽度 | 少量值并排（每天运行次数） |
| `spark` | 单行细条 | 数字旁边的趋势，位于一行或表格单元格中 |
| `line`（单个序列） | 一条 1.75 px 的线覆盖在其颜色的柔和区域上，向基线渐隐，淡淡的网格线，下方有 x 标签；最后一个点处有一个点，绘图旁有最后一个值 | 一个值随时间变化：本周延迟、覆盖率趋势、部署以来的 req/s |
| `line`（多个） | 每个序列一条线，在一个值域内，上方有图例片，每条线的末端有一个点；没有区域，没有最后值 | 同一时间上的多个序列（p50/p95/p99） |
| `area` | 如 `line`，每个序列下方有更饱满的填充 | 当数量本身重要（已用磁盘、花费的 token）而不只是其形状时的一个值随时间变化 |
| `donut` | 一个由段组成的环，段之间有小的间隙，覆盖在一条淡淡的轨道上，总在中间，下方有 `caption`，旁边有一个图例列表（点、标签、值） | 整体的少数几部分（4–6）：按服务的请求、按类型的磁盘 |

Tern 在任何 prop 变化时重建热力图，所以要保持热力图小巧（一年是 371 格）。其他类型就地更新，
所以每秒喂一次的图表不会重放其入场：柱保持其元素（只有自上次绘制以来新增的柱进入，其余缓动到
新高度），线、区域和环形图保持其已绘制的部分并移动其点而形状保持不变。它们的入场在图表首次出现
或改变形状（另一个 `kind`、另一个序列或段数）时播放：线从左侧画出（0.9 s，每个序列比
前一个晚 90 ms），区域在其下方淡入，末端点和最后值在线到达时弹出；环形图旋转
到位，同时其段淡入。

指向线或区域时，会显示一条沿绘图向下延伸的细线，以及每个序列在该点上的一个点；停留在那里
会显示该点的工具提示：其 x 标签和每个序列带 `unit` 的值（`Tue · p50 12 ms · p95 45 ms`），或该点
自己的 `title`。一个环形段及其图例行共享一个工具提示：标签、值和份额
（`api · 552 · 46%`）。

**构建它：** `tern.ui.bars(series)` 和 `tern.ui.spark(series)`（参见
[UI 构建器](../reference/ui.md#bars-spark)）。对于热力图、线、区域或环形图，或对于 `summary`、`size`
或 `token`，使用 `tern.ui.node("chart", { … })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `kind` | `"heatmap"` \| `"bars"` \| `"spark"` \| `"line"` \| `"area"` \| `"donut"` | `"heatmap"` | 哪种图表。其他任何值都绘制热力图 |
| `size` | `"sm"` \| `"md"` \| `"lg"` | `"md"` | 热力图单元 8 / 11 / 13 px。柱 2 / 4 / 8 行高。spark 始终一行高。`line`/`area`：绘图高 60 / 112 / 176 px（在 13 px 字体下；它填满宽度）。`donut`：环直径 76 / 112 / 152 px。其他任何值都按 `md` 绘制 |
| `token` | span token | `accent` | 填充颜色，设为 `--chart-c`：柱、单元、线或区域的第一个序列、环形图的第一个段。后续没有 `token` 的序列和段取 `--chart-2` … `--chart-10`（紫色、琥珀色、绿色、青色、红色，然后是从主题颜色转向的四种色调），然后重新开始 |
| `summary` | Spans | 无 | 图表下方的一行及其无障碍名称 |
| `series`（`bars`、`spark`） | `{ { value, label?, title?, tone? } }` | 无 | 每个条目一根柱，按顺序。高度相对于值域（`min`..`max`）；零、负数或缺失的值绘制一个 1 px 的短柱。柱最宽 24 px（spark：4 px）并共享该行的宽度。工具提示是 `title`，否则 `label`。`tone` 用该颜色填充该柱，而不是 `token` |
| `series`（`line`、`area`，单个序列） | `{ number \| { value?, label?, title? } }` | 无 | 每个条目一个点，均匀分布在绘图上。没有数字的条目（`null`，或没有 `value` 的表格）是一个间隙：线在那里断开。当 `labels` 缺失时，`label` 是该点的 x 标签；`title` 替换其工具提示 |
| `series`（`line`、`area`，多个） | `{ { label?, token?, values } }`，每个 `values` 为 `{ number \| { value, title? } }` | 无 | 一旦某个条目具有 `values` 数组就使用；没有它的条目被跳过。每个条目一条线；点按索引共享 x 位置（最长序列设定数量）。`label` 命名其图例片及其工具提示的部分；`token` 命名其颜色 |
| `series`（`donut`） | `{ number \| { value, label?, token?, title? } }` | 无 | 每个条目一段，从顶部顺时针，按其占总数的份额定尺寸。零、负数或缺失的 `value` 不绘制段但保留其图例行。`title` 替换该段的工具提示 |
| `labels` | `{ string }` | 条目的 `label`（单个序列） | `line`/`area`：按点索引的 x 标签。`""` 让一个点无标签。超过 8 个标签会被均匀稀疏化。第一个标签对齐绘图的左边缘，最后一个对齐其右边缘 |
| `unit` | string | 无 | `line`/`area`/`donut`：写在 Tern 打印的每个值之后（工具提示、最后值、环形总数和图例）。货币符号（`$`、`€`、`£`、`¥`）置于数字前（`$51.4`）；`%`、`×` 和 `°` 紧贴（`64%`）；其他单位跟在空格之后（`182 ms`） |
| `last` | `boolean` \| Spans | `true` | 带单个序列的 `line`/`area`：最后一个点旁边的标签。`true` 用 `unit` 打印其值；文本或 span 替换它；`false` 隐藏它。多个序列从不显示一个 |
| `min`、`max` | number | `0`、最大的序列或刻度值 | `bars`/`spark`：固定的值域。值被钳制到其中。退化的值域（`max ≤ min`，或非有限）使每根柱为空。`line`/`area`：见下文。在 `chart` 节点上这些是数字，不是通用的 `{ w, h }` 尺寸范围 |
| `marks` | `{ { value, tone?, title? } }` | 无 | `bars`/`spark`/`line`/`area`：在 `value` 处（以值单位）横跨图表的水平虚线参考线（一个目标、一个限制）。`tone` 给线着色（默认：柔化的前景色）；`title` 是其悬停时的工具提示。值域之外的刻度被钳制到其边缘 |
| `total` | Spans | 各值之和，带 `unit` | `donut`：环的中间所说的内容 |
| `caption` | Spans | 无 | `donut`：环下方的一行安静文字（`requests`），换行到大约环的宽度 |
| `cells` | `{ { number? } }`（列的行） | 无 | `heatmap`：强度值 0–1 的行。最宽的行决定列数 |
| `tips` | `{ { string? } }` | 无 | `heatmap`：每个单元一个工具提示，按 `cells` 索引 |
| `rows` | `{ string }` | 无 | `heatmap`：每行一个标签（`"Mon"`、`""`、`"Wed"`、……） |
| `cols` | `{ { at, label } }` | 无 | `heatmap`：放置在列 `at`（从 0 开始的整数）上方的列标签（月份）。缺少任一字段的条目被跳过 |

热力图单元的值映射到一个级别（`data-l`）：`≤ 0` → `0`（空色块），`≤ 0.25` → `1`，`≤ 0.5` → `2`，
`≤ 0.75` → `3`，高于此 → `4`。非数字或缺失的单元是 `n`，绘制为透明。四个级别以 20%、40%、65% 和 100% 的 `--chart-c` 填充。

在 `line` 或 `area` 上，`min` 和 `max` 固定值域，其外的值钳制到其边缘。没有它们时，
值域从 0（或当存在负值时从最小值以下）到略高于最大值或
刻度，向外取整到 1、1.2、1.5、2、2.5、3、4、5、6 或 8 乘以十的幂（182 → 200）。退化的值域（全部
为零、`max ≤ min`）把每个点放在基线上。

Tern 打印的值很短：最多三位有效数字，千为 `k`，百万为 `M`，十亿为 `B`
（`1200` → `1.2k`、`12.34` → `12.3`、`3.14159` → `3.14`），使用真正的负号。发送 `last`、`total` 或某个点的
`title` 以你自己的方式打印值。

当每一段都足够长以与圆端一起保持其间隙时，环形图的段采用圆端；其中一个细片会让它们全部变成方形，
所以小份额永远不会显得比实际更大。单独一段是一个完整的环。

注意，构建器把 `series` 条目作为 `{ value, label }` 对象发送。你传给 `tern.ui.node` 的 Luau 表格
也必须使用这些字段名：位置式 `{ label, value }` 对只通过 `tern.ui.bars`/`spark` 有效。

`min`、`max`、`marks` 和序列 `tone` 是较新的：较旧的 Tern 忽略它们（没有刻度，自动值域）。

```lua
local ui = tern.ui

local latency = { 2, 4, 3, 6, 5, 8, 7, 9, 6, 4, 7, 10, 8, 6, 9 }
local series = {}
for i, v in latency do
	series[i] = { value = v }
end

return ui.col({
	ui.node("chart", {
		kind = "bars",
		size = "sm",
		series = {
			{ value = 3, label = "Mon" }, { value = 7, label = "Tue" }, { value = 5, label = "Wed" },
			{ value = 9, label = "Thu" }, { value = 4, label = "Fri" }, { value = 1, label = "Sat" },
			{ value = 2, label = "Sun" },
		},
	}),
	ui.node("chart", { kind = "spark", token = "success", series = series, summary = "p95 latency, last 15 min" }),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-chart.light.png" srcset="/figures/elements-motion-chart.light.png 2x" alt="一个小柱状图，七根高度不等的强调色柱；下方是一个绿色迷你条形图，十五根细条，摘要为 p95 latency, last 15 min">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-chart.dark.png" srcset="/figures/elements-motion-chart.dark.png 2x" alt="一个小柱状图，七根高度不等的强调色柱；下方是一个绿色迷你条形图，十五根细条，摘要为 p95 latency, last 15 min">
<figcaption>一个 <code>sm</code> 柱状图和一个带 <code>token</code> 与 <code>summary</code> 的 spark。</figcaption>
</figure>

线、区域和环形图：

```lua
local ui = tern.ui

return ui.col({
	-- One series: points are numbers or { value, label?, title? }; a point without a value is a gap.
	ui.node("chart", {
		kind = "line",
		unit = "ms",
		labels = { "Mon", "", "", "", "Wed", "", "", "", "", "Fri", "", "", "", "Sun" },
		series = state.latency, -- 14 numbers
		summary = "p95 latency, last 7 days",
	}),
	-- Several series share the labels and the domain.
	ui.node("chart", {
		kind = "line",
		unit = "ms",
		labels = state.days,
		series = {
			{ label = "p50", values = state.p50 },
			{ label = "p95", token = "pending", values = state.p95 },
			{ label = "p99", token = "warning", values = state.p99 },
		},
	}),
	ui.node("chart", {
		kind = "donut",
		caption = "requests",
		series = {
			{ label = "api", value = 552 },
			{ label = "web", value = 288 },
			{ label = "worker", value = 216 },
			{ label = "cron", value = 144 },
		},
	}),
})
```

TSX 中的相同写法：

```tsx
<col>
   <chart kind="line" unit="ms" labels={days} series={latency} summary="p95 latency, last 7 days" />
   <chart
      kind="line"
      unit="ms"
      labels={days}
      series={[
         { label: 'p50', values: p50 },
         { label: 'p95', token: 'pending', values: p95 },
         { label: 'p99', token: 'warning', values: p99 },
      ]}
   />
   <chart kind="donut" caption="requests" series={byService} />
</col>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-chart-line.light.png" srcset="/figures/elements-motion-chart-line.light.png 2x" alt="三个折线图。一条蓝色线在淡淡的虚线网格线之间升起，覆盖在柔和的蓝色区域上，下方为 Mon Wed Fri Sun，其最后一个点是一个点，右侧标注 182 ms；一个小绿色线标注 66 req/s，带小时标签；一个高线在三月有一个间隙，一条 75% 处的绿色虚线目标线及其最后值 79%">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-chart-line.dark.png" srcset="/figures/elements-motion-chart-line.dark.png 2x" alt="三个折线图。一条蓝色线在淡淡的虚线网格线之间升起，覆盖在柔和的蓝色区域上，下方为 Mon Wed Fri Sun，其最后一个点是一个点，右侧标注 182 ms；一个小绿色线标注 66 req/s，带小时标签；一个高线在三月有一个间隙，一条 75% 处的绿色虚线目标线及其最后值 79%">
<figcaption>一个 <code>md</code> 的 <code>line</code> 带 <code>unit</code>，一个 <code>sm</code> 的带 <code>token</code>，以及一个 <code>lg</code> 的带间隙（<code>null</code>）、固定 <code>max</code> 和刻度。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-chart-area.light.png" srcset="/figures/elements-motion-chart-area.light.png 2x" alt="一个磁盘使用面积图，其线下方以蓝色填充，20 GB 处有一条橙色虚线配额线，最后值 24.8 GB；下方是一个小的读和写面积图，带图例片，每个序列用各自的颜色填充">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-chart-area.dark.png" srcset="/figures/elements-motion-chart-area.dark.png 2x" alt="一个磁盘使用面积图，其线下方以蓝色填充，20 GB 处有一条橙色虚线配额线，最后值 24.8 GB；下方是一个小的读和写面积图，带图例片，每个序列用各自的颜色填充">
<figcaption>一个带警告刻度的 <code>area</code>，以及一个两个序列的 <code>sm</code> 面积图。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-chart-series.light.png" srcset="/figures/elements-motion-chart-series.light.png 2x" alt="图例片 p50、p95 和 p99 位于三条蓝、紫、琥珀色线之上，覆盖在虚线网格线上，下方为 Mon Wed Fri Sun；下方是一个高的图表，按发行版显示通过、跳过和失败的测试，颜色为绿、灰和红，失败线提前结束一个发行版">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-chart-series.dark.png" srcset="/figures/elements-motion-chart-series.dark.png 2x" alt="图例片 p50、p95 和 p99 位于三条蓝、紫、琥珀色线之上，覆盖在虚线网格线上，下方为 Mon Wed Fri Sun；下方是一个高的图表，按发行版显示通过、跳过和失败的测试，颜色为绿、灰和红，失败线提前结束一个发行版">
<figcaption>多个序列：图例片在顶部，一个值域，每条线末端有一个点。在 <code>lg</code> 下，最后值为 <code>null</code> 的序列提前结束。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-chart-donut.light.png" srcset="/figures/elements-motion-chart-donut.light.png 2x" alt="三个环形图。一个环分为蓝、紫、琥珀和绿色，段之间有小间隙，中间为 1.2k requests，图例为 api 552、web 288、worker 216、cron 144；一个小磁盘使用环中间为 64 GB；一个大 token 环中间为 882k">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-chart-donut.dark.png" srcset="/figures/elements-motion-chart-donut.dark.png 2x" alt="三个环形图。一个环分为蓝、紫、琥珀和绿色，段之间有小间隙，中间为 1.2k requests，图例为 api 552、web 288、worker 216、cron 144；一个小磁盘使用环中间为 64 GB；一个大 token 环中间为 882k">
<figcaption>一个 <code>md</code> 的 <code>donut</code> 带 <code>caption</code>，一个 <code>sm</code> 的带自己的 <code>total</code> 和 token，以及一个 <code>lg</code> 的。</figcaption>
</figure>

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。指向图表只显示工具提示。

**键盘：** 图表从不获取按键。程序拥有数据：发送新的 `series`（和 `labels`）来移动
图表；相同的形状保持其已绘制的部分并就地更新。

**样式：**

```html
<div class="sf sf-chart" data-id="…" data-kind="heatmap" data-size="md" role="figure" style="--chart-c: …">
	<div class="hm">
		<div class="mls"><span class="ml" style="--at: 4">Feb</span>…</div>
		<div class="grid">
			<div class="rls"><span class="rl">Mon</span>…</div>
			<div class="wk" style="--x: 0"><span class="c" data-l="3" title="Jan 3: 12 runs"></span>…</div>
			…
		</div>
	</div>
	<!-- bars / spark: <div class="bars"><span class="b" style="--v: 0.5; --x: 0" title="Mon"></span>…<span class="mk" style="--v: 0.8" title="Target"></span>…</div> -->
	<div class="sum">412 runs this year</div>
</div>
<div class="sf sf-chart" data-id="…" data-kind="line" data-size="md" role="figure" aria-label="…" style="--chart-c: …">
	<div class="lg"><span class="lgi" style="--sc: …"><i class="dot"></i><span class="t">p50</span></span>…</div>
	<div class="ln">
		<div class="pc">
			<div class="plot">
				<div class="gl" aria-hidden="true"><i class="g" style="--g: 0"></i>…</div>
				<svg class="sv" aria-hidden="true" viewBox="0 0 W H" preserveAspectRatio="none">
					<defs class="df"><linearGradient class="ag" id="ga0"><stop class="s0"/><stop class="s1"/></linearGradient></defs>
					<g class="se" style="--sc: …; --i: 0"><path class="fa"/><path class="st"/></g>
				</svg>
				<span class="end" style="--sc: …; --x: 1; --v: 0.91"></span>
				<div class="ov">
					<span class="col" title="Mon · 50 ms" style="--x0: 0; --x1: 0.04; --px: 0"><i class="vl"></i><i class="pd" style="--sc: …; --v: 0.25"></i></span>…
					<span class="mk" style="--v: …"></span>…
				</div>
			</div>
			<div class="xl" aria-hidden="true"><span class="x s" style="--x: 0">Mon</span>…</div>
		</div>
		<div class="sd"><span class="lv" style="--v: 0.91">182 ms</span></div>
	</div>
	<div class="sum">…</div>
</div>
<div class="sf sf-chart" data-kind="donut" …>
	<div class="dn">
		<div class="fig">
			<div class="ring">
				<svg class="dv rd" viewBox="0 0 100 100"><circle class="tr"/><circle class="sg" title="api · 552 · 46%" style="--sc: …"/>…</svg>
				<div class="ctr"><span class="tot">1.2k</span></div>
			</div>
			<span class="cap">requests</span>
		</div>
		<div class="leg"><div class="lr" title="…" style="--sc: …"><i class="dot"></i><span class="t">api</span><span class="v">552</span></div>…</div>
	</div>
</div>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-chart` |
| 类型 / 大小 | `.sf-chart[data-kind='spark']`、`.sf-chart[data-size='sm']` |
| 热力图框、月份标签 | `.sf-chart .hm`、`.mls`、`.ml`（内部，可能变化） |
| 网格、行标签、列 | `.sf-chart .grid`、`.rls`、`.rl`、`.wk`（内部，可能变化） |
| 按级别的单元 | `.sf-chart .c[data-l='0'…'4']`、`.c[data-l='n']`（内部，可能变化） |
| 柱框、柱 | `.sf-chart .bars`、`.sf-chart .b`（内部，可能变化） |
| 参考线（刻度） | `.sf-chart .mk`（内部，可能变化） |
| 图例片（多个序列） | `.sf-chart .lg`、`.lgi`、`.lgi .dot`、`.lgi .t`（内部，可能变化） |
| 绘图框、网格线 | `.sf-chart .plot`、`.gl`、`.g`（内部，可能变化） |
| 某个序列的线、区域 | `.sf-chart .se .st`、`.se .fa`；其渐变止点 `.ag .s0`、`.s1`（内部，可能变化） |
| 末端点、最后值 | `.sf-chart .end`、`.sf-chart .lv`（内部，可能变化） |
| 悬停带、其细线和点 | `.sf-chart .col`、`.col .vl`、`.col .pd`（内部，可能变化） |
| X 标签 | `.sf-chart .xl .x`（第一个 `.x.s`，最后 `.x.e`）（内部，可能变化） |
| 环形环、轨道、段 | `.sf-chart .dv`、`.dv .tr`、`.dv .sg`（`.dv.rd`：圆端）（内部，可能变化） |
| 环形总数、标题 | `.sf-chart .tot`、`.sf-chart .cap`（内部，可能变化） |
| 环形图例行、标签、值 | `.sf-chart .lr`、`.lr .t`、`.lr .v`（内部，可能变化） |
| 摘要 | `.sf-chart .sum`（内部，可能变化） |

变量：`--chart-c`（填充，第一个序列的颜色）、`--chart-2` … `--chart-10`（后续序列和
段取用的调色板）、`--sc`（某个序列或段的颜色，在其部分上）、`--cell` 和 `--gap`（热力图单元大小和
间距）、`--p`（单元按级别的填充百分比）、`--at`（月份标签的列）、`--x`（列或柱索引，
用于错开；在线 0–1 横跨绘图）、`--v`（柱的高度或点在绘图中的位置，作为
分数）、`--i`（序列或段的索引，用于错开）、`--ph`（绘图的高度）和 `--ring`（
环形图的直径），位于 `.sf-chart` 上。从角色样式表设置 `--ph` 或 `--ring`，在三种大小之间给图表定尺寸。

Keyframes：`omp-cell` 让每个热力图列淡入，每列错开 8 ms。`omp-bar` 让每根柱从
底部增长 0.6 s，首次绘制时每根柱错开 20 ms（上限 24）；后来添加的柱立即进入，
保留的柱缓动到新高度（`transition: height 0.3s`）。`sf-chart-draw` 绘制每条线（0.9 s，每
序列 90 ms）；`sf-chart-fade` 淡入区域、图例片、最后值、环形段（相隔 60 ms）
及其图例行（相隔 50 ms）；`sf-chart-pop` 在 0.6 s 后弹出每个末端点；`sf-chart-spin` 让环形图
旋转到位（0.7 s）。因为 Tern 在每次变化时重建热力图，其入场在其 props 变化时重放；
其他类型每种形状播放一次。图表规则位于 `omp-panels.css` 中并适用于每个界面。

```lua
local ui = tern.ui

return ui.node("chart", {
	kind = "heatmap",
	token = "success",
	rows = { "Mon", "", "Wed", "", "Fri", "", "" },
	cols = {
		{ at = 0, label = "Sep" }, { at = 4, label = "Oct" }, { at = 9, label = "Nov" },
		{ at = 13, label = "Dec" }, { at = 17, label = "Jan" },
	},
	cells = state.cells, -- 7 rows × N weeks of 0–1
	tips = state.tips,
	summary = string.format("%d deploys", state.count),
})
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-heatmap.light.png" srcset="/figures/elements-motion-heatmap.light.png 2x" alt="一个 7 行 20 列的热力图，用四种深浅的绿色覆盖在空灰色单元上，上方有 Sep 到 Jan 的月份标签，左侧有 Mon、Wed 和 Fri 的行标签，下方摘要为 412 deploys；最后一列的最后两个单元缺失">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-heatmap.dark.png" srcset="/figures/elements-motion-heatmap.dark.png 2x" alt="一个 7 行 20 列的热力图，用四种深浅的绿色覆盖在空灰色单元上，上方有 Sep 到 Jan 的月份标签，左侧有 Mon、Wed 和 Fri 的行标签，下方摘要为 412 deploys；最后一列的最后两个单元缺失">
<figcaption>二十周，默认 <code>md</code> 大小。一个 <code>null</code> 单元（<code>data-l="n"</code>）不绘制任何东西，如最后一列所示。</figcaption>
</figure>

## `effort`

omp 的 composer 片的思考强度字形。它是为 omp 构建的，但任何插件都可以显示它。它绘制一个
14 px 的环，顺时针每级填充六分之一，用该级别的颜色。在 `max` 时环闭合并
"着火"：一簇火焰从其上燃起，里面有余烬，两者都闪烁。任何其他级别（例如
`auto` 在它解析之前）绘制一个虚线空环并设置类 `unknown`。

当级别变化时，弧扫到新的填充，火焰交叉淡变（CSS 过渡）。首次显示时
弧在 0.6 s 内从空扫过。在减弱动效、`.sf-still` 或 `.sf-paused` 下，火焰保持静止。
在减弱动效下也没有扫过。

**构建它：** `tern.ui.node("effort", { level = "high" })`。

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `level` | `"off"` \| `"minimal"` \| `"low"` \| `"medium"` \| `"high"` \| `"xhigh"` \| `"max"` | 无 | 梯级：0/6 到 6/6。其他任何值都是未解析 |
| `aria` | string | `"Thinking effort"` | 无障碍名称 |

| 级别 | 填充 | 弧颜色 |
| --- | --- | --- |
| `off` | 空 | （无弧） |
| `minimal` | 1/6 | `muted` |
| `low` | 2/6 | `info` |
| `medium` | 3/6 | `accent` |
| `high` | 4/6 | `warning` |
| `xhigh` | 5/6 | `error` |
| `max` | 满，着火 | `error`（混入火焰中） |

颜色是 span token 颜色（`--sf-c-<token>`）。在 `max` 时轨道和弧淡出，一个用火焰
渐变描边的环取而代之。该节点具有 `role="meter"`、`aria-valuemin` 0、`aria-valuemax` 6、`aria-valuenow`
为梯级（未解析时为 0）以及 `aria-valuetext` 为级别。

**子节点：** 无（被忽略）。

**事件：** 自身没有；`actions` 的用法与任何节点相同。

**样式：**

```html
<span class="sf sf-effort" data-id="…" data-level="max" role="meter" aria-valuenow="6" aria-valuetext="max">
	<svg class="sf-eff" viewBox="0 0 16 16" aria-hidden="true">
		<defs><linearGradient id="fire"><stop class="lo"/><stop class="hi"/></linearGradient></defs>
		<path class="crown"/>
		<circle class="track"/>
		<circle class="arc"/>
		<circle class="blaze"/>
		<path class="ember"/>
	</svg>
</span>
```

| 目标 | 选择器 |
| --- | --- |
| 该节点 | `.sf-effort` |
| 按级别 | `.sf-effort[data-level='high']` |
| 未解析 | `.sf-effort.unknown` |
| 字形 | `.sf-eff`（内部，可能变化） |
| 环轨道、级别弧 | `.sf-eff .track`、`.sf-eff .arc`（内部，可能变化） |
| 火焰：燃烧环、火焰、余烬 | `.sf-eff .blaze`、`.sf-eff .crown`、`.sf-eff .ember`（内部，可能变化） |
| 火焰渐变止点 | `.sf-eff .lo`、`.sf-eff .hi`（内部，可能变化） |

变量：`--fire`（渐变的低止点，由 `--bad` 混合而来）和 `--fire-hi`（高
止点，`#ffc24a`）。轨道是 `--l3`。Keyframes：`sf-flame`（火焰冠，1.4 s）和 `sf-ember`（0.9 s，
alternate），两者都在级别达到 `max` 后 0.5 s 开始。

```lua
local ui = tern.ui

local levels = { "off", "minimal", "low", "medium", "high", "xhigh", "max", "auto" }
local cells = {}
for i, level in levels do
	cells[i] = ui.node("col", { gap = "xs", align = "center" }, {
		ui.node("effort", { level = level }),
		ui.text({ ui.span(level, "dim") }),
	})
end
return ui.node("row", { gap = "lg" }, cells)
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/elements-motion-effort.light.png" srcset="/figures/elements-motion-effort.light.png 2x" alt="八个 14 px 的 effort 字形，每个在其级别名称上方：off 是一个空环；minimal 到 xhigh 用灰、青、蓝、琥珀和红填充一到六分之五；max 是一个橙色环，火焰从其上燃起，里面有余烬；auto 是一个虚线空环">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/elements-motion-effort.dark.png" srcset="/figures/elements-motion-effort.dark.png 2x" alt="八个 14 px 的 effort 字形，每个在其级别名称上方：off 是一个空环；minimal 到 xhigh 用灰、青、蓝、琥珀和红填充一到六分之五；max 是一个橙色环，火焰从其上燃起，里面有余烬；auto 是一个虚线空环">
<figcaption>每个梯级，以及作为未解析级别的 <code>auto</code>。</figcaption>
</figure>

## 相关页面

- [元素](index.md)：通用 props 和完整的类型索引。
- [文本](text.md)：span token 和 `fx = "shimmer"` span 效果。
- [为视图设置样式](../styles/index.md)：样式表、钩子和状态类如 `.sf-still`。
- [变量](../styles/variables.md)：`--accent`、`--t1`…`--t4`、`--l1`…`--l3`、tone 颜色。
- [支持的 CSS](../styles/css.md)：`@keyframes`、动画和过渡支持。