# Chrome 与样式

插件的窗口端可以重新命名标签页和窗口、为状态行添加片段、选择程序显示的图标，并添加全局 CSS。标题和片段来自 chrome 格式化器：它们是小输入表的纯函数，Tern 在绘制时调用它们，因此它们在紧张的时间预算下运行，其结果会被缓存。
样式来自清单的 `styles` 文件和 `tern.css`。

```lua
tern.chrome.tab_title(function(tab)
	if tab.name then
		return nil -- keep names the user gave
	end
	return string.match(tab.cwd or "", "([^/]+)/*$")
end)
```

## 格式化器

| 格式化器 | 为谁调用 | 结果 | 多个插件时 |
| --- | --- | --- | --- |
| `tern.chrome.tab_title(fn)` | 当前会话的每个标签页。 | 一个标题字符串，或 `nil` 表示使用 Tern 自己的。 | 按 id 顺序，第一个给出标题的插件胜出。 |
| `tern.chrome.window_title(fn)` | 窗口。 | 一个标题字符串，或 `nil` 表示使用 Tern 自己的。 | 第一个给出标题的插件胜出。 |
| `tern.chrome.status(fn)` | 聚焦的窗格。 | 一个片段列表，或 `nil` 表示没有。 | 每个插件的片段都会显示，按插件 id 顺序。 |

每个插件在每个槽位只有一个格式化器；再次注册会替换它。空字符串视同 `nil`。格式化器的标题会替换 Tern 的标题，即使对于用户重命名过的标签页也是如此，因此当用户名称应当胜出时要检查 `tab.name`。

格式化器是纯的：

- **没有 `cx`。** 格式化器只接收其输入表。它可以读取 `tern.kv`、`tern.fs` 和 upvalue，但不能对窗口采取操作。
- **4 ms 预算。** 运行更久的格式化器会引发 `tern: tab_title exceeded 4 ms`（或 `window_title`、`status`），弹出 toast，并暂停：最初 5 秒，如果持续触发则更长。
- **按输入缓存。** 每个不同的输入表只格式化一次；Tern 复用结果，直到输入改变。缓存每个格式化器最多保留 256 个输入，并在插件重新加载或注册任何东西（命令、快捷键或格式化器）时，以及在 `tern.chrome.refresh()` 时被丢弃。

失败（错误、错误的返回类型、超出预算）会在触发它们的那一帧之后弹出 toast `Plugin <name>: <slot> failed`；该帧使用 Tern 自己的标题或不显示片段。

## 刷新

当会话变化（焦点、标题、目录、命令开始或结束）以及窗格打印时，Tern 会重绘 chrome。一个格式化器的答案如果依赖于其输入之外的东西（时钟、文件、进程结果），在发生上述情况之一之前会显示其第一个答案。将这类数据保留在 upvalue 中，并在其变化后调用 `tern.chrome.refresh()`：

- 它会丢弃此窗口的每个格式化器的缓存结果（标签页标题、窗口标题、状态片段）。
- 它会唤醒窗口，并在下一帧重绘其标签页、状态行和标题，因此每个格式化器都会用当前输入再次运行。

只有该窗口会刷新；每个窗口有自己的窗口端。在格式化器中调用 `refresh` 会引发 `tern.chrome.refresh: not from a formatter`（否则它会在每一帧再次运行该格式化器）：请从定时器、进程或 fetch 回调、事件处理程序或命令中调用它。

会滴答的片段从 `tern.timer` 调用它，在有东西可计数时每秒一次，在没有东西时停止定时器，因此空闲窗口不运行任何 Lua。[长时间运行的命令](../examples/longrun.md) 以这种方式显示聚焦窗格的运行时间。[下面的示例](#a-segment-fed-by-a-process)在每次轮询后刷新。

## 输入

`tab_title(tab)` 得到：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `id` | `number` | 标签页 id。 |
| `name` | `string?` | 用户给该标签页的名称。 |
| `cwd` | `string` | 聚焦窗格的目录；未知时为 `""`。 |
| `program` | `string` | 聚焦窗格的程序。 |
| `title` | `string` | 聚焦窗格的标题。 |
| `panes` | `number` | 该标签页有多少个窗格。 |
| `busy` | `boolean` | 其中一个是否正在运行命令。 |

`window_title(win)` 得到：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `space` | `string` | 当前会话的名称（Tern 自己的窗口标题）。 |
| `tab` | `string?` | 活动标签页的标题。 |
| `pane` | `number?` | 聚焦窗格的 id。 |
| `cwd` | `string?` | 聚焦窗格的目录。 |
| `tabs` | `number` | 当前会话有多少个标签页。 |

`status(pane)` 得到聚焦窗格：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `pane` | `number` | 窗格 id。 |
| `cwd` | `string` | 其目录；未知时为 `""`。 |
| `program` | `string` | 其程序。 |
| `title` | `string` | 其标题。 |

`cx.session:tabs()` 和 `cx.session:panes()` 返回与 `tab_title` 和 `status` 所接收形状相同的表。远程宿主上的窗格报告的是那台宿主上的目录；`tern.fs` 读取的是窗口自己的机器。

## 状态片段

状态格式化器返回一个片段表列表：

| 字段 | 必需 | 含义 |
| --- | --- | --- |
| `text` | 是 | 片段的文本。 |
| `icon` | 否 | 在文本之前显示的 Tern 图标名称；未知名称不显示图标。 |
| `tone` | 否 | 颜色：`accent`、`muted`、`ok`、`warn`、`error`（或 `bad`）有 Tern 样式；任何其他值只是你的 CSS 的一个属性。 |
| `command` | 否 | 点击时运行的动作名称（`"new_tab"`、`"plugin.<plugin>.<id>"`）。 |

没有 `text` 的片段，或不是表的列表项，会使格式化器失败。`command` 在点击片段时解析；无法解析的会弹出 `A status segment's command is unknown`。

片段渲染在状态行的末尾，在窗格大小之后：

```html
<footer id="statusline">
	…
	<span class="sl-plugins">
		<span class="sl-plugin" data-plugin="ID" data-tone="TONE">ICON TEXT</span>
		<span class="sl-plugin on" data-plugin="ID" role="button" title="COMMAND">…</span>
	</span>
</footer>
```

`data-tone` 只在片段设置 `tone` 时出现。带有 `command` 的片段会获得类 `on`、`role="button"` 以及其动作名称作为工具提示。状态行只在状态栏开启时显示（`status_bar` 命令）。

## 文件面板按钮

`tern.files.button` 向「文件」面板的头部添加一个按钮，位于其自己的工具旁边，并在点击时用该面板显示的文件夹及其选择运行处理程序。与格式化器不同，它不是纯的：处理程序会得到 `cx`，如同命令的处理程序。参见 [窗口 API](../reference/api-window.md#ternfilesbutton)。

```lua
tern.files.button({
	id = "copy-paths",
	title = "Copy selected paths",
	icon = "copy",
	run = function(files, cx)
		if #files.selection > 0 then
			cx:copy(table.concat(files.selection, "\n"))
		end
	end,
})
```

```html
<header class="ft-head">
	…
	<div class="ft-tools">
		…
		<span class="ft-plugins on">
			<button class="icon-btn ft-hb ft-rv ft-plugin" data-plugin="ID" data-id="BUTTON" title="TITLE">ICON</button>
		</span>
		<button class="icon-btn ft-hb ft-rv" title="More">…</button>
		…
	</div>
</header>
```

## 程序图标

每个标签页为每个运行的窗格显示一个程序图标：有图标的标签页上是应用图块，纯文本标签页中是扁平符号，命令面板的窗格行和停靠卡片中也是如此。`tern.chrome.program_icon(program, icon)` 为某个程序选择另一个图标，`program_icons` 设置为用户做同样的事：

```lua
-- Codex tabs wear OpenAI's mark instead of Codex's tile.
tern.chrome.program_icon("codex", "provider-openai")
-- Neovim (not Vim) wears a sparkle; `nil` takes a choice back.
tern.chrome.program_icon("nvim", "sparkle")
```

```json
{ "program_icons": { "codex": "provider-openai", "nvim": "sparkle" } }
```

`program`（或设置的键）是程序键或命令名，匹配时忽略大小写。程序键是 Tern 检测到的：来自命令行、程序标题，或界面程序用 `hello` 报出的名称，也是每个图标作为 `data-program` 携带的东西。命令名是运行中命令的第一个词去掉其目录（`nvim`、`npm`；在提示符处是 shell 的，例如 `zsh`），即 `tab.program` 给出的内容；不运行终端的区块（文件、git、浏览器）没有命令名。这些键：

| 键 | 程序 |
| --- | --- |
| `shell` | 在其提示符处的 shell |
| `vim`、`helix`、`emacs`、`editor` | Vim 和 Neovim；Helix；Emacs；nano、micro、kakoune 及其他编辑器 |
| `btop`、`htop`、`top`、`monitor` | btop；htop；top；glances、k9s 及其他监视器，以及任务管理器区块 |
| `git`、`lazygit` | git、gh、tig 和 git 区块；lazygit、gitui |
| `claude`、`codex`、`omp`、`hermes`、`gemini`、`copilot`、`cursor-agent`、`opencode`、`agent` | 编码 agent；其余（aider、amp、goose）使用 `agent` |
| `cargo`、`node`、`bun`、`deno`、`python`、`ruby`、`java`、`go`、`lua`、`php`、`elixir`、`haskell`、`swift`、`zig`、`julia` | 语言、运行时及其工具（`node` 涵盖 npm、pnpm、vite；`python` 涵盖 pip、uv 和笔记本区块） |
| `docker`、`kubernetes`、`terraform`、`nix`、`packages` | 容器、集群、基础设施、Nix、系统包管理器 |
| `tmux`、`make`、`build`、`ssh`、`pager`、`database` | 多路复用器；make 和 just；其他构建；远程登录；分页器和 man；数据库 shell 和 SQLite 区块 |
| `file`、`screen`、`board`、`carly` | 文件、屏幕、看板和 Carly 区块 |
| `other` | 任何其他程序 |

窗格的图标依次来自：其会话自己的图标（omp 的会话会设置一个）、第一个插件为其命令名所做的选择（插件按 id 顺序）、然后为其程序键、设置为命令名所做的选择、然后为键，最后是 Tern 自己的。`icon` 是任何 Tern 图标名称（[图标名称](../elements/data.md#icon-names)），也可以是提供者的标志 `provider:<id>`。应用图块（`tile-*`）按原样代替卡片；任何其他图标会被绘制在空白卡片上，并在纯文本标签页中扁平显示。未知名称会在 `program_icon` 中引发错误；在设置中则会被跳过。「设置 › 外观 › 程序图标」以逗号分隔的 `program=icon` 对来编辑该设置。

窗格的每个图标（`.tn-dk-c` 图块、`.tn-face` 面）都携带 `data-program`（其程序键），并在插件或设置选择了图标时携带 `data-icon`（所选图标的名称），因此 CSS 可以重新样式化某个程序的图标，无论它们由什么绘制：

```css
.tn-dk-c[data-program='codex'] { opacity: 0.6; }
```

## 全局 CSS

有两个来源将样式表安装到机器上的每个窗口：

| 来源 | 样式表名称 | 时机 |
| --- | --- | --- |
| 清单 `styles` | `plugin:local:<id>:styles` | 加载时，在窗口入口运行之前。文件按顺序拼接（总共最多 256 KiB）。没有窗口入口也能工作，并且在窗口入口加载失败时仍然保留。 |
| `tern.css(name, source)` | `plugin:local:<id>:<name>` | 在发起它的调用返回时：在入口完成加载之后，或在调用它的处理程序之后。 |

`name` 是 ASCII 字母、数字、`_` 和 `-`，且不能是 `styles`；其他任何值会引发 `tern.css: bad name`。用相同名称再次调用 `tern.css` 会就地替换该样式表，因此插件可以在运行时（从命令、事件、定时器）重新样式化。

远程宿主的插件也会给你的窗口设置样式：附加宿主上每个带有清单 `styles` 的就绪插件会安装为 `plugin:<slot>:<id>:styles`，其中 `<slot>` 是该宿主在窗口中的编号。只有清单样式会传递：`tern.css` 属于窗口端，而远程宿主的窗口端不会在你的窗口中运行。参见 [分发](distribution.md#remote-hosts)。

Web 标签页不运行 Lua，因此 `tern.css` 样式表永远不会到达它。它会安装为其提供服务的守护进程的就绪插件的清单 `styles`，名称为 `plugin:0:<id>:styles`，并在该守护进程的插件重新加载时重新安装它们。

### 层叠

插件样式表位于 Tern 自己的样式表之后，因此同等特异性的规则会胜过 Tern 的。样式表在名称首次安装时排在最后，被替换时保持其位置。重新加载会移除每个 `plugin:local:*` 样式表并重新安装它们，清单样式在前，然后是 `tern.css` 样式表。插件之间（以及本地和远程宿主的样式表之间）的顺序会随重新加载而变动；不要依赖它，当两个插件为相同元素设置样式时请使用特异性。用户的 [CSS 主题](themes.md#css-themes) 排在每个插件样式表之后，并胜过所有插件样式表。

CSS 解析错误不会引发：它们会以 `plugin style sheet has errors` 连同样式表名称被记录。

### 有用的选择器

| 什么 | 选择器 |
| --- | --- |
| 插件的状态片段 | `#statusline .sl-plugin[data-plugin='<id>']`，配合 `[data-tone='…']` 和 `.on` |
| 插件的文件面板按钮 | `.ft-head .ft-plugin[data-plugin='<id>']`，带 `[data-id='<button>']` 的那个 |
| 标签页、窗格行和停靠卡片上窗格的程序图标 | `.tn-dk-c`（应用图块）和 `.tn-face`（扁平符号），配合 `[data-program='<key>']`（[程序图标](#program-icons)）、在选择了一个时的 `[data-icon='<name>']`、`[data-pane='<id>']` 和 `[data-st='waiting'\|'failed'\|'working'\|'done'\|'bell']` |
| 插件区块的区域 | `.sf-main[data-surface='plugin.<plugin>.<block>']`，以及 `.sf-dock` 和 `.sf-layer` |
| 区块或透镜视图的节点 | `.sf-<kind>`（`.sf-table`、`.sf-badge`、`.sf-card` 等）；来自节点 `role` prop 的 `[data-role='…']` |
| 透镜区块 | `.sf-block[data-role='lens.plugin.<plugin>.<lens>']`，配合 `[data-state='running']` 或 `[data-state='done']`，以及失败退出后的 `.failed` |

插件区块的类型以区域元素的 `data-surface` 属性到达 CSS，而不是以 `data-role`：`data-role` 属于其中的节点，节点携带自己的 `role` prop。

给你的节点一个 `role`（任何节点都可以），并按它设置样式：角色名称是你的，`[data-role='myplugin.row']` 不会与 Tern 的样式冲突。Tern 的样式表通过变量着色，例如 `--accent`、`--t1` 到 `--t4`（文本从最强到最淡）、`--ok`、`--warn` 和 `--bad`；使用它们能让插件的样式在亮色和暗色主题中都正确。在 `--accent-fill` 上绘制白色文本或字形，即主题强调色被加深直到白色可读；`--accent` 本身用于圆环、色调和边框。

### 图像：`url()`

全局样式表中的 `url()` 指向插件的文件：相对于插件目录的路径（包含 `plugin.toml` 的那个目录，无论规则在 `styles` 的哪个文件中），例如 `url(icons/ts.svg)` 或 `url('./icons/ts.svg')`。Tern 在安装样式表时解析它，在清单 `styles` 和 `tern.css` 样式表中都一样，并且无论多少规则和行使用它，每张图像只加载一次。

- `background-image` 绘制 SVG、PNG、JPEG、GIF、WebP、BMP、ICO 和 TIFF 文件（动画的第一帧），每边最大 4096 px。SVG 按显示器的比例栅格化；位图的 CSS 尺寸就是其像素尺寸。`background-size`、`-position` 和 `-repeat` 照常生效。
- `data:` URL（`data:image/svg+xml,…`，base64 或百分号编码）在任何地方都可用，远程宿主的样式表中也可以；`url(#id)` 过滤器引用保持原样。
- 拒绝并会以 `plugin style sheet url() …` 连同插件 id 每个 URL 记录一次的内容：绝对路径、其他 scheme（`https:`、`file:`）、`..`、指向插件目录之外的链接、缺失的文件，以及远程宿主样式表中的任何文件 `url()`（它们的文件在那台宿主上）。被拒绝的 `url()` 不绘制任何东西；其规则的其余部分仍然适用。
- 路径是字面的：不做百分号解码，`?query` 或 `#fragment` 会被忽略。
- `url()` 在自定义属性中也可用（`--icon: url(a.svg)` 然后 `background-image: var(--icon)`）：它在属性声明处解析。
- `mask-image` 只接受渐变：那里的 `url()` 能解析但不遮罩任何东西，因此请以图标本身的颜色提供单色图标来进行着色。

### 文件图标

「文件」面板的行会标明其条目，以便样式表可以给每个条目自己的图标，如同 VS Code 图标主题所做的那样。每一行 `.ft-row` 及其图标框 `.ft-ic`（14×14 px，持有内置的 `svg.ico`：Tern 为该条目自己的图标，以及行文本颜色中的 Material Icon Theme 字形）携带：

| 属性 | 值 |
| --- | --- |
| `data-name` | 条目的名称，小写：`cargo.lock`、`.env`、`foo.test.ts`。紧凑文件夹链的行（`crates/tern/src`）命名其最后一个文件夹。 |
| `data-ext` | 名称最后一个点之后的文本，小写，不含点：`lock`、`ts`、`archive.tar.gz` 的 `gz`。文件夹、`.env` 这样的点文件、没有点的名称（`justfile`）或结尾是点的名称为空。 |
| `data-kind` | `dir` 或 `file`（链接按其指向的内容计）。 |
| `data-open` | 仅文件夹：展开时为 `true`，折叠时为 `false`。 |

这些对本地和远程根都成立，并随行滚动。`.ft-ic` 有 `background-repeat: no-repeat`、`background-position: center` 和 `background-size: contain`，因此主题设置 `background-image` 并隐藏内置字形：

```css
/* every file without a better match */
.ft-ic[data-kind='file'] { background-image: url(icons/file.svg); }
/* by extension */
.ft-ic[data-kind='file'][data-ext='ts'] { background-image: url(icons/typescript.svg); }
/* by a multi-part extension: a suffix match */
.ft-ic[data-kind='file'][data-name$='.test.ts'] { background-image: url(icons/test-ts.svg); }
/* by exact name */
.ft-ic[data-kind='file'][data-name='cargo.lock'] { background-image: url(icons/lock.svg); }
/* folders, collapsed and expanded, by name */
.ft-ic[data-kind='dir'] { background-image: url(icons/folder.svg); }
.ft-ic[data-kind='dir'][data-open='true'] { background-image: url(icons/folder-open.svg); }
.ft-ic[data-kind='dir'][data-name='src'] { background-image: url(icons/folder-src.svg); }
.ft-ic[data-kind='dir'][data-name='src'][data-open='true'] { background-image: url(icons/folder-src-open.svg); }
/* hide the stock glyph wherever the theme paints */
.ft-ic[data-kind] > svg.ico { display: none; }
```

特异性在匹配之间决定，因此像上面那样把主题从一般到具体排序，正如 VS Code 解析的方式：精确名称（`fileNames`、`folderNames` / `folderNamesExpanded`），然后是最长的匹配后缀（`data-name` 上的 `$=`），然后是扩展名（`fileExtensions`），最后是默认（`file`、`folder` / `folderExpanded`）。每个属性增加相同的特异性，因此给更具体的规则一个额外属性（`[data-kind='file']`），或将其放在样式表更靠后的位置。匹配名称时要小写：这些属性就是小写的。从图标主题的 JSON 生成样式表是对其映射的循环；一千条规则的主题只会消耗可见行所用图标的花费。

## 完整示例

### 标签页与窗口标题

```lua
local function basename(path: string): string
	return string.match(path, "([^/]+)/*$") or path
end

tern.chrome.tab_title(function(tab)
	if tab.name then
		return nil
	end
	local cwd = tab.cwd or ""
	local dir = if cwd == "" then "~" else basename(cwd)
	local label = if tab.program == "" then dir else dir .. " · " .. tab.program
	if tab.panes > 1 then
		label ..= string.format(" (%d)", tab.panes)
	end
	return label
end)

tern.chrome.window_title(function(win)
	if win.tab == nil then
		return nil
	end
	return win.space .. " — " .. win.tab
end)
```

### 来自聚焦目录的片段

该片段只依赖于 `pane.cwd`，它是输入的一部分，因此缓存正好合适：每个目录只读取文件一次。

```lua
local function first_word(path: string): string?
	if not tern.fs.exists(path) then
		return nil
	end
	local ok, text = pcall(tern.fs.read, path)
	if not ok then
		return nil
	end
	return string.match(text, "^%s*(%S+)")
end

tern.chrome.status(function(pane)
	local cwd = pane.cwd
	if cwd == nil or cwd == "" then
		return nil
	end
	local version = first_word(cwd .. "/.nvmrc")
	if version == nil then
		return nil
	end
	return { { text = "node " .. version, tone = "muted" } }
end)
```

### 由进程供给的片段

这个插件每分钟轮询 `gh` 获取等待审查的拉取请求数量，并在每次答复后调用 `tern.chrome.refresh()`，以便片段显示新的计数。点击片段会运行插件的命令。

```lua
local pending: number? = nil

local function segments(_pane: PaneInfo): { StatusSegment }?
	if pending == nil or pending == 0 then
		return nil
	end
	return {
		{ text = tostring(pending) .. " to review", icon = "branch", tone = "accent", command = "plugin.reviews.open" },
	}
end

local function poll()
	tern.process.run({ "gh", "search", "prs", "--review-requested=@me", "--state=open", "--json", "number" }, { timeout_ms = 15000 }, function(result, _cx)
		if result.status == 0 then
			local ok, list = pcall(tern.json.decode, result.stdout)
			if ok then
				pending = #list
				tern.chrome.refresh() -- drops the cached segments and redraws
			end
		end
		tern.timer(60000, poll)
	end)
end

tern.chrome.status(segments)
tern.command({
	id = "open",
	title = "Open review queue",
	run = function(cx)
		cx:open("https://github.com/pulls/review-requested")
	end,
})
poll()
```

`tern.process.run` 在 iOS 上会引发错误；面向 iPad 的插件先检查 `tern.runtime.os`。参见 [文件、进程与存储](io.md)。

### 为片段和区块设置样式

`plugin.toml`：

```toml
styles = ["reviews.css"]
```

`reviews.css`：

```css
#statusline .sl-plugin[data-plugin='reviews'] {
	padding: 0 6px;
	border-radius: 4px;
	background: var(--accent-fill);
	color: white;
}

.sf-main[data-surface='plugin.reviews.queue'] [data-role='reviews.stale'] {
	color: var(--t4);
}
```

以及窗口端在运行时切换的样式表：

```lua
local compact = false

tern.command({
	id = "compact",
	title = "Toggle compact review rows",
	run = function(_cx)
		compact = not compact
		tern.css("density", if compact then ".sf-main[data-surface='plugin.reviews.queue'] .sf-item { min-height: var(--sf-lh); }" else "")
	end,
})
```

## 另请参见

- [构建视图](views.md)：节点类型、`role` 和 `tone` prop。
- [视图样式](../styles/index.md)：视图节点的钩子、[CSS 变量](../styles/variables.md) 和 [支持的 CSS](../styles/css.md)。
- [命令、按键与覆盖](commands.md#action-names)：片段 `command` 的动作名称。
- [窗口 API](../reference/api-window.md)：`TabInfo`、`PaneInfo`、`StatusSegment`。
- [限制](../reference/limits.md)：预算和样式大小限制。
- [自定义主题](themes.md)：用 CSS 文件而不是插件来重新着色和重新样式化 Tern，包括其终端调色板。
