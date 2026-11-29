# 命令透镜

透镜把 shell 命令的输出转成原生的视图：一张表格、一个图表、一串诊断信息。插件的清单决定它认领哪些命令行，其宿主端逐行读取输出并返回一个视图，而 Tern 把原始输出保留在一次点击之外。本页跟踪一条命令从提示符到视图，再经过重载和重启的过程。

## 一条命令如何获得透镜

当带有 Tern 集成的 shell 启动一条命令时，它会报告该命令行。然后：

1. Tern 把该行读作一条简单命令。不是简单命令的行保持为普通终端输出。
2. 它尝试各插件的 `match` glob。一旦匹配，该命令的输出就被转入一个由认领透镜读取的区块。
3. 否则它询问内置透镜；若无人接手（或在 设置 › 透镜 中被关闭），输出保持为普通终端输出。

### 读取命令行

Tern 读取的行，在 shell 报告它（zsh 会）时是经过别名展开的行，否则是按原样输入的行。它按 shell 的方式切分，包括引号和转义，然后：

- 跳过开头的 `VAR=value` 赋值；
- 连同其选项一起跳过包装程序：`sudo`、`doas`、`exec`、`time`、`nice`、`nohup`、`env`、`command`、`builtin`、`caffeinate`、`npx`、`bunx`、`pnpx`、`uvx`、`pipx`；
- 程序会去掉目录部分（`/usr/bin/du` 读作 `du`）；
- 从参数中移除对 stderr 和 stdin 的重定向（`2>&1`、`2>/dev/null`、`< input`）。

有些行永远不会被透镜化，因为屏幕上的输出不独属于该程序：管道（`du -sh * | sort -h`）、列表（`clear; du`、`make && du`）、stdout 重定向（`du > sizes.txt`）、子 shell、heredoc，以及程序词中的命令替换。

| 输入的 | 用来匹配的 |
| --- | --- |
| `du -sh src` | `du -sh src` |
| `sudo -u root du -sh /var` | `du -sh /var` |
| `LC_ALL=C du -sh "my dir"` | `du -sh my dir` |
| `du -sh src 2>/dev/null` | `du -sh src` |
| `du -sh src \| sort -h` | 无：这是一个管道 |
| `du -sh src > out.txt` | 无：stdout 被重定向 |

### 匹配

模式看到的文本是程序及其参数，用单个空格连接。`match` 模式是在整段文本上匹配的 glob：`*` 是任意长度的字符序列（可以为空），`?` 恰好一个字符，其他字符匹配自身，区分大小写。

| 模式 | 匹配 | 不匹配 |
| --- | --- | --- |
| `du *` | `du -sh src`、`du .` | `du`（空格后什么也没有） |
| `du` | `du` | `du .` |
| `kubectl get *` | `kubectl get pods` | `kubectl get`、`k get pods` |
| `terraform plan*` | `terraform plan`、`terraform plan -out x` | `terraform apply` |

要同时认领裸程序和带参数的程序，请把两者都列出：`match = ["du", "du *"]`。

### 谁胜出

认领先于内置透镜尝试。在插件之间，Tern 按 id 顺序取声明了透镜的 Ready 插件，并在第一个含有匹配模式的插件中，取其在清单顺序中的第一个透镜。恰好一个透镜认领一条命令；插件的认领也会阻止该命令的内置透镜运行，即使你的 `view` 之后返回 `nil`。

| 清单 `[[lenses]]` | 行 | 透镜 |
| --- | --- | --- |
| 插件 `ops`：`get` = `kubectl get *`；`all` = `kubectl *` | `kubectl get pods` | `ops.get` |
| 同上 | `kubectl logs web` | `ops.all` |
| 插件 `aa`：`k` = `kubectl *`，外加上面的插件 `ops` | `kubectl get pods` | `aa.k`（id `aa` 排在前） |

请按从窄到宽的顺序编排清单，并让模式与你能真正读懂的输出一样窄。

### 认领为何是声明式的

窗格的每一个副本都在相同的字节上运行相同的终端：守护进程、每个显示该窗格的窗口、iOS 应用和 Web 客户端。每一个都必须把相同的命令转入相同的区块，但只有宿主运行你的 Lua。因此认领由每个副本都拥有的数据（清单中的 glob，随插件目录发送到窗口）在任何 Lua 运行之前决定。这就是 `open` 无法拒绝一条命令的原因：等它运行时，区块已经到处都存在了。如果你读不懂命令输出的某种形式，请收窄 `match`，或从 `view` 返回 `nil` 以显示原始输出。

### 什么都不会被透镜化的情况

透镜还需要：

- shell 集成，它报告命令行；
- 设置 › 终端 › **原生命令输出**（`command_lenses`）开启，这是默认值；关闭时，任何命令都得不到任何透镜，无论插件还是内置，且已经显示的区块会切换到其原始输出（你自己切换过的那个除外）；
- 对于内置透镜，其在 设置 › **透镜** 中的开关开启；关闭时，其 id（`git.log`）会进入 `lenses_disabled`，其命令从下次运行起保持普通，而已经显示的区块保留其视图；
- 窗格处于其主屏幕，且没有打开任何程序界面。

一次转为交互式（备用屏幕、小键盘或鼠标模式、光标位置查询）或超过 16 MiB 的捕获会被中止：区块被丢弃，捕获到的一切被重放进终端网格。被中止的捕获不会得到 `finish`，其状态被丢弃。

## 定义一个透镜

在 `plugin.toml` 中声明透镜，然后在 `host.luau` 中用 `tern.lens.define(id, def)` 实现它：

```toml
[[lenses]]
id = "du"
match = ["du", "du *"]
```

| 字段 | 必需 | 调用时机 |
| --- | --- | --- |
| `open(run, cx) -> state` | 是 | 被认领的命令启动时 |
| `line(state, l)` | 是 | 对每一行输出 |
| `finish(state, status)` | 是 | 命令结束时，带上其退出状态 |
| `view(state) -> Node?` | 是 | 输出到达期间、结束时，以及每次 `event` 之后 |
| `event(state, ev, cx)` | 否 | 有人对视图采取操作时 |

在清单中声明、但在 `host.luau` 加载完成时仍未定义的透镜会使插件失败。`open` 返回的状态会传给其他每个处理函数；请就地修改它。每次调用都有宿主 2 秒的预算。

### `run`

| 字段 | 含义 |
| --- | --- |
| `line` | Tern 读取的命令行（当 shell 报告时已经过别名展开） |
| `typed` | 按原样输入的行 |
| `cwd` | shell 的工作目录（已知时） |
| `program` | 去掉包装程序和赋值、去掉目录之后的程序 |
| `args` | 其参数，已去引号，已移除 stderr 和 stdin 重定向 |

用 `run.cwd` 解析输出中的相对路径（`tern.ui.path(p, run.cwd)` 会生成可点击的路径），用 `run.args` 适配标志。

### 行

每个 `l` 是一行逻辑输出：

```lua
l = {
	text = "12K\tsrc",
	links = { { from = 5, to = 7, href = "file:///home/me/src" } },
}
```

- `text` 已应用转义序列：颜色已被去除，被进度条用 `\r` 重写过的行以它最终的样子到达，终端软换行的行会重新合并为一行。行尾空白被裁剪。写入 stderr 的输出是流的一部分，且保持顺序。
- `links` 是程序打印的超链接（OSC 8），`from` 和 `to` 是链接文本的第一个和最后一个字节，从 1 开始且包含端点，所以 `string.sub(l.text, link.from, link.to)` 就是被链接的文本。

Tern 在 8 行的暂存屏幕上重放输出，并在某一行滚出时把它交出来，因此输出的最后几行会在 `finish` 之前刚到。一条打印几行、随后工作一分钟的命令，只会在结束时才显示这些行。

`finish` 以数字形式接收退出状态。

### 命令运行期间的视图

`view` 返回一个节点（见 [构建视图](views.md)）或 `nil`：

- **一个节点** 会替换区块中的原始输出。区块保留其 原生/原始 切换，而「复制」仍然复制原始文本。
- **`nil`** 让区块显示原始输出，如同一只已完成的区块。内置透镜不会得到第二次机会。

命令运行期间，Tern 对每个区块每 250 毫秒最多调用一次 `view`，且只在自上次调用以来有新行到达时调用；然后在结束时调用一次，并在每次 `event` 之后调用一次。每个结果都按位置与上一个做差异比较，而不是像区块那样按键：同一位置上种类相同的节点只接收其变更的属性，所以随输出增长的视图只重绘它新增的部分，而插在前部的节点会重写其后每一个节点。让 `line` 保持廉价，把格式化放在 `view` 中，但要记住在一次长捕获中 `view` 可能运行很多次。限制你显示的量：内置透镜在 5,000 行处停止，并以 `tern.ui.overflow(hidden)` 结尾。

## 操作与事件

带有 `actions` 属性的节点是可点击的。自定义的操作名会到达 `event`：

```lua
local node = tern.ui.badge("By name", "muted")
local p: { [string]: any } = node.p or {}
p.actions = { click = "sort=name" }
node.p = p
```

```lua
event = function(state, ev, cx)
	if ev.ev == "action" and ev.act == "sort" then
		state.by = ev.value -- "name"
	end
end,
```

点击会以 `{ev = "action", id = …, act = "sort", value = "name"}` 的形式到达：包含 `=` 的操作名会被拆成 `act` 和 `value`，`mods` 在有修饰键时列出所按住的修饰键（`"shift"`、`"ctrl"`、`"alt"`、`"meta"`）。`id` 是 Tern 按位置赋予节点的 id，当前面的节点来去时会改变，所以请把被点击的内容放进操作名里。[构建视图](views.md#actions-and-events) 列出了每个事件和内置操作名。

`event` 接收透镜视图产生的每一个事件，所以要检查 `ev.ev`。`view` 在它之后运行，视图正是借此反映变更。

传给 `open` 和 `event` 的 `cx` 有三个方法。它们的效果发往显示该窗格的窗口，而不是窗格本身：

| 方法 | 效果 |
| --- | --- |
| `cx:toast(level, text, sub?)` | 一个提示条；`level` 为 `"success"`、`"info"` 或 `"error"` |
| `cx:open(target)` | 像在窗格中点击链接那样打开一个路径或 URL，因此窗口的路由会生效 |
| `cx:copy(text)` | 把 `text` 放到剪贴板 |

## 状态、重载与重启

透镜状态存在于插件的 worker 上，从不与窗格在一起。worker 为每个插件保留最近 256 次捕获的状态，先丢弃已完成的捕获，且最近最少使用的先丢。重载会启动一个新的 worker：运行中的捕获在旧 worker 上完成，而已完成捕获的状态则消失了。

视图本身在这一切中都存活下来。它是窗格屏幕的一部分，所以在重载之后、在稍后附加的窗口中、以及在守护进程重启之后都保持可见。缺失的是它背后的状态，而点击需要它。当某个区块的事件到达而其状态已消失时，worker 会根据区块保留的内容（命令行、工作目录、原始输出和退出状态）重建它：

1. 它把保存的命令行与插件当前的 `match` glob 匹配；若它们不再认领它，事件被丢弃；
2. 它用一个全新的 `cx` 调用 `open`；
3. 它把保存的原始输出送入 `line`，按其捕获时的宽度重新切分；
4. 当命令已经完成时调用 `finish`；
5. 它运行 `event`，然后 `view`。

这种再水合对你编写透镜的方式有影响：

- **状态必须能从 `run` 和各行推导出来。** 其他任何东西，比如进程抓取的数据或从时钟读取的值，再回来时都会不同或根本不存在。
- **先前事件做出的选择会丢失。** 重启前选定的排序顺序会在新事件应用前恢复为默认值。让这类选择保持小，或让每个事件携带完整的选择（`sort=name`，而不是 `toggle_sort`）。
- **`open`、`line` 和 `finish` 可能再次运行。** 不要从它们中弹出提示条、写文件或启动进程。

## 关闭透镜

| 要停止 | 做法 |
| --- | --- |
| 一个区块 | 把它切换到 **原始** |
| 所有透镜，内置与插件 | 关闭 设置 › 终端 › **原生命令输出** |
| 一个内置透镜 | 在 设置 › **透镜** 中关闭它（它会把其 id，如 `git.log`，加入 `settings.json` 中的 `lenses_disabled`） |
| 一个插件的所有透镜 | 在 偏好设置 › 插件 中关闭该插件（它会把 id 加入 `settings.json` 中的 `plugins_disabled`），这会禁用整个插件 |
| 一个插件透镜 | 在清单中收窄或移除其 `match` 模式；插件透镜没有自己的开关 |

## 完整示例：把 `du` 显示为表格

`du` 每行打印一个条目，大小在前。这个透镜把条目显示为一张表格，每个条目占最大值的比例用条形表示，可按大小或名称排序，并把读不懂的行（比如权限错误）保留在表格下方。

`plugin.toml`：

```toml
schema = 1
id = "disk"
name = "Disk Usage"
version = "0.1.0"
description = "du output as a sortable table with share bars."
host = "host.luau"

[[lenses]]
id = "du"
match = ["du", "du *"]
```

`host.luau`：

```lua
--!strict
-- `du` as a table: one row per entry, a bar for its share of the largest,
-- sortable by size or name. Works with and without -h: sizes are shown as
-- printed and compared through tern.parse.size.

local ui = tern.ui

local MAX_ROWS = 500

type Row = { size: string, bytes: number, path: string }
type State = {
	cwd: string?,
	rows: { Row },
	other: { string },
	by: string,
}

local function badge(label: string, active: boolean, act: string): Node
	local node = ui.badge(label, if active then "accent" else "muted")
	local p: { [string]: any } = node.p or {}
	p.actions = { click = act }
	node.p = p
	return node
end

local du: LensDef<State> = {
	open = function(run, _cx)
		return { cwd = run.cwd, rows = {}, other = {}, by = "size" }
	end,

	line = function(state, l)
		local size, path = string.match(l.text, "^%s*(%S+)%s+(.+)$")
		local bytes = if size then tern.parse.size(size) else nil
		if size and path and bytes then
			table.insert(state.rows, { size = size, bytes = bytes, path = path })
		elseif l.text ~= "" then
			table.insert(state.other, l.text) -- `du: ...: Permission denied`
		end
	end,

	finish = function(_state, _status) end,

	view = function(state)
		if #state.rows == 0 then
			return nil
		end
		local rows = table.clone(state.rows)
		if state.by == "name" then
			table.sort(rows, function(a, b)
				return a.path < b.path
			end)
		else
			table.sort(rows, function(a, b)
				return a.bytes > b.bytes
			end)
		end
		local largest = 1
		for _, r in rows do
			largest = math.max(largest, r.bytes)
		end
		local cells: { { Cell } } = {}
		for i = 1, math.min(#rows, MAX_ROWS) do
			local r = rows[i]
			cells[i] = {
				{ ui.span(r.size, "num") },
				ui.meter_cell(r.bytes / largest),
				{ ui.path(r.path, state.cwd) },
			}
		end
		local head: { Node } = {
			ui.text({ ui.span(tostring(#rows), "strong num"), ui.span(" entries", "muted") }),
			badge("By size", state.by == "size", "sort=size"),
			badge("By name", state.by == "name", "sort=name"),
		}
		local body: { Node } = {
			ui.row(head),
			ui.table({
				{ id = "size", head = "Size", align = "end" },
				{ id = "share", head = "Share", priority = -1 },
				{ id = "path", head = "Path", grow = 1, truncate = "middle" },
			}, cells),
		}
		if #rows > MAX_ROWS then
			table.insert(body, ui.overflow(#rows - MAX_ROWS))
		end
		for _, text in state.other do
			table.insert(body, ui.text({ ui.span(text, "warning") }))
		end
		return ui.col(body)
	end,

	event = function(state, ev, _cx)
		if ev.ev == "action" and ev.act == "sort" then
			state.by = if ev.value == "name" then "name" else "size"
		end
	end,
}

tern.lens.define("du", du)
```

关于这些选择的说明：

- `match` 列出了 `du` 和 `du *`，因为仅 `du *` 至少需要一个参数。
- `line` 只做解析和追加；排序和构建行在 `view` 中进行，它在 `du` 工作期间每秒最多运行四次。
- 表格在条形列上的 `priority = -1` 会在窗格狭窄时首先隐藏它；`truncate = "middle"` 保留长路径的两端。
- `ui.path(r.path, state.cwd)` 把每个路径变成一个相对 `du` 运行目录解析的链接，因此点击它会通过窗口的路由打开。
- 视图不显示退出徽章：透镜区块已经会标记失败的退出。
- 排序徽章发送 `sort=size` 和 `sort=name`。每次点击都携带完整的选择，所以在再水合的状态上也一样有效，那里 `by` 会从 `"size"` 重新开始。

## 相关页面

- [宿主 API](../reference/api-host.md#ternlensdefine)：每个字段和消息。
- [构建视图](views.md)：节点、构建器、操作与 CSS。
- [清单参考](../reference/manifest.md)：`[[lenses]]`。
- [架构](../concepts/architecture.md) 和 [生命周期与重载](../concepts/lifecycle.md#lens-rehydration)。