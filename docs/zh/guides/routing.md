# 路由打开与链接

路由让插件的窗口端决定：当有人打开文件或跟随链接时会发生什么——改为打开一个插件区块、重定向到另一个 URL 或路径，或者完全自行处理。它们先于 Tern 的内置处理运行，因此可以认领并不存在的路径以及 Tern 不认识的 URL scheme。

```lua
tern.route.open(function(req, _cx)
	if string.match(req.path, "%.tfplan$") then
		return { block = "terraform.plan", args = { req.path } }
	end
	return nil
end)
```

## 两条路由

| 路由 | 询问内容 | 处理函数 |
| --- | --- | --- |
| `tern.route.open(fn)` | 用户请求打开的文件。 | `fn(req, cx) -> decision?` |
| `tern.route.link(fn)` | 在窗格和区块中跟随的链接，以及系统交给 Tern 的 URL。 | `fn(link, cx) -> decision?` |

两者都只在窗口端可用。一个插件可以为每条路由注册多个处理函数。处理函数按插件 id 顺序运行，同一插件内按注册顺序运行，直到某一个返回决策；`nil` 则传递给下一个。当所有处理函数都放行时，Tern 的内置处理运行。

每次处理函数调用有 50 毫秒的窗口预算，并获得一个新的 `cx`。出错（或返回的不是表也不是 `nil`）的处理函数会以提示条形式报告为 `Plugin <name>: route.open failed`（或 `route.link`），并算作 `nil`；下一个处理函数继续运行。

## 打开请求

`req` 描述一个即将打开的文件：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `path` | `string` | 绝对路径；文件存在时为规范路径（已解析符号链接和 `..`）。 |
| `line` | `number?` | 要显示的从 1 开始的行号。 |
| `col` | `number?` | 该行上从 1 开始的列号。 |
| `host` | `string` | 文件所在主机的名称。 |
| `how` | `string` | 它将在哪里打开（见下文）。 |
| `origin` | `string` | 是什么发起了它（见下文）。 |

`how` 说明内置打开会把文件放在哪里：

| `how` | 放置位置 |
| --- | --- |
| `default` | Tern 的常规位置：已经显示该文件的区块，否则根据打开请求的上下文新建一个区块。 |
| `beside` | 焦点窗格旁边的分栏。 |
| `below` | 它下方的分栏。 |
| `split` | 手势选定的分栏（拖放到窗格边缘）。在决策中，`split` 表示 `beside`。 |
| `tab` | 一个新标签页。 |
| `replace` | 替换它来源的那个区块（文件区块中的链接、速览）。 |
| `over` | 在焦点窗格槽位中新建一个区块，该窗格被暂存，直到区块关闭后再放回那里。Tern 自己的打开从不请求它；`path` 决策的 `how` 可以。 |
| `preview` | 标签页的预览区块。 |

`origin` 说明经过 UI 的路径：

| `origin` | 由什么产生 |
| --- | --- |
| `palette` | 从命令面板打开文件（打开文件…）。 |
| `files` | 从文件窗格打开文件。 |
| `drop` | 把文件拖放到窗口上。 |
| `link` | 在终端中点击的文件路径；窗格中未被任何 `tern.route.link` 处理函数认领的文件链接；文件区块中的链接；打开速览的文件。 |
| `system` | 系统：Finder 的「打开方式」、拖放到 Dock 图标、`--open-file`、第二次启动。 |
| `cli` | 在窗格中运行 `tern open`（见[下文](#tern-open-from-a-pane)）。 |
| `carly` | 由 Carly 的窗口上下文打开的文件；URL 打开会先咨询 `tern.route.link`。 |

在终端中打印的路径会直接进入 `tern.route.open`（origin 为 `link`）；它是路径而非 URL，所以 `tern.route.link` 永远看不到它。`file://` URL 或指向文件的超链接属于链接：`tern.route.link` 先看到它，当没有处理函数认领时，`tern.route.open` 会看到该文件。

Tern 自行发起的打开不经过路由：文件窗格的预览、git 和看板区块打开文件、打开日志与应用状态、「打开方式」菜单项、`tern db`，以及插件处理函数发起的每一次 `cx:open`。

## 链接请求

`link` 描述一个正在被跟随的链接：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `url` | `string` | 书写形式的 URL：`https://…`、`file://…`、自定义 scheme，或链接所指的路径。 |
| `pane` | `number?` | 链接所在的窗格；当它不来自任何窗格时为 `nil`。 |
| `mods` | table | 按住的修饰键：`cmd`（⌘；PC 上的 Super）、`alt`、`shift`、`ctrl`，各为布尔值。 |

`tern.route.link` 会在以下情形被询问：

- 终端窗格中的链接点击（URL 和 OSC 8 超链接）；
- 窗格链接菜单中的「打开文件」「打开链接」和「在浏览器中打开链接」项（「在 Tern 中打开链接」会直接打开浏览器区块）；
- 文件区块及其他界面中的 URL 链接；
- 宿主端通过其效果 `cx:open(target)` 请求的打开；
- 系统交给 Tern 的 URL（注册给 Tern 的 scheme 的链接）；
- `tern.route.open` 决策中的 `url`。

## 决策

决策是一个表，其中设置了 `block`、`url`、`path` 或 `handled` 之一。当设置了多个时，按该顺序取第一个。一个都没设置的表是错误的：`a route decision sets block, url, path or handled = true`。

| 决策 | 来自 `tern.route.open` | 来自 `tern.route.link` |
| --- | --- | --- |
| `nil` | 下一个处理函数，然后内置打开。 | 下一个处理函数，然后内置链接处理。 |
| `{block = "<plugin>.<block>", args = {…}}` | 在文件所在主机（`req.host`）上、焦点窗格旁边（当 `req.how` 为 `tab` 或 `below` 时，在新标签页中或它下方），以文件的文件夹为起始目录，用 `args`（默认 `{}`）打开该插件区块。 | 在链接所在窗格的主机上、该窗格旁边，以其目录为起始位置，用 `args` 打开该插件区块。 |
| `{url = "…"}` | 改为跟随该 URL：`tern.route.link` 处理函数会看到它一次，然后是内置链接处理；内置链接处理不会把 file URL 再路由回 `tern.route.open`。 | 用内置处理跟随该 URL；没有路由会再次看到它。 |
| `{path = "…", how? = …}` | 用内置打开打开该路径，若给出 `how` 则按其放置，否则按 `req.how`。 | 在窗格主机上的文件区块中打开该路径，若给出 `how` 则按其放置，否则放在默认位置（按住 ⌥ 时在窗格旁边）。 |
| `{handled = true}` | 不再运行其他任何东西。 | 不再运行其他任何东西。 |

决策中的 `how` 若不是七个名称之一，就是错误。`block` 类型必须是区块所打开主机上某个 Ready 插件的区块类型：对 `tern.route.open` 是文件的主机，对 `tern.route.link` 是链接窗格的主机。远程主机上的文件会在那里打开区块，所以该插件的宿主端必须安装在那台机器上。当那里没有任何 Ready 插件定义该类型时，什么也不会打开（内置处理也不会运行），并出现一条错误提示条「Could not open the block」，下方为 `No plugin on <host> defines block type <kind>`。

`handled` 表示插件完成了打开所需的一切，通常通过 `cx`。它必须恰好是 `true`；`{handled = false}` 是错误，而不是放行。

## 「打开方式」菜单

在清单中声明了 `files` glob 的区块类型，会在文件区块的 ⋯ 菜单中，以及文件窗格对匹配文件的上下文菜单中，获得一个「用 `<title>` 打开」项，而不会接管每一次打开：

```toml
[[blocks]]
id = "plan"
title = "Terraform Plan"
files = ["*.tfplan", "*.plan.json"]
```

Glob 只匹配文件名，使用 `*` 和 `?`，对 ASCII 不区分大小写。这些项会列出当前会话主机上 Ready 插件的区块类型，且仅对该主机上的文件出现。选择其中一项会在焦点窗格旁边、以文件的文件夹为起始目录打开该区块，并传入 `args = {<absolute path>}`。这些打开不经过 `tern.route.open`。

当一个区块只是观察文件的多种方式之一时，优先使用 `files`；当插件的视图应当是默认方式时，使用路由。

## 从窗格运行 `tern open`

在窗格中运行 `tern open PATH` 会在显示该窗格的 Tern 窗口中打开文件，路由也会参与：

- 在会话守护进程的窗格中（常见情况），命令与该守护进程通信，守护进程再把请求转给一个接受打开请求的窗口：当它显示该会话时为焦点窗口，否则为最近连接的窗口。该窗口以 origin `cli` 打开每个文件，先经过路由，并答复该命令。
- 在不带守护进程运行的窗口的窗格中，命令与该窗口自己的 socket 通信，结果相同。
- 当没有窗口接受守护进程的打开请求时，守护进程自己作为对会话布局的编辑来打开文件，每个已连接的窗口都会采用该布局（没有窗口显示的守护进程会被启动一个窗口）。没有窗口端运行该打开，所以没有路由会看到它。

该命令会报告打开的区块，而 `--wait` 会等待它们关闭。返回 `{block = …}` 的路由会把该区块交给命令等待。返回 `{url = …}` 或 `{handled = true}` 的路由不留下任何区块，命令会以 `PATH cannot open in a file block` 失败。由于 `EDITOR='tern open --wait'` 正是 Tern 编辑提交消息的方式，除非插件为它们打开区块，否则不要打扰 `origin == "cli"` 的打开。

## 递归

当路由处理函数运行时，所有插件的路由和覆盖都不在该窗口中（[递归守卫](commands.md#the-recursion-guard)）。处理函数可以调用 `cx:open(req.path)`，对它所被询问的路径运行内置打开；或调用 `cx:open(other, "beside")` 打开另一个文件，而它自己的路由不会看到结果。通过 `cx:command` 由其引起的打开也是如此。

## 示例

### 把某种文件类型作为区块，除非用户要求文本

```lua
local claimed = { files = true, palette = true, link = true, system = true }

tern.route.open(function(req, _cx)
	if not string.match(req.path, "%.ipynb$") then
		return nil
	end
	if not claimed[req.origin] or req.how == "replace" then
		return nil -- `tern open`, drops and in-place opens stay text
	end
	return { block = "nb.viewer", args = { req.path } }
end)
```

### 重定向并认领链接

```lua
tern.route.link(function(link, cx)
	-- Shift-click copies a web link instead of following it.
	if link.mods.shift and string.match(link.url, "^https?://") then
		cx:copy(link.url)
		cx:toast("success", "Link copied", link.url)
		return { handled = true }
	end
	-- A private scheme: ticket://PROJ-123 opens the tracker.
	local key = string.match(link.url, "^ticket://(%u+%-%d+)$")
	if key then
		return { url = "https://tracker.example.com/browse/" .. key }
	end
	return nil
end)
```

程序可以把任何 URL（包括自定义 scheme）标记为 OSC 8 超链接；点击它会像任何其他链接一样询问 `tern.route.link`。

### 打开源码而不是构建产物

```lua
tern.route.open(function(req, _cx)
	local root, rest = string.match(req.path, "^(.*)/dist/(.-)%.js$")
	if root == nil or rest == nil then
		return nil
	end
	local source = root .. "/src/" .. rest .. ".ts"
	if tern.fs.exists(source) then
		return { path = source, how = "beside" }
	end
	return nil
end)
```

`tern.fs` 读取窗口所运行机器上的磁盘。`host` 为远程主机的请求是关于那里的文件，所以对远程文件，该检查会针对错误的机器作答。

## 另请参阅

- [区块](blocks.md)：定义路由所打开的区块类型。
- [命令、按键与覆盖](commands.md)：窗口 `cx` 与递归守卫。
- [窗口 API](../reference/api-window.md)：`OpenRequest`、`LinkRequest` 和 `RouteDecision`。
- [清单参考](../reference/manifest.md)：`[[blocks]] files`。