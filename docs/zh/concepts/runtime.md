# 运行时、预算与 JIT

每个插件端都运行在自己的 Luau VM 中：沙箱化、限制为 256 MiB，并且当某次调用超出其时间预算时会被中断。一次失败的调用只损失那一次调用；一次超时的调用还会让其 hook 暂停一段时间。本页介绍 VM、预算以及预算被触发时会发生什么、失败如何被报告和记录，以及 Luau 何时以原生代码运行。

## VM

每个 VM 都是一个带有 Luau 标准库的 Luau 状态，在任何插件代码运行之前被置于沙箱模式：

| 可用 | 不可用 |
| --- | --- |
| Luau 的基础函数（`pcall`、`error`、`pairs`、`setmetatable`、`typeof`、`loadstring` 等） | `io`：Luau 没有 I/O 库 |
| `string`、`table`、`math`、`coroutine`、`utf8`、`bit32`、`buffer`、`vector`、`integer` | Luau 的 `os` 除 `clock`、`date`、`difftime` 和 `time` 之外的部分（没有 `os.execute`、`os.getenv`、`os.remove`、`os.exit`） |
| Luau 的 `debug`，仅有 `debug.info` 和 `debug.traceback` | |
| `os.clock`、`os.date`、`os.difftime`、`os.time` | `package`、`dofile`、`loadfile` |
| `require`，局限于插件内（[模块](#modules)） | `collectgarbage` 除 `"count"` 以外的选项 |
| `print`，即 `tern.log.info` | 更改内置库：它们是只读的（`string.upper = nil` 会引发错误） |
| 全局 `tern`（[API 参考](../reference/api.md)） | |

带日期表的 `os.time` 会将其按本地时间读取，如同标准 Lua 中那样，因此它会抵消 `os.date("*t")`：`os.time(os.date("*t", t)) == t`。Luau 自身的 `os.time` 将该表按 UTC 读取；Tern 的不这样。本地时区是该端所运行机器的时区：运行在远程主机上的宿主端使用那台主机的时区。超出范围的字段会顺延（`day = 32` 是下个月的第一天），夏令时变更跳过的时间会向后移动一小时，而重复的时间取第一个，除非表中指定 `isdst = false`。对于以 UTC 给出的时间（`os.date("!*t")`、带 `Z` 的时间戳），请自行转换日期，正如 [审查队列](../examples/review-queue.md) 示例所做的那样。

插件定义的全局变量是普通的：它们存在于只读库之上的一个可写层中，在该 VM 内由入口及其加载的每个模块共享。

文件、进程、环境、网络和钥匙串只能通过 `tern` 访问（`tern.fs`、`tern.process`、`tern.fetch`、`tern.getenv`、`tern.secrets`）；没有其他离开 VM 的途径。这是为稳健性设的边界，不是安全边界：那些 `tern` 成员能触及用户能触及的任何东西。参见 [信任与安全](security.md)。

## 模块

`require` 接受一个字符串。`"tern"` 返回 `tern` 表，即作为全局安装的同一个表。其他任何值都使用 Luau 的按字符串 require，相对于调用 `require` 的文件解析，并局限于插件目录：

- `./name` 和 `../name` 解析为 `name.luau`、`name.lua`、`name/init.luau` 或 `name/init.lua`；多于一个匹配即为错误。
- 会离开插件目录的路径会以找不到失败。
- 不读取 `.luaurc` 文件和 `@alias` 路径。
- 一个模块在每个 VM 中只运行一次；之后对同一文件的 `require` 返回其缓存结果。

块以其绝对路径命名，因此错误消息和 traceback 会指出文件和行号。

```lua
-- host.luau
local pods = require("./lib/pods")

-- lib/pods.luau
local M = {}

function M.parse(text: string): { string }
	local out = {}
	for line in string.gmatch(text, "[^\n]+") do
		table.insert(out, line)
	end
	return out
end

return M
```

luau-lsp 不解析 `require("tern")`；你进行类型检查的代码应使用全局 `tern`。参见 [API 参考](../reference/api.md#types-for-luau-lsp)。

## 内存

每个 VM 最多可分配 256 MiB。超过限制的分配会在进行该分配的调用中引发 Luau 内存错误。这是一个普通错误：调用失败并像任何其他错误一样被报告，`pcall` 可以捕获它，hook 保持启用。宿主端为区块和透镜捕获保留的 Lua 状态会计入其 VM 的限制，这也是 worker 只为最近 256 次透镜捕获保留状态的原因之一。

## 预算

进入 Lua 的每次调用都在一个取决于其运行位置的时间预算下运行：

| 调用 | 预算 | 原因 |
| --- | --- | --- |
| 宿主：每次调用，包括运行 `host.luau` | 2 秒 | 缓慢的 worker 只会拖住它自己的插件 |
| 窗口：chrome 格式化器（`tab_title`、`window_title`、`status`）和 `available` | 4 ms | 它们在窗口构建一帧时运行 |
| 窗口：其他每次调用，包括运行 `window.luau` | 50 ms | 它运行在 UI 线程上；期间窗口不做其他事 |
| 守护进程等待 `spawn` 过滤器 | 每个插件 50 ms | shell 正在等待启动 |

`spawn` 等待不是 VM 预算：过滤器本身在 2 秒宿主预算下于 worker 上运行，但守护进程在 50 ms 后停止等待该插件的答复，并以该插件之前原样的 spec 启动 shell（记录为 `plugin spawn filter took over 50 ms; skipped`）。参见 [宿主 Hook 与 Spawn 过滤器](../guides/hooks.md)。

当一次调用是从同一 VM 内的另一次调用中发起时，内层调用保留外层调用的截止时间，如果它更早的话。

预算只计算 Lua 运行的时间。原生代码中花费的时间不计入：Tern 的 API（`cx.board:open`、`cx.agents:list`、`tern.fs.read`、`tern.process.run`）、为 `require` 编译模块、耗时的内置函数（巨大的 `string.rep`），或线程等待 CPU 的时间。迟到的定时器在其运行时开始计时，而不是在其到期时。为了让一串缓慢原生调用的循环仍能结束，一次调用也最多可占用十个预算的实际时间，包括原生调用在内（窗口中为 500 ms，chrome 格式化器中为 40 ms，宿主端中为 20 s）；超过这个界限则引发 `tern: <hook> exceeded <n> ms, native calls included`。

预算通过 Luau 的中断机制执行，该机制在函数调用、返回和循环迭代时运行。原生调用绝不会在中途被停止：Tern 在其返回时再次检查，而永不返回的调用会挂起其线程。对 FIFO 或者对停止响应的网络挂载文件的无限 `tern.fs.read` 会阻塞窗口，持续其整个等待时间，可能直到 Tern 被杀掉；请传入 `max_bytes`，它会拒绝除常规文件之外的任何东西。`tern.process.run` 在返回之前就在调用线程上启动其进程，因此启动缓慢的程序（带有繁重配置文件的 shell、Windows 上的 PowerShell）也会占用 UI 线程的时间。

预算捕获的是意外：无限循环、随输入增长的解析。长时间的工作应放在 `tern.process.run` 中，或分散到 `tern.timer` 回调中，绝不要在 UI 线程的循环里进行。

## 预算被触发

超出其截止时间的调用会引发 `tern: <hook> exceeded <n> ms`。从那一刻起，该调用中的每次中断检查都会再次引发，直到调用返回，因此处理程序内的 `pcall` 无法捕获该错误并继续。调用返回时，其 hook 在该 VM 中暂停：

- 第一次触发会将 hook 暂停 5 秒。在上次暂停结束后的 10 分钟内再次触发会使暂停时间翻倍，最多 5 分钟；超过 10 分钟没有触发，则下一次触发重新从 5 秒开始。持续触发的 hook 在每次暂停期间运行一次，并且永远不会被永久关闭。
- hook 暂停期间，其调用会被跳过，既不运行也不弹出 toast（`tern: <hook> is paused for <n> s after exceeding its budget`，在 debug 级别记录为 `paused plugin hook skipped`）。期间到期的定时器、进程、fetch 和 await 回调不会丢失：它们在暂停结束时运行，而多次到期的定时器只运行一次。
- 暂停及其结束都会被记录（`plugin hook exceeded its budget; paused`，带 `paused_ms`，以及 `plugin hook resumed after its pause`）。窗口端还会将两者作为 `budget` 事件接收（参见 [窗口 API](../reference/api-window.md#ternon)）：`{hook, state = "paused", ms, paused_ms}`，然后是 `{hook, state = "resumed"}`。
- 暂停的 hook 显示在 偏好设置 › 插件（两端）中，宿主端还显示在 `tern plugin list` 中（`paused over budget: <hooks>`）。

被暂停的单位是 hook：

| 上下文 | Hook 名称 |
| --- | --- |
| 宿主 | `load`（入口）；`<block>.init`、`<block>.view`、`<block>.title`、`<block>.key`、`<block>.event`、`<block>.resize`、`<block>.save`；`<lens>.open`、`<lens>.line`、`<lens>.finish`、`<lens>.view`、`<lens>.event`；每个 `tern.on` 事件名（`command_started`、`cwd` 等）和 `spawn`；`timer`；`process`；`fetch` |
| 窗口 | `load`；`command <id>`；`bind <n>`；`override <command>`；`available plugin.<plugin>.<id>`；`route.open`；`route.link`；`tab_title`；`window_title`；`status`；每个 `tern.on` 事件名（`window_start`、`focus` 等）；`timer`；`process`；`fetch` |

因此，一个触发的 `view` 会在暂停期间停止渲染该类型的所有区块，而一个缓慢的定时器回调会在暂停结束前扣住该 VM 中该插件的所有定时器回调。Hook 是按 VM 划分的：一个窗口中的触发不会暂停另一个窗口中的该 hook。重新加载会创建全新的 VM 并结束所有暂停；`tern plugin reload <id>` 对单个插件执行此操作。

## 失败与 toast

引发错误的处理程序只损失那一次调用：插件继续运行，其状态是处理程序引发之前留下的任何状态，失败会被记录并显示：

| 失败 | Toast（第一行／第二行） | 显示于 |
| --- | --- | --- |
| 处理程序引发错误、返回了形状不正确的值，或触发了其预算 | "插件 *name*：*hook* 失败"／错误的第一行 | 宿主：显示相关窗格的窗口，或对于定时器、进程和 fetch 回调以及 `spawn` 过滤器，为宿主的所有窗口。窗口：该窗口。 |
| 窗口入口加载失败 | "插件 *name* 加载失败"／错误的第一行 | 该窗口，除非相同的失败已在上一次加载时报告过 |
| 宿主目录存在问题或「失败的插件」 | "1 个插件存在问题"或"*N* 个插件存在问题"／第一个错误 | 当该宿主的目录变化时，附加到该宿主的所有窗口 |
| 区块的 `init` 引发错误 | 处理程序 toast，并且区块以退出状态 1 结束，错误打印在窗格中 | 显示该区块的窗口 |

被触发的预算在触发时只弹一次 toast；暂停 hook 的跳过调用不会再次弹出 toast。错误消息本身参见 [错误](../reference/errors.md)。

## 日志

`tern.log.debug`、`info`、`warn` 和 `error` 用制表符（通过 `tostring`）连接其参数，并在该级别通过 Tern 的 tracing 记录一行，target 为 `tern::plugin`，字段 `plugin=<id>`。`print` 就是 `tern.log.info`。

这些行写入该端所运行进程的日志文件：

| 平台 | 日志文件夹 |
| --- | --- |
| macOS、iOS | `~/Library/Logs/Tern`（在 iOS 上，位于应用的容器内） |
| Linux | `$XDG_STATE_HOME/tern/logs`（`~/.local/state/tern/logs`） |
| Windows | `%LOCALAPPDATA%\Tern\Logs` |
| 任意 | `$STENCIL_LOG_DIR`（若设置） |

宿主端的日志写入 `tern-daemon.log`（当窗口在没有守护进程的情况下运行其窗格时，写入窗口的日志）；窗口端的日志写入窗口的 `tern.log`。文件在 16 MiB 时移动到 `<name>.1.log`，`<name>.2.log` 是保留的最旧文件。警告和错误也会写入标准错误。

默认过滤器是 `warn,stencil=info`：Tern 自己的模块（`stencil_*`）从 info 级起，其他一切从 warn 级起。`tern::plugin` 不是 `stencil` target，因此默认情况下只有 `tern.log.warn` 和 `tern.log.error` 会到达文件；`print`、`tern.log.info` 和 `tern.log.debug` 会被丢弃。要保留它们，请在启动进程时设置 `STENCIL_LOG`；它会同时替换文件和标准错误的过滤器：

```sh
STENCIL_LOG=warn,stencil=info,tern::plugin=debug
```

运行时的自身报告位于 Tern 的 target 下，默认以 warn 级别到达文件：`plugin handler failed`（带 `plugin`、`hook` 以及带 traceback 的错误）、`plugin hook exceeded its budget; paused`、`plugin failed to load`、`plugin window entry failed to load`、`not a usable plugin`、`plugin spawn filter took over 50 ms; skipped`、`plugin keeps re-rendering; requests dropped`、`plugin bind left out` 和 `plugin style sheet has errors`。参见 [调试](../guides/debugging.md)。

## 定时器、进程与 fetch 回调

`tern.timer`、`tern.process.run` 和 `tern.fetch` 的回调绝不会在另一个线程上运行。当定时器到期、进程结束或请求完成时，VM 的所有者被唤醒，并在与该 VM 的所有其他处理程序相同的线程上亲自运行回调：

| 上下文 | 运行于 | 回调参数 | 预算 |
| --- | --- | --- | --- |
| 宿主 | 插件的 worker，在请求之间 | `fn()`、`cb(result)` | 2 秒 |
| 窗口 | 窗口的 UI 线程，在其渲染之后 | `fn(cx)`、`cb(result, cx)`，各自带一个新的 `cx` | 50 ms |

进程或请求运行在 VM 线程之外；只有其回调返回。由于回调与所有其他处理程序串行化，Lua 状态无需加锁，回调也绝不会在处理程序中途打断它。到期的定时器、已完成的进程和已完成的请求按最旧优先运行。待处理的定时器、进程和 fetch 回调随其 VM 在下一次重新加载时结束；进程或请求本身会运行到结束。参见 [文件、进程与存储](../guides/io.md)。

## JIT

在 macOS、Linux 和 Windows 上，Tern 的发布构建包含 Luau 的原生代码生成器，当 CPU 是 Luau 代码生成器所支持的类型时，会将它们加载的每个块（入口和模块）编译为原生代码；否则由解释器运行。从源码进行的开发构建除非以 `luau-jit` 特性构建，否则不包含代码生成器，并使用解释执行。macOS 应用使用 `com.apple.security.cs.allow-jit` 权限签名，硬化运行时要求进程在创建可执行内存之前拥有该权限。iOS 禁止应用使用可执行内存，因此 iOS 上的 Tern 构建时不带代码生成器，始终解释执行。插件代码在两种模式下相同；只有速度不同。

当为 VM 启用原生代码生成时，`tern.runtime.jit` 为 `true`。宿主的目录也带有 `jit`（当任一宿主端带着它加载时为 true），`tern plugin list --json` 会打印它。

`jit` 能告诉你什么、不能告诉你什么：

| `jit` 报告 | `jit` 不报告 |
| --- | --- |
| 构建包含 Luau 的代码生成器（在 iOS 和开发构建中为 false） | 某个特定函数是否被编译为原生代码 |
| CPU 受代码生成器支持，在 VM 创建时检查 | 操作系统是否实际授予了可执行内存 |
| | 关于另一端或另一台宿主的任何信息；每个 VM 报告自己的情况 |

用它做诊断，而不是用来在代码路径之间做选择。

## 数字与 id

Luau 的 `number` 是 64 位浮点数：整数在 2<sup>53</sup> 以内是精确的。`tern` API 接受或返回的每个数字都是 `number`。`tern.json.encode` 将整数值写为 JSON 整数，将其他数字写为浮点数；`tern.json.decode` 将 JSON 数字读取为 Luau 数字。Luau 的 `integer` 库（64 位整数作为单独的值类型）也已加载，但 `tern` 中没有任何东西产生这些值。

窗格和标签页 id 是数字。在宿主端它们就是守护进程自己的 id。在窗口端，本机的 id 就是 `tern ls` 显示的 id。远程宿主的窗格在高位携带一个无法在 double 中幸存的宿主标记，因此 Tern 在将它们交给 Lua 之前将它们打包到 2<sup>53</sup> 以下，并在 Lua 传入它们时解包。把 id 视为不透明的：原样传回，不要对它们做算术，也不要将一个窗口的 id 与另一个窗口的 id 比较。

## 相关页面

- [限制](../reference/limits.md)：所有预算和大小都在一张表中。
- [生命周期与重新加载](lifecycle.md)：重新加载会重置什么。
- [调试](../guides/debugging.md)：查找失败的处理程序。
