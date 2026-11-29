# 支持的 CSS

Tern 用自家引擎绘制插件视图，而不是浏览器。它接受一个已定义的 CSS 子集，外加一些 Stencil 扩展。本页确切列出引擎接受什么、忽略什么、拒绝什么。样式表来自何处、应针对哪些类，见[样式化视图](index.md)。主题变量见 [CSS 变量](variables.md)。

## 你的 CSS 去哪里

| 来源 | 样式表名 | 作用域 |
| --- | --- | --- |
| 清单 `styles` | `plugin:<host>:<id>:styles`（本机上为 `plugin:local:<id>:styles`） | 全局作者样式表 |
| `tern.css(name, source)` | `plugin:local:<id>:<name>` | 全局作者样式表 |
| TSP 程序的界面样式表 | `tsp:<scope>:<name>` | 限于其界面（见[限定作用域的样式表](#scoped-sheets)） |

插件样式表是普通的作者样式表。它的规则可以匹配窗口中的任何东西，所以请用区块的区域（`[data-surface="plugin.<plugin>.<block>"]`）或你自己的类给选择器加前缀。新样式表排在层叠的最后；替换样式表（重载，或用同名再次调用 `tern.css`）会保持其位置。

### 错误

解析器从不会让整张样式表失败。它会丢弃无法使用的内容并保留其余部分：

| 什么 | 结果 |
| --- | --- |
| 未知属性 | 声明被丢弃，错误 `unknown property` |
| 已知属性、无效值 | 声明被丢弃，报错 |
| 被忽略的属性（见下文） | 声明被静默丢弃 |
| 不支持的选择器、伪类或伪元素 | 整个规则被丢弃（其所有选择器），报错 |
| 不支持的 at 规则（`@import`、`@supports`、`@container`，……） | at 规则被丢弃，错误 `unsupported at-rule` |
| 不支持的媒体特性或值 | `@media` 块被丢弃，报错 |
| 解析不出任何值且无回退的 `var()` | 该元素上该属性按 `unset` 处理（不报错） |
| 解析出无效值的 `var()` | 该元素上该属性按 `unset` 处理（不报错） |

对于插件样式表，Tern 把错误记录为警告 `plugin style sheet has errors`，附带样式表名，每个错误为 `file:line:column: message`。在 Tern 的日志中查找。对于 TSP 界面样式表，错误会以每张样式表一个 `error` 事件返回给程序：`sheet` 保存样式表名，`msg` 保存所有错误，每个错误为 ``line:column: message in `snippet` ``，用 `; ` 连接：

```text
{"ev":"error","sheet":"main","msg":"2:6: unsupported length unit `rem` in `width: 2rem;`; 3:1: unsupported pseudo-class `:enabled` in `.t:enabled {`","sf":"s1"}
```

以下属性为兼容 Web 样式表而被接受，且不报错地丢弃：`-moz-osx-font-smoothing`、`text-rendering`、`-webkit-tap-highlight-color`、`-webkit-box-orient`。

## 语法

### 规则与嵌套

样式规则、`@media`、`@layer`、`@keyframes`（也包括 `@-webkit-keyframes`）和 `@font-face` 是仅有的规则。CSS 嵌套可用，并在解析时展平为普通规则：

```css
.my-panel {
	padding: 8px;

	& .title { font-weight: 600; }   /* .my-panel .title */
	> .row { display: flex; }        /* .my-panel > .row */
	.note { opacity: .7; }           /* .my-panel .note (no & means descendant) */
	&.busy { cursor: progress; }     /* .my-panel.busy */
	.dark & { color: white; }        /* .dark .my-panel */

	@media (max-width: 600px) { padding: 4px; }

	color: gray;  /* after nested rules: a later rule of its own, so it wins ties */
}
```

- `&` 代表父选择器列表。每个 `&` 在特异性计算中按最具体的父选择器计。
- 不带 `&` 的嵌套选择器是相对的：开头的 `>` 或 `+` 使用该组合符，否则为后代。
- 嵌套选择器不能既以组合符开头又包含 `&`。
- 选择器以伪元素结尾的规则中不能嵌套任何东西。
- 只有 `@media` 能嵌套在样式规则中。嵌套的 `@keyframes` 是错误。

### `!important`

`!important` 可用于任何声明，包括自定义属性。层叠先应用所有普通声明，再应用所有 `!important` 声明，所以重要声明胜过任何普通声明。

### 层叠顺序

对于一个元素，声明按以下顺序胜出（后者胜）：

1. Tern 的用户代理样式表。
2. 作者规则（Tern 的内置样式表，然后是插件样式表），先按层叠层（见 [`@layer`](#layer)），再按特异性，再按样式表顺序，再按样式表中的位置。由于插件样式表在 Tern 的样式表之后注册，你的规则在相同层和特异性下胜过 Tern 的规则。
3. 元素的内联样式。
4. 然后是 `!important` 声明：作者规则，层按相反顺序（无层最低，第一层最高），然后是 CSS 主题，然后是内联 `!important`。

CSS 主题（[主题](../guides/themes.md)）把每个声明都视为 `!important`：它胜过每个作者规则和内联样式，只有内联 `!important` 能胜过它。

运行中的过渡、然后是 CSS 动画、然后是脚本动画，会绘制在层叠值之上。这与 Tern 自带类如何相互作用，见[样式化视图](index.md)。

### CSS 全局关键字

每个属性都接受 `inherit`、`initial` 和 `unset`。不支持 `revert` 和 `revert-layer`。`all` 属性只接受这三个关键字。

### 继承

下文表格中标记「Inherited: yes」的属性默认继承；其余重置为其初始值。自定义属性总是继承。

## 值

### 长度与百分比

| 单位 | 含义 |
| --- | --- |
| `px` | CSS 像素 |
| `em` | 元素的字体大小（对于 `font-size`，是父元素的） |
| `ch` | 元素字体大小的一半（对于 `font-size`，是父元素的）。这是 `0` 宽度的 CSS 回退值；Tern 不测量字形，所以在大多数字体等宽字体中真实的 `0` 略宽（约 0.6em） |
| `vw`、`vh` | 窗口宽度或高度的 1% |
| `%` | 属性参照对象（包含块，等）的百分比 |
| `0` | 裸零是一个长度 |

其他长度单位都无法解析：`rem`、`ex`、`lh`、`vmin`、`vmax`、`dvh`、`cm`、`pt` 及其余会被拒绝，报 `unsupported length unit`。请使用 `em` 或 `px`，或来自 [CSS 变量](variables.md) 的 `var()`。

裸数字仅在 SVG 属性中计为 px（`stroke-width`、`stroke-dashoffset`、`stroke-dasharray`）。

`em`、`ch`、`vw` 和 `vh` 会计算为 px，所以继承的长度（`letter-spacing`，……）继承的是绝对值。

### 数学函数

`calc()`、`min()`、`max()` 和 `clamp()` 在接受长度或百分比的任何地方都可用，并且可以嵌套。它们接受 `+`、`-`、`*`、`/`、括号和上述长度单位：

```css
.side { width: clamp(160px, 30%, 320px); }
.gap  { margin-top: calc(1em + 2px); }
```

时间也接受数学运算（`calc(2 * 30ms)`），在解析时折叠。其他数学函数（`round()`、`abs()`、`sin()`，……）会被拒绝。

### 其他单位

| 类型 | 单位 |
| --- | --- |
| `<time>` | `s`、`ms` |
| `<angle>` | `deg`、`rad`、`grad`、`turn`（允许裸 `0`） |
| 网格轨道 | `fr` |

### 颜色

| 语法 | 说明 |
| --- | --- |
| `#rgb` `#rgba` `#rrggbb` `#rrggbbaa` | 十六进制 |
| 命名颜色（`red`、`rebeccapurple`，……） | 所有 CSS 命名颜色 |
| `transparent`、`currentColor` | `currentColor` 保持活动并跟随元素的 `color` |
| `rgb()` / `rgba()` | 旧式逗号语法和带 `/ alpha` 的现代空格语法 |
| `hsl()` / `hsla()` | 色相为数字或 `deg`；饱和度和亮度为百分比。逗号或空格语法。 |
| `oklab()`、`oklch()` | 现代语法，允许 `none` 分量（`rgb()` 和 `hsl()` 不接受 `none`） |
| 相对颜色：`rgb(from <color> r g b / a)` | 还有 `hsl(from …)`（`h s l`）、`oklab(from …)`（`l a b`）、`oklch(from …)`（`l c h`），支持 `alpha` 和对通道的数学运算。源不能是 `currentColor`。 |
| `color-mix(in <space> [<hue-method> hue], <color> [<p>%], <color> [<p>%])` | 空间：`srgb` `srgb-linear` `hsl` `hwb` `lab` `lch` `oklab` `oklch` `xyz` `xyz-d50` `xyz-d65`。色相方法：`shorter` `longer` `increasing` `decreasing`。百分比 0–100%，不能两者都为零。操作数不能是 `currentColor`。 |
| `light-dark(<light>, <dark>)` | 按元素根据其计算出的 `color-scheme` 选择分支：当它列出 `dark` 而未列出 `light` 时为 `dark`，否则为浅色。可用于任何值和自定义属性内部。 |

`hwb()`、`lab()`、`lch()` 和 `color()` 在这里不是颜色函数（它们只用于命名 `color-mix()` 的空间）；它们会被拒绝，报 `unsupported color function`。系统颜色（`Canvas`、`ButtonText`，……）会被拒绝。

### 自定义属性与 `var()`

`--name: <anything>` 声明一个自定义属性；它会继承。`var(--name)` 和 `var(--name, fallback)` 可用于任何值，可在回退值内嵌套，并可引用其他自定义属性。引用循环，或深度超过 32 层的链条，会像缺失的变量一样失败。带 `var()` 或 `light-dark()` 的值在替换后按元素检查，因此包含 `var()` 的简写只有在此时才展开。不支持 `@property`：自定义属性无类型，也不做动画。

### 位置

一个 `<position>`（`background-position`、`mask-position`、`transform-origin`、径向渐变的 `at`）接受一个、两个或四个分量：`center`、`left 20%`、`30% 8px`、`right 8px bottom 4px`。关键字是 `left`、`right`、`top`、`bottom` 和 `center`。三值位置（`left 10px top`）会被拒绝。

### 图像

`background-image`、`mask-image` 和 `list-style-image` 接受 `none`、`url()`、`linear-gradient()`、`repeating-linear-gradient()`、`radial-gradient()` 和 `repeating-radial-gradient()`：

- 线性方向：`<angle>` 或 `to <side or corner>`（默认：到底部）。
- 径向：`circle` / `ellipse`、`closest-side` / `closest-corner` / `farthest-side` / `farthest-corner` 或显式尺寸、`at <position>`（默认：椭圆、farthest-corner、居中）。
- 色标接受一个或两个位置；渐变至少需要两个色标。色标的颜色不能是 `currentColor`。
- `repeating-` 形式重复其色标范围：沿渐变线形成条纹，从中心向外形成同心圆环。
- `url()` 仅在 `background-image` 中绘制：一个 `data:` 图像，或在插件的全局样式表中使用插件的一个文件（[Chrome 与样式化](../guides/chrome.md#images-url)）。视图自己的样式表会丢弃 `url()`，而 `mask-image` 接受渐变。

```css
.linear  { background: linear-gradient(135deg, var(--a1), var(--a2)); }
.stripes { background: repeating-linear-gradient(45deg, var(--accent) 0 6px, transparent 6px 12px); }
.radial  { background: radial-gradient(circle closest-side, #fff, var(--accent) 70%, transparent 72%); }
.rings   { background: repeating-radial-gradient(circle, var(--accent) 0 3px, transparent 3px 8px); }
.layers  {
	background:
		radial-gradient(circle at 25% 30%, rgb(255 255 255 / 60%), transparent 40%),
		linear-gradient(to right, var(--ok), var(--accent));
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-css-gradients.light.png" srcset="/figures/styles-css-gradients.light.png 2x" alt="五个方块：一条斜向蓝色线性渐变、斜向蓝色条纹、一个由白到蓝的径向圆盘、蓝色同心圆环，以及一个由绿到蓝的渐变，其上叠加了白色高光">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-css-gradients.dark.png" srcset="/figures/styles-css-gradients.dark.png 2x" alt="五个方块：一条斜向蓝色线性渐变、斜向蓝色条纹、一个由白到蓝的径向圆盘、蓝色同心圆环，以及一个由绿到蓝的渐变，其上叠加了白色高光">
<figcaption>上面的五条规则，各占一个方块。</figcaption>
</figure>

`conic-gradient()`、`image-set()` 和 `cross-fade()` 会被拒绝，报 `unsupported image function`。Stencil 增加了三个原生图像函数。坐标相对于盒子的左上角；百分比是相对其宽度或高度，半径百分比是相对其较短边：

| 函数 | 绘制内容 |
| --- | --- |
| `color-field(anchor(<color>, <x> <y>, <radius> [, <ax> <ay>, <fx> <fy>, <px> <py>])#)` | 柔和的色块，每个在其半径处淡出。可选的三元组让锚点漂移：每轴的幅度（长度）、频率（弧度每秒）和相位，在 `-stencil-time` 处采样。 |
| `mesh-gradient(vertices(vertex(<color>, <x> <y>)#), triangles(triangle(<i> <j> <k>)#))` | 三角形，颜色在其顶点之间插值。至少需要三个顶点；索引从 0 开始且互不相同。 |
| `perimeter-gradient(<radius>, <phase>, <color-stops>)` | 色标按顺时针沿一个角半径为 `<radius>` 的圆角矩形铺设；`<phase>`（圈数）旋转起点。 |

```css
.field {
	border-radius: 10px;
	background: color-field(
		anchor(var(--a1), 20% 30%, 90%),
		anchor(var(--a2), 80% 70%, 90%),
		anchor(var(--ok), 75% 0, 50%));
}
.mesh {
	border-radius: 10px;
	background: mesh-gradient(
		vertices(vertex(var(--a1), 0 0), vertex(var(--a2), 100% 0),
			vertex(var(--ok), 100% 100%), vertex(var(--warn), 0 100%)),
		triangles(triangle(0 1 2), triangle(0 2 3)));
}
.edge {
	border-radius: 10px;
	background: perimeter-gradient(10px, 0, var(--a1), var(--a2), var(--ok), var(--a1));
}
.blob {
	background: var(--accent);
	-stencil-shape: shape-union(12px,
		round-rect(0 0 60% 60% / 12px),
		round-rect(40% 40% 60% 60% / 12px));
}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-css-native.light.png" srcset="/figures/styles-css-native.light.png 2x" alt="四个方块：柔和重叠的色块、一个四角网格渐变、一个颜色沿边缘环绕的周长渐变，以及两个合并成一个平滑形状的圆角矩形">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-css-native.dark.png" srcset="/figures/styles-css-native.dark.png 2x" alt="四个方块：柔和重叠的色块、一个四角网格渐变、一个颜色沿边缘环绕的周长渐变，以及两个合并成一个平滑形状的圆角矩形">
<figcaption>原生图像函数，以及 <code>-stencil-shape</code>（见 <a href="#stencil-extensions">Stencil 扩展</a>）。</figcaption>
</figure>

### 变换

`transform` 接受 `translate()`、`translateX()`、`translateY()`、`translateZ()`、`translate3d()`、`scale()`、`scaleX()`、`scaleY()`、`scaleZ()`、`scale3d()`、`rotate()`、`rotateX()`、`rotateY()`、`rotateZ()`、`rotate3d()`、`skew()`、`skewX()`、`skewY()`、`matrix()`、`matrix3d()` 和 `perspective()`（一个长度或 `none`）。单独的 `translate`、`rotate` 和 `scale` 属性也可用。当某个祖先设置了 `perspective` 时，3D 旋转会显示深度：

```css
.slot   { perspective: 200px; }
.rotate { transform: rotate(-12deg); }
.skew   { transform: skewX(-15deg); }
.scale  { transform: scale(.7) translateX(12px); }
.flip   { transform: rotateY(50deg); transform-origin: left center; }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-css-transforms.light.png" srcset="/figures/styles-css-transforms.light.png 2x" alt="四个虚线槽位，各装着一个渐变盒子：旋转的、倾斜的、缩小并位移的，以及绕其左边缘在透视中转动的">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-css-transforms.dark.png" srcset="/figures/styles-css-transforms.dark.png 2x" alt="四个虚线槽位，各装着一个渐变盒子：旋转的、倾斜的、缩小并位移的，以及绕其左边缘在透视中转动的">
<figcaption>每个盒子与其未变换的槽位（虚线）对照。</figcaption>
</figure>

### 滤镜

`filter` 和 `backdrop-filter` 接受 `blur()`、`brightness()`、`contrast()`、`grayscale()`、`invert()`、`opacity()`、`saturate()`、`sepia()`、`hue-rotate()`、`drop-shadow()` 和 `url()`。量为数字或百分比（不能为负）；空函数取其默认值（量为 `1`，`blur()` 和 `hue-rotate()` 为 `0`）。`drop-shadow()` 接受 `x y [blur]` 和一个颜色，不支持 `inset` 或扩散。

被滤镜处理的背景会替换元素边框盒（按 `border-radius` 圆角）之下的内容，元素的透明度和遮罩会应用于它。当被滤镜处理的背景是半透明时，比如在透明窗口之上，透出来的是那种透明，而不是未过滤的内容。Filter Effects 2 草案则改为把被滤镜处理的背景合成到原始内容之上（其 §2.1 第 7 步），这能让清晰的内容透过模糊的半透明背景显示。

```css
.box  {
	height: 56px;
	border-radius: 8px;
	background: light-dark(#fff, #2c2e36);
	--shade: light-dark(rgb(0 0 0 / 35%), rgb(0 0 0 / 90%));
}
.gray, .blur, .hue, .dim { background: linear-gradient(135deg, var(--a1), var(--a2)); }
.glow { background: var(--accent); }
.soft { box-shadow: 0 6px 16px -4px var(--shade); }
.ring { box-shadow: 0 0 0 2px var(--accent), 0 0 0 6px rgb(from var(--accent) r g b / 25%); }
.inset { box-shadow: inset 0 2px 6px var(--shade); }
.glow { filter: drop-shadow(0 0 8px var(--accent)); }
.gray { filter: grayscale(1); }
.blur { filter: blur(4px); }
.hue  { filter: hue-rotate(120deg) saturate(1.5); }
.dim  { filter: brightness(.6) contrast(1.4); }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-css-shadows.light.png" srcset="/figures/styles-css-shadows.light.png 2x" alt="上排：带柔和投影的盒子、双圈焦点轮廓、内阴影，以及发光的投影滤镜。下排：一个渐变盒子，分别经灰度、模糊、色相旋转和调暗处理">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-css-shadows.dark.png" srcset="/figures/styles-css-shadows.dark.png 2x" alt="上排：带柔和投影的盒子、双圈焦点轮廓、内阴影，以及发光的投影滤镜。下排：一个渐变盒子，分别经灰度、模糊、色相旋转和调暗处理">
<figcaption>上：<code>box-shadow</code> 与 <code>drop-shadow()</code>。下：同一渐变经四种滤镜。</figcaption>
</figure>

Stencil 增加了原生滤镜函数：

| 函数 | 效果 |
| --- | --- |
| `analytic-lens(<band>, <r> <g> <b> [, <pre-blur>])` | 沿元素形状（设置时为其 `-stencil-shape`）在宽度为 `<band>` 的边缘带内产生折射；`<r> <g> <b>` 是带符号的每通道位移长度，`<pre-blur>` 是先应用的模糊。 |
| `ripple(<x> <y>, <amplitude>, <frequency>, <decay>, <speed>)` | 从 `<x> <y>` 起的涟漪，由 `-stencil-time` 驱动（为 0 时无）：位移长度、角频率、指数衰减、波前速度（px/s）。在减弱动态效果下关闭。 |
| `color-matrix(<20 numbers>)` | 四行五列：一个仿射 RGBA 颜色矩阵。 |
| `variable-blur(<sigma>, <image>)` | 模糊最多到 `<sigma>`，由覆盖盒子的渐变（或 `url()`）遮罩的 alpha 缩放。 |
| `snapshot-warp(<progress>, <x> <y> <w> <h> [, <curvature>])` | 当 `<progress>` 从 0→1 时，把元素朝目标矩形变形（曲率默认 0.35）。 |
| `dissolve(<progress> [, <seed>])` | 当 `<progress>` 从 0（完好）上升时，对元素的覆盖范围进行带种子的溶解。 |

### 缓动函数

`linear`、`ease`、`ease-in`、`ease-out`、`ease-in-out`、`step-start`、`step-end`、`cubic-bezier(x1, y1, x2, y2)`（x 在 0–1）、`steps(n [, jump-start | jump-end | jump-none | jump-both | start | end])`（n ≥ 1，使用 `jump-none` 时 ≥ 2），以及 Stencil 扩展 `spring(<duration>, <bounce>)`（duration > 0，bounce 在 −1…1 间，不含端点）。带停靠点的 `linear(…)` 函数不受支持。

## 属性

厂商别名映射到标准属性：`-webkit-backdrop-filter`、`-webkit-mask` 以及每个 `-webkit-mask-*` 长属性（旧式 `-webkit-mask-composite` 运算符 `xor`、`source-over`、`source-in`、`source-out` 会被转换）、`-webkit-background-clip`、`-webkit-user-select`、`-webkit-transform`、`-webkit-filter`、`-webkit-app-region`、`-webkit-line-clamp`、`word-wrap`（→ `overflow-wrap`）、`grid-gap`、`grid-row-gap`、`grid-column-gap`。

「Animates」表示过渡和动画会对该属性进行插值；其他属性则离散切换。`#` 标记逗号分隔的列表。

¹ 对齐关键字：`normal` `auto` `stretch` `center` `start` `end` `flex-start` `flex-end` `self-start` `self-end` `baseline` `space-between` `space-around` `space-evenly` `left` `right` `legacy`。<br>
² 轨道列表：`<length-percentage>`、`<n>fr`、`auto`、`min-content`、`max-content`、`minmax(a, b)` 和 `repeat(<integer>, tracks…)`。没有 `repeat(auto-fill, …)`，没有命名线，没有 `grid-template-areas`。<br>
³ 见[图像](#images)。<br>
⁴ 见[变换](#transforms)。⁵ 见[滤镜](#filters)。⁶ 见[缓动函数](#easing-functions)。
### 盒与定位

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `display` | `none` `block` `inline` `inline-block` `flex` `inline-flex` `grid` `inline-grid` `contents` `list-item` `flow-root` `table` `table-row` `table-cell` `table-row-group` `table-header-group` `-webkit-box` `-webkit-inline-box` | `inline` | 否 | 否 |
| `position` | `static` `relative` `absolute` `fixed` `sticky` | `static` | 否 | 否 |
| `top` | `auto` \| `<length-percentage>` | `auto` | 否 | 是 |
| `right` | 同 `top` | `auto` | 否 | 是 |
| `bottom` | 同 `top` | `auto` | 否 | 是 |
| `left` | 同 `top` | `auto` | 否 | 是 |
| `z-index` | `auto` \| `<integer>` | `auto` | 否 | 是 |
| `box-sizing` | `content-box` `border-box` | `content-box` | 否 | 否 |
| `width` | `auto` `min-content` `max-content` `content` \| `<length-percentage>` | `auto` | 否 | 是 |
| `height` | 同 `width` | `auto` | 否 | 是 |
| `min-width` | 同 `width` | `auto` | 否 | 是 |
| `min-height` | 同 `width` | `auto` | 否 | 是 |
| `max-width` | `none` `min-content` `max-content` \| `<length-percentage>` | `none` | 否 | 是 |
| `max-height` | 同 `max-width` | `none` | 否 | 是 |
| `margin-top` | `auto` \| `<length-percentage>`（允许负值） | `0` | 否 | 是 |
| `margin-right` | 同 `margin-top` | `0` | 否 | 是 |
| `margin-bottom` | 同 `margin-top` | `0` | 否 | 是 |
| `margin-left` | 同 `margin-top` | `0` | 否 | 是 |
| `padding-top` | `<length-percentage>` | `0` | 否 | 是 |
| `padding-right` | `<length-percentage>` | `0` | 否 | 是 |
| `padding-bottom` | `<length-percentage>` | `0` | 否 | 是 |
| `padding-left` | `<length-percentage>` | `0` | 否 | 是 |
| `overflow-x` | `visible` `hidden` `clip` `scroll` `auto` | `visible` | 否 | 否 |
| `overflow-y` | 同 `overflow-x` | `visible` | 否 | 否 |
| `visibility` | `visible` `hidden` `collapse` | `visible` | 是 | 否 |
| `zoom` | `normal` \| `<number>` \| `<percentage>`（≥ 0；`0` = `normal`） | `1` | 是 | 否 |
| `content-visibility` | `visible` `auto` `hidden` | `visible` | 否 | 否 |
| `contain-intrinsic-width` | `none` \| `<length>` \| `auto <length>` \| `auto none` | `none` | 否 | 否 |
| `contain-intrinsic-height` | 同 `contain-intrinsic-width` | `none` | 否 | 否 |

### 弹性盒与网格

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `flex-direction` | `row` `row-reverse` `column` `column-reverse` | `row` | 否 | 否 |
| `flex-wrap` | `nowrap` `wrap` `wrap-reverse` | `nowrap` | 否 | 否 |
| `flex-grow` | `<number>` ≥ 0 | `0` | 否 | 是 |
| `flex-shrink` | `<number>` ≥ 0 | `1` | 否 | 是 |
| `flex-basis` | 同 `width` | `auto` | 否 | 是 |
| `order` | `<integer>` | `0` | 否 | 是 |
| `align-items` | 对齐关键字¹ | `normal` | 否 | 否 |
| `align-self` | 对齐关键字¹ | `auto` | 否 | 否 |
| `align-content` | 对齐关键字¹ | `normal` | 否 | 否 |
| `justify-content` | 对齐关键字¹ | `normal` | 否 | 否 |
| `justify-items` | 对齐关键字¹ | `legacy` | 否 | 否 |
| `justify-self` | 对齐关键字¹ | `auto` | 否 | 否 |
| `row-gap` | `normal` \| `<length-percentage>` | `normal` | 否 | 是 |
| `column-gap` | `normal` \| `<length-percentage>` | `normal` | 否 | 是 |
| `grid-template-columns` | `none` \| 轨道列表² | `none` | 否 | 是 |
| `grid-template-rows` | `none` \| 轨道列表² | `none` | 否 | 是 |
| `grid-column` | `<line> [/ <line>]`，line = `auto` \| `span <integer>` \| `<integer>` | `auto` | 否 | 否 |
| `grid-row` | 同 `grid-column` | `auto` | 否 | 否 |

### 颜色与背景

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `color` | `<color>` | `black` | 是 | 是 |
| `color-scheme` | `normal` \| `light` 和/或 `dark` | `normal` | 是 | 否 |
| `opacity` | `<number>` 或 `<percentage>`，钳制到 0–1 | `1` | 否 | 是 |
| `background-color` | `<color>` | `transparent` | 否 | 是 |
| `background-image` | `<image>#`³ | `none` | 否 | 是 |
| `background-position` | `<position>#` | `0% 0%` | 否 | 是 |
| `background-size` | (`cover` \| `contain` \| `auto`/`<length-percentage>` {1,2})# | `auto` | 否 | 是 |
| `background-repeat` | (`repeat-x` \| `repeat-y` \| [`repeat` `no-repeat` `space` `round`]{1,2})# | `repeat` | 否 | 否 |
| `background-origin` | (`border-box` `padding-box` `content-box`)# | `padding-box` | 否 | 否 |
| `background-clip` | (`border-box` `padding-box` `content-box` `text`)# | `border-box` | 否 | 否 |
| `object-fit` | `fill` `contain` `cover` `none` `scale-down` | `fill` | 否 | 否 |
| `image-rendering` | `auto` `smooth` `high-quality` `pixelated` `crisp-edges` | `auto` | 是 | 否 |

`object-fit` 把 [`image` 节点](../elements/data.md#image)的像素放进其盒子，始终居中（不支持 `object-position`）；节点的框架继承它，Tern 的样式表把 `contain` 设为图像默认值。`image-rendering: pixelated` 和 `crisp-edges` 用最近像素缩放图像（包括 `url()` 背景），保持硬朗的像素艺术边缘；其他值平滑缩放。

### 边框与轮廓

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `border-top-width` | `thin`（1px）`medium`（3px）`thick`（5px）\| `<length>`（不能用 %） | `medium` | 否 | 是 |
| `border-right-width` | 同 `border-top-width` | `medium` | 否 | 是 |
| `border-bottom-width` | 同 `border-top-width` | `medium` | 否 | 是 |
| `border-left-width` | 同 `border-top-width` | `medium` | 否 | 是 |
| `border-top-style` | `none` `hidden` `solid` `dashed` `dotted` `double` `groove` `ridge` `inset` `outset` `auto` | `none` | 否 | 否 |
| `border-right-style` | 同 `border-top-style` | `none` | 否 | 否 |
| `border-bottom-style` | 同 `border-top-style` | `none` | 否 | 否 |
| `border-left-style` | 同 `border-top-style` | `none` | 否 | 否 |
| `border-top-color` | `<color>` | `currentcolor` | 否 | 是 |
| `border-right-color` | `<color>` | `currentcolor` | 否 | 是 |
| `border-bottom-color` | `<color>` | `currentcolor` | 否 | 是 |
| `border-left-color` | `<color>` | `currentcolor` | 否 | 是 |
| `border-top-left-radius` | `<length-percentage>` [`<length-percentage>`]（水平、垂直） | `0` | 否 | 是 |
| `border-top-right-radius` | 同上 | `0` | 否 | 是 |
| `border-bottom-right-radius` | 同上 | `0` | 否 | 是 |
| `border-bottom-left-radius` | 同上 | `0` | 否 | 是 |
| `border-collapse` | `collapse` `separate` | `separate` | 是 | 否 |
| `outline-width` | 同 `border-top-width` | `medium` | 否 | 是 |
| `outline-style` | 同 `border-top-style` | `none` | 否 | 否 |
| `outline-color` | `<color>` | `currentcolor` | 否 | 是 |
| `outline-offset` | `<length-percentage>` | `0` | 否 | 是 |

### 效果、变换与遮罩

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `box-shadow` | `none` \| (`inset`? x y [blur [spread]] `<color>`?)# | `none` | 否 | 是 |
| `transform` | `none` \| 变换函数⁴ | `none` | 否 | 是 |
| `transform-origin` | `<position>` [z 长度，被忽略] | `50% 50%` | 否 | 是 |
| `translate` | `none` \| `<length-percentage>` [`<length-percentage>` [`<length>`]] | `none` | 否 | 是 |
| `rotate` | `none` \| `<angle>` \| `x`/`y`/`z`/`<number>{3}` `<angle>` | `none` | 否 | 是 |
| `scale` | `none` \| `<number>`/`<percentage>` {1,3} | `none` | 否 | 是 |
| `perspective` | `none` \| `<length>` | `none` | 否 | 是 |
| `perspective-origin` | `<position>` | `50% 50%` | 否 | 是 |
| `filter` | `none` \| 滤镜函数⁵ | `none` | 否 | 是 |
| `backdrop-filter` | 同 `filter` | `none` | 否 | 是 |
| `mix-blend-mode` | `normal` `multiply` `screen` `overlay` `darken` `lighten` `color-dodge` `color-burn` `hard-light` `soft-light` `difference` `exclusion` `hue` `saturation` `color` `luminosity` `plus-lighter` | `normal` | 否 | 否 |
| `isolation` | `auto` `isolate` | `auto` | 否 | 否 |
| `clip-path` | `none` \| `inset(<length-percentage>{1,4} [round <radius>])` | `none` | 否 | 是 |
| `mask-image` | `<image>#`³ | `none` | 否 | 否 |
| `mask-position` | `<position>#` | `0% 0%` | 否 | 是 |
| `mask-size` | 同 `background-size` | `auto` | 否 | 是 |
| `mask-repeat` | 同 `background-repeat` | `repeat` | 否 | 否 |
| `mask-origin` | (`border-box` `padding-box` `content-box`)# | `border-box` | 否 | 否 |
| `mask-clip` | (`border-box` `padding-box` `content-box` `no-clip`)# | `border-box` | 否 | 否 |
| `mask-composite` | (`add` `subtract` `intersect` `exclude`)# | `add` | 否 | 否 |
| `mask-mode` | (`alpha` `luminance` `match-source`)# | `match-source` | 否 | 否 |
| `will-change` | `auto` \| 标识符# | `auto` | 否 | 否 |

### 文本与字体

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `font-family` | 字体族名（带引号或不带）和通用族：`serif` `sans-serif` `monospace` `cursive` `fantasy` `system-ui`（`-apple-system`、`BlinkMacSystemFont`）`ui-monospace` `ui-sans-serif` `ui-serif` `ui-rounded` | `sans-serif` | 是 | 否 |
| `font-size` | `<length-percentage>` | `16px` | 是 | 是 |
| `font-weight` | `normal` `bold` `bolder` `lighter` \| `<number>` 1–1000 | `normal` | 是 | 是 |
| `font-style` | `normal` `italic` `oblique` | `normal` | 是 | 否 |
| `line-height` | `normal` \| `<number>` \| `<length-percentage>` | `normal` | 是 | 是 |
| `letter-spacing` | `normal` \| `<length-percentage>` | `normal` | 是 | 是 |
| `text-align` | `left` `right` `center` `justify` `start` `end` `match-parent` | `start` | 是 | 否 |
| `text-decoration-line` | `none` \| `underline` `overline` `line-through` 的任意组合 | `none` | 否 | 否 |
| `text-decoration-style` | `solid` `double` `dotted` `dashed` `wavy` | `solid` | 否 | 否 |
| `text-decoration-color` | `<color>` | `currentcolor` | 否 | 是 |
| `text-overflow` | `clip` `ellipsis` | `clip` | 否 | 否 |
| `line-clamp` | `none` \| `<integer>` ≥ 1 | `none` | 否 | 否 |
| `white-space` | `normal` `nowrap` `pre` `pre-wrap` `pre-line` `break-spaces` | `normal` | 是 | 否 |
| `word-break` | `normal` `break-all` `keep-all` `break-word` | `normal` | 是 | 否 |
| `overflow-wrap` | `normal` `break-word` `anywhere` | `normal` | 是 | 否 |
| `text-wrap` | `wrap` `nowrap` `balance` `pretty` `stable` | `wrap` | 是 | 否 |
| `text-fit` | (`none` `grow` `shrink`) [`consistent` \| `per-line` \| `per-line-all`]? `<percentage>`?（CSS Text 5：换行后，每行文本缩放以填满行盒；百分比限制增长幅度或设置收缩下限） | `none` | 是 | 否 |
| `text-transform` | `none` `uppercase` `lowercase` `capitalize` | `none` | 是 | 否 |
| `font-variant-numeric` | `normal` \| `tabular-nums` `proportional-nums` `lining-nums` `oldstyle-nums` `diagonal-fractions` `stacked-fractions` `ordinal` `slashed-zero` 的任意组合 | `normal` | 是 | 否 |
| `-webkit-font-smoothing` | `auto` `none` `antialiased` `subpixel-antialiased` | `auto` | 是 | 否 |
| `-stencil-text-snap` | `none` `pixel` | `none` | 是 | 否 |
| `-stencil-font-thicken` | `none` \| `<integer>` 0–255（macOS：CoreGraphics 字体平滑按该强度加粗笔画，0 最细，如同 Ghostty 的 `font-thicken-strength`；优先于 `-webkit-font-smoothing`） | `none` | 是 | 否 |
| `tab-size` | `<number>` \| `<length>` | `8` | 是 | 是 |
| `vertical-align` | `baseline` `sub` `super` `text-top` `text-bottom` `middle` `top` `bottom` \| `<length-percentage>` | `baseline` | 否 | 是 |
| `list-style-type` | `none` `disc` `circle` `square` `decimal` \| `<string>` | `disc` | 是 | 否 |
| `list-style-position` | `inside` `outside` | `outside` | 是 | 否 |
| `list-style-image` | `<image>` | `none` | 是 | 否 |
| `content` | `normal` `none` \| `<string>` 和 `attr(<name>)` 的序列 | `normal` | 否 | 否 |
| `caret-color` | `auto` \| `<color>` | `auto` | 是 | 是 |
| `accent-color` | `auto` \| `<color>` | `auto` | 是 | 是 |

### 交互与滚动

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `cursor` | CSS UI 关键字：`auto` `default` `none` `pointer` `text` `grab` `grabbing` `zoom-in` `zoom-out` `crosshair` `move` `not-allowed` `wait` `progress` `help` `context-menu` `cell` `vertical-text` `alias` `copy` `no-drop` `all-scroll` `col-resize` `row-resize` `n-resize` `e-resize` `s-resize` `w-resize` `ne-resize` `nw-resize` `se-resize` `sw-resize` `ew-resize` `ns-resize` `nesw-resize` `nwse-resize`（不能用 `url()`） | `auto` | 是 | 否 |
| `pointer-events` | `auto` `none` `all` `visible` `-stencil-wheel`（只有滚轮停在元素上：它在那里滚动，而按下、移动和悬停如同 `none` 一样穿透；其内部声明 `none` 的元素也让滚轮穿透） | `auto` | 是 | 否 |
| `user-select` | `auto` `none` `text` `all` `contain` | `auto` | 否 | 否 |
| `touch-action` | `auto` `none` `manipulation` \| `pan-x` `pan-y` `pinch-zoom` 的任意组合 | `auto` | 否 | 否 |
| `scrollbar-width` | `auto` `thin` `none` | `auto` | 否 | 否 |
| `scrollbar-color` | `auto` \| `<color> <color>`（滑块、轨道） | `auto` | 是 | 否 |
| `overscroll-behavior` | `auto` `contain` `none` {1,2}（x、y） | `auto` | 否 | 否 |
| `scroll-behavior` | `auto` `smooth` | `auto` | 否 | 否 |
| `overflow-anchor` | `auto` `none` | `auto` | 否 | 否 |
| `scroll-padding-top` | `auto` \| `<length-percentage>` | `auto` | 否 | 否 |
| `scroll-padding-right` | 同上 | `auto` | 否 | 否 |
| `scroll-padding-bottom` | 同上 | `auto` | 否 | 否 |
| `scroll-padding-left` | 同上 | `auto` | 否 | 否 |
| `scroll-snap-type` | `none` \| (`x` `y` `block` `inline` `both`) [`mandatory` \| `proximity`] | `none` | 否 | 否 |
| `scroll-snap-align` | (`none` `start` `end` `center`){1,2} | `none` | 否 | 否 |
| `scroll-snap-stop` | `normal` `always` | `normal` | 否 | 否 |
| `app-region` | `none` `drag` `no-drag` | `none` | 否 | 否 |

### 过渡与动画

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `transition-property` | `all` \| `none` \| 属性名#（未知名称被接受并忽略） | `all` | 否 | 否 |
| `transition-duration` | `<time>#` | `0s` | 否 | 否 |
| `transition-timing-function` | `<easing>#`⁶ | `ease` | 否 | 否 |
| `transition-delay` | `<time>#` | `0s` | 否 | 否 |
| `animation-name` | `none` \| 名称（标识符或字符串）# | `none` | 否 | 否 |
| `animation-duration` | `<time>#` | `0s` | 否 | 否 |
| `animation-timing-function` | `<easing>#`⁶ | `ease` | 否 | 否 |
| `animation-delay` | `<time>#` | `0s` | 否 | 否 |
| `animation-iteration-count` | `infinite` \| `<number>` ≥ 0，# | `1` | 否 | 否 |
| `animation-direction` | (`normal` `reverse` `alternate` `alternate-reverse`)# | `normal` | 否 | 否 |
| `animation-fill-mode` | (`none` `forwards` `backwards` `both`)# | `none` | 否 | 否 |
| `animation-play-state` | (`running` `paused`)# | `running` | 否 | 否 |

### SVG 绘制

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `fill` | 同 `stroke` | `black` | 是 | 是 |
| `fill-opacity` | alpha 0–1 | `1` | 是 | 是 |
| `stroke` | `none` \| `url()` \| `<color>` | `none` | 是 | 是 |
| `stroke-width` | `<length-percentage>` 或裸数字 | `1` | 是 | 是 |
| `stroke-linecap` | `butt` `round` `square` | `butt` | 是 | 否 |
| `stroke-linejoin` | `miter` `round` `bevel` | `miter` | 是 | 否 |
| `stroke-miterlimit` | `<number>` ≥ 0 | `4` | 是 | 是 |
| `stroke-dasharray` | `none` \| 长度/数字（空格或逗号分隔） | `none` | 是 | 是 |
| `stroke-dashoffset` | `<length-percentage>` 或裸数字 | `0` | 是 | 是 |
| `stroke-opacity` | alpha 0–1 | `1` | 是 | 是 |
| `stop-color` | `<color>` | `black` | 否 | 是 |
| `stop-opacity` | alpha 0–1 | `1` | 否 | 是 |
| `rx` | `auto` \| `<length-percentage>` | `auto` | 否 | 是 |
| `ry` | `auto` \| `<length-percentage>` | `auto` | 否 | 是 |

### 重置

| 属性 | 值 | 初始值 | 继承 | 动画 |
| --- | --- | --- | --- | --- |
| `all` | 仅 CSS 全局关键字 | `unset` | 否 | 否 |

### 简写

简写在样式表解析时（或当其中含 `var()`/`light-dark()` 时，按元素）展开为长属性。你省略的长属性会重置为其初始值。

| 简写 | 设置的属性 | 语法 |
| --- | --- | --- |
| `margin`、`padding`、`inset`、`scroll-padding` | 四条边 | 1–4 个值（上 右 下 左） |
| `border-width`、`border-style`、`border-color` | 四条边 | 1–4 个值 |
| `border-top`、`-right`、`-bottom`、`-left` | 一条边的宽度、样式、颜色 | `width ‖ style ‖ color` |
| `border` | 全部十二个边侧长属性 | `width ‖ style ‖ color` |
| `border-radius` | 四个角 | `h{1,4} [/ v{1,4}]` |
| `outline` | `outline-width`、`-style`、`-color` | `width ‖ style ‖ color` |
| `background` | 颜色、图像、位置、尺寸、重复、原点、裁剪 | layers#，`position [/ size]`；只有最后一层可以带颜色；`background-attachment` 关键字被接受并丢弃 |
| `mask` | 图像、位置、尺寸、重复、原点、裁剪、合成、模式 | layers# |
| `font` | 样式、字重、大小、行高、字体族 | `[style ‖ weight] size[/line-height] family`（无 `font-variant`，无系统字体） |
| `flex` | grow、shrink、basis | `none`（0 0 auto）、`auto`（1 1 auto）、`<grow> [<shrink>] ‖ <basis>`（省略的 grow/shrink 为 1，basis 为 0%） |
| `flex-flow` | 方向、换行 | `direction ‖ wrap` |
| `gap` | `row-gap`、`column-gap` | `row [column]` |
| `place-items` | `align-items`、`justify-items` | `align [justify]` |
| `place-content` | `align-content`、`justify-content` | `align [justify]` |
| `overflow` | `overflow-x`、`overflow-y` | `x [y]` |
| `contain-intrinsic-size` | `contain-intrinsic-width`、`-height` | `both` \| `width height` |
| `contain-intrinsic-inline-size`、`-block-size` | `contain-intrinsic-width` / `-height` | 一个值 |
| `grid-template` | 行、列 | `none` \| `rows / columns` |
| `text-decoration` | 线、样式、颜色 | `line ‖ style ‖ color` |
| `list-style` | 类型、位置、图像 | `type ‖ position ‖ image`（单独的 `none` 设置类型和图像） |
| `transition` | 属性、时长、时间函数、延迟 | items#：`property ‖ duration ‖ easing ‖ delay`（第一个时间是时长） |
| `animation` | 名称、时长、时间函数、延迟、迭代次数、方向、填充模式、播放状态 | items# |

### Stencil 扩展

以 `-stencil-` 为前缀的属性驱动 CSS 无法表述的原生效果。它们是 Tern 引擎的特性，不是 Web 标准；Tern 自己的样式表目前只使用 `-stencil-time` 和 `-stencil-particles`。除 `-stencil-caret-animation` 外，它们都来自 `stencil-effects` crate：应用在启动时、其第一个样式表解析之前调用 `stencil_effects::install()`，没有它，样式表会把它们当作未知属性丢弃。

| 属性 | 值 | 初始值 | 继承 | 动画 | 效果 |
| --- | --- | --- | --- | --- | --- |
| `-stencil-caret-animation` | `auto` `blink` `breathe` `steady` \| `caret(<on>, <off>, <fade>)`（时间） | `auto` | 是 | 是 | 可编辑字段中文本光标的闪烁。减弱动态效果会强制为 `steady`。 |
| `-stencil-shape` | `none` \| `shape-union(<smoothness>, round-rect(<x> <y> <w> <h> / <radius> [/ <exponent 2–8>])#)` | `none` | 否 | 是 | 把背景绘制为圆角矩形的平滑并集。 |
| `-stencil-progress` | `<number>` | `1` | 否 | 是 | 驱动 `reveal`（0 隐藏，1 显示）。用 `@keyframes` 对它做动画。 |
| `-stencil-time` | `<time>` | `0s` | 否 | 是 | 为粒子和其他原生效果提供时钟；用 `@keyframes` 对它做动画。 |
| `-stencil-text-effect` | `none` `reveal` `morph` `numeric` | `none` | 否 | 否 | 逐字形的文本运动。`reveal` 随 `-stencil-progress` 从 0→1 让字形动画进入；`morph` 对任何文本替换做动画；`numeric` 对被改变的数字做动画。 |
| `-stencil-text-stagger` | `<number>` ≥ 0 | `0` | 否 | 是 | 每个字形比前一个晚多久开始（0：同时开始）。 |
| `-stencil-text-offset` | `<length> <length>` | `0 0` | 否 | 是 | 字形的起始位置（x y），相对其所在位置。 |
| `-stencil-text-scale` | `<number> <number>` | `1 1` | 否 | 是 | 字形起始缩放（x y）。 |
| `-stencil-text-blur` | `<length>` ≥ 0 | `0` | 否 | 是 | 字形起始模糊半径。 |
| `-stencil-text-duration` | `<time>` ≥ 0 | `300ms` | 否 | 是 | `morph` 和 `numeric` 替换的时长。 |
| `-stencil-snapshot-transition` | `none` `fade` `blur` `wipe-left` `wipe-right` `wipe-up` `wipe-down` `genie` `poof` | `none` | 否 | 否 | 宿主捕获被移除元素时播放的退场效果。由 Tern 触发；插件无法触发。 |
| `-stencil-snapshot-duration` | `<time>` ≥ 0 | `300ms` | 否 | 是 | 该退场的时长。 |
| `-stencil-snapshot-target` | `<length>{4}`（x y w h） | `0 0 0 0` | 否 | 是 | `genie` 收拢到的位置。 |
| `-stencil-background-extension` | `none` `mirror` | `none` | 否 | 否 | 通过镜像扩展背景。 |
| `-stencil-particles` | `none` \| `particles(poof\|sparks\|confetti, <seed>, <count> [, <lifetime>] [, <gravity>])` | `none` | 否 | 是 | 在元素中绘制的带种子粒子爆发，在 `-stencil-time` 处采样。默认值：生命周期 1s，重力 120。 |
| `-stencil-follow` | `none` \| `follow(<frequency> <damping> <response>)` | `none` | 否 | 是 | 弹簧式跟随 `-stencil-follow-target`，而不是跳过去。 |
| `-stencil-follow-target` | `<length> <length>` | `0 0` | 否 | 是 | 跟随者移向的位移（x y）。 |
| `-stencil-squash` | `<number>` 0–0.15 | `0` | 否 | 是 | 由跟随者的加速度产生的挤压与拉伸。 |

```css
.my-answer {
	-stencil-text-effect: reveal;
	-stencil-text-offset: 0 8px;
	-stencil-text-blur: 4px;
	-stencil-text-stagger: .025;
	animation: my-resolve 500ms ease-out both;
}
@keyframes my-resolve { from { -stencil-progress: 0 } to { -stencil-progress: 1 } }
```

### 注册属性

Rust 应用或效果 crate 可以在启动时、任何样式表解析或文档存在之前，用 `stencil_css::register_property` 添加自己的有类型长属性（之后再注册会 panic，名称被占用也会）。每个属性获得一个名称、一个语法（`<number>`、`<length>`、`<length-percentage>`、`<time>`、`<angle>`、`<color>`、列表中的一个标识符、一对数字或长度、逗号分隔的时间或标识符列表，或原生语法）、一个初始值，以及是否继承和是否可动画。随后样式表可像内置属性一样使用它：层叠、CSS 全局关键字、`var()`、过渡、`@keyframes` 和计算值都能工作。

```rust
let level = stencil_css::register_property(stencil_css::PropertyDesc {
	name: "-myapp-level",
	syntax: stencil_css::Syntax::Number,
	initial: "0",
	inherited: false,
	animatable: true,
	invalidation: stencil_css::Invalidation::Paint,
});
```

### 注册函数

应用以同样方式在启动时、样式表使用它们之前添加 CSS 函数（之后再注册会 panic，名称被占用或与内置重名也会）：用 `stencil_ui::register_filter_fn(FilterFnDesc { name, parse, to_gfx, active, spatial, reach, escapes })` 添加滤镜函数，用 `stencil_ui::register_image_fn(name, parse, to_gfx)` 添加图像函数，用 `stencil_ui::register_paint_source(name, paint)` 添加绘制源。`parse` 把函数参数读成值（它们会以空格分隔打印回来，`name(a b c)`；`css::Native` 值按其自身类型打印）。滤镜的 `to_gfx` 在给定 `FilterCx`（元素、其尺寸、层边界和缩放、其层形状，以及为它跨绘制保留的纹理）时推出元素层所应用的 `gfx::Filter`；`active` 表示它是否改变任何东西（不活跃的滤镜不占层），`spatial` 表示它是否在边框盒空间中工作，`reach` 表示其输出使元素墨迹扩大多远，`escapes` 表示它是否能落到任何地方。图像函数的 `to_gfx` 给出每个背景瓦片填充所用的 `gfx::Paint`。`stencil_ui::register_layer_shape` 添加元素内容与背景裁剪所用的解析形状（`stencil-effects` 中的 `-stencil-shape`）。绘制源自己绘制 `background-image: paint(name[, <arg>]*)`，其参数是数字、长度、颜色、字符串或 URL：它只为使用它的盒子运行，给定 `PaintCx::content` 中的图像瓦片，裁剪到层的绘制区域。注册函数在两端是同一函数且参数数量相同时逐参数插值，否则离散切换。

元素扩展（`stencil_ui::register_extension`，也在启动时）是一个原生特性模块，拥有已注册的长属性：当元素的样式声明其中之一时（或在它跟踪该元素期间），文档会在每帧和每次 flush、在 `seek_animations` 时，以及在受跟踪元素被移除时调用它；它为被其认领样式的元素绘制内容（`ExtensionDesc::paints`），并可在作者变换之前添加一个变换（`ExtensionDesc::transforms`）。不声明其任何长属性的元素每次重样式只花一次指针比较。`stencil-effects` 就是这样构建字形运动、粒子和跟随的。

Tern 注册 `monochrome([<color>] [<knockout>] [<stroke>])`：内容以一种墨水绘制（默认 `currentColor`），其浅色部分失去 `<knockout>`（0–1，默认 1）的墨水，其轮廓边缘内宽度为 `<stroke>`（默认 0）的带保持全墨水，因此彩色 emoji 看起来像线稿。

### 布局

布局支持块级（含外边距折叠）、内联格式化（文本、`inline`、`inline-block`）、弹性盒、网格、表格、列表项以及绝对、固定和粘性定位。

| `display` | 布局为 |
| --- | --- |
| `block`、`list-item`、`table-cell`、`-webkit-box` | 块容器（`-webkit-box` 按其垂直、行钳制形式） |
| `flow-root` | 开启新格式化上下文的块容器 |
| `inline` | 最近块级的内联内容 |
| `inline-block`、`inline-flex`、`inline-grid`、`-webkit-inline-box` | 原子内联盒 |
| `flex`、`grid` | 弹性 / 网格容器 |
| `table`、`table-row`、`table-row-group`、`table-header-group` | 表格（自动列布局） |
| `contents` | 无盒子；子节点取而代之 |
| `none` | 不渲染 |

根、弹性盒和网格项，以及绝对或固定定位的盒子会被块化（`inline` → `block`，`inline-flex` → `flex`，……）。`position: sticky` 在绘制时应用其内边距。

块、弹性盒、网格或表格盒子上的 `content-visibility: auto` 只在其内容靠近其滚动容器所显示的窗口部分（两侧各在一段这样的范围之内）、持有焦点、或持有被滚动到视图中或被脚本聚焦的元素时才布局、绘制和暴露它们。同时，盒子保持 `contain-intrinsic-width` / `-height` 给它的尺寸（`auto` 记住它最后一次布局时的尺寸），其内容保持最后的样式，Tab 会跳过它们。`hidden` 总是跳过其内容。给长列表的区块加 `content-visibility: auto; contain-intrinsic-height: auto 200px`，这样只有显示出来的部分才耗费布局。

当上方内容改变尺寸时，滚动容器会让其所读内容留在原处（滚动锚定）：一旦从顶部滚开，滚动端口顶部的盒子就留在原地。`overflow-anchor: none` 为容器关闭此功能，或把某个盒子排除在锚点之外。

网格用 `grid-template-columns` / `-rows` 和 `grid-column` / `grid-row` 的行号与跨度放置项；未放置的项逐行流入下一个空闲单元格：

```css
.board {
	display: grid;
	grid-template-columns: 120px repeat(2, minmax(0, 1fr));
	gap: 6px;
}
.board > div { padding: 8px; border-radius: 6px; background: rgb(from var(--accent) r g b / 14%); }
.board .tall { grid-row: span 2; }
.board .wide { grid-column: 2 / span 2; }
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/styles-css-grid.light.png" srcset="/figures/styles-css-grid.light.png 2x" alt="一个三列网格：固定 120 px 的列中放着一个两行高的单元格，旁边两个相等的 1fr 单元格，下方是一个跨越两个 fr 列的单元格">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/styles-css-grid.dark.png" srcset="/figures/styles-css-grid.dark.png 2x" alt="一个三列网格：固定 120 px 的列中放着一个两行高的单元格，旁边两个相等的 1fr 单元格，下方是一个跨越两个 fr 列的单元格">
</figure>

## 选择器

| 选择器 | 是否支持 |
| --- | --- |
| 类型 `div`、通配 `*`、类 `.a`、id `#a` | 是。类型名不区分大小写，类和 id 区分。 |
| `[attr]` `[attr=v]` `[attr~=v]` `[attr\|=v]` `[attr^=v]` `[attr$=v]` `[attr*=v]` | 是，带 `i`（不区分大小写）或 `s` 标志 |
| 后代（空格）、子级 `>`、下一个同级 `+` | 是 |
| 后续同级 `~`、列 `\|\|`、命名空间 `ns\|a` | 否 |
| 选择器列表 `a, b` | 是。一个无效选择器会丢弃整个规则。 |
| `&` | 在嵌套规则中（见[规则与嵌套](#rules-and-nesting)） |

特异性遵循 Selectors 4。

### 伪类

| 伪类 | 匹配 |
| --- | --- |
| `:hover`、`:active` | 指针之下 / 正被按下 |
| `:focus`、`:focus-visible`、`:focus-within` | 键盘焦点 |
| `:checked`、`:disabled` | 元素有 `checked` / `disabled` 属性（属性测试，类似 `[checked]`） |
| `:first-child`、`:last-child`、`:only-child` | 同级中的位置 |
| `:first-of-type`、`:last-of-type` | 同标签同级中的位置 |
| `:nth-child(An+B [of S])`、`:nth-last-child(An+B [of S])` | 计数位置；`of S` 过滤同级 |
| `:nth-of-type(An+B)`、`:nth-last-of-type(An+B)` | 同标签同级中的计数位置 |
| `:root` | 文档根（在限定作用域的样式表中永不为真） |
| `:empty` | 没有子元素或文本 |
| `:not(S#)`、`:is(S#)`、`:where(S#)` | `:where` 不增加特异性 |

`:not()`、`:is()` 和 `:where()` 的参数是复杂选择器：`:where(table.grid th)`、`:is(.a > .b, .c + .d)` 和 `:not(.off *)` 都可用，元素是每个参数的主体。`of S` 只接受复合选择器（`:nth-child(2n of .on)`）。其他所有（`:has()`、`:enabled`、`:link`、`:visited`、`:target`、`:placeholder-shown`、`:read-only`，……）都是不支持的伪类。

### 伪元素

| 伪元素 | 说明 |
| --- | --- |
| `::before`、`::after`（也有 `:before`、`:after`） | 设置 `content` 时生成盒子；文本字段、`img` 或 `svg` 上不可用 |
| `::marker` | `display: list-item` 且 `list-style-type` 不是 `none` 的列表标记 |
| `::placeholder` | 文本字段的占位文本 |
| `::selection` | 选中的文本；只有其颜色生效 |
| `::spelling-error` | 文本字段中拼错的词；只有 `text-decoration-color` 生效（点线的颜色，默认红色） |
| `::highlight(name)` | 文本字段中名为 `name` 的自定义高亮的原子（聊天附件令牌）；`color` 和 `background-color` 生效 |
| `::-webkit-scrollbar` | 仅 `display: none`（隐藏滚动条） |

伪元素必须结束选择器，且不能出现在 `:is()`/`:not()`/`:where()` 内。

## At 规则

### `@media`

```css
@media (max-width: 720px) and (prefers-reduced-motion: reduce) { … }
```

| 特性 | 值 |
| --- | --- |
| `max-width`、`max-height` | 仅 `px`；与窗口尺寸比较（含端点） |
| `prefers-reduced-motion` | `reduce` |
| `prefers-reduced-transparency` | `reduce`、`no-preference` |
| `prefers-contrast` | `more`、`no-preference` |
| `prefers-color-scheme` | `light`、`dark`；窗口的外观（或应用自己的选择 `Doc::preferences`） |

特性用 `and` 连接；`screen`、`all` 和 `only` 这三个词被允许并忽略。嵌套的 `@media` 块与父块组合。其他任何内容都是错误并丢弃该块：`min-width`、`min-height`、范围语法（`width < 600px`）、`prefers-color-scheme`、`orientation`、`hover`、`not`、`or`、逗号列表以及诸如 `print` 的媒体类型。对于明暗配色，请使用 `light-dark()` 或主题变量（[CSS 变量](variables.md)）。

### `@layer`

```css
@layer base, theme;              /* declares the order */
@layer theme { .row { color: var(--t2); } }
@layer theme.dark { … }          /* a sublayer of theme */
@layer { … }                     /* an anonymous layer */
```

层按其名称在所有样式表中首次出现的顺序排名（后面样式表的 `@layer base` 加入同一层）；层的子层排在其自身规则之前，而无层规则排在任何层之上，无论其特异性如何。对于 `!important` 声明，顺序相反。`@layer` 可嵌套在 `@media` 中，`@media` 可嵌套在 `@layer` 中；它不能嵌套在样式规则内。不支持 `revert-layer`。

### `@keyframes`

`@keyframes name { from {…} 50%, 70% {…} to {…} }`。偏移量为 `from`、`to` 和 0–100% 的百分比。关键帧可以为其后的一段设置 `animation-timing-function`。最后一个具名的 `@keyframes` 胜出。名称在样式表之间是全局的（限定作用域的样式表除外），所以请给你的名称加前缀。

### `@font-face`

为检查错误而解析，然后被忽略：插件无法加载字体。它需要 `font-family` 和 `src`；`font-weight`、`font-display`、`font-style`、`font-stretch`、`unicode-range` 和 `font-feature-settings` 描述符会被接受。

### 其他一切

`@import`、`@supports`、`@container`、`@property`、`@namespace`、`@page`、`@scope`、`@starting-style` 和 `@counter-style` 会被拒绝，报 `unsupported at-rule`。

## 过渡与动画

过渡遵循 CSS Transitions（含 Chromium 的逆转行为）；`@keyframes` 动画遵循 CSS Animations。当 `transition-property` 中的某个属性通过样式变化（你的视图切换的类、`:hover`，……）改变值时，过渡开始。`transition-property: all` 涵盖「Animates」列为是的每个属性。命名一个不做动画的属性什么也不做；命名未知属性会被接受并忽略。

动画对「Animates: yes」的属性（长度、颜色、数字、阴影、变换、滤镜，……）插值。关键字属性（`display`、`visibility`、`position`，……）和自定义属性离散切换；无法插值的一对值也是如此。

你的过渡和动画不会自行关闭。用 `@media (prefers-reduced-motion: reduce) { … }` 尊重用户的设置。光标已经这样做了。

## 限定作用域的样式表

TSP 程序随其界面附带的样式表限于该界面。插件样式表不限定作用域。在限定作用域的样式表中：

- 每个选择器获得一个前导的 `[data-scope="<scope>"]` 祖先（不增加特异性），因此规则只在该界面内匹配，`:root` 永远不匹配。
- 它自己的 `@keyframes` 是私有的：样式表中的 `animation-name` 声明引用它自己的副本；其他名称保持全局。
- 作用到界面之外的声明会带错误被丢弃：任何 `url()`（图像、遮罩、滤镜、SVG 绘制）和 `position: fixed`，在 `@keyframes` 内也是如此。

## 从 Web 过来

- 没有 `rem`、`ex`、`lh`、`vmin`、`vmax`、动态视口或绝对单位：请用 `px`、`em`、`ch`、`%`、`vw`、`vh`。
- 没有 `~` 组合符，也没有 `:has()`。选择器参数只能是复合选择器。
- `:checked` 和 `:disabled` 测试属性；除了这两个，没有 `:enabled`、`:link`、`:visited`、`:target` 或表单状态伪类。
- `@media` 只认识 `max-width`、`max-height`（px）和四个偏好特性。没有 `min-width`。随配色方案切换的颜色，用 `light-dark()` 比用 `prefers-color-scheme` 块读起来更好。
- 没有 `@import`、`@layer`、`@supports`、`@container`、`@property`、`@scope` 或 `@starting-style`。`@font-face` 被忽略。
- 没有 `revert`/`revert-layer`；`all` 只接受 `inherit`、`initial`、`unset`。
- 缺失的属性包括 `text-shadow`、`text-indent`、`word-spacing`、`aspect-ratio`、`object-position`、`border-spacing`、`grid-template-areas`、`grid-auto-*`、`grid-area`、`grid-column-start` 及其他线长属性、`place-self`、`float`、`clear`、`background-attachment`（`background` 简写会丢弃其关键字）、`font-variant`（`font-variant-numeric` 除外）、`font-feature-settings`、`text-underline-offset`、`resize`、`accent-color`、`appearance`、`counter-*`、`quotes`、`transition-behavior`、`animation-composition`，以及所有逻辑属性（`margin-inline`、`padding-block`、`inset-inline-start`，……）。使用它们会记录 `unknown property`。
- 没有 `fit-content` 尺寸关键字，没有 `repeat(auto-fill | auto-fit, …)`，没有命名网格线，没有三值位置，没有 `linear()` 缓动，没有超出 `calc()`、`min()`、`max()` 和 `clamp()` 的数学运算。
- 颜色：没有 `hwb()`、`lab()`、`lch()` 或 `color()` 函数，没有系统颜色。`color-mix()` 和相对颜色可用。
- 没有 `conic-gradient()`；`cursor` 不接受 `url()`；`clip-path` 只接受 `inset()`。
- `::-webkit-scrollbar` 只能隐藏滚动条；`::selection` 只接受颜色。
- 过渡和动画在减弱动态效果下不会自行跳过；请加上媒体查询。
