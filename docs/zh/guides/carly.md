# 扩展 Carly

桌面窗口插件通过函数来扩展 Carly 的有状态 Lua 工具，而不是 JSON-schema 工具。每个已加载的本地窗口插件所注册的导出和请求上下文默认都可供 Carly 使用。仅宿主端和远程插件无法提供这些集成。

## 内置窗口工具

Carly 无需插件即可检查并操作活动的 Tern 窗口：

- `inspect` 列出会话、主机、标签页、窗格、代理和进程；`object="block"`
  返回屏幕、画板、Markdown、浏览器及其他区块的类型化状态。
  `read_block` 返回它们的内容。
- `inspect object="settings"` 把每个持久化设置列为带点号键的形式，并给出
  它的值、类型、可选项、范围和描述。`configure` 应用对这些键的补丁；
  接受嵌套对象和带点号的路径。
- `session` 切换、创建、重命名和关闭会话。`arrange` 重新分组、
  重命名和重新着色标签页。`actions` 发现并运行内置、插件和
  键位映射动作。`processes` 列出或向本地进程 ID 发送信号。
- `run_command`、`send_input` 和 `lua` 打开或操作区块；Lua
  上下文还暴露完整的窗口插件 API，包括文件、文档、
  画板、代理、屏幕、浏览器、数据库、主机和进程，但
  插件自己的 `tern.secrets` 除外。
- `canvas_read`、`canvas_shot`、`canvas_edit` 和 `canvas_history` 用于画布
  区块：按 id 列出形状及其页面框、文本和样式；把一个区域
  当作图片查看；添加、移动、调整大小、旋转、重设样式、改类型、分组、对齐、排序
  或删除形状（每次调用一步撤销）；以及列出、撤销或重做该区块的
  步骤。

## 同步与异步结果

`await(value)` 对同步值原样返回，或者等待一个可等待对象。
例如，`cx.agents:start(...)` 立即返回新窗格，
`cx.agents:list()` 返回行；`await(cx.agents:wait(pane))` 等待一个回复。
只有可等待对象才会挂起 Lua 调用。`await_all` 接受一个可等待对象列表。

## 导出一个函数

把注册放在插件的 `window.luau` 中：

```lua
local tern = require("tern")

tern.carly.export("current", {
	sig = "() -> {pane: number?}",
	doc = "The pane currently focused in this window.",
}, function(cx, call)
	return { pane = cx.session:focused() }
end)

tern.carly.export("pwd", {
	sig = "() -> string",
	doc = "Run pwd and return its output.",
}, function(cx, call)
	tern.process.run({ "pwd" }, { timeout_ms = 5000 }, function(result, fresh_cx)
		if result.status ~= 0 then
			call:fail(result.stderr)
		else
			call:reply(result.stdout)
		end
	end)
	return call:wait(6000)
end)
```

Carly 通过 `help()` 或 `help("plugins.my-plugin")` 发现函数，并这样调用：

```lua
local focused = await(plugins["my-plugin"].current())
local directory = await(plugins["my-plugin"].pwd())
return { focused = focused, directory = directory }
```

`cx, call` 之前的参数是位置参数。即使不使用，也要声明这两个末尾参数：省略的固定参数会用 nil 补齐，这样可选值就不会错位地顶掉上下文和调用句柄。传给该固定签名的参数过多会失败；可变参数的导出可以解包它们的参数和末尾句柄。
所有结果都是可等待对象，
包括立即返回的结果。多个返回值会变成一个数组。值通过 JSON 跨
VM 传递：支持表、字符串、布尔值、有限数字和 null；
函数、userdata、线程和循环会失败，并指出出错路径。参数
和答案的上限是 1 MiB 的编码后 JSON：更长的字符串答案会被裁到
合适长度，并以 `[… N bytes cut]` 结尾，任何其他超过上限的值都会失败。缺少返回值
和缺少答案都是错误；要返回 null 结果，请显式返回 `nil`。

把导出所需的凭据放在 [`tern.secrets`](../reference/api-window.md#ternsecrets) 中，
而不是 `tern.kv`：Carly 自己的 VM 读不到它们，只能调用使用它们的导出。

导出名称匹配 `[a-z][a-z0-9_]{0,23}`，每个插件最多 16 个。`sig` 和 `doc`
都是必需的、非空的，且最多 1024 字节。同名注册会
替换它。重新加载会替换实现，但不会重置 Carly 的全局变量；
仍在新插件上等待的任何调用会在该 VM 被丢弃之前失败。

## 稍后作答

函数在 UI 线程上运行，受插件 50 ms 预算的限制。通过 process、fetch 或 timer API 启动慢速工作。返回 `call:wait(ms)`，然后从
回调中用 `call:reply(value)` 或 `call:fail(message)` 作答一次。默认等待为 30000
ms，上限 120000。在作答、取消、
超时或重新加载之后，reply/fail 返回 false；此时 `call.cancelled` 读作 true。

调用句柄会比函数存续更久。它的 `cx` 不会：回调必须使用它们收到的
新上下文。不要把受作用域限制的上下文保存在闭包里。

## 添加请求数据

```lua
tern.carly.context(function(cx)
	local pane = cx.session:focused()
	return pane and ("Focused pane " .. tostring(pane)) or nil
end)
```

每个插件一个提供者，重新注册时会替换。`fn(cx)` 返回一个字符串
或 nil。插件 VM 强制执行它的 4 ms 预算；错误和被中断的超出会被省略，而不会阻塞问题。成功的结果不会被第二次挂钟检查丢弃。已注册的提供者和导出名称会显示在一个带标签的 **Plugins**
标题下。每个插件最多贡献 400 个字符，总计 1600。

## 从插件提问

```lua
tern.command({
	id = "explain",
	title = "Ask Carly about this pane",
	run = function(cx)
		cx:ask_carly("Explain the failure in this pane.")
	end,
})
```

`cx:ask_carly(text)` 会打开 Carly，并从任何
窗口插件上下文（包括回调、导出和 Carly 自己的上下文）提交一个可见的非空问题。

`cx:action(name)` 让插件或 Carly 运行任何动作名，包括另一个
已加载插件的 `plugin.<id>.<command>`、内置命令、键位映射动作和
聚焦视图动作。

## 安排提醒与监视

每个已加载的桌面窗口插件都可以从受作用域的窗口回调中调用 `tern.carly.schedule(spec)`。插件创建的任务会记录 `by = "plugin:<id>"`。
Carly 的 Lua 工具具有相同的 API。任务在重新加载和启动后仍然存在，并且
只在创建它的窗口中运行。用 `tern.carly.tasks()` 列出所有窗口的
任务，用
`tern.carly.cancel(id)` 删除一个；不存在的 id 返回 false。心跳是
内置任务 0，由它的间隔设置管理，而不是被替换或删除。

```lua
-- A reminder: no check, so the due time starts a Carly turn.
local reminder = tern.carly.schedule({
	title = "Stand-up",
	when = "in 20m",
	prompt = "Remind the user that stand-up starts now.",
})

-- A cheap watch: no model call until a matching command finishes.
tern.carly.schedule({
	title = "Build finished",
	on = "command_finished",
	pane = 14,
	check = [[return function(ev, cx, state)
		if ev.ev == "command_finished" and ev.pane == 14 then
			return {line = ev.line, status = ev.status}
		end
	end]],
	prompt = "The build in pane 14 finished. Read it and summarize the result.",
})
```

`TaskSpec` 有 `title`，`when`/`on` 中恰好一个，可选的 `check` 源码、
`prompt`、锚点 `pane`、`once`、事件监视的 `expires`，以及用于替换的 `id`。
时间形式有 `in 20m`、`at 15:00`、`at 2026-10-04 09:00`、`every 30m`、
`daily 09:00`、`weekdays 09:00` 和 `mon,thu 18:30`。当重复间隔可能启动模型回合时，必须至少为
五分钟，而无提示的检查为一分钟。事件任务需要 check 或 pane，并且默认在 12 小时后
过期（最多七天）。一次性时间和事件监视默认为
`once = true`。最多可以安排 50 个任务。

检查是返回 `function(ev, cx, state)` 的源码字符串，而不是闭包。
每个检查都在自己的 VM 中同步运行，受 50 ms 预算限制；不要 await。
`state` 以 JSON 持久化。`nil` 表示安静，`false` 结束任务，带 `prompt` 的字符串或
表会启动一个回合。没有 prompt 的字符串会变成一次
不调用模型的提醒。没有检查时，每次触发都会启动一个回合。检查还会
在创建时收到 `dry_run`，在窗口重新打开后收到 `resume`；在跨重启监视工作时，把当前
窗格状态与保存的基线比较。上面的例子只对实时的命令完成事件做出反应，而不对 resume。
无效的 spec、编译和试运行失败会抛出错误并指出字段名。

**设置 › Carly › Scheduled**，或 `carly_tasks` 动作，用于管理任务并
显示最近十次运行。`TaskInfo` 包含 spec、id、创建它的 `window`、`by`
（`carly`、`user`、`plugin:<id>` 或 `heartbeat`）、`paused`、下一个 RFC 3339 时间和
`runs`，其中含 `at`、`outcome`（`quiet`、`said`、`failed`、`missed`、`skipped`）以及
可选的 `text`。

## API 能力

安装一个插件就意味着信任它的本地代码。导出会收到一个新的
普通窗口插件 `cx`；它的共享 API 和后续回调拥有正常的
插件能力和预算。Carly 自己的 Lua 工具也可以通过这些 API 读取环境
变量、读写文件、运行程序、抓取 URL、向任何指定的
窗格输入，以及操纵窗口。没有单独的 Carly
批准或按回合的访问层级。

正常的参数校验、查找错误、操作失败、超时和
资源限制仍然适用。重新加载不会重置 Carly 的会话局部 VM。

参见 [窗口 API](../reference/api-window.md#carly-exports-and-request-context)
和 [动作名称](../reference/actions.md)。