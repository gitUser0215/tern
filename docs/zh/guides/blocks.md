# 区块

插件区块是一个窗格，其程序就是你的 Lua。它像 shell 一样存在于会话守护进程的窗格表中，所以在每个窗口、iOS 应用和 Web 客户端中都能看到它，而且它能挺过关闭的窗口、插件重载和守护进程重启。本页介绍区块如何声明、如何渲染、如何由按键、事件与后台工作驱动、如何保存与恢复，以及如何打开。

## 区块是什么

区块类型在清单中声明，在宿主端实现。每个运行中的区块在宿主上是一个窗格，带有：

- **状态**，即你的 `init` 返回的值，保存在插件的工作线程上；
- **一个视图**，即你的 `view` 返回的节点树，工作线程对它做差异比较，并以界面协议帧的形式发送给窗格；
- **一个保存值**，即你的 `save` 返回的内容，由守护进程与窗格一起存储。

窗口不为区块持有任何 Lua。它们绘制窗格发来的帧，并回传按键与指针事件，与它们对待任何绘制原生界面的程序完全一样。这就是为什么区块能在插件端从未运行过的窗口中工作，例如 Web 客户端。

## 声明与定义

```toml
[[blocks]]
id = "list"
title = "Checklist"
```

区块的种类是 `<plugin>.<id>`，这里是插件 `checklist` 的 `checklist.list`。`title` 既用作命令面板中「New Checklist block」这一行的标签，也用作窗格标题，直到你的 `title` 处理函数给出一个为止。可选的键 `icon`、`files` 和 `palette` 见[清单参考](../reference/manifest.md)。

`host.luau` 用 `tern.block.define(id, def)` 实现它：

| 字段 | 是否必需 | 调用时机 |
| --- | --- | --- |
| `init(cx, args, saved) -> state` | 是 | 区块启动时，以及重载或守护进程重启之后重新启动时 |
| `view(state, cx) -> {main?, dock?, layer?}` | 是 | 每个处理函数之后，以及每次 `cx:render()` 之后 |
| `title(state) -> string?` | 否 | 每次 `view` 之后 |
| `key(state, key, cx) -> boolean?` | 否 | 窗格获得焦点期间的每次按键和粘贴；对没有改变任何东西的按键，必须恰好返回 `false` |
| `event(state, ev, cx)` | 否 | 当有人操作视图的节点时 |
| `resize(state, cols, rows, cx)` | 否 | 窗格按单元格计的尺寸变化时；没有它，区块会自行重新渲染 |
| `save(state) -> any` | 否 | 每个处理函数之后（返回 `false` 的 `key` 除外），以及 `cx:save()` 时 |

除处理函数外，定义还设定区块如何绘制（`features`，用于原生编辑，见[宿主 API](../reference/api-host.md#blockdef)）：

| 字段 | 默认值 | 含义 |
| --- | --- | --- |
| `font` | `"mono"` | `"sans"` 以界面字体绘制区块，与 Tern 自带的应用一致，并通过 span 令牌和 `mono` 表格列让 id、路径和数字保持等宽（见[设计视图](design.md#typography)与[界面](../protocol/surfaces.md#open-and-close)）。任何不是 `"sans"` 或 `"mono"` 的值都会在定义区块时让插件失败：`tern.block.define: <id>: unknown font "<x>" (mono, sans)` |

已声明但到 `host.luau` 加载完成时仍未定义的区块会让插件失败。每次调用都受宿主的 2 秒预算限制。

## 区块的 `cx`

除 `title` 和 `save` 外，每个处理函数都会收到区块的 `cx`。每个运行中的区块有一个，因此定时器和进程回调可以保留它，但保留它既不维持区块存活，也不取消后台工作。区块结束后，如果没有区块在该窗格中运行，`render`、`save`、`exit`、`frame` 和 `blob` 请求在被应用时会被忽略（`blob` 仍返回它计算出的 id）。这些检查基于窗格，而不是基于保留的上下文生命周期令牌。`toast`、`open` 和 `copy` 不受区块存活与否保护，在区块结束后仍能影响窗口。

| 成员 | 含义 |
| --- | --- |
| `cx.pane` | 窗格在其宿主上的 id |
| `cx.cwd` | 区块启动时窗格的工作目录，或 `nil` |
| `cx.cols`、`cx.rows` | 窗格按单元格计的尺寸，在 `resize` 运行前更新 |
| `cx:render()` | 重新渲染：`view`、标题与 `save`，如同处理函数之后那样 |
| `cx:save()` | 运行 `save`，若结果有变化则立即存储 |
| `cx:exit(code)` | 以退出状态 `code` 结束区块 |
| `cx:frame(ops)` | 发送原始界面协议帧操作 |
| `cx:blob(bytes, mime)` | 发送字节（例如 `"image/png"`），并返回可用于 `image` 节点 `blob` 属性的 blob id |
| `cx:toast(level, text, sub?)` | 在显示该窗格的窗口中弹出一个提示 |
| `cx:open(target)` | 经这些窗口的路由，在其中打开路径或 URL |
| `cx:copy(text)` | 复制到它们的剪贴板 |

通过 `cx` 发出的请求会排队，并在当前处理函数返回之后按顺序应用，因此不会有处理函数在另一个处理函数内部运行。

## 渲染循环

你从不自行发送视图。在每个处理函数（`init`、未恰好返回 `false` 的 `key`、`event`、`resize`）之后以及每次 `cx:render()` 之后，工作线程会：

1. 调用 `view`，并将结果与它上次发送的视图做差异比较；
2. 若有变化，发送一个包含这些变化的帧；
3. 调用 `title`，若标题有变化则发送；
4. 调用 `save`，若其 JSON 有变化则存储结果。

没有 `resize` 处理函数的区块在尺寸变化时执行第 1 到第 3 步：视图可以读取 `cx.cols` 和 `cx.rows`，但状态没有任何需要保存的变化。

所以模型是：在处理函数中修改 `state`，返回，视图随之更新。抛出异常的处理函数丢失本次调用，会被报告为提示「Plugin *name*: list.key failed」，其后的渲染仍会运行。抛出异常或返回格式错误内容的 `view` 也以同样方式上报，屏幕上保留最后一个良好的视图。

## 区域、节点 id 与键

`view` 最多返回三个区域：

| 区域 | 位置 |
| --- | --- |
| `main` | 区块的区域 |
| `dock` | 其下方的一条带状区 |
| `layer` | 覆盖其上的一个层，用于浮层和覆盖物。你在其中绘制的内容接收点击；其余部分让点击穿透到 `main` |

省略的区域不显示任何内容。每个区域的根节点就是区域本身：Tern 将其子节点绘制到窗格中，并把根节点的 `role` 属性应用到区域元素上，但不绘制根节点自身的内容。请让每个区域的根都是一个容器，例如 `ui.col({ … })`；裸的 `main = ui.text(…)` 不显示任何内容。

工作线程为每个节点命名，以便做视图差异比较。区域的根以区域名命名（`main`），每个子节点为 `<parent id>.<key>`，其中 `key` 在子节点有 `p.key` 时（字符串或数字）就是它，否则是它在同级节点中从 0 开始的索引：

```text
main                 ui.col({ listing })
main.items           the list, p.key = "items"
main.items.i7        an item, p.key = "i7"
main.items.i3        an item, p.key = "i3"
dock.0               the dock's first child, unkeyed
```

在两个视图之间，id 和种类相同的节点只获得有变化的属性；文本增长为后缀的文本节点获得一次追加；种类的变化替换该节点；消失、出现或移动的子节点按 id 删除、添加和移动。

对于任何可能被重排、插入或删除的东西，键都很重要。不带键时，列表的第三项无论显示什么都是 `main.items.2`，因此删除第一项会移动每个 id：每一行都会被重写，而 Tern 的视图状态（滚动位置、焦点、某个分区的折叠状态）会留在旧位置而不是跟着项走。以稳定值（例如项 id）为键时，行在移动到任何位置时都保持其 id 和视图状态，差异比较只会移动它。两个同级节点拥有相同的键会报错（`main.items: duplicate child key "i3"`），该视图会被拒绝。

id 也是视图引用自身节点的方式：列表的 `selected` 属性保存所选项的 id，事件在被操作的节点上以 `ev.id` 报告。

## 按键与粘贴

当区块的窗格有焦点时，按键到达它的方式与到达任何程序一样：窗口的快捷键先取走它们绑定的按键，其他每个按键都送给 `key`：

```lua
key = { name = "j", text = "j", ctrl = false, alt = false, shift = false, meta = false }
```

`name` 是按键：一个小写字符（`"a"`、`"+"`）或一个具名键（`"enter"`、`"tab"`、`"backspace"`、`"escape"`、`"space"`、`"up"`、`"down"`、`"left"`、`"right"`、`"home"`、`"end"`、`"page_up"`、`"page_down"`、`"delete"`、`"f1"` 到 `"f35"`，……）。`text` 是该键输入的内容（当它输入内容时）。`meta` 在 macOS 上是 Cmd。完整列表见[宿主 API](../reference/api-host.md#key)。

粘贴到达时是一次调用，`name = "paste"`，`text` 保存粘贴的文本，包含换行符。

`key` 的返回值决定是否跟随一次渲染。当按键没有改变任何东西时，恰好返回 `false`：工作线程跳过渲染和保存，因此区块忽略的按键不耗费 `view` 调用。任何其他返回值（`true`，或什么都不返回）都会渲染并保存。先改变状态再返回 `false` 的处理函数会把视图（以及保存的状态）留在旧状态，直到其他东西触发渲染，因此每个改变了东西的分支都返回 `true`（或不返回），只有你不使用的按键才返回 `false`。返回值并不路由按键：`key` 忽略的按键不会被传递给其他地方。

窗格尺寸变化时，`cx.cols` 和 `cx.rows` 改变，区块重新渲染，因此按 `cx.cols` 布局的 `view` 无需 `resize` 处理函数就能跟随窗格。有 `resize` 处理函数时它先运行（以便根据新尺寸重新计算某些东西），然后区块渲染并保存；没有它则只渲染。

## 来自视图的事件

带 `actions` 属性的节点在被点击时发送事件。在节点上设 `p.actions = { click = "check=7" }` 时，`event` 收到：

```lua
ev = { ev = "action", id = "main.items.i7", act = "check", value = "7" }
```

名称在第一个 `=` 处拆分为 `act` 和 `value`；`mods` 列出按住的修饰键（若有）。`event` 还会从请求它们的节点收到 `select`、`activate` 和 `toggle` 事件，以及从复选框和单选按钮收到 `change` 事件（[表单与控件](views.md#forms-and-controls)）。完整列表与内置操作名见[构建视图](views.md#actions-and-events)。

## 后台更新

处理函数在区块发生某些事情时运行。要按你自己的节奏改变视图（轮询、已完成的进程），请从定时器、进程或 fetch 回调中修改 `state` 并调用 `cx:render()`。宿主端的定时器、进程和 fetch 回调不接收 `cx`，因此请把 `init` 得到的区块 `cx` 保存在闭包中。

区块没有「关闭」处理函数，因此后台工作必须自行察觉区块已消失。`tern.pane.list()` 列出宿主上程序尚未退出的窗格，包括区块；当区块的窗格不在其中时就停止。尽可能取消生产者，并在完成回调中再次检查，然后再更新状态或发送效果。当你自己的代码用 `cx:exit()` 结束区块时，还要在排队退出之前设置一个本地停止标志：窗格列表在处理函数返回之前不会反映排队的请求。

这个区块每两秒把它的启动参数当作命令运行一次，并显示输出：

```lua
--!strict
local ui = tern.ui

type WatchState = { argv: { string }, out: string, status: number?, at: number }

local EVERY_MS = 2000

-- Whether pane `pane` still runs (a block that ended is gone from the list).
local function running(pane: number): boolean
	for _, p in tern.pane.list() do
		if p.pane == pane then
			return true
		end
	end
	return false
end

local watch: BlockDef<WatchState> = {
	init = function(cx, args, _saved)
		local state: WatchState = { argv = args, out = "", status = nil, at = 0 }
		local function tick()
			if not running(cx.pane) then
				return
			end
			tern.process.run(state.argv, { cwd = cx.cwd, timeout_ms = 10000 }, function(r)
				if not running(cx.pane) then
					return
				end
				state.out, state.status, state.at = r.stdout .. r.stderr, r.status, tern.now()
				cx:render()
				tern.timer(EVERY_MS, function()
					if running(cx.pane) then
						tick()
					end
				end)
			end)
		end
		if #args > 0 then
			tick()
		end
		return state
	end,
	title = function(state)
		return if #state.argv > 0 then "watch " .. table.concat(state.argv, " ") else nil
	end,
	view = function(state, _cx)
		if #state.argv == 0 then
			return { main = ui.col({ ui.text({ ui.span("Pass the command to run as arguments", "muted") }) }) }
		end
		return {
			main = ui.col({ ui.ansi(state.out) }),
			dock = ui.row({ ui.text({
				ui.span(if state.status == 0 then "ok" else "exit " .. tostring(state.status), if state.status == 0 then "success" else "error"),
				ui.span(" · every " .. EVERY_MS // 1000 .. "s", "muted"),
			}) }),
		}
	end,
}

tern.block.define("watch", watch)
```

存活性在启动每个进程之前、在其完成回调中、以及在调度下一次运行的定时器中都会检查。区块自己的窗格在 `init` 运行之前就已被列出，所以在 `init` 中做同样的检查也能通过。进程本身在线程池线程上运行，因此工作线程在此期间仍可处理按键和其他区块。重载会停止旧的工作线程（包括定时器），区块新的 `init` 会重新开始循环。

## 保存与恢复

区块在两种情况下重新启动：插件重载会把运行中的区块移到新的工作线程，守护进程重启会随会话其余部分一起恢复它们。两种情况都会用相同的 `args` 和 `saved` 再次调用 `init`，`saved` 是 `save` 最后返回的值，已从 JSON 解码。其他东西都不会延续：旧运行的状态表、定时器和进程都已消失，而且在守护进程重启后，区块从空白屏幕开始。

因此，任何必须留存的东西都要经过 `save`：

- `save` 返回可转为 JSON 的值：表、字符串、数字、布尔值、`tern.json.null`。它在每个处理函数之后运行；守护进程只在其 JSON 变化时存储该值，所以返回相同的值很廉价。
- 把可能为空的列表包裹在 `tern.json.array(t)` 中，否则空列表会编码为 `{}`。解码后的数组会以 Lua 数组的形式返回。
- 在 `init` 中，当 `saved` 和 `args` 都存在时优先使用 `saved`；`args` 是启动参数，每次都会到达。
- 把派生和临时数据（选择、滚动、缓存）排除在 `save` 之外，或用默认值恢复它们。

抛出异常的 `init` 会结束区块：其错误会打印在窗格中，窗格以状态 1 退出。

## 打开区块

| 来源 | 方式 | `args` | 放置位置 |
| --- | --- | --- | --- |
| 命令面板 | 「New *title* block」，针对当前宿主上 `palette` 不为 `false` 的每个 Ready 区块类型 | 无 | 在聚焦窗格旁边，或按命令面板的放置修饰符所述 |
| 文件菜单 | Files 窗格和文件区块菜单中的「Open with *title*」，针对 `files` glob 匹配该文件名的区块类型 | `{ path }` | 在聚焦窗格旁边，在该文件所在的文件夹中 |
| 路由 | `tern.route.open` 或 `tern.route.link` 返回 `{ block = "checklist.list", args = { … } }` | 按给定值 | 打开操作原本会去的位置 |
| 窗口处理函数 | 在命令、快捷键或事件中调用 `cx:new_block("checklist.list", args?, how?)`；返回窗格 | 按给定值 | `how`，同 `cx:open` |
| 布局 | 作为 `cx.layout:new_tab`、`:split` 或工作区叶节点的 `launch`，使用 `{ block = "checklist.list", args = { … } }` | 按给定值 | 该标签页或分屏 |

种类是 `<plugin>.<block>`，不带 `plugin.` 前缀。窗口必须在其宿主的目录中看到该种类：插件失败或被禁用的宿主上的区块类型不会打开。见[路由打开与链接](routing.md)和[布局与工作区](layout.md)。

## 标题与退出

`title(state)` 为窗格命名（以及在区块聚焦时为标签页命名）。它在每个 `view` 之后运行；不同的字符串会被发送，`nil` 保持当前标题。在任何标题之前，窗格显示清单中的 `title`。

`cx:exit(code)` 结束区块：它从工作线程中移除，窗格的程序被视为以该状态退出，并且任何重载都不会重新启动它。之后窗格的行为与任何程序已退出的窗格一样。请把它用于会完成的区块，例如在最后一步之后的向导。

## 完整示例：一个清单

一个从启动参数开始的清单，把粘贴的行作为新项，用 `j`/`k` 或方向键移动，用空格、Enter 或点击切换，用 `d` 删除，并能挺过重载和重启。

`plugin.toml`：

```toml
schema = 1
id = "checklist"
name = "Checklist"
version = "0.1.0"
description = "A checklist pane that survives restarts."
host = "host.luau"

[[blocks]]
id = "list"
title = "Checklist"
```

`host.luau`：

```lua
--!strict
-- Block `checklist.list`: launch arguments become items; j/k (or the
-- arrows) move, space toggles, d deletes, pasted lines are added, clicks
-- toggle. Items keep their ids, so reorders and deletes keep view state.

local ui = tern.ui

type Entry = { id: number, text: string, done: boolean }
type State = { items: { Entry }, sel: number, seq: number }

local function add(state: State, text: string)
	local trimmed = string.match(text, "^%s*(.-)%s*$") or ""
	if trimmed ~= "" then
		state.seq += 1
		table.insert(state.items, { id = state.seq, text = trimmed, done = false })
	end
end

local function clickable(node: Node, act: string): Node
	local p: { [string]: any } = node.p or {}
	p.actions = { click = act }
	node.p = p
	return node
end

local function counts(state: State): (number, number)
	local done = 0
	for _, item in state.items do
		if item.done then
			done += 1
		end
	end
	return done, #state.items
end

local list: BlockDef<State> = {
	init = function(_cx, args, saved)
		if saved then
			return { items = saved.items or {}, sel = 1, seq = saved.seq or 0 }
		end
		local state: State = { items = {}, sel = 1, seq = 0 }
		for _, arg in args do
			add(state, arg)
		end
		return state
	end,

	title = function(state)
		local done, total = counts(state)
		return string.format("Checklist %d/%d", done, total)
	end,

	view = function(state, _cx)
		local rows: { Entry } = state.items
		local items = {}
		for i, item in rows do
			items[i] = {
				label = if item.done then { ui.span(item.text, "del muted") } else item.text,
				icon = if item.done then "check" else nil,
			}
		end
		local listing = ui.list(items)
		local children: { Node } = listing.c or {}
		for i, child in children do
			clickable(child, "check=" .. rows[i].id)
			local p: { [string]: any } = child.p or {}
			p.key = "i" .. rows[i].id
		end
		local current = rows[state.sel]
		listing.p = {
			key = "items",
			selected = if current then "main.items.i" .. current.id else nil,
			empty = { ui.span("Paste lines to add items", "muted") },
		}
		local done, total = counts(state)
		return {
			main = ui.col({ listing }),
			dock = ui.col({
				ui.row({
					ui.text({ ui.span(string.format("%d of %d done", done, total), "muted") }),
					clickable(ui.badge("Clear done", "accent"), "clear"),
				}),
			}),
		}
	end,

	key = function(state, key, _cx)
		local n = #state.items
		if key.name == "paste" then
			for line in string.gmatch(key.text or "", "[^\r\n]+") do
				add(state, line)
			end
		elseif key.name == "j" or key.name == "down" then
			state.sel = math.min(state.sel + 1, math.max(n, 1))
		elseif key.name == "k" or key.name == "up" then
			state.sel = math.max(state.sel - 1, 1)
		elseif key.name == "space" or key.name == "enter" then
			local item = state.items[state.sel]
			if item then
				item.done = not item.done
			end
		elseif key.name == "d" or key.name == "backspace" then
			table.remove(state.items, state.sel)
			state.sel = math.max(math.min(state.sel, #state.items), 1)
		else
			return false
		end
		return true
	end,

	event = function(state, ev, _cx)
		if ev.ev ~= "action" then
			return
		end
		if ev.act == "check" then
			for i, item in state.items do
				if tostring(item.id) == ev.value then
					item.done = not item.done
					state.sel = i
				end
			end
		elseif ev.act == "clear" then
			local kept = {}
			for _, item in state.items do
				if not item.done then
					table.insert(kept, item)
				end
			end
			state.items = kept
			state.sel = 1
		end
	end,

	save = function(state)
		return { items = tern.json.array(state.items), seq = state.seq }
	end,
}

tern.block.define("list", list)
```

它如何使用上面这些部分：

- **稳定的键。** 每一项都有一个来自 `seq` 的 id，`seq` 只增不减且会被保存，因此 `i7` 在删除、重载或重启前后都指同一项。列表的 `selected` 属性用节点 id `main.items.i<id>` 指定所选项，这由键决定：列表以 `items` 为键位于 `main` 之下。
- **操作携带其目标。** 点击发送 `check=<id>`，因此 `event` 通过 `ev.value` 而不是位置来找到项。
- **区域。** `main` 和 `dock` 都是 `col` 根；dock 的 `row` 位于其根内部，使计数和按钮对齐。
- **保存什么。** 项和 `seq` 被保存；选择不被保存，重启后从第一项开始。`tern.json.array` 让空列表保持为 JSON 数组。
- **打开它。** 命令面板中的「New Checklist block」打开一个空列表。窗口端可以用 `cx:new_block("checklist.list", { "Write tests", "Update docs" })` 打开一个准备好的列表。

## 相关页面

- [宿主 API](../reference/api-host.md#ternblockdefine)：每个字段、操作和消息。
- [构建视图](views.md)：构建器、操作、色调与 CSS。
- [生命周期与重载](../concepts/lifecycle.md)：何时重启什么。
- [文件、进程与存储](io.md)：定时器、进程与 `tern.kv`。