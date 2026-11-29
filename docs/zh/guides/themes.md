# 自定义主题

Tern 使用 omp 的主题，你也可以用 CSS 编写自己的主题。每个主题要么是浅色，要么是深色，Tern 会各选一个：窗口为深色时用深色主题，为浅色时用浅色主题（设置 › 外观 › 外观）。添加主题后，用 **Change theme…**（macOS 上为 ⌃⌘T，其他地方为 Ctrl+Shift+M）或在 设置 › 外观 › 主题 中选择它。

```css
@import "dark-gruvbox";

:root {
	--tv-bg: #1d2021;
	--accent: #fe8019;
	--omp-mdHeading: #fabd2f;
}

[role='tab'][aria-selected='true'] {
	font-weight: 600;
}
```
把它保存为 `<config>/themes/campfire.css`，选择器中就会出现一个名为 `campfire` 的深色主题：gruvbox，带有更暗的终端、橙色强调色、omp 聊天中的黄色标题以及加粗的当前标签页。

## CSS 主题

CSS 主题构建在另一个主题之上，并把其规则覆盖在其上。

- **基础主题。** 开头的 `@import "<theme>";` 指定它所构建的主题：内置主题、omp 的主题或另一个 CSS 主题，按选择器显示的名称。没有它时，则构建在 omp 该外观的默认主题上（深色为 `titanium`，浅色为 `light`）。
- **浅色或深色。** `:root` 规则中的 `color-scheme: light` 或 `color-scheme: dark` 使其成为该外观；没有则采用其基础主题的外观，两者都没有则为深色。`light-dark(<light>, <dark>)` 值会选取所显示外观对应的一侧。
- **每条规则都胜出。** 每条声明都算作 `!important`，且该表排在 Tern 和每个插件的样式表之后，因此任何特异度的规则都能胜过它们。只有内联的 `!important` 能胜过它。
- **要设置什么。** 在 `:root` 上设置 Tern 绘制所用的变量：终端的 `--tv-bg`、`--tv-fg`、`--tv-cur` 和 `--ansi0` … `--ansi15`，界面的 `--page`、`--accent`、`--ink`、`--t1` … `--t4`、`--ok`、`--bad` 和 `--warn`，高亮代码的 `--tk-*`，以及 omp 聊天的颜色 `--omp-<token>`。[CSS Variables](../styles/variables.md) 列出了全部。面板跟随 `--tv-bg`，细线和 chip 填充跟随 `--ink`。任何其他规则会重新样式化其所选内容。
- **CSS 之外。** 选择器的色块，以及程序向终端询问颜色（OSC 4、10、11 和 12）时得到的颜色，来自主题中 `@media` 之外的裸 `:root` 规则：`--tv-bg`、`--tv-fg`、`--tv-cur`、`--tv-cur-ink`、`--accent` 和 `--ansi0` … `--ansi15`，形式为颜色、`light-dark()` 或另一变量的 `var()`。Tern 按原样使用它们，不会对 omp 主题做那些可读性调整。
- **链。** 构建在另一个主题上的 CSS 主题会获得两张表，基础的在前，并且可以使用基础的 `:root` 变量。

## 主题所在位置

| 文件夹 | 存放 | 读取时机 |
| --- | --- | --- |
| `<config>/themes/`，与 `settings.json` 相邻 | Tern 的 CSS 主题，`<name>.css` | 总是。 |
| Tern 应用存储中的 `Documents/Themes`，与 `Plugins` 相邻（iOS 上为 Files 应用的 On My iPhone 或 iPad › Tern › Themes） | Tern 的 CSS 主题 | 在 iOS 和 Android 上，替代 `<config>/themes/`。 |
| omp 的 `themes/`：`~/.omp/agent/themes/`，或命名 omp 配置文件的 `~/.omp/profiles/<name>/agent/themes/` | omp 的主题，`<name>.json` | omp 已在此机器上配置。 |

`<config>` 是 Tern 的配置目录（[Directories](../concepts/packages.md#directories)）；设置 › 高级 会显示这两个文件夹。Tern 不会创建其 `themes` 文件夹，因此在添加第一个主题之前要先创建它。

连接到主机的手机或平板会从自己的文件夹读取主题，而不是主机的。要在那里使用位于你电脑上的主题，请把它的文件复制到 Files 应用的 `Themes` 文件夹中，并连同它所构建于其上的 CSS 主题一起复制。

- **名称。** 文件名去掉扩展名就是主题的名称。以内置主题命名的文件（`titanium.css`）会被跳过，omp 中也是如此。当两个文件夹中有同名主题时，Tern 使用自己的。
- **实时编辑。** Tern 监视这两个文件夹。新增、更改或删除的文件会在大约一秒内出现，因此你可以在主题显示时编辑它。
- **损坏的文件。** 如果 CSS 主题的 `@import` 不是带引号的名称后跟 `;`，或指定了不存在或循环指向自身的主题，Tern 会忽略它；如果 omp 主题不是有效 JSON、含有不是对象的区段，或 `ansi` 列表长度不是恰好 16 项，也会被忽略。Tern 无法解析的 CSS 声明会被丢弃，其余部分仍然生效。[日志](debugging.md#log-files)会说明原因，以及行和列。
- **选择。** 在 Tern 中选择主题会把它保存到 `settings.json`（`theme_dark` 或 `theme_light`）。在你选择之前，Tern 会遵循 omp `config.yml` 中的 `theme.dark` 和 `theme.light` 设置，它们可能指定任一文件夹中的主题。设置 › 外观 › **Follow omp** 会清除你的选择，让 Tern 重新遵循 omp。

## omp 的主题

omp 主题是 omp 格式的 JSON 对象，它的每个部分对 Tern 来说都是可选的：

| 键 | 存放 |
| --- | --- |
| `vars` | 其他区段可以引用的命名颜色。 |
| `colors` | omp 的颜色 token（`accent`、`success`、`muted`、`syntaxString`、…）。 |
| `export` | omp 的 HTML 导出颜色：`pageBg`、`cardBg`。 |
| `terminal` | 主题所针对的终端：`background`、`foreground`、`chrome`、`widget` 以及 16 色 `ansi` 列表。 |
| `$schema` | 被 Tern 忽略；编辑器用它做补全。 |

omp 只加载 `colors` 包含其全部 token 的主题；Tern 读取其中少数几个，其余自行推算。要在编辑器中对照 omp 的 schema 检查主题，请添加 `"$schema": "https://raw.githubusercontent.com/can1357/oh-my-pi/main/packages/coding-agent/theme-schema.json"`。

### 颜色值

`vars`、`colors`、`export` 和 `terminal` 中的每个值都是以下之一：

| 值 | 含义 |
| --- | --- |
| `"#rrggbb"` 或 `"#rgb"` | 该颜色。Alpha 数字（`#rrggbbaa`）会被忽略。 |
| 数字，`0`–`255` | xterm 256 色表中的该条目。 |
| `"name"` 或 `"$name"` | 名为 `name` 的 var，或该名称的 `colors` token。最多会跟随 8 个名称的链。 |
| `""` | 未设置：Tern 使用自己的颜色，等同于省略该键。 |

Tern 无法解析的值（例如拼错的名称）视为未设置。

### Tern 读取什么

| 键 | Tern 用它来 | 缺失时 |
| --- | --- | --- |
| `terminal.background` | 终端背景。背景为深色时主题即为深色。 | 用 `export.pageBg`，然后 `colors.statusLineBg`，否则用接近黑色的颜色。 |
| `terminal.foreground` | 程序未着色的文本。 | 用 `colors.text`，否则用背景色相的中性色。 |
| `terminal.chrome` | 侧边栏、标签栏和标题栏。 | 比背景暗一档。 |
| `terminal.widget` | 凸起的行和按钮。 | 当 `export.cardBg` 的明度接近背景时用它，否则用背景和文本的混合色。 |
| `terminal.ansi` | ANSI 颜色 0–15，全部 16 个按顺序。 | Tern 用主题的其他颜色生成它们。 |
| `colors.accent` | 选择、焦点、光标和高亮的控件。 | 用 `colors.borderAccent`，否则用文本颜色。 |
| `colors.borderAccent`, `colors.border` | 强调渐变中的第二种颜色。 | 强调色。 |
| `colors.success`, `colors.error`, `colors.warning` | 完成、失败和警告标记；没有 `ansi` 列表时也用作 ANSI 绿、红和黄。 | 文本颜色。 |
| `colors.muted`, `colors.dim` | 次要和浅淡的界面文本；`dim` 也用作 ANSI 亮黑。 | 文本和背景的混合色。 |
| `colors` 中其他每个文本 token（`mdHeading`、`mdLink`、`mdCode`、`mdQuote`、`syntaxKeyword`、`toolDiffAdded`、`toolTitle`、`thinkingText`、`statusLineModel`、…） | omp 用它着色的内容，在 omp 聊天和窗格中的其他原生视图中：标题、链接、引用、高亮代码、差异、工具标题。 | Tern 为这类文本使用的自己的颜色。 |

其他以 `Bg` 结尾的 token（`userMessageBg`、`toolErrorBg`、…）会被忽略：卡片和选择保持 Tern 的填充。

除非全部 16 个条目都是 Tern 能解析的颜色，否则 Tern 会忽略 `ansi` 列表。没有它时，它会构建该表：红、绿和黄在色相合适时来自 `error`、`success` 和 `warning`，蓝、品红和青则来自主题中最接近这些色相的颜色。亮色是普通颜色的较浅版本。Tern 会在 `vars` 和 `colors` 中的每种颜色里寻找这些色相，但排除以 `Bg` 结尾的 token。同样的颜色还提供主题的橙色，用于标记正在运行的工作。

程序也能看到主题：向终端询问其颜色（OSC 4、10、11 和 12）的程序会得到主题的 ANSI 颜色、背景、前景和光标。

### 可读性

Tern 会更改 omp 主题中在背景上难以阅读的颜色：

- 终端文本至少获得 4.5:1 的对比度。
- ANSI 颜色至少获得 3:1。深色主题上的黑色和浅色主题上的白色保持不变，因为程序把它们用作填充。
- 强调色至少获得 3:1，次要界面文本在其所在的每个表面上至少获得 4.5:1。
- omp 聊天使用的 token 颜色在背景、代码块和弹出层上至少获得 4.5:1；注释、边框、分隔符、`muted` 和 `dim` 获得 3:1。

已经足够清晰的颜色会保持你写的样子。不够清晰的会在其自身色相中变亮或变暗，直到可以辨认，因此文件中非常暗的颜色在 Tern 中可能看起来更亮。

## 完整示例

一个独立的浅色主题，带有完整的 ANSI 表，构建在 omp 的默认浅色主题上：

```css
:root {
	color-scheme: light;
	--paper: #fbf8f1;
	--ink: #1f2328;

	--tv-bg: var(--paper);
	--tv-fg: var(--ink);
	--tv-cur: #2f5f9e;
	--tv-cur-ink: var(--paper);
	--accent: #2f5f9e;
	--ok: #4d7a35;
	--bad: #b0412e;
	--warn: #9a6a00;

	--ansi0: #1f2328;
	--ansi1: #b0412e;
	--ansi2: #4d7a35;
	--ansi3: #9a6a00;
	--ansi4: #2f5f9e;
	--ansi5: #8a3f8f;
	--ansi6: #1f7a7a;
	--ansi7: #d8d2c4;
	--ansi8: #6b6459;
	--ansi9: #c4513c;
	--ansi10: #5e9142;
	--ansi11: #b07d0a;
	--ansi12: #3d72b8;
	--ansi13: #a04ea6;
	--ansi14: #2a9090;
	--ansi15: var(--paper);

	--omp-mdHeading: #8a3f8f;
	--tk-keyword: #b0412e;
	--tk-string: #4d7a35;
}

#statusline {
	letter-spacing: 0.01em;
}
```

## 另见

- [CSS Variables](../styles/variables.md)：主题可以设置的每个变量。
- [Chrome and Styling](chrome.md)：用 CSS 从插件重新样式化 Tern 的窗口。
