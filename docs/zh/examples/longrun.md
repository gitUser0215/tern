# 长时间运行的命令

`longrun` 会留意那些让你久等的命令。当一条命令行超过某个阈值（默认 15 秒）
时，它会在命令结束时提示结果、保留最近 50 条这样的命令，并把它们列在
"Slow Commands" 区块中、紧挨着当前正在运行的命令。它是最小的示例，为一个
功能同时使用两个部分，并共享一个模块。

## 它演示了什么

| 界面 | 部分 | 用途 |
| --- | --- | --- |
| `tern.on("command_started" / "command_finished" / "pane_exited")` | 宿主端 | 为每个窗格的命令计时，包括没有窗口显示的窗格 |
| `EffectCx:toast` | 宿主端 | "cargo build --release finished in 1m 12s" |
| `tern.kv` | 宿主端 | 历史记录和阈值，作为唯一的写入者 |
| `tern.block.define` 配合 `title`、`view`、`key`、`event` | 宿主端 | Slow Commands 区块、它的 dock 和它的按键 |
| `tern.timer`、`BlockCx:render` | 宿主端 | 实时的已用时间，仅在有东西运行时 |
| `tern.command`、`tern.bind` | 窗口端 | "Show slow commands" 及其按键 |
| `cx.session:panes()`、`cx.layout:focus`、`cx:new_block` | 窗口端 | 聚焦区块，或打开它 |
| 窗口事件、`cx.session:focused()`、`cx.session:panes()` | 窗口端 | 从当前快照刷新焦点和命令的活跃状态 |
| `tern.chrome.status`、`tern.chrome.refresh`、`tern.timer` | 窗口端 | 一个状态分段，显示焦点窗格的运行时间，每秒跳动一次 |
| `require("./common")` | 两者 | 共享的解析和格式化 |

## 安装

```sh
tern plugin install github.com/stencil-hq/tern-sdk/plugins/examples/longrun
```

在你修改它时，改为克隆 SDK 并链接该文件夹，这样 Tern 会在每次保存时重新
加载它：

```sh
git clone https://github.com/stencil-hq/tern-sdk
tern plugin link tern-sdk/plugins/examples/longrun
```

计时来自 shell 集成的提示标记，因此窗格需要开启它（默认开启）。运行
`sleep 20` 并等待提示，然后按 `cmd+alt+shift+l`（macOS 之外为
`ctrl+alt+shift+l`）来查看该区块。

## 设计

### 为什么工作放在宿主端

守护进程自己度量每条命令：当一个 shell 报告一条命令行结束时，守护进程会
发出 `command_finished`，带上退出状态和 `took_ms`，即自匹配的
`command_started` 以来经过的时间。两个部分都能听到这些事件，而 `longrun`
刻意在宿主端记录它们：

| 关注点 | 宿主端 | 窗口端 |
| --- | --- | --- |
| 它能听到的窗格 | 守护进程的每个窗格，包括没有窗口显示的会话 | 只有它自己窗口的窗格，且只在窗口打开期间 |
| `tern.kv` 写入者 | 每个守护进程一个 VM | 每个窗口一个 VM，因此一个历史条目会按每个打开的窗口写一次 |
| 命令目录 | `command_started` 携带 `cwd` | 事件上没有 `cwd` |

一次在窗口已关闭的会话中完成的构建仍然会进入历史记录，而提示会在该窗格的
窗口键的每个窗口打开时到达每个窗口。窗口端只做需要窗口的事：命令、按键和
状态分段。它为自己窗口的窗格听到同样的事件，这对该分段来说就足够了。

### 判定什么算慢

`command_finished` 会把 `took_ms` 与阈值比较，每次事件都从 kv 的
`threshold_ms` 读取该阈值，因此区块的 `+` 和 `-` 按键会立即生效。少数程序
被排除在外：编辑器、分页器、`ssh` 会话或 REPL 的运行时长正好是你使用它的
时间，而一个提示说 "vim finished in 41m" 就是噪音。`common.interactive`
会找出命令行所运行的程序（跳过 `VAR=value` 前缀以及 `sudo`、`env`、`time`
之类的包装器），并将其与一个列表核对。解释器只有在没有脚本时才被算作
交互式：`python` 是一个提示符，`python train.py` 是一个作业。

时长按人们说出来的方式书写：十秒以下是 `8.4s`，然后 `42s`、`1m 12s`、
`2h 5m`。失败会用错误色调提示，并把退出状态放在次要行的最前面。

### 历史记录

历史记录是一个 Lua 数组，在宿主端加载时从 kv 读取一次，并在每次变更后整体
写回。每条记录保存命令行、其目录、`took_ms`、退出状态和结束时的
`os.time()`，因此区块可以为今天显示 "14:02"，否则显示 "Mar 03 14:02"。最新
记录排在最前，数组会被裁剪到 50，从而保持 `kv.json` 较小：kv 在每次 `set`
时会重写整个文件。

`cwd` 来自钩子为该窗格看到的 `command_started`。当插件在命令中途加载时
没有它，此时 `tern.pane.list()` 会提供窗格的当前目录。

### 区块及其时钟

Slow Commands 区块有两个部分："Running now"，即至少存在一秒的命令及其已用
时间，以及历史记录表。它的标题会统计历史记录（"Slow Commands (12)"）。

已用时间必须走动，但 Tern 只在区块的某个处理器（`init`、`key`、`event`、
`resize`）、其窗格的一次调整大小，或一次 `cx:render()` 调用之后才运行区块的
`view`。
宿主端从 `init` 保留每个打开区块的 `BlockCx`（区块的 `cx`
比接收它的调用活得更久），而 `schedule()` 只在至少有一个
区块打开且至少有一条命令运行时，才设置一个一秒的
`tern.timer`。计时器会重新渲染这些区块并再次调度自己。当最后一条命令结束
时，完成或 shell 退出会立即取消该跳动；下一次跳动会清理已关闭的区块，如果
没有剩余的就停止。`longrun` 在没有东西运行时不会运行任何计时器。

历史记录和阈值的变更也会调用 `refresh()`：在一个区块中清除会更新其他每个
打开区块的历史记录和计数，而改变阈值会更新它们所有的标签，即使没有命令在
运行、也没有计时器被调度。每个视图会把它自己的选择限制在当前历史记录之内。

插件区块没有关闭回调。`prune()` 会丢弃其窗格已不在 `tern.pane.list()` 中的
区块，但只在两秒之后，因为 `init` 可能在守护进程列出新窗格之前就运行。

按键遵循列表约定：`↑`/`↓` 或 `j`/`k` 选择，`Enter`
复制所选命令行，`c` 清除历史记录，`+`/`-`
把阈值改变五秒。dock 重复这些按键，并提供 Copy 和 Clear 徽章，它们的
`actions.click` 名称会以 `{ev = "action", act = ...}` 的形式到达区块的
`event` 处理器。Copy 徽章的操作是
`copy_line`，而不是 `copy`：`copy` 是 Tern 自己的
[操作](../guides/views.md#actions-and-events)之一，它复制徽章自身的
文本，永远不会到达插件。`key` 处理器对它处理的每个按键返回
`true`，对其余的返回 `false`：一个确切的 `false`
告诉 Tern 该按键没有改变任何东西，因此它会跳过渲染和保存。

### 打开区块

"Show slow commands" 会先在这个窗口中查找标题以 "Slow Commands" 开头的
窗格并聚焦它；否则 `cx:new_block("longrun.slow", nil, "tab")` 会打开一个。
当窗格所在主机上没有已加载的插件定义该种类时，`new_block` 会返回
`nil`，例如一个附着到远程主机而那里没有安装 `longrun` 的窗口，此时该命令
会提示这一点，而不是静默失败。

清单在该区块上设置了 `palette = false`，因此调色板只显示该命令，而不显示
第二行 "New Slow Commands block"。

### 一个会跳动的状态分段

当焦点窗格运行一条命令时，状态行会显示它的程序以及它已运行多久，
"cargo · 1m 12s"，并不断累加；点击它会运行 `plugin.longrun.show`，从而打开
该区块。

窗口端根据窗口的 `command_started` 和 `command_finished` 事件维护自己的
`running` 表：程序（`common.program`，因此 `FOO=1 cargo build` 显示
`cargo`）和开始时的 `tern.now()`。交互式程序会被排除，与历史记录中一样。
它在每个相关的窗口事件上（包括 `command_started`）用
`cx.session:focused()` 刷新焦点，而不是依赖某个启动事件。
插件重新加载可以保留同一个焦点窗格而不发出
`window_start` 或 `focus`；下一条命令仍会启动时钟。

状态格式化器会以 `{pane, cwd, program, title, busy}` 调用，Tern 会按输入
缓存其答案，但运行时间取决于时钟，而时钟不属于输入。该分段通过如下方式
保持最新：

- `schedule()` 在焦点窗格有观察到的运行中命令时，正好设置一个一秒的
  `tern.timer`。回调会收到一个新的
  `WindowCx`；它会刷新焦点并检查 `cx.session:panes()`，丢弃不存在窗格的
  运行，或那些 `busy` 快照为 false 的运行。然后它
  调用 `tern.chrome.refresh()`，即使运行已结束，以擦除最后
  缓存的分段，并且只在焦点命令仍然活跃时再次调度。
- 一个在提供下一个提示标记之前就退出的 shell 可能不会发出窗口
  `command_finished`。它的快照仍会变为空闲。下一次
  跳动会检测到这一点并停止；当空闲窗格的 `busy` 输入变化时，格式化器也会
  立即隐藏它的分段。即使
  程序和标题未变，这也能工作。
- 命令完成、窗格关闭和焦点变化会立即核对快照
  并取消任何不需要的跳动。命令开始/结束和窗格
  关闭会使 chrome 失效，因此较早运行的缓存时间永远不会显示。
  聚焦一个观察到的运行中窗格会重新启动它的时钟。

上下文绝不会跨回调保留。只有活跃的焦点命令才会驱动快照检查：空闲窗口不
运行任何计时器，包括重新加载之后，而同样的快照对远程窗格也有效。

格式化器在命令的第一秒内不返回任何东西，因此快速
命令不会闪现一个分段，并在一分钟以内写出整秒
（`42s`），然后使用 `common.duration` 的 `1m 12s` 和 `2h 5m`。参见
[Chrome 与样式](../guides/chrome.md#refreshing)了解这些规则。

## 限制

- 没有 shell 集成的窗格不会报告任何命令，因此不会有任何计时。
- 该分段只为窗口端看到其开始的命令计时：窗口打开时或插件重新加载时已经在
  运行的命令不会显示分段，直到下一条命令。
- 历史记录和阈值属于守护进程所在的机器
  （`<state>/plugin-data/longrun/kv.json`）。

## 代码

`plugin.toml`：

```toml
schema = 1
id = "longrun"
name = "Long-Running Commands"
version = "0.1.0"
description = "Toasts when a slow command finishes and lists recent slow commands."
icon = "clock"
host = "host.luau"
window = "window.luau"

[[blocks]]
id = "slow"
title = "Slow Commands"
# The window half's "Show slow commands" command opens it.
palette = false
```

`common.luau`，两个部分都 require 它：

```lua
--!strict
-- Helpers both halves of longrun require: reading a command line's program
-- and writing durations the way people say them.

local common = {}

-- Words that run another program: the program is the next word.
local WRAPPERS: { [string]: boolean } = {
	sudo = true,
	env = true,
	time = true,
	nice = true,
	nohup = true,
	command = true,
	exec = true,
	caffeinate = true,
}

-- Programs that stay open until you leave them. Their run time measures how
-- long you used them, not how long you waited, so they are never "slow".
common.INTERACTIVE = {
	vi = true,
	vim = true,
	nvim = true,
	hx = true,
	nano = true,
	emacs = true,
	less = true,
	more = true,
	man = true,
	ssh = true,
	mosh = true,
	tmux = true,
	screen = true,
	top = true,
	htop = true,
	btop = true,
	watch = true,
	fzf = true,
	lazygit = true,
	tig = true,
	ipython = true,
	psql = true,
	mysql = true,
	sqlite3 = true,
	["redis-cli"] = true,
	omp = true,
}

-- Interpreters that are a prompt when run bare and a job when given a
-- script: `python` waits for you, `python train.py` makes you wait.
local REPLS: { [string]: boolean } = {
	python = true,
	python3 = true,
	node = true,
	irb = true,
	lua = true,
}

-- The program a command line runs (the first word that is not a
-- `VAR=value` prefix, a wrapper or a wrapper's flag, without its
-- directory), and whether more words follow it.
function common.program(line: string): (string?, boolean)
	local at = 1
	while true do
		local from, to, word = string.find(line, "(%S+)", at)
		if from == nil then
			return nil, false
		end
		local w = word :: string
		local assignment = string.find(w, "^[%a_][%w_]*=") ~= nil
		local flag = string.sub(w, 1, 1) == "-"
		if not assignment and not flag and not WRAPPERS[w] then
			local rest = string.sub(line, (to :: number) + 1)
			return string.match(w, "([^/]+)$"), string.find(rest, "%S") ~= nil
		end
		at = (to :: number) + 1
	end
end

-- Whether `line` runs a program you use rather than wait for: one
-- `INTERACTIVE` lists, or a bare interpreter.
function common.interactive(line: string): boolean
	local program, args = common.program(line)
	if program == nil then
		return false
	end
	return common.INTERACTIVE[program] == true or (REPLS[program] == true and not args)
end

-- `ms` as "8.4s", "42s", "1m 12s" or "2h 5m".
function common.duration(ms: number): string
	if ms < 10000 then
		return string.format("%.1fs", ms / 1000)
	end
	local seconds = math.floor(ms / 1000)
	if seconds < 60 then
		return string.format("%ds", seconds)
	end
	local minutes = seconds // 60
	if minutes < 60 then
		return string.format("%dm %ds", minutes, seconds % 60)
	end
	return string.format("%dh %dm", minutes // 60, minutes % 60)
end

-- `path` with the home directory written `~`.
function common.tilde(path: string, home: string?): string
	if home and home ~= "" then
		if path == home then
			return "~"
		end
		if string.sub(path, 1, #home + 1) == home .. "/" then
			return "~" .. string.sub(path, #home + 1)
		end
	end
	return path
end

-- `text` cut to `max` characters, the last one an ellipsis.
function common.clip(text: string, max: number): string
	local length = utf8.len(text)
	if length == nil then -- not UTF-8: count bytes
		return if #text <= max then text else string.sub(text, 1, max - 1) .. "…"
	end
	if length <= max then
		return text
	end
	local cut = utf8.offset(text, max) or (#text + 1)
	return string.sub(text, 1, cut - 1) .. "…"
end

return common
```

`host.luau`：

```lua
--!strict
-- longrun, host half: a `command_finished` hook that toasts when a command
-- took longer than the threshold and keeps the last 50 such commands in
-- `tern.kv`, and the "Slow Commands" block that lists them beside the
-- commands running right now.

local common = require("./common")
local ui = tern.ui

local DEFAULT_THRESHOLD_MS = 15000
local STEP_MS = 5000
local KEEP = 50
local HOME = tern.getenv("HOME")

-- A finished slow command, as stored under kv `history` (newest first).
type Record = {
	line: string,
	cwd: string?,
	took_ms: number,
	status: number,
	at: number, -- os.time() when it finished
}

-- A command a shell is running now.
type Run = {
	line: string,
	cwd: string?,
	started: number, -- tern.now() when it started
}

-- An open Slow Commands block.
type Open = {
	cx: BlockCx,
	since: number,
}

type State = {
	selected: number,
}

local function threshold(): number
	local value = tern.kv.get("threshold_ms")
	return if type(value) == "number" and value > 0 then value else DEFAULT_THRESHOLD_MS
end

-- The history, read once; every change writes it back.
local slow: { Record } = tern.kv.get("history") or {}
-- Commands running now, by pane.
local running: { [number]: Run } = {}
-- Open blocks, by pane.
local blocks: { [number]: Open } = {}
-- The pending re-render tick, while one is scheduled.
local tick: TimerHandle? = nil

local function cwd_of(pane: number): string?
	for _, info in tern.pane.list() do
		if info.pane == pane then
			return info.cwd
		end
	end
	return nil
end

-- Drops blocks whose pane is gone. A block registers in `init`, which can
-- run before the daemon lists its pane, so young entries are kept.
local function prune()
	local live: { [number]: boolean } = {}
	for _, info in tern.pane.list() do
		live[info.pane] = true
	end
	local now = tern.now()
	for pane, open in blocks do
		if not live[pane] and now - open.since > 2000 then
			blocks[pane] = nil
		end
	end
end

-- Re-renders every open block.
local function refresh()
	prune()
	for _, open in blocks do
		open.cx:render()
	end
end

-- Ticks once a second while a block is open and a command runs, so the
-- elapsed times move; stops by itself when either is no longer true.
local function schedule()
	if next(running) == nil or next(blocks) == nil then
		if tick ~= nil then
			tick:cancel()
			tick = nil
		end
		return
	end
	if tick ~= nil then
		return
	end
	tick = tern.timer(1000, function()
		tick = nil
		refresh()
		schedule()
	end)
end

local function remember(record: Record)
	table.insert(slow, 1, record)
	while #slow > KEEP do
		table.remove(slow)
	end
	tern.kv.set("history", slow)
end

tern.on("command_started", function(ev: CommandStartedEvent, _cx: EffectCx)
	running[ev.pane] = { line = ev.line, cwd = ev.cwd, started = tern.now() }
	schedule()
end)

tern.on("command_finished", function(ev: CommandFinishedEvent, cx: EffectCx)
	local run = running[ev.pane]
	running[ev.pane] = nil
	if ev.took_ms >= threshold() and not common.interactive(ev.line) then
		local cwd = if run then run.cwd else cwd_of(ev.pane)
		remember({ line = ev.line, cwd = cwd, took_ms = ev.took_ms, status = ev.status, at = os.time() })
		local line = common.clip(ev.line, 60)
		local took = common.duration(ev.took_ms)
		local where = if cwd then common.tilde(cwd, HOME) else nil
		if ev.status == 0 then
			cx:toast("success", string.format("%s finished in %s", line, took), where)
		else
			local sub = string.format("exit %d", ev.status) .. (if where then " · " .. where else "")
			cx:toast("error", string.format("%s failed after %s", line, took), sub)
		end
	end
	refresh()
	schedule()
end)

tern.on("pane_exited", function(ev: PaneExitedEvent, _cx: EffectCx)
	running[ev.pane] = nil
	refresh()
	schedule()
end)

-- Block views.

local function badge(text: string, tone: string, action: string): Node
	local node = ui.badge(text, tone)
	local props: { [string]: any } = node.p or {}
	props.actions = { click = action }
	node.p = props
	return node
end

local function when(at: number): string
	if os.date("%Y-%m-%d", at) == os.date("%Y-%m-%d") then
		return os.date("%H:%M", at)
	end
	return os.date("%b %d %H:%M", at)
end

local function running_view(): Node?
	local now = tern.now()
	local runs: { Run } = {}
	for _, run in running do
		-- Under a second is noise; interactive programs aren't waits.
		if now - run.started >= 1000 and not common.interactive(run.line) then
			table.insert(runs, run)
		end
	end
	if #runs == 0 then
		return nil
	end
	table.sort(runs, function(a: Run, b: Run)
		return a.started < b.started
	end)
	local rows = {}
	for _, run in runs do
		table.insert(rows, {
			{ ui.span(run.line, "mono") },
			{ ui.span(if run.cwd then common.tilde(run.cwd, HOME) else "", "muted") },
			{ ui.span(common.duration(now - run.started), "num accent") },
		})
	end
	local cols: { Col } = {
		{ id = "command", head = "Command", grow = 1 },
		{ id = "cwd", head = "Directory", truncate = "start", priority = -1 },
		{ id = "elapsed", head = "Running", align = "end" },
	}
	return ui.section("Running now", { ui.table(cols, rows) })
end

local function history_view(state: State): Node
	if #slow == 0 then
		return ui.text({
			ui.span(string.format("No command has taken %s or longer yet.", common.duration(threshold())), "muted"),
		})
	end
	local rows = {}
	for i, record in slow do
		local mark = if i == state.selected then ui.span("›", "accent strong") else ""
		local status = if record.status == 0
			then ui.span("ok", "success")
			else ui.span(string.format("exit %d", record.status), "error")
		table.insert(rows, {
			{ mark },
			{ ui.span(record.line, if i == state.selected then "mono strong" else "mono") },
			{ ui.span(if record.cwd then common.tilde(record.cwd, HOME) else "", "muted") },
			{ ui.span(common.duration(record.took_ms), "num") },
			{ status },
			{ ui.span(when(record.at), "muted num") },
		})
	end
	local cols: { Col } = {
		{ id = "mark", head = "" },
		{ id = "command", head = "Command", grow = 1 },
		{ id = "cwd", head = "Directory", truncate = "start", priority = -1 },
		{ id = "took", head = "Took", align = "end" },
		{ id = "status", head = "Status" },
		{ id = "when", head = "When", align = "end", priority = -2 },
	}
	return ui.table(cols, rows)
end

local function dock(): Node
	return ui.row({
		ui.text({
			ui.span("↑↓", "strong"),
			ui.span(" select  ", "muted"),
			ui.span("⏎", "strong"),
			ui.span(" copy  ", "muted"),
			ui.span("c", "strong"),
			ui.span(" clear  ", "muted"),
			ui.span("+ −", "strong"),
			ui.span(string.format(" threshold %s", common.duration(threshold())), "muted"),
		}),
		-- Not "copy": that is Tern's own action and would copy the badge's text.
		badge("Copy", "accent", "copy_line"),
		badge("Clear", "muted", "clear"),
	})
end

local function copy(state: State, cx: BlockCx)
	local record = slow[state.selected]
	if record then
		cx:copy(record.line)
		cx:toast("info", "Copied", common.clip(record.line, 60))
	end
end

local function clear(state: State)
	table.clear(slow)
	tern.kv.set("history", nil)
	state.selected = 1
	refresh()
end

local function nudge(delta: number)
	local value = math.max(STEP_MS, threshold() + delta)
	tern.kv.set("threshold_ms", value)
	refresh()
end

tern.block.define("slow", {
	init = function(cx: BlockCx, _args: { string }, _saved: any): State
		blocks[cx.pane] = { cx = cx, since = tern.now() }
		schedule()
		return { selected = 1 }
	end,
	title = function(_state: State): string?
		return if #slow > 0 then string.format("Slow Commands (%d)", #slow) else "Slow Commands"
	end,
	view = function(state: State, _cx: BlockCx): BlockView
		state.selected = math.clamp(state.selected, 1, math.max(1, #slow))
		local parts: { Node } = {}
		local now = running_view()
		if now then
			table.insert(parts, now)
		end
		table.insert(parts, history_view(state))
		return { main = ui.col(parts), dock = dock() }
	end,
	key = function(state: State, key: Key, cx: BlockCx): boolean?
		local press = key.text or key.name
		if key.name == "up" or press == "k" then
			state.selected = math.max(1, state.selected - 1)
		elseif key.name == "down" or press == "j" then
			state.selected = math.min(math.max(1, #slow), state.selected + 1)
		elseif key.name == "enter" then
			copy(state, cx)
		elseif press == "c" then
			clear(state)
		elseif press == "+" or press == "=" then
			nudge(STEP_MS)
		elseif press == "-" then
			nudge(-STEP_MS)
		else
			return false
		end
		return true
	end,
	event = function(state: State, ev: UiEvent, cx: BlockCx)
		if ev.ev ~= "action" then
			return
		end
		if ev.act == "copy_line" then
			copy(state, cx)
		elseif ev.act == "clear" then
			clear(state)
		end
	end,
})
```

`window.luau`：

```lua
--!strict
-- longrun, window half: the "Show slow commands" command and its key, and a
-- status line segment with the focused pane's running command and how long
-- it has been running, ticking once a second.

local common = require("./common")

local BLOCK = "longrun.slow"
local ACTION = "plugin.longrun.show"
-- The segment appears once a command has run this long, so quick commands
-- don't flash it.
local SHOW_AFTER_MS = 1000

-- A command running in one of this window's panes.
type Run = {
	program: string,
	started: number, -- tern.now() when it started
}

-- Commands running now, by pane. Only commands this window half saw start:
-- one already running when the plugin loaded has no entry.
local running: { [number]: Run } = {}
-- The focused pane, refreshed from the current session on events and ticks.
local focused: number? = nil
-- The pending tick, while one is scheduled.
local tick: TimerHandle? = nil

local function show(cx: WindowCx)
	-- Focus a Slow Commands block this window already shows, else open one.
	for _, pane in cx.session:panes() do
		if string.find(pane.title, "^Slow Commands") then
			cx.layout:focus(pane.pane)
			return
		end
	end
	if cx:new_block(BLOCK, nil, "tab") == nil then
		cx:toast("error", "Slow Commands is unavailable", "The longrun host half isn't loaded on this host.")
	end
end

tern.command({
	id = "show",
	title = "Show slow commands",
	icon = "clock",
	run = show,
})

tern.bind(if tern.runtime.os == "macos" then "cmd+alt+shift+l" else "ctrl+alt+shift+l", ACTION)

-- A reload need not emit window_start or focus. Every event and timer gets
-- a fresh context; never retain one. Snapshots also detect shell exits that
-- supplied no command_finished prompt mark.
local function reconcile(cx: WindowCx)
	focused = cx.session:focused()
	local busy: { [number]: boolean } = {}
	for _, pane in cx.session:panes() do
		busy[pane.pane] = pane.busy == true
	end
	for pane in running do
		if not busy[pane] then
			running[pane] = nil
		end
	end
end

-- Exactly one timer while the focused pane has an observed running command.
local function schedule()
	if focused == nil or running[focused :: number] == nil then
		if tick ~= nil then
			tick:cancel()
			tick = nil
		end
		return
	end
	if tick ~= nil then
		return
	end
	tick = tern.timer(1000, function(cx: WindowCx?)
		tick = nil
		reconcile(cx :: WindowCx)
		-- Refresh even when reconciliation removed the run, to erase its
		-- last cached segment before stopping the clock.
		tern.chrome.refresh()
		schedule()
	end)
end

tern.on("window_start", function(cx: WindowCx)
	reconcile(cx)
	schedule()
end)

tern.on("focus", function(_ev: FocusEvent, cx: WindowCx)
	reconcile(cx)
	schedule()
end)

tern.on("command_started", function(ev: CommandStartedEvent, cx: WindowCx)
	reconcile(cx)
	if not common.interactive(ev.line) then
		running[ev.pane] = { program = common.program(ev.line) or ev.line, started = tern.now() }
	end
	-- Drop any cached answer from an earlier run with the same input.
	tern.chrome.refresh()
	schedule()
end)

tern.on("command_finished", function(ev: CommandFinishedEvent, cx: WindowCx)
	running[ev.pane] = nil
	reconcile(cx)
	tern.chrome.refresh()
	schedule()
end)

tern.on("pane_closed", function(ev: PaneEvent, cx: WindowCx)
	running[ev.pane] = nil
	reconcile(cx)
	tern.chrome.refresh()
	schedule()
end)

-- Whole seconds under a minute, then as `common.duration` writes them.
local function elapsed(ms: number): string
	if ms < 60000 then
		return string.format("%ds", ms // 1000)
	end
	return common.duration(ms)
end

-- The formatter's answer depends on the clock, which is not part of its
-- input ({pane, cwd, program, title, busy}), so Tern would keep showing its first
-- answer: the timer above calls `tern.chrome.refresh()` to drop it.
tern.chrome.status(function(pane: PaneInfo): { StatusSegment }?
	-- busy changes the formatter input even if program/title happen to stay
	-- identical (for example a command that runs the login shell itself).
	if not pane.busy then
		running[pane.pane] = nil
		schedule()
		return nil
	end
	local run = running[pane.pane]
	if run == nil then
		return nil
	end
	local ms = tern.now() - run.started
	if ms < SHOW_AFTER_MS then
		return nil
	end
	return {
		{
			text = string.format("%s · %s", run.program, elapsed(ms)),
			icon = "clock",
			tone = "muted",
			command = ACTION,
		},
	}
end)
```