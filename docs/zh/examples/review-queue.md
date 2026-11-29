# 评审队列

`review-queue` 把等待你评审的拉取请求保存在一个区块里：它每两分钟运行一次
GitHub CLI 的 `gh search prs --review-requested=@me`，并列出结果，包括仓库、
标题、作者、存在时长和草稿状态。它是“由后台进程供给的长期存活区块”的示例，
也是“打开某个区块的窗口命令”的示例。

## 它演示的内容

| 界面 | 半边 | 用于 |
| --- | --- | --- |
| 带 `init`、`title`、`view`、`key`、`event`、`save` 的 `tern.block.define` | 宿主 | Review Queue 区块 |
| 带 `timeout_ms` 和 `env` 的 `tern.process.run` | 宿主 | 在工作线程之外运行 `gh` |
| `tern.timer`、`TimerHandle:cancel`、`BlockCx:render`、`tern.pane.list` | 宿主 | 每个区块运行一条轮询链，在重启或关闭时退役 |
| `tern.json.decode` | 宿主 | 读取 `gh` 的 JSON |
| 带 `selected`、`max` 和带键条目的 `ui.list` | 宿主 | 列表、它的光标和点击事件 |
| `ui.card`、`ui.md`、`ui.code`、徽章的 `actions` | 宿主 | 带 Retry 与 Install 按钮的错误视图 |
| `BlockCx:open` | 宿主 | 在浏览器中打开拉取请求 |
| `save` 与 `init` 的 `saved` | 宿主 | 记住是否显示草稿 |
| `tern.command`、`tern.bind` | 窗口 | “Open review queue”及其按键 |
| `cx.session:panes()`、`cx.layout:focus`、`cx:new_block` | 窗口 | 聚焦已打开的队列，或新开一个 |

## 安装

该区块在运行你窗格的机器（守护进程的宿主）上运行 `gh`，因此请在那里安装
[GitHub CLI](https://cli.github.com)，并用 `gh auth login` 登录。然后：


```sh
tern plugin install github.com/stencil-hq/tern-sdk/plugins/examples/review-queue
```

在修改它的时候，改为克隆 SDK 并链接该文件夹，这样 Tern 会在每次保存时
重载它：


```sh
git clone https://github.com/stencil-hq/tern-sdk
tern plugin link tern-sdk/plugins/examples/review-queue
```

按 `alt+shift+cmd+r`，或从命令面板运行 **Open review queue**。

## 设计

### 不阻塞地运行 `gh`

每次进入宿主插件的调用都在其工作线程上运行，预算为 2 秒，而一次 GitHub
搜索可能比这更久。`tern.process.run` 在线程池线程上启动程序并立即返回；
其回调稍后在工作线程上带着结果运行。区块在第一个应答到达之前显示进度条。
每个回调都先检查自己的状态是否仍属于该区块的当前一轮运行，然后以
`state.cx:render()` 结束，因为 Tern 只会在处理程序之后自行重跑 `view`。


```lua
tern.process.run(argv, opts, function(result: ProcessResult, _)
	done(result)
end)
```

对于由守护进程启动的程序，这些选项很重要：

| 选项 | 原因 |
| --- | --- |
| `timeout_ms = 30000` | 卡住的网络调用会以 `timed_out` 结束，而不是让区块永远“正在刷新” |
| `GH_PROMPT_DISABLED=1` | `gh` 绝不会在没有的终端上等待回答 |
| `GH_NO_UPDATE_NOTIFIER=1`、`NO_COLOR=1` | stderr 保持为区块可以展示的纯错误消息 |

由 launchd 或 systemd 启动的守护进程通常 `PATH` 很短。区块先按名称尝试
`gh`，然后尝试磁盘上存在的常见安装位置
（`/opt/homebrew/bin`、`/usr/local/bin`、Linuxbrew、`/usr/bin`）。
当程序无法被启动时 `tern.process.run` 会抛出异常，因此每次尝试都在
`pcall` 下运行，只有当所有尝试都失败时，区块才会报告 `gh` 缺失。

### 轮询与停止

`init` 把它的状态注册进一个以窗格 ID 为键的 `running` 表，启动第一次刷新，
并保存一个 2 分钟的 `tern.timer` 句柄。Restart 会保留相同的窗格 ID，因此
仅凭窗格存在不足以判定生命周期：状态对象还必须与
`running[state.cx.pane]` 相符。

替换用的 `init` 会在注册新状态之前先让旧状态退役：它只取消旧状态的定时器
并释放其 PR 列表。每次刷新、进程回调和定时器回调都会检查该状态身份。
过期的回调无法更新列表、渲染、发起另一个请求或重新设置定时器；它也无法
移除或取消替换者的状态或定时器。

插件区块没有关闭回调，因此存活的回调还会检查 `tern.pane.list()`。窗格消失
时会让其状态退役并取消其待处理定时器。若没有待处理的进程，该清理会在下
一个 2 分钟的滴答时发生。已启动的进程在此 API 中没有取消句柄：它们会完成
或撞上现有的 30 秒超时，其过期结果会被忽略。

定时器在刷新并设置下一个定时器之前先清除自己的句柄，从而对每个当前运行
只保留一个待处理定时器。`loading` 标志可防止手动刷新（`r`、Retry）在一个
`gh` 正在运行时启动第二个。

### 区分失败类型

失败的运行会成为一个 `Problem`，其种类为三者之一，各自有自己的标题和建议：

| 种类 | 检测方式 | 视图显示 |
| --- | --- | --- |
| `missing` | 没有任何候选 `gh` 能被启动 | “GitHub CLI not found”，带 Install guide 按钮 |
| `auth` | 退出状态 4（`gh` 的“authentication required”），或 stderr 提到 `gh auth login`、`GH_TOKEN` 或 HTTP 401 | “GitHub CLI not signed in”：运行 `gh auth login`，然后按 `r` |
| `failed` | 其他任何情况，包括超时或不是列表的 JSON | “Could not load review requests”，附上 stderr 的前几行 |

在首次成功加载之前，问题会以卡片形式充满整个区块，并带有 Retry（以及
`missing` 时的 Install guide）按钮。列表成功加载过一次之后，之后的失败会
把上一个列表保留在屏幕上，并把问题加到停靠区，因为在短暂中断期间带有警告
的过期数据比错误页面更有用。

### 列表

`ui.list` 绘制各行；随后区块给每个条目一个 `key` 为 `owner/repo#number`，
并给列表本身键 `queue`。节点 id 由键构建，因此无论列表在下一次轮询时如何
重排，每一行的 id 都是 `main.queue.<owner/repo#number>`。该 id 正是列表的
`selected` prop 所指的名称，也是其 `select`（点击）和 `activate`（双击）
事件在 `ev.item` 中携带的内容，因此光标跟随的是某个拉取请求，而不是某个
位置。当被选中的拉取请求消失时，光标移到第一行。

区块的绘制方式有两个细节决定了视图形态：

- 区域绘制的是 `view` 返回节点的子节点，而不是该节点本身。若直接返回一个
  列表作为 `main`，它会失去选中状态和事件，因此 `main` 总是用
  `ui.col({ … })` 包住列表、卡片或进度条。
- 列表只有在自行滚动时才会把选中行保持在视野内，而它只有有了 `max` 高度
  才会自行滚动。区块从 `cx.rows` 设置 `max = { lines = … }`。它不需要
  `resize` 处理程序：窗格调整大小时 Tern 会重新运行 `view`，高度随之而变。

各行的标签把仓库和编号放在标题之前，右对齐的值放作者和存在时长。列表条目
的 `detail` 只占用标签留下的空间，因此过长的标题会遮住放在那里的任何内容。
草稿以一个 `draft` 标记和弱化色调开头。

`age` 列需要拉取请求的创建时间（Unix 时间）。`gh` 以 UTC 打印 ISO 8601，
而带表的 `os.time` 读取的是本地时间，因此 `epoch` 用 days-from-civil 算法
转换日期。

### 按键与保存的状态

| 按键 | 动作 |
| --- | --- |
| `↑`/`↓`、`k`/`j` | 移动 |
| `PageUp`/`PageDown`、`Home`/`End`、`g`/`G` | 跳转 |
| `Enter`、`o` | 打开拉取请求（`cx:open(url)`） |
| `r` | 立即刷新 |
| `d` | 显示或隐藏草稿 |

处理程序忽略按住 Ctrl、Alt 或 Cmd 的按键，并对其不使用的按键返回 `false`，
这样它们不会花费渲染和保存开销；它实际处理的每个按键都返回 `true`。

是否显示草稿是该区块唯一保存的状态：`save` 返回 `{drafts = …}`，`init`
在重启后从 `saved` 读回它。Tern 在每次处理程序之后运行 `save`，并且只在
结果发生变化时才存储它，因此区块自己从不调用 `cx:save()`。

### 窗口端

窗口端添加一个命令面板命令并绑定它：


```lua
tern.command({ id = "open", title = "Open review queue", icon = "merge", run = open_queue })
tern.bind("alt+shift+cmd+r", "plugin.review-queue.open")
```

每个已打开的队列都会轮询 GitHub，因此 `open_queue` 先遍历
`cx.session:panes()` 查找标题为“Review Queue…”的窗格并聚焦它。否则
`cx:new_block("review-queue.queue", nil, "beside")` 会在聚焦窗格旁边打开
一个。当运行该窗口窗格的宿主没有这种区块类型时（插件安装在此窗口所在的
机器上，但不在它所连接的某个远程宿主上），`new_block` 返回 `nil`，命令会
用提示说明这一点。若某个插件绑定的组合键已被键盘预设占用，它会被略过并在
日志中留下警告；见
[命令、按键与覆盖](../guides/commands.md)。

## 限制

- 搜索最多请求 100 条结果（`--limit=100`）。
- 新的评审请求会在下一次轮询时出现，最多晚两分钟；按 `r` 可立即出现。
- 每个已打开的队列各自轮询；命令会把每个窗口限制为一个，但其他窗口可以
  打开自己的队列。

## 代码

`plugin.toml`：


```toml
schema = 1
id = "review-queue"
name = "Review Queue"
version = "1.0.0"
description = "Pull requests waiting for your review, from the GitHub CLI."
icon = "merge"
host = "host.luau"
window = "window.luau"

[[blocks]]
id = "queue"
title = "Review Queue"
```

`host.luau`：

```lua
--!strict
-- The `queue` block: open pull requests that request your review, read from
-- `gh search prs` and refreshed every two minutes.
--
-- Keys: ↑/↓ (or k/j) move, Home/End jump, Enter (or o) opens the pull
-- request, r refreshes, d shows or hides drafts.

local ui = tern.ui

local POLL_MS = 2 * 60 * 1000
local GH_TIMEOUT_MS = 30 * 1000
local INSTALL_URL = "https://cli.github.com"

local SEARCH = {
	"search",
	"prs",
	"--review-requested=@me",
	"--state=open",
	"--limit=100",
	"--json=number,title,url,repository,author,createdAt,isDraft",
}

-- `gh` by name first, then where package managers put it: a daemon started
-- by launchd or systemd often has a PATH without those directories.
local GH = {
	"gh",
	"/opt/homebrew/bin/gh",
	"/usr/local/bin/gh",
	"/home/linuxbrew/.linuxbrew/bin/gh",
	"/usr/bin/gh",
}

type Pr = {
	key: string,
	repo: string,
	number: number,
	title: string,
	author: string,
	url: string,
	created: number,
	draft: boolean,
}

-- Why the list could not be loaded: `missing` (no gh), `auth` (gh is not
-- signed in) or `failed` (anything else).
type Problem = { kind: string, text: string, detail: string? }

type State = {
	cx: BlockCx,
	prs: { Pr }?,
	shown: { Pr },
	cursor: string?,
	drafts: boolean,
	loading: boolean,
	fetched: number?,
	problem: Problem?,
	timer: TimerHandle?,
}

-- A pane ID survives Restart; the state object identifies this block run.
local running: { [number]: State } = {}

local function retire(state: State)
	if running[state.cx.pane] == state then
		running[state.cx.pane] = nil
	end
	if state.timer then
		state.timer:cancel()
		state.timer = nil
	end
	-- A pending process may retain its callback until the 30-second timeout.
	-- Release the old list now; its callback must not populate it again.
	state.loading = false
	state.prs = nil
	state.shown = {}
	state.cursor = nil
	state.problem = nil
	state.fetched = nil
end

-- Seconds since the epoch of an ISO 8601 UTC time (`2026-09-30T14:03:11Z`),
-- by the days-from-civil algorithm: `os.time` with a table reads local time.
local function epoch(iso: string): number?
	local y, m, d, hh, mm, ss = string.match(iso, "^(%d+)-(%d+)-(%d+)T(%d+):(%d+):(%d+)")
	if not (y and m and d and hh and mm and ss) then
		return nil
	end
	local year, month, day = tonumber(y) :: number, tonumber(m) :: number, tonumber(d) :: number
	if month <= 2 then
		year -= 1
	end
	local era = year // 400
	local yoe = year - era * 400
	local doy = (153 * (if month > 2 then month - 3 else month + 9) + 2) // 5 + day - 1
	local doe = yoe * 365 + yoe // 4 - yoe // 100 + doy
	local days = era * 146097 + doe - 719468
	return days * 86400 + (tonumber(hh) :: number) * 3600 + (tonumber(mm) :: number) * 60 + (tonumber(ss) :: number)
end

-- How long ago `t` was, compactly: `12m`, `5h`, `3d`.
local function age(t: number): string
	local s = math.max(0, os.time() - t)
	if s < 3600 then
		return math.max(1, s // 60) .. "m"
	elseif s < 86400 then
		return s // 3600 .. "h"
	end
	return s // 86400 .. "d"
end

-- Check this run first, not just its pane: Restart reuses the pane ID.
-- Blocks have no close hook, so callbacks also retire a disappeared pane.
local function alive(state: State): boolean
	if running[state.cx.pane] ~= state then
		return false
	end
	for _, p in tern.pane.list() do
		if p.pane == state.cx.pane then
			return true
		end
	end
	retire(state)
	return false
end

-- The pull requests the list shows, oldest first, and a cursor on one of them.
local function refilter(state: State)
	local shown: { Pr } = {}
	local prs: { Pr } = state.prs or {}
	for _, pr in prs do
		if state.drafts or not pr.draft then
			table.insert(shown, pr)
		end
	end
	table.sort(shown, function(a, b)
		return a.created < b.created
	end)
	state.shown = shown
	local found = false
	for _, pr in shown do
		found = found or pr.key == state.cursor
	end
	if not found then
		state.cursor = if shown[1] then shown[1].key else nil
	end
end

local function index_of(state: State): number
	for i, pr in state.shown do
		if pr.key == state.cursor then
			return i
		end
	end
	return 0
end

local function first_lines(text: string, n: number): string
	local out = {}
	for line in string.gmatch(text, "[^\n]+") do
		table.insert(out, line)
		if #out == n then
			break
		end
	end
	return table.concat(out, "\n")
end

-- What a failed `gh` run means.
local function problem_of(result: ProcessResult): Problem
	if result.timed_out then
		return { kind = "failed", text = "gh did not answer within 30 seconds." }
	end
	local err = result.stderr
	local auth = result.status == 4
		or string.find(err, "gh auth login", 1, true) ~= nil
		or string.find(err, "GH_TOKEN", 1, true) ~= nil
		or string.find(err, "HTTP 401", 1, true) ~= nil
	if auth then
		return { kind = "auth", text = "The GitHub CLI is not signed in.", detail = first_lines(err, 3) }
	end
	return {
		kind = "failed",
		text = "gh exited with status " .. result.status .. ".",
		detail = first_lines(err, 8),
	}
end

-- The pull requests in `gh`'s JSON, or nil when it isn't the expected list.
local function parse(stdout: string): { Pr }?
	local ok, data = pcall(tern.json.decode, stdout)
	if not ok or type(data) ~= "table" then
		return nil
	end
	local prs: { Pr } = {}
	for _, item in data do
		local repo = if type(item.repository) == "table" then item.repository.nameWithOwner else nil
		local number = tonumber(item.number)
		if type(repo) == "string" and number and type(item.url) == "string" then
			table.insert(prs, {
				key = repo .. "#" .. number,
				repo = repo,
				number = number,
				title = tostring(item.title or ""),
				author = if type(item.author) == "table" then tostring(item.author.login) else "?",
				url = item.url,
				created = epoch(tostring(item.createdAt or "")) or os.time(),
				draft = item.isDraft == true,
			})
		end
	end
	return prs
end

-- Starts `gh` with `args`, trying each place it may be installed; the spawn
-- error of the last attempt when none starts.
local function run_gh(args: { string }, done: (ProcessResult) -> ()): string?
	local last = "gh is not on this machine's PATH"
	for _, gh in GH do
		if gh == "gh" or tern.fs.exists(gh) then
			local argv: { string } = { gh }
			for _, a in args do
				table.insert(argv, a)
			end
			local opts: ProcessOptions = {
				timeout_ms = GH_TIMEOUT_MS,
				env = { GH_PROMPT_DISABLED = "1", GH_NO_UPDATE_NOTIFIER = "1", NO_COLOR = "1" },
			}
			local ok, err = pcall(function()
				tern.process.run(argv, opts, function(result: ProcessResult, _)
					done(result)
				end)
			end)
			if ok then
				return nil
			end
			last = tostring(err)
		end
	end
	return last
end

-- Loads the list in the background; the callback re-renders the block.
local function refresh(state: State)
	if not alive(state) or state.loading then
		return
	end
	state.loading = true
	local spawn_error = run_gh(SEARCH, function(result)
		if not alive(state) then
			return
		end
		state.loading = false
		if result.status ~= 0 then
			state.problem = problem_of(result)
		else
			local prs = parse(result.stdout)
			if prs then
				state.prs = prs
				state.problem = nil
				state.fetched = os.time()
				refilter(state)
			else
				state.problem = {
					kind = "failed",
					text = "gh printed something other than a list of pull requests.",
					detail = first_lines(result.stdout, 4),
				}
			end
		end
		state.cx:render()
	end)
	if spawn_error then
		state.loading = false
		state.problem = { kind = "missing", text = "Tern could not start the GitHub CLI.", detail = spawn_error }
	end
end

-- One pending timer per live run, canceled explicitly when it is replaced.
local function poll(state: State)
	if not alive(state) or state.timer then
		return
	end
	state.timer = tern.timer(POLL_MS, function()
		if not alive(state) then
			return
		end
		state.timer = nil
		refresh(state)
		state.cx:render()
		poll(state)
	end)
end

local function button(label: string, act: string, tone: string): Node
	local node = ui.badge(label, tone)
	local p: { [string]: any } = node.p or {}
	p.actions = { click = act }
	node.p = p
	return node
end

-- The full-pane view of a problem when there is no list to show.
local function problem_view(problem: Problem): Node
	local heads = {
		missing = "GitHub CLI not found",
		auth = "GitHub CLI not signed in",
		failed = "Could not load review requests",
	}
	local help = {
		missing = "Review Queue runs `gh search prs` on the machine that runs your panes. "
			.. "Install the GitHub CLI there, then press **r**.",
		auth = "Run `gh auth login` in a shell on this machine, then press **r**.",
		failed = "Press **r** to try again.",
	}
	local children: { Node } = { ui.md(problem.text .. " " .. (help[problem.kind] or "")) }
	if problem.detail and problem.detail ~= "" then
		table.insert(children, ui.code(problem.detail))
	end
	local buttons: { Node } = { button("Retry", "retry", "accent") }
	if problem.kind == "missing" then
		table.insert(buttons, button("Install guide", "install", "neutral"))
	end
	table.insert(children, ui.row(buttons))
	local card = ui.card({ ui.span(heads[problem.kind] or "Review Queue", "strong") }, children)
	local p: { [string]: any } = card.p or {}
	p.tone = "error"
	card.p = p
	return card
end

-- The list is keyed `queue`: its id is `main.queue` and each row's
-- `main.queue.<owner/repo#number>`, the ids `selected` and its events use.
local LIST_ID = "main.queue."

-- How many rows the list shows before it scrolls itself. A list with a
-- `max` height keeps its selected row in view; without one, `main` scrolls
-- and the cursor can leave the screen. List rows are about a third taller
-- than the pane's cells, and the dock takes about four cells.
local function list_lines(cx: BlockCx): number
	return math.max(4, math.floor((cx.rows - 4) * 0.72))
end

local function list_view(state: State): Node
	local items: { Item } = {}
	for _, pr in state.shown do
		-- A long title would squeeze out a `detail`, so the repository leads
		-- the label and the author sits in the right-aligned value.
		local label: { Span | string } = {}
		if pr.draft then
			table.insert(label, ui.span("draft  ", "warning"))
		end
		table.insert(label, ui.span(pr.repo .. "#" .. pr.number .. "  ", "muted"))
		table.insert(label, ui.span(pr.title))
		table.insert(items, {
			label = label,
			value = { ui.span("@" .. pr.author .. "  ", "muted"), ui.span(age(pr.created), "muted num") },
			icon = "merge",
			tone = if pr.draft then "muted" else nil,
		})
	end
	local list = ui.list(items)
	local kids = list.c or {}
	for i, pr in state.shown do
		local p: { [string]: any } = kids[i].p or {}
		p.key = pr.key
		kids[i].p = p
	end
	local p: { [string]: any } = list.p or {}
	p.key = "queue"
	p.selected = if state.cursor then LIST_ID .. state.cursor else nil
	p.empty = { ui.span("No pull requests are waiting for your review.", "muted") }
	p.max = { lines = list_lines(state.cx) }
	list.p = p
	return list
end

-- The dock: counts, freshness, a refresh problem, the keys.
local function dock_view(state: State): Node
	local total = if state.prs then #state.prs else 0
	local hidden = total - #state.shown
	local status: { Span | string } = { ui.span(#state.shown .. " to review", "strong") }
	if hidden > 0 then
		table.insert(status, ui.span("  " .. hidden .. " drafts hidden", "muted"))
	end
	if state.loading then
		table.insert(status, ui.span("  refreshing…", "muted"))
	elseif state.fetched then
		table.insert(status, ui.span("  updated " .. os.date("%H:%M", state.fetched), "muted"))
	end
	local lines: { Node } = { ui.text(status) }
	local problem = state.problem
	if problem then
		table.insert(lines, ui.text({ ui.span(problem.text, "warning"), ui.span("  showing the last list", "muted") }))
	end
	table.insert(
		lines,
		ui.text({
			ui.span("↑↓ move  ⏎ open  r refresh  d " .. (if state.drafts then "hide" else "show") .. " drafts", "dim"),
		})
	)
	return ui.col({ ui.lines(lines) })
end

local function open_selected(state: State, cx: BlockCx)
	local pr = state.shown[index_of(state)]
	if pr then
		cx:open(pr.url)
	end
end

local function move(state: State, to: number)
	local pr = state.shown[math.clamp(to, 1, math.max(1, #state.shown))]
	if pr then
		state.cursor = pr.key
	end
end

tern.block.define("queue", {
	init = function(cx: BlockCx, _args: { string }, saved: any): State
		local previous = running[cx.pane]
		if previous then
			retire(previous)
		end
		local state: State = {
			cx = cx,
			prs = nil,
			shown = {},
			cursor = nil,
			drafts = type(saved) == "table" and saved.drafts == true,
			loading = false,
			fetched = nil,
			problem = nil,
			timer = nil,
		}
		running[cx.pane] = state
		refresh(state)
		poll(state)
		return state
	end,

	title = function(state: State): string?
		if state.prs then
			return "Review Queue (" .. #state.shown .. ")"
		end
		return "Review Queue"
	end,

	view = function(state: State, _cx: BlockCx): BlockView
		local main: Node
		if state.prs then
			main = list_view(state)
		elseif state.problem then
			main = problem_view(state.problem)
		else
			main = ui.progress(nil, "Loading review requests…")
		end
		-- A region draws its root node's children, not the root itself (a
		-- list there would lose its selection and events), so the view
		-- sits inside a column.
		return { main = ui.col({ main }), dock = if state.prs then dock_view(state) else nil }
	end,

	key = function(state: State, key: Key, cx: BlockCx): boolean?
		if key.ctrl or key.alt or key.meta then
			return false
		end
		local i = index_of(state)
		local k = key.text or key.name
		if key.name == "up" or k == "k" then
			move(state, i - 1)
		elseif key.name == "down" or k == "j" then
			move(state, i + 1)
		elseif key.name == "page_up" then
			move(state, i - 10)
		elseif key.name == "page_down" then
			move(state, i + 10)
		elseif key.name == "home" or k == "g" then
			move(state, 1)
		elseif key.name == "end" or k == "G" then
			move(state, #state.shown)
		elseif key.name == "enter" or k == "o" then
			open_selected(state, cx)
		elseif k == "r" then
			refresh(state)
		elseif k == "d" then
			state.drafts = not state.drafts
			refilter(state)
		else
			return false
		end
		return true
	end,

	event = function(state: State, ev: UiEvent, cx: BlockCx)
		if ev.ev == "action" and ev.act == "retry" then
			refresh(state)
		elseif ev.ev == "action" and ev.act == "install" then
			cx:open(INSTALL_URL)
		elseif (ev.ev == "select" or ev.ev == "activate") and type(ev.item) == "string" then
			state.cursor = string.sub(ev.item, #LIST_ID + 1)
			if ev.ev == "activate" then
				open_selected(state, cx)
			end
		end
	end,

	save = function(state: State): any
		return { drafts = state.drafts }
	end,
})
```

`window.luau`：

```lua
--!strict
-- The window half: a palette command and a key bind that open the queue, or
-- focus the one already open in this window.

local KIND = "review-queue.queue"

local function open_queue(cx: WindowCx)
	-- One queue per window is enough: each open block polls GitHub.
	for _, pane in cx.session:panes() do
		if string.sub(pane.title, 1, #"Review Queue") == "Review Queue" then
			cx.layout:focus(pane.pane)
			return
		end
	end
	if cx:new_block(KIND, nil, "beside") == nil then
		cx:toast("error", "Review Queue is not loaded on this host", "Install the plugin where your panes run.")
	end
end

tern.command({
	id = "open",
	title = "Open review queue",
	icon = "merge",
	run = open_queue,
})

tern.bind("alt+shift+cmd+r", "plugin.review-queue.open")
```
