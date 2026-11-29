# 宿主 Hook 与 Spawn 过滤器

宿主 hook 让插件的宿主端对机器上窗格的行为做出反应：命令开始或结束、目录或标题变化、程序退出。Spawn 过滤器更进一步，在 shell 启动之前改写其程序、参数、目录和环境。本页介绍事件、其处理程序可以做什么、过滤器的约定，以及这一切在何处运行。

## Hook 在哪里运行

Hook 属于宿主端，运行在窗格运行的地方：

- **与会话守护进程一起**（常规情况），每个插件的宿主端在守护进程中的各自 worker 线程上运行。Hook 会听到守护进程运行的每个窗格，无论哪个窗口显示它，并且在没有任何窗口打开时仍继续运行。
- **没有守护进程**时，当某个窗口自己运行其窗格，该窗口为其自己的窗格运行宿主端及其 hook。你的代码没有任何变化，但 `tern.pane.list()` 和事件只覆盖该窗口的窗格，效果也只到达该窗口。
- **远程宿主**为其窗格运行它们自己插件的宿主端。你机器的宿主端永远不会听到远程宿主的窗格；你的窗口端会通过窗口事件听到。
- **iOS** 不运行任何宿主端。

因为宿主端运行在守护进程中，那里的 `tern.getenv`、`tern.fs` 和 `tern.process` 看到的是守护进程的环境和机器，而不是窗口的。

## 事件

`host.luau` 中的 `tern.on(name, fn)` 订阅 `fn`：

| 事件 | 触发时机 | 载荷 |
| --- | --- | --- |
| `command_started` | shell 报告命令行开始运行 | `{pane, line, cwd?}` |
| `command_finished` | 该命令结束 | `{pane, line, status, took_ms}` |
| `cwd` | 窗格的工作目录变化 | `{pane, path}` |
| `title` | 窗格的标题变化 | `{pane, title}` |
| `pane_exited` | 窗格的程序退出 | `{pane, status}` |
| `spawn` | 某个 shell 窗格即将启动 | spawn spec；参见[下文](#the-spawn-filter) |

- `pane` 是该窗格在此宿主上的 id，即 `tern.pane.write` 接受的 id。
- `line` 是 shell 报告的命令行，按输入时的样子（别名未展开）。`cwd` 是命令开始时 shell 的目录，当已知时。
- `status` 是退出状态；`took_ms` 是命令运行了多久，以毫秒计，按宿主的测量。
- `command_started` 和 `command_finished` 需要 shell 集成，由它报告命令行。`command_finished` 只会为那些其开始被看到的命令触发。

宿主不认识的事件名会在 `tern.on` 调用处引发错误。一个插件的处理程序按其 worker 上的注册顺序运行。每个插件有自己的 worker，因此不同插件的处理程序会并发运行，顺序不确定。每次处理程序调用都有宿主的 2 秒预算；缓慢的调用只会延迟它自己的插件。

## Hook 的 `cx`

事件处理程序得到 `(ev, cx)`。`cx` 将效果发送到事件所涉窗格所在的窗口，即显示该窗格会话的每个窗口：

| 方法 | 效果 |
| --- | --- |
| `cx:toast(level, text, sub?)` | 一个 toast；`level` 为 `"success"`、`"info"` 或 `"error"` |
| `cx:open(target)` | 打开路径或 URL，如同在窗格中点击某个链接，因此各窗口的路由规则会生效 |
| `cx:copy(text)` | 将 `text` 放入剪贴板 |

没有附加窗口时，效果会被丢弃。Hook 不能触碰布局、命令面板或窗口的状态：那是窗口端的工作（窗口事件参见 [布局与工作区](layout.md#window-events)）。

## 写入窗格

`tern.pane.write(pane, text)` 将 `text` 写入窗格的伪终端，如同键入。以 `"\r"` 结尾以运行命令；不加 `"\r"` 则把文本放在提示符处，由人确认。写入在处理程序返回后应用，不再存在的窗格会被忽略。

`tern.pane.list()` 返回此宿主上程序尚未退出的每个窗格，形式为 `{pane, cwd?, program, title, busy}` 记录。`program` 是程序的名称，或插件区块的区块类型；区块的窗格从其 `init` 运行之前就被列出。`busy` 报告的是正在运行的 shell 集成命令，而不是一般的进程活动。

```lua
local function title_of(pane: number): string?
	for _, info in tern.pane.list() do
		if info.pane == pane then
			return info.title
		end
	end
	return nil
end
```

写入 shell 功能强大且容易出错：人可能正在输入，或者可能正在运行全屏程序。优先把命令留在提示符处而不是直接运行，并且只针对人刚在该窗格中所做的事进行写入。

## Spawn 过滤器

`spawn` 处理程序在该宿主上每个 shell 窗格启动之前运行（插件区块不启动进程，永远不会到达它）。它接收 spec 并返回要使用的 spec，或返回 `nil` 表示保持不变：

```lua
tern.on("spawn", function(spec: SpawnSpec): SpawnSpec?
	spec.env.EDITOR = "nvim"
	return spec
end)
```

| 字段 | 内容 |
| --- | --- |
| `program` | 程序，已解析：登录 shell（例如 `/bin/zsh`），除非该窗格被要求运行其他东西 |
| `args` | 其参数，包括守护进程添加的登录标志 |
| `cwd` | 窗格将启动所在的目录 |
| `env` | Tern 为该窗格设置的变量，按名称 |

`env` 只包含 Tern 在窗格继承的环境之上添加的内容，不包含继承的环境本身。在守护进程的窗格中，这些是 `TERN_IDENTITY`、`TERN_PANE`、`TERN_PANE_SOCKET`、`TERN_WINDOW_KEY`、`TERN_WINDOW_SOCKET`（空）、`TERN_EXE`、`TERN_LENSES`、`TERN_COMPLETE` 和 `TERN_BLOB_DIR`。因此你可以添加变量并覆盖这些变量，但无法移除继承的变量：移除某个键只会阻止 Tern 设置它。用 `tern.getenv` 读取继承的值。

返回的表如何应用：

- `program` 和 `args` 缺失时保留其之前的值。
- `cwd` 缺失或不是目录时会被忽略：窗格会在它原本会启动的地方启动。守护进程会展开开头的 `~`。
- `env` 被当作完整集合：你移除的键不会被设置，新的键会被添加。请返回你所收到的 spec 并加以修改，而不是只带你的更改的新表。

守护进程会等待该过滤器，因此它是同步且短暂的：

- **顺序。** 带有 `spawn` 处理程序的插件按插件 id 顺序运行，每个接收前一个的结果。一个插件中的多个处理程序按注册顺序运行。
- **每个插件 50 ms。** 窗格对每个插件的答复最多等待 50 ms，从请求入队时开始计，因此 worker 用于完成另一个处理程序的时间也计入。迟到的答复会被丢弃，窗格以原样的 spec 启动，日志会显示 `plugin spawn filter took over 50 ms; skipped`。
- **不要等待进程或请求。** `tern.process.run` 和 `tern.fetch` 稍后回调，在窗格已经启动之后。请使用 `tern.fs`、`tern.kv` 和字符串操作，并提前缓存任何缓慢的东西。
- **失败。** 引发错误或返回非表、非 `nil` 值的处理程序会让 spec 保持原样，并向每个窗口弹出 toast，因为这时还没有可瞄准的窗格。

当窗口在没有守护进程的情况下运行其窗格时，该过滤器也会运行。此时 `env` 持有该窗口的变量（`TERN_WINDOW_SOCKET`、`TERN_WINDOW_PANE`、`TERN_EXE`、`TERN_LENSES`、`TERN_COMPLETE`、`TERN_BLOB_DIR`）。

## 完整示例：projects

这个宿主端为每个新的 shell 提供 `TERN_PROJECT`，即其启动所在 git 仓库的名称；对运行超过 30 秒的命令弹出 toast，记住最近 20 条；并通过把纠正后的命令放在提示符处来捕获 `gti` 拼写错误。

`plugin.toml`：

```toml
schema = 1
id = "projects"
name = "Projects"
version = "0.1.0"
description = "TERN_PROJECT in new shells, toasts for slow commands."
host = "host.luau"
```

`host.luau`：

```lua
--!strict
-- New shells get TERN_PROJECT (the name of the git repository they start
-- in); commands that run longer than SLOW_MS toast when they finish; a
-- `gti` typo is corrected on the prompt, waiting for Enter.

local SLOW_MS = 30000

local function repo_root(dir: string): string?
	local at: string? = dir
	while at and at ~= "" do
		if tern.fs.exists(at .. "/.git") then
			return at
		end
		at = string.match(at, "^(.*)/[^/]*$")
	end
	return nil
end

tern.on("spawn", function(spec: SpawnSpec): SpawnSpec?
	local root = if spec.cwd then repo_root(spec.cwd) else nil
	if not root then
		return nil
	end
	spec.env.TERN_PROJECT = string.match(root, "[^/]+$") or root
	return spec
end)

local function title_of(pane: number): string?
	for _, info in tern.pane.list() do
		if info.pane == pane then
			return info.title
		end
	end
	return nil
end

tern.on("command_finished", function(ev: CommandFinishedEvent, cx: EffectCx)
	if ev.took_ms < SLOW_MS then
		return
	end
	local seconds = ev.took_ms // 1000
	local where = title_of(ev.pane) or ("pane " .. ev.pane)
	if ev.status == 0 then
		cx:toast("success", ev.line, string.format("Finished in %ds · %s", seconds, where))
	else
		cx:toast("error", ev.line, string.format("Exit %d after %ds · %s", ev.status, seconds, where))
	end
	local recent = tern.kv.get("slow") or {}
	table.insert(recent, 1, { line = ev.line, status = ev.status, took_ms = ev.took_ms })
	while #recent > 20 do
		table.remove(recent)
	end
	tern.kv.set("slow", recent)
end)

tern.on("command_finished", function(ev: CommandFinishedEvent, _cx: EffectCx)
	local rest = string.match(ev.line, "^gti (.*)$")
	if ev.status == 127 and rest then
		tern.pane.write(ev.pane, "git " .. rest) -- no "\r": Enter runs it
	end
end)
```

在 `~/work/stencil/crates` 中打开一个标签页，会得到一个 shell，其中 `echo $TERN_PROJECT` 打印 `stencil`。运行 `gti status` 会以 "command not found"（状态 127）失败，随后 `git status` 出现在下一个提示符处，等待回车。

关于这些选择的说明：

- **过滤器保持廉价。** `repo_root` 每层目录做一次 `exists` 调用，远在 50 ms 之内。在仓库之外它返回 `nil`，从而不改变 spec。
- **它修改收到的 spec。** 向 `spec.env` 赋值会保留 Tern 设置的变量；返回一个全新的 `{ env = { TERN_PROJECT = … } }` 则会丢弃它们。
- **同一事件有两个处理程序。** 它们在同一个 worker 上按顺序运行；一个失败不会阻止另一个。
- **toast 会去往命令运行的地方。** `cx` 瞄准显示该窗格的窗口，而窗格的标题会告诉人是哪一个。
- **`tern.kv` 保留历史。** 该列表会跨重启存活在插件的数据目录中，窗口中的命令可以显示它。两端共享一个 `kv.json`，因此窗口端读取宿主端最后设置的内容；参见 [文件、进程与存储](io.md)。
- **键入，而不是运行。** 拼写纠正省略了 `"\r"`，因此除非人按回车，什么都不会运行。

## 相关页面

- [宿主 API](../reference/api-host.md#ternon) 和 [事件](../reference/events.md)：每个事件和字段。
- [布局与工作区](layout.md)：窗口事件和窗口的 `cx`。
- [架构](../concepts/architecture.md)：宿主端在哪里运行。
- [信任与安全](../concepts/security.md)：写入窗格意味着什么。
