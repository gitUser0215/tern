# CSS 变量

你插件的样式表与 Tern 使用同一套调色板绘制。为每种颜色、线条、圆角、字体和
栅格长度使用 CSS 自定义属性，而不是硬编码的值。这样你的视图就会跟随用户的
主题、浅色与深色外观、对比度与透明度设置以及字号，而无需任何额外工作。

本页列出插件样式表可以读取的每一个自定义属性，按家族分组。对每一项，它给出
定义它的作用域，以及你能否依赖它。关于样式表如何加载与层叠，见
[为视图设置样式](index.md)。关于 Tern 支持的 CSS 语法（`var()`、
`light-dark()`、相对颜色、`color-mix()`），见[支持的 CSS](css.md)。

## 这些值来自哪里

三层设置这些变量。每一层覆盖它之前的那一层：

1. **套件默认值。** `theme.css` 样式表在 `:root` 上定义设计令牌。`highlight.css`
   添加 `--tk-*` 语法颜色。`termview.css` 添加终端的 `--tv-*` 和 `--ansi*`
   颜色。`surface.css` 添加界面色调和 span 颜色（`--sf-*`）。
2. **Tern 应用的主题。** 对于选定的主题变体，Tern 把这些属性内联写在根元素上：
   `--ink`、`--t1`…`--t4`、
   `--accent`、`--accent-ink`、`--accent-fill`、`--a1`、`--a2`、`--grad-ink`、`--ok`、`--ok-fill`、`--bad`、
   `--bad-fill`、`--warn`、`--live`、`--live-fill`、`--card`、`--raise`、`--code-bg`、`--tbl-head`、`--tv-bg`、
   `--tv-fg`、`--tv-cur`、`--tv-cur-ink`、`--tv-sel-a`、`--tv-sel-b`、`--ansi0`…`--ansi15`、主题的
   `--omp-<token>` 颜色，以及内部的 `--tn-*` 通道。随后 `html.tn-themed`
   （`themes.css`）由这些值派生出
   `--page`、`--panel`、`--l1`…`--l4`、`--ink2`…`--ink4`、`--chip-bg`、`--well-line`、`--pop-bg`、
   `--topbar-bg`、`--sf-neutral` 和 `--tv-sel`。用户的
   [CSS 主题](../guides/themes.md#css-themes)把其规则铺在所有这一切之上，每条声明都是
   `!important`，并且位于插件添加的每个样式表之后。
3. **界面视图。** 在每个区域元素（`.sf-main`、`.sf-dock`、`.sf-layer`）上，视图
   设置栅格度量 `--sf-zoom`、`--sf-fs`、`--sf-lh` 和 `--sf-cw`，以及标签页宽度
   `--sf-tab`。

因此下面套件表中的值是**默认值**。在 Tern 主题之下，第 2 层的变量持有该主题
的颜色。变量名称不会改变，所以请读取名称，绝不要复制十六进制值。

## 浅色与深色

套件的 `:root` 设置 `color-scheme: light`，而 `[data-theme='dark']`（Tern 在
根元素上设置）设置 `color-scheme: dark`。大多数颜色令牌写成
`light-dark(<light>, <dark>)`，因此每一个都会为所显示的外观解析。令牌不需要
深色模式的规则。当你需要自己的两面颜色时，也照同样方式书写：

```css
.sf-card[data-role='plugin.deploy.summary'] {
	background: light-dark(rgb(from var(--accent) r g b/6%), rgb(from var(--accent) r g b/12%));
}
```

要在选择器中直接指向深色外观，请使用 `[data-theme='dark'] .your-selector`。
主题写入的颜色已经为所显示的变体解析好了（每个外观一个值），因此第 2 层的
变量是普通颜色，而不是 `light-dark()` 对。

套件中的深色模式是扁平的。`[data-theme='dark']` 用细线与阴影值替换
`--sheet-rim`、`--sheet-in` 和 `--sheet-drop`，并设置 `--cv-glow: none`。

有两个系统设置以 `!important` 覆盖令牌（`motion.css`）：

- `prefers-contrast: more` 把 `--t1`…`--t4` 设为接近黑/白的层级，并加深
  `--l1`…`--l3`。
- `prefers-reduced-transparency: reduce` 让 `--page`、`--panel`、`--pop-bg`、`--xp-bg`、`--topbar-bg`、
  `--tile-a`、`--tile-b`、`--sheet-a` 和 `--sheet-b` 变为不透明。

因为这些覆盖都通过变量进行，所以当你的样式表读取这些令牌时就会跟随它们。

## 带回退值读取变量

`var(--name, fallback)` 在 `--name` 未在该元素上定义时使用回退值。对只在某些
上下文中存在的每个变量都使用回退值：区域之外的栅格度量、上下文填充，以及本页
标记为内部的任何东西。

```css
/* the terminal font size inside a surface region, 12px elsewhere */
.sf-text[data-role='plugin.logs.line'] {
	font-size: var(--sf-fs, 12px);
}

/* a card tint if one is set, else the card background */
.sf-card[data-role='plugin.ci.state'] {
	background: var(--sf-tint-success, var(--sf-card-bg));
}
```

回退值可以嵌套。Tern 自己的规则就是这样做的，例如区域的文本颜色是
`var(--tv-fg, var(--t1))`。

要得到某个令牌的半透明版本，请使用相对颜色。不要再用第二个变量：

```css
.sf-row[data-role='plugin.ci.failed'] {
	background: rgb(from var(--bad) r g b/10%);
	box-shadow: inset 2px 0 0 var(--bad);
}
```

## 稳定性

| 标记 | 含义 |
| --- | --- |
| **stable** | 属于主题契约的一部分。每个主题都会设置或派生它。可以安全地从插件样式表读取。 |
| **stable, read-only** | 可以安全读取。Tern 按区域或元素写入它，因此你设置的值会被覆盖或没有效果。 |
| **context** | 只定义在某些上下文中（某个特定元素、你自己设置的变量）。始终带回退值读取它。 |
| **internal** | 供 Tern 自身 chrome 或某种类型的渲染器使用的布局管线。记录下来以便你能识别它。它可能在版本之间改变或消失。 |

## 套件令牌：文本与线条

在 `theme.css` 的 `:root` 上定义。这些是你最常使用的令牌。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-variables-kit.light.png" srcset="/figures/styles-variables-kit.light.png 2x" alt="套件颜色令牌的色块：文本与线条层级、强调色与状态色、承载白色文本的填充，以及界面背景">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-variables-kit.dark.png" srcset="/figures/styles-variables-kit.dark.png 2x" alt="套件颜色令牌的色块：文本与线条层级、强调色与状态色、承载白色文本的填充，以及界面背景">
<figcaption>每个单元格都是界面中的 <code>background: var(--name)</code>：套件默认值，浅色与深色。Tern 主题会替换第 2 层的值。</figcaption>
</figure>

| 变量 | 它是什么 | 浅色/深色默认值 | 主题 | 稳定性 |
| --- | --- | --- | --- | --- |
| `--t1` | 主要文本。 | `#1b1c20` / `#ededed` | set（主题墨色） | stable |
| `--t2` | 次要文本。 | `#55575f` / `#a1a1a1` | set | stable |
| `--t3` | 元信息文本：标签、提示。 | `#6a6c74` / `#8a8a92` | set | stable |
| `--t4` | 微弱文本：禁用、占位符。 | `#b3b5bb` / `#55555c` | set | stable |
| `--ink` | 主题的墨色（默认与 `--t1` 相同）。 | `#1b1c20` / `#ededed` | set | stable |
| `--ink2` | 66% 的墨色（套件深色默认中为 70%）。 | 半透明墨色 | 由 `--ink` 派生 | stable |
| `--ink3` | 44% 的墨色（深色为 42%）。 | 半透明墨色 | derived | stable |
| `--ink4` | 14% 的墨色。 | 半透明墨色 | derived | stable |
| `--l1` | 细线，最淡的填充（悬停行、芯片）。 | 6% 墨色 / 7% 白色 | derived（6% 的 `--ink`） | stable |
| `--l2` | 细线，边框。 | 9% / 10% | derived（9%） | stable |
| `--l3` | 强边框。 | 14% / 15% | derived（14%） | stable |
| `--l4` | 最强的线条。 | 22% / 24% | derived（22%） | stable |

`prefers-contrast: more` 覆盖 `--t1`…`--t4` 和 `--l1`…`--l3`。

## 套件令牌：强调色与状态

| 变量 | 它是什么 | 浅色/深色默认值 | 主题 | 稳定性 |
| --- | --- | --- | --- | --- |
| `--accent` | 用于圆环、着色、链接、选中标记的强调色。 | `#3d6fff` / `#5a8cff` | set | stable |
| `--accent-ink` | 用作文本颜色的强调色（在界面上可读）。 | `#2448c4` / `#9dbcff` | set | stable |
| `--accent-fill` | 涂在白色文本或字形之下的强调色（填充徽章、对勾）。在两种外观下与 `#fff` 的对比度至少为 4.5:1。 | `#2f63f0` / `#2a5fe0` | set | stable |
| `--a1`、`--a2` | 品牌渐变的两端。 | `#44cfff`、`#3b6cff` | set | stable |
| `--grad` | `linear-gradient(135deg, var(--a1), var(--a2))`。 | — | 跟随 `--a1`/`--a2` | stable |
| `--grad-ink` | 在 `--grad` 上清晰可读的文本颜色。 | `#05070b` | set | stable |
| `--ok` | 成功。 | `#2fae74` / `#3ecf8e` | set | stable |
| `--warn` | 警告。 | `#d98a0b` / `#f5a524` | set | stable |
| `--bad` | 错误、破坏性。 | `#e5484d` / `#ff6166` | set | stable |
| `--live` | 运行中、待处理、活跃活动（紫色）。 | `#a86af4` | set | stable |
| `--ok-fill` | 加深以承载白色文本的 `--ok`。 | `#167a4d` / `#137348` | set（对比度校正） | stable |
| `--bad-fill` | 用于白色文本的 `--bad`。 | `#bf3038` / `#b52c35` | set | stable |
| `--live-fill` | 用于白色文本的 `--live`。 | `#7540bd` / `#6d37b5` | set | stable |
| `--ink-pen` | 橙色笔颜色（Tern 用它表示用户自己的消息）。 | `#e8552d` / `#ff7040` | 主题不设置 | stable |
| `--ink-pen-fill` | 用于白色文本的 `--ink-pen`。 | `#b43f1e` / `#a9391b` | 不设置 | stable |

文本、图标、圆环和着色使用普通颜色（`rgb(from var(--ok) r g b/12%)`）。`*-fill`
颜色只用于承载白色文本的背景。

## 套件令牌：界面与材质

| 变量 | 它是什么 | 浅色/深色默认值 | 主题 | 稳定性 |
| --- | --- | --- | --- | --- |
| `--page` | 面板之后的窗口背景。 | `#efefec` / `#08080a` | 由主题的页面颜色派生；在玻璃窗口中半透明 | stable |
| `--panel` | 面板背景。在主题之下，为终端背景。 | `#fbfbfa` / `#0f0f12` | `var(--tv-bg)`（玻璃窗口中半透明） | stable |
| `--card` | 卡片背景。 | `#ffffff` / `#161619` | set | stable |
| `--raise` | 凸起控件的背景。 | `#f4f4f2` / `#1d1d21` | set | stable |
| `--code-bg` | 代码块背景。 | `#f8f8f6` / `#0c0c0d` | set | stable |
| `--tbl-head` | 表格表头背景。 | `#fafaf9` / `#111113` | set（与 `--code-bg` 相同） | stable |
| `--chip-bg` | 芯片与内联代码的填充。 | 5.5% 墨色 / 7% 白色 | derived | stable |
| `--pop-bg` | 弹窗与菜单背景。 | `rgba(255,255,255,.82)` / `rgba(35,35,39,.98)` | 由主题的弹窗颜色派生 | stable |
| `--well` | 凹陷井的填充。 | 62% 白色 / 3.5% 白色 | 不设置 | stable |
| `--well-line` | 井的细线。 | 6.5% 墨色 / 7.5% 白色 | derived | stable |
| `--glass-hi` | 玻璃上的顶部高光。 | `#fff` / 5% 白色 | 不设置 | stable |
| `--fog` | 不透明的柔和填充。 | `#f3f4f7` / `#0f0f12` | 不设置 | stable |
| `--dim` | 模态表之后的遮罩。 | `rgba(244,244,241,.5)` / `rgba(0,0,0,.55)` | 不设置 | stable |
| `--rail` | 导轨与引导线颜色。 | `rgb(96,120,178)` / `rgb(110,150,255)` | 不设置 | stable |
| `--grid-dot` | 点栅格颜色。 | 10% 墨色 / 6.5% 白色 | 不设置 | stable |
| `--topbar-bg` | 应用顶栏材质。 | 半透明页面 | derived | internal |
| `--sheet-a`、`--sheet-b` | 表背景的两端。 | 半透明白色 / `var(--card)` | 不设置 | internal |
| `--sheet-rim` | 表边框渐变。 | 白色渐变 / 9% 白色细线 | 深色覆盖 | internal |
| `--sheet-in` | 表内高光（box-shadow）。 | — | 深色覆盖 | internal |
| `--sheet-drop` | 表投影（box-shadow）。 | — | 深色覆盖 | internal |
| `--xp-bg` | 展开视图的背衬。 | — | 不设置 | internal |
| `--tile-a`、`--tile-b` | 画廊磁贴背景的两端。 | — | 不设置 | internal |
| `--cv-base`、`--cv-glow` | 画布基色及其环境辉光（深色中为 `none`）。 | — | 不设置 | internal |

## 套件令牌：形状、字体、动态、布局

| 变量 | 它是什么 | 值 | 稳定性 |
| --- | --- | --- | --- |
| `--r-chip` | 芯片与标签的圆角。 | `6px` | stable |
| `--r-ctl` | 控件（按钮、输入框）的圆角。 | `8px` | stable |
| `--r-card` | 卡片的圆角。 | `12px` | stable |
| `--r-panel` | 面板与表的圆角。 | `16px` | stable |
| `--sans` | UI 字体栈。 | `'Geist', -apple-system, 'SF Pro Text', system-ui, sans-serif` | stable |
| `--mono` | 等宽字体栈。 | `'Ioskeley Mono Term', ui-monospace, 'SF Mono', SFMono-Regular, Menlo, monospace` | stable |
| `--hand` | 手写字体栈。 | `'Excalifont', 'Bradley Hand', 'Segoe Print', cursive` | stable |
| `--ease` | 通用缓动。 | `cubic-bezier(0.2, 0.7, 0.2, 1)` | stable |
| `--out` | 进入时的缓出。 | `cubic-bezier(0.16, 1, 0.3, 1)` | stable |
| `--top`、`--side` | 套件应用外壳的顶栏高度和侧栏宽度（`56px`、`244px`；1360px 以下为 `224px`，带 `html.side-collapsed` 时为 `0px`）。 | — | internal |
| `--W`、`--H`、`--tw`、`--th`、`--CW`、`--CH` | 套件画廊与画布的尺寸。 | — | internal |

界面区域会设置自己的字体。其 `font-family` 是 `var(--tv-font, var(--mono))`，
字号是 `--sf-fs`，因此在等宽视图中，`--sans` 用于你刻意与终端字体区分开的
文本。以 `font: "sans"` 打开的界面区域（类 `sf-sans`，见
[界面](../protocol/surfaces.md#open-and-close)）则是
`400 13px/18px var(--sans)`，机器字符串使用 `--mono`；在那里，只对你刻意与
UI 字体区分开的内容设置字体。

在 `prefers-reduced-motion: reduce` 下，套件把每个动画和过渡的持续时间设为
`0s`。缓动变量保持其值。

## 语法高亮令牌

在 `highlight.css` 的 `:root` 上定义。高亮的代码（`code`、`diff` 和 `md`
类型）用 `.tk-<name>` 类标记令牌，每个类读取对应的变量。

| 变量 | 类 | 浅色/深色默认值 | 稳定性 |
| --- | --- | --- | --- |
| `--tk-comment` | `.tk-comment` | `var(--t3)` | stable |
| `--tk-doc` | `.tk-doc` | `#35726b` / `#7bb9b0` | stable |
| `--tk-keyword` | `.tk-keyword` | `#8a3fd6` / `#c29bff` | stable |
| `--tk-function` | `.tk-function` | `#2448c4` / `#8fb6ff` | stable |
| `--tk-macro` | `.tk-macro` | `#a52a9a` / `#f08ade` | stable |
| `--tk-variable` | `.tk-variable` | `var(--t1)` | stable |
| `--tk-property` | `.tk-property` | `#325a86` / `#a8d1ee` | stable |
| `--tk-string` | `.tk-string` | `#1d7f52` / `#5fd39c` | stable |
| `--tk-escape` | `.tk-escape` | `#055c3e` / `#a0f8c5` | stable |
| `--tk-number` | `.tk-number` | `#b25e00` / `#f5b54a` | stable |
| `--tk-constant` | `.tk-constant` | `#737007` / `#e0da69` | stable |
| `--tk-type` | `.tk-type` | `#0b7894` / `#4fd2ee` | stable |
| `--tk-tag` | `.tk-tag` | `#b63b32` / `#f8907f` | stable |
| `--tk-heading` | `.tk-heading` | `#6744c5` / `#b6a5fd` | stable |
| `--tk-link` | `.tk-link` | `#0070a6` / `#6fc1f6` | stable |
| `--tk-operator` | `.tk-operator` | `#c2335f` / `#ff8db2` | stable |
| `--tk-punct` | `.tk-punct` | `var(--t2)` | stable |
| `--tk-inserted` | `.tk-inserted` | `var(--ok)` | stable |
| `--tk-deleted` | `.tk-deleted` | `var(--bad)` | stable |

要仅在你的区块中重新着色高亮，请在一个限定作用域的选择器上设置这些变量：

```css
[data-surface='plugin.notes.main'] {
	--tk-keyword: var(--accent-ink);
	--tk-string: var(--ok);
}
```

## 终端令牌

在 `termview.css` 的 `:root` 上定义。主题在根元素上覆盖它们。界面区域读取
它们作为自己的文本颜色和字体。当视图的一部分应当看起来像终端栅格时，使用
它们。

| 变量 | 它是什么 | 浅色/深色默认值 | 主题 | 稳定性 |
| --- | --- | --- | --- | --- |
| `--tv-font` | 终端字体族。 | `var(--mono)` | Tern 依据用户的字体设置在舞台与 peek 根上内联设置它 | stable |
| `--tv-bg` | 终端背景。 | `#fcfcfb` / `#0b0b0c` | set | stable |
| `--tv-fg` | 终端前景。 | `#1f2126` / `#e4e4e7` | set | stable |
| `--tv-cur` | 光标颜色。 | `#2b2d33` / `#e4e4e7` | set | stable |
| `--tv-cur-ink` | 光标下的文本。 | `#fcfcfb` / `#0b0b0c` | set | stable |
| `--tv-sel` | 选择填充。 | 20% / 32% 的强调色 | 由主题的选择颜色派生（22% / 34%） | stable |
| `--tv-sel-a`、`--tv-sel-b` | 选择晕染的上端与下端。设置后，它们替换扁平的 `--tv-sel`。 | 未定义 | set | context |
| `--tv-m1` | 搜索匹配高亮（标记组 1）。 | 42% / 34% 的琥珀色 | 不设置 | stable |
| `--tv-m2` | 当前匹配高亮（标记组 2）。 | 26% / 34% 的强调色 | 跟随主题的 `--accent` | stable |
| `--tv-m3` | 标记组 3。 | 24% / 32% 的 `--live` | 跟随主题的 `--live` | stable |
| `--ansi0` … `--ansi15` | 16 种 ANSI 颜色：0–7 为普通（黑、红、绿、黄、蓝、品红、青、白），8–15 为亮色。 | Tern 自己的调色板（`--ansi1` 为 `#cf3a3f` / `#ff6166`） | 由主题设置 | stable |
| `--tv-contrast` | 自动文本对比度校正的最低 WCAG 比率。 | 未定义 | 由“minimum contrast”选项设置 | internal |

ANSI 颜色是主题的真实调色板。要让插件颜色与 shell 程序打印“红色”时相匹配，
请使用 `var(--ansi1)`。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-variables-terminal.light.png" srcset="/figures/styles-variables-terminal.light.png 2x" alt="终端令牌与十六种 ANSI 颜色的色块">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-variables-terminal.dark.png" srcset="/figures/styles-variables-terminal.dark.png 2x" alt="终端令牌与十六种 ANSI 颜色的色块">
<figcaption><code>termview.css</code> 中 <code>--tv-*</code> 和 <code>--ansi*</code> 的默认值。在 Tern 主题之下，它们持有该主题的颜色。</figcaption>
</figure>

Tern 把以下属性内联写在终端元素 `.tv` 上。它们只在终端窗格内部定义，因此
请带回退值读取它们。

| 变量 | 它是什么 | 稳定性 |
| --- | --- | --- |
| `--tv-fs` | 终端字号，单位为 px。 | internal |
| `--tv-lh` | 终端行高，单位为 px。 | internal |
| `--tv-px`、`--tv-py` | 栅格的水平与垂直内边距。 | internal |
| `--tv-aside` | 停靠在窗格右边缘的表宽度（`prefs` 类型）。在区域内请除以 `--sf-zoom`。 | internal |
| `--tv-dock-h` | 停靠区的高度，位于回滚药丸上。 | internal |

在界面内部，请使用 `--sf-fs`、`--sf-lh` 和 `--sf-cw`，而不是
`--tv-fs`/`--tv-lh`。它们以区域缩放后的 px 为单位，并保持精确。

## 界面栅格度量

每当终端字体、UI 字号、单元格大小或标签页宽度发生变化时，视图就会在每个区域
元素（`.sf-main`、`.sf-dock`、`.sf-layer`）上内联设置它们。它们会继承进每个
节点。

| 变量 | 它是什么 | 稳定性 |
| --- | --- | --- |
| `--sf-fs` | 终端字号，以区域的 px 为单位。区域的 `font-size`（回退 `12px`）。 | stable, read-only |
| `--sf-lh` | 区域的行：终端行高（单元格高度），或 sans 区域（`.sf-sans`）中的 `18px`。区域的 `line-height`（回退 `17px`）。 | stable, read-only |
| `--sf-grid-lh` | 终端行高，在每个区域中；等宽类型（`code`、`diff`、`ansi` 等）在 sans 区域中使用它。 | stable, read-only |
| `--sf-cw` | 终端单元格宽度（栅格字体的一个 `ch`）。 | stable, read-only |
| `--sf-zoom` | 区域的 CSS `zoom`（UI 字号 ÷ 13），一个普通数字。用宿主 px 长度除以它。 | stable, read-only |
| `--sf-tab` | `code`、`diff` 和 Markdown 代码中每个制表位的列数：Tern 的 Tab width 设置，一个供 `tab-size` 使用的普通数字。 | stable, read-only |

Tern 的样式表是为 13px 字体绘制的，每个区域按 UI 字号除以 13 缩放（设置 ›
Appearance；除非用户单独设置，否则就是终端字号）。因此你样式表中的纯 px 会
随视图周围的界面一起缩放。视图写入的终端度量已经除以缩放系数，因此缩放之后
它们在屏幕上恰好准确：当两个尺寸一致时 `--sf-fs` 读作 `13px`，而 `--sf-lh`
和 `--sf-cw` 是以同一设计单位表示的单元格高度和宽度。对应当以终端尺寸阅读的
文本使用 `--sf-fs`，当某个长度必须精确落在栅格上时使用 `--sf-lh` 和 `--sf-cw`。
prop 的长度会编译为这些值：`"40ch"` 变成 `calc(40 * var(--sf-cw))`，
`"10lines"` 变成 `calc(10 * var(--sf-lh))`。

```css
/* a gutter exactly six cells wide, a list exactly eight lines tall */
.sf-row[data-role='plugin.blame.line'] > :first-child {
	width: calc(6 * var(--sf-cw));
}
.sf-list[data-role='plugin.blame.commits'] {
	max-height: calc(8 * var(--sf-lh));
}
```

## 界面节奏与填充

在 `surface.css` 的 `:root` 上定义。

| 变量 | 它是什么 | 浅色/深色默认值 | 稳定性 |
| --- | --- | --- | --- |
| `--sf-block-gap` | `main` 中区块之间的间隔（`.sf-main` 是一个使用此间隔的 flex 列）。 | `16px` | stable |
| `--sf-inner-gap` | 一个区块内部各部分之间的间隔（卡片的主体行）。 | `8px` | stable |
| `--sf-card-bg` | 卡片背景（`.sf-card`）。 | 55% 白色 / 2.8% 白色 | stable |
| `--sf-shade` | 淡淡的阴影填充（代码边栏、卡片头）。 | 2.8% / 3% 的 `--t1` | stable |

节点之间的间距由 Tern 控制。程序从不发送它。要改变区块中的节奏，请在你的
区域上覆盖这些值：

```css
.sf-main[data-surface='plugin.todo.board'] {
	--sf-block-gap: 10px;
	--cn-gap: 10px; /* the Console chat style */
}
```

在 Console 聊天样式下，`main` 用 `--cn-gap`（由 `.sf-chat-console` 设置在
区域上）而不是 `--sf-block-gap` 来隔开其区块，因此两个都要设置。

## 色调颜色

在 `surface.css` 的 `:root` 上定义。

| 变量 | 色调 | 默认值 | 稳定性 |
| --- | --- | --- | --- |
| `--sf-ok` | success | `var(--ok)` | stable |
| `--sf-warn` | warning | `var(--warn)` | stable |
| `--sf-bad` | error | `var(--bad)` | stable |
| `--sf-info` | info | `#0e89a8` / `#35c7e6` | stable |
| `--sf-muted` | muted | `#64666e` / `#939393` | stable |
| `--sf-neutral` | neutral | `#181a2c` / `#fff`；在 Tern 主题下为 `var(--ink)` | stable |
| `--sf-user` | user | `var(--ink-pen)` | stable |
| `--sf-accent` | accent | 未定义（回退到 `--accent`） | context |

### 色调如何解析

每个带 `tone` prop 的节点都会得到 `data-tone="<tone>"`。在 `surface.css` 中，
每种色调在该元素上设置一个变量 `--tc`：

| `[data-tone]` | `--tc` |
| --- | --- |
| `neutral` | `var(--sf-neutral)` |
| `accent` | `var(--sf-accent, var(--accent))` |
| `info` | `var(--sf-info)` |
| `success` | `var(--sf-ok)` |
| `warning` | `var(--sf-warn)` |
| `error` | `var(--sf-bad)` |
| `pending` | `var(--live)` |
| `muted` | `var(--sf-muted)` |
| `user` | `var(--sf-user)` |

每个区域以 `--tc: var(--sf-neutral)` 开始。感知色调的类型用 `--tc` 以及由它
构成的相对颜色来绘制。例如，一个徽章使用 `color: var(--tc)`、
`background: rgb(from var(--tc) r g b/10%)`
和 `box-shadow: inset 0 0 0 1px rgb(from var(--tc) r g b/22%)`。你的样式表也
可以这样做，从而让规则跟随节点所携带的任何色调：

```css
.sf-card[data-role='plugin.ci.job'] {
	border-left: 3px solid var(--tc);
	background: rgb(from var(--tc) r g b/6%);
}
```

要在你的区块中重新设置某一种色调的样式，请覆盖它的来源变量，而不是 `--tc`：

```css
[data-surface='plugin.ci.main'] {
	--sf-warn: var(--ansi3);
}
```

`--tc` 读取是稳定的。只在你确定没有 `data-tone` 的元素上自行设置它。否则
色调规则会在优先级上获胜。

## Span 令牌颜色

在 `surface.css` 的 `:root` 上定义。一个 span 的样式令牌会变成
`.sf-t-<token>` 类。每个带颜色的令牌读取一个 `--sf-c-<token>` 变量，它首先
采用最近的 omp 令牌对应的主题颜色（[主题令牌颜色](#theme-token-colors)），
当主题没有该颜色时则采用 Tern 自己的颜色：

| 变量 | 类 | 默认值 | 稳定性 |
| --- | --- | --- | --- |
| `--sf-c-muted` | `.sf-t-muted` | `--omp-muted`，否则 `var(--t3)` | stable |
| `--sf-c-dim` | `.sf-t-dim` | `--omp-dim`，否则 `var(--t4)` | stable |
| `--sf-c-accent` | `.sf-t-accent` | `--omp-accent`，否则 `var(--accent-ink)` | stable |
| `--sf-c-success` | `.sf-t-success` | `--omp-success`，否则 `var(--ok)` | stable |
| `--sf-c-warning` | `.sf-t-warning` | `--omp-warning`，否则 `var(--warn)` | stable |
| `--sf-c-error` | `.sf-t-error` | `--omp-error`，否则 `var(--bad)` | stable |
| `--sf-c-info` | `.sf-t-info` | `--omp-syntaxType`，否则 `var(--sf-info)` | stable |
| `--sf-c-link` | `.sf-t-link`、`.sf-link` | `--omp-mdLink`、`--omp-accent`，否则 `var(--accent)` | stable |
| `--sf-c-num` | `.sf-t-num` | `--omp-syntaxNumber`，否则 `#b25e00` / `#f5b54a` | stable |
| `--sf-c-path` | `.sf-t-path`（其 `.dir` 部分使用 `--sf-c-muted`） | `--omp-statusLinePath`、`--omp-mdLinkUrl`，否则 `var(--t1)` | stable |
| `--sf-c-key` | `.sf-t-key` | `var(--t2)` | stable |
| `--sf-c-ins` | `.sf-t-ins` | `--omp-toolDiffAdded`、`--omp-success`，否则 `var(--ok)` | stable |
| `--sf-c-del` | `.sf-t-del` | `--omp-toolDiffRemoved`、`--omp-error`，否则 `var(--t3)` | stable |
| `--sf-c-code` | `.sf-t-code` | `--omp-mdCode`，否则 `currentColor` | stable |

其他 span 令牌不使用颜色变量。`strong` 使用 `color: var(--t1)`，粗细为 600。
`em`、`mono`、`icon` 和 `hide` 只设置样式、表格数字、字体或可见性。`mark`
使用 `--sf-mark-bg`，回退为 `rgb(from var(--accent) r g b/16%)`。`typo` 以
`--spelling-error-color`（回退 `#ff3b30`）绘制拼写点。`code` 和 `key` 添加
`--chip-bg`/`--l1` 填充。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-variables-surface.light.png" srcset="/figures/styles-variables-surface.light.png 2x" alt="九种色调的 --tc 与十四种 --sf-c span 令牌颜色的色块">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-variables-surface.dark.png" srcset="/figures/styles-variables-surface.dark.png 2x" alt="九种色调的 --tc 与十四种 --sf-c span 令牌颜色的色块">
<figcaption>上：每个 <code>tone</code> 下 <code>el</code> 上的 <code>var(--tc)</code>。下：<code>var(--sf-c-&lt;token&gt;)</code>；<code>--sf-c-code</code> 为 <code>currentColor</code>，即区域的文本颜色。</figcaption>
</figure>

接受颜色 `token` 的类型（图表系列、仪表部件、effort）以相同方式解析它。语义
令牌变成 `var(--sf-c-<token>)`；omp 令牌变成 `var(--omp-<token>, …)`，并位于
最近语义令牌的之上。因此重新着色 `--sf-c-success` 也会重新着色
`token = "success"` 的仪表部件。

```css
/* make "muted" spans quieter only in this block */
[data-surface='plugin.logs.main'] {
	--sf-c-muted: var(--t4);
}
```

完整的 span 令牌类列表见[为视图设置样式](index.md)。

### 主题令牌颜色

Tern 的主题是 omp 主题（[自定义主题](../guides/themes.md)），Tern 会在根元素上
把 omp 每个文本令牌的主题自身颜色设置为 `--omp-<token>`：`--omp-mdHeading`、
`--omp-syntaxKeyword`、`--omp-toolDiffAdded`，以及
[文本与代码](../elements/text.md#program-theme-tokens)中的其余名称，除了
`…Bg` 填充。每一个都已经重新调整过亮度，以便在终端背景、代码块和弹窗上可读。
主题省略的令牌不会被定义，因此请始终带一个回退值读取它。

它们会为 omp 的颜色所对应的内容着色：用 omp 令牌（`toolTitle`、
`statusLineModel`）设置样式的 span 会先读取自己的变量，再读取其语义类的；
高亮的代码先读取 `syntax*` 的那些，再读取 `--tk-*` 颜色；而 Markdown 读取
`mdHeading`、`mdLink`、`mdCode`、`mdQuote`、`mdQuoteBorder`、`mdListBullet`、
`mdHr` 和 `mdCodeBlock`。

```css
/* a plugin's section titles in the theme's heading color */
[data-surface='plugin.ci.main'] .title {
	color: var(--omp-mdHeading, var(--t1));
}
```

## 上下文填充

这些变量默认未定义。Tern 关于卡片着色、选中、标记和状态栏的规则会带回退值
读取它们，因此你可以在自己的区域上自行定义它们。

| 变量 | 它是什么 | 稳定性 |
| --- | --- | --- |
| `--sf-tint-success` | `success` 的卡片填充，回退 `--sf-card-bg`。 | context |
| `--sf-tint-error` | `error` 的卡片填充。 | context |
| `--sf-tint-pending` | `pending` 的卡片填充。 | context |
| `--sf-tint-user` | `user` 的卡片填充。 | context |
| `--sf-tint-custom` | 自定义消息卡片的卡片填充。 | context |
| `--sf-tint-neutral` | 其他卡片的填充。 | context |
| `--sf-tint-info` | `info` 的卡片填充。 | context |
| `--sf-sel` | 被选中列表项的填充（回退：10% / 16% 的强调色）。 | context |
| `--sf-mark-bg` | `mark` span 的填充。 | context |
| `--sf-status-bg` | 状态栏背景（回退 `var(--page)`）。 | context |

例如：

```css
/* give a plugin's selected list rows and highlights a green wash */
[data-surface='plugin.todo.main'] {
	--sf-sel: rgb(from var(--ok) r g b/14%);
	--sf-mark-bg: rgb(from var(--ok) r g b/20%);
}
```

## 逐元素变量

少数类型会把变量内联写在自己的元素上。渲染器拥有这些值。它们被列出，是为了
让你能在针对该类型的规则中读取它们。全部都是**内部**的。

| 变量 | 设置在 | 它是什么 |
| --- | --- | --- |
| `--tc` | 任何 `[data-tone]` 元素、每个区域 | 节点的色调颜色（见[色调如何解析](#how-tones-resolve)）。读取稳定。 |
| `--sf-gw` | `code`、`diff` | 行号边栏宽度。 |
| `--ind`、`--ind-unit` | `diff` 行 | 缩进宽度与缩进单位，以 `--sf-cw` 为单位。 |
| `--sf-clamp` | 带预览的折叠 `card`/`section`（`.clamped`）、`tool` 主体 | 折叠高度，单位为 px。 |
| `--sf-clip` | `term` | 内嵌终端的裁剪高度。 |
| `--sf-depth` | `agent` | 嵌套深度，0–6。 |
| `--sf-meter` | `meter` | 值，0–1。只在值已知时写入（未知值会添加 `.unknown`）。 |
| `--sf-mt-gap` | `meter`（读取） | 轨道上标记周围的间隔（回退 `14px`）。你可以设置它。 |
| `--d` | `tree` 行 | 行深度（缩进 `calc(var(--d) * 14px)`）。 |
| `--sh-lo`、`--sh-mid`、`--sh-hi` | 带 `palette` 的 `shimmer` | 低、中、高颜色，形式为 `var(--sf-c-<token>)`。回退 `--t3`、`--t2`、`--t1`。 |
| `--sh-band` | `shimmer`、`fx = "shimmer"`（读取） | 扫过条带的宽度（回退 `5em`，约十个字符）。你可以设置它。 |
| `--chart-c` | `chart` | 来自其 `token` 的系列颜色（默认 `var(--accent)`）。 |
| `--v`、`--x`、`--at` | `chart` 的条形与热图单元格 | 条形的高度（0–1）、条形或列的索引、月份标签的列。 |
| `--pf-room` | `prefs` 菜单 | 打开菜单所需的空间，单位为 px。 |
| `--sf-spindle` | 旋转指示器 | `still` 使旋转指示器停在静止帧。`.sf-still`、`.sf-paused`、`.sf-covered` 和减少动态效果会设置它。 |
| `--spelling-error-color` | `.sf-t-typo`（读取） | 拼写错误点的颜色（回退 `#ff3b30`）。 |

## 示例

一个跟随主题、节点色调和终端栅格的状态徽章与卡片：

```lua
local ui = tern.ui

local function view(state)
	return {
		main = ui.card({ "Deploy ", ui.span(state.version, "accent") }, {
			ui.badge(state.ok and "live" or "failed", state.ok and "success" or "error"),
		}),
	}
end
```

```css
[data-surface^='plugin.deploy.'] .sf-badge {
	border-radius: var(--r-chip);
	background: light-dark(rgb(from var(--tc) r g b/8%), rgb(from var(--tc) r g b/14%));
	box-shadow: inset 0 0 0 1px rgb(from var(--tc) r g b/24%);
	padding: 0 var(--sf-cw);
}
[data-surface^='plugin.deploy.'] .sf-card {
	border-radius: var(--r-card);
	margin-bottom: calc(var(--sf-lh) / 2);
}
[data-surface^='plugin.deploy.'] .sf-t-accent {
	color: var(--accent-ink);
	font-weight: 600;
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-variables-deploy.light.png" srcset="/figures/styles-variables-deploy.light.png 2x" alt="一张标题为 Deploy v1.4.2 的卡片，版本用加粗的强调色墨色显示，并带一个绿色的 live 徽章">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-variables-deploy.dark.png" srcset="/figures/styles-variables-deploy.dark.png 2x" alt="一张标题为 Deploy v1.4.2 的卡片，版本用加粗的强调色墨色显示，并带一个绿色的 live 徽章">
<figcaption>使用 <code>state.version = "v1.4.2"</code> 和 <code>state.ok = true</code> 的视图。</figcaption>
</figure>

一个使用主题自身 ANSI 颜色、看起来像终端的面板：

```css
.sf-col[data-role='plugin.logs.console'] {
	background: var(--tv-bg);
	color: var(--tv-fg);
	font-family: var(--tv-font, var(--mono));
	border: 1px solid var(--l2);
	border-radius: var(--r-ctl);
}
.sf-col[data-role='plugin.logs.console'] .sf-t-error {
	color: var(--ansi1);
}
.sf-col[data-role='plugin.logs.console'] .sf-t-warning {
	color: var(--ansi3);
}
```