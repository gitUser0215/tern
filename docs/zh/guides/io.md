# 文件、进程与存储

两端共享同一套 I/O API：同步文件访问、一个小型键值存储、带回调的子进程与 HTTP 请求、定时器、JSON、环境变量和日志。每次调用都作用于其上下文所在的机器：宿主端的调用作用于它服务的窗格所在的机器，窗口端的调用作用于显示该窗口的机器。

```lua
tern.process.run({ "git", "rev-parse", "--abbrev-ref", "HEAD" }, { cwd = "/srv/api" }, function(result, cx)
	if result.status == 0 and cx then
		cx:toast("info", "Branch", (string.gsub(result.stdout, "%s+$", "")))
	end
end)
```

## 哪台机器，哪个线程

| | 宿主端 | 窗口端 |
| --- | --- | --- |
| 机器 | 窗格运行的地方（会话守护进程所在的机器，对其窗格而言是远程主机）。 | 显示窗口的机器，远程宿主的窗格也是如此。 |
| 线程 | 插件的工作线程。 | 窗口的 UI 线程。 |
| 每次调用的预算 | 2 秒 Lua 时间。 | 50 毫秒 Lua 时间（在 chrome 格式化器和 `available` 中为 4 毫秒）。 |
| 回调 `cx` | 无。 | 一个新的窗口 `cx`。 |

`tern.fs` 与 `tern.kv` 是同步的：磁盘完成时调用才返回。那段时间是原生时间，所以不计入调用处理函数的 Lua 预算，只计入其十份预算的墙钟上限；在窗口端，它仍然是 UI 线程的时间，期间窗口什么都不绘制。读取一个小配置文件没问题；遍历目录树、读取大文件或访问网络文件系统应当放到进程里，或放到宿主端。绝不要阻塞 UI 线程：在 FIFO 上不带 `max_bytes` 的 `tern.fs.read`，或在挂载停止响应的文件上，会一直等到有数据到来，而没有任何预算能中断它，窗口就会卡死；对任何可能不是普通文件的东西，请传入 `max_bytes`。

## 文件：`tern.fs`

| 函数 | 作用 |
| --- | --- |
| `tern.fs.read(path) -> string` | 文件的字节，作为 Lua 字符串。 |
| `tern.fs.write(path, text)` | 写入 `text`，替换文件（非原子操作）。 |
| `tern.fs.list(path) -> {string}` | 目录的条目名，已排序。 |
| `tern.fs.exists(path) -> boolean` | 路径是否存在。从不抛出异常。 |
| `tern.fs.mkdir(path)` | 创建目录及其父目录。 |
| `tern.fs.remove(path)` | 删除文件、符号链接本身，或连同其中所有内容的目录。 |

相对路径相对于插件目录（`tern.plugin.dir`）解析，所以 `tern.fs.read("templates/row.txt")` 读取插件随附的文件。绝对路径可去用户能去的任何地方。失败时抛出异常，带有动词和路径：`tern.fs.read /etc/nope: No such file or directory (os error 2)`。把可能失败的调用包裹在 `pcall` 中。

不要写入插件目录。Tern 会监视它，并在其中每次变化时重载插件，而 `tern plugin install --force` 会替换它。请把状态写入 `tern.plugin.data`。

## 存储：`tern.kv`

`tern.kv.get(key)` 与 `tern.kv.set(key, value)` 把 JSON 值按字符串键保存在 `<data>/kv.json` 中，其中 `<data>` 是 `tern.plugin.data`（`<state>/plugin-data/<id>/`，在加载时创建）。用 `nil`（或 `tern.json.null`）调用 `set` 会删除该键。

```lua
local runs = (tern.kv.get("runs") or 0) + 1
tern.kv.set("runs", runs)
tern.kv.set("last", { line = "cargo test", status = 0 })
```

每次 `set` 都通过临时文件和重命名重写整个文件，因此读取者永远不会看到半个文件。值遵循 [JSON 规则](#json-ternjson)：没有函数，没有循环，且存为空表的空表会以空对象返回，除非它被标记为数组。

该文件在其机器上属于该插件，而一个插件的两端以及每个窗口的窗口端都使用同一个文件。每个 VM 在内存中保存该映射，并在文件于磁盘上变化时（修改时间或长度不同）重新读取它，因此 `get` 能看到任一端最后设置的内容，而 `set` 更新当前文件而不是写回一份过期的副本。两个 VM 同时设置仍然会竞争：后发生的重命名胜出。该存储用于小型状态：每次 `set` 都会序列化其全部内容。

不存在的文件是空存储。读取失败和无效 JSON 会抛出错误，而不是返回缺失的键或覆盖文件。失败的重载保留最后一次成功的缓存，并在下次调用时重试。失败的写入会移除其临时文件。

## 机密：`tern.secrets`

`kv.json` 是一个普通文件，任何以你的身份运行的程序都能读取。窗口端改为把凭据（API 密钥、OAuth 令牌）保存在系统钥匙串中，使用 `tern.secrets.get(name)` 和 `tern.secrets.set(name, value)`；值为 `nil` 即删除。每个插件只能看到自己的机密。钥匙串可能因解锁提示而阻塞，所以两个调用都在 UI 线程之外运行，并返回可等待对象：

```lua
tern.secrets.set("api.token", token):next(function(_, err, cx)
	if err then cx:toast("error", "Keychain", err) end
end)
```

宿主端没有它。见 [`tern.secrets`](../reference/api-window.md#ternsecrets)。

## 进程：`tern.process.run`

```text
tern.process.run(argv, opts?, callback)
tern.process.run(argv, opts?) -> Awaitable<ProcessResult>
```

在调用线程之外运行一个程序，并在它退出时于所属线程调用 `callback(result, cx?)`。没有回调时，它改为返回一个[可等待对象](../reference/api-shared.md#awaitables-and-ternsleep)：`:next(function(result, err, cx) … end)` 在它退出时运行。

| 参数 | 含义 |
| --- | --- |
| `argv` | 程序及其参数，`{program, arg, …}`。没有 shell：管道和 glob 请写 `{"sh", "-c", line}`。程序在上下文进程的 `PATH` 中查找。 |
| `opts.cwd` | 工作目录。相对路径相对于插件目录解析，插件目录也是默认值。 |
| `opts.env` | 添加到继承环境中的变量。 |
| `opts.stdin` | 写入进程标准输入的文本，随后关闭。没有它时，标准输入立即关闭。 |
| `opts.timeout_ms` | 在此毫秒数后杀死进程。 |
| `callback` | 可选。`fn(result, cx?)`；没有它时调用返回可等待对象。 |

每个进程还会获得 `TERN_PLUGIN_DATA`，即插件的数据目录。窗口端的进程还会获得 `TERN_WINDOW_KEY`，即插件窗口的键（`cx:window_key()`），因此它们运行的 `tern ls`、`tern split` 及其他 `tern …` 命令作用于该窗口而不是第一个窗口。它们的 `TERN_PANE` 和 `TERN_PANE_SOCKET` 为空：Tern 自身从其启动的窗格不会把这些命令带到该窗格所属的窗口。

结果：

| 字段 | 含义 |
| --- | --- |
| `status` | 退出码；当进程被杀死（超时）或由信号结束时为 `-1`。 |
| `stdout` | 捕获的标准输出，最多 16 MiB（其余被读取并丢弃）。 |
| `stderr` | 捕获的标准错误，最多 16 MiB。 |
| `timed_out` | 当 `timeout_ms` 已过且进程被杀死时为 `true`。 |

无法启动的程序会在调用处抛出异常：`tern.process.run nope: No such file or directory (os error 2)`。空的 `argv` 也会抛出异常。错误的参数形状会抛出 `tern.process.run(argv, opts?, cb): bad arguments`。

进程在 `tern.process.run` 返回之前就在调用线程上启动；只有等待和读取发生在别处。启动通常很快，但在窗口端，缓慢的启动（庞大的环境变量、Windows 上的杀毒扫描）会在这段时间内占住 UI 线程。它计入调用的墙钟上限，而不是其 Lua 预算。

回调像任何处理函数一样在上下文自己的线程上运行，使用该上下文的预算，钩子名为 `process`（可等待对象的 `:next` 回调钩子名为 `await`）：窗口回调获得新的 `cx` 和 50 毫秒；宿主回调没有 `cx`，有 2 秒。被重载丢弃的 VM 的回调永不运行。

在 iOS 上没有进程：`tern.process.run` 抛出 `tern.process is not available on iOS`。当窗口端也应在 iPad 上工作时，请检查 `tern.runtime.os`。

## 网络：`tern.fetch`

```text
tern.fetch(url, opts?, callback)
tern.fetch(url, opts?) -> Awaitable<FetchResult>
```

在调用线程之外发送一个 HTTP 请求，并在整个响应到达或请求失败时于所属线程调用 `callback(result, cx?)`；没有回调时返回可等待对象。用它来与 Web API、webhook 和本地服务器通信，无需启动 `curl`。与进程不同，它在 iOS 上可用，所以 iPad 上的窗口端通过这种方式访问网络。

请求从上下文所在的机器发出：宿主端从会话守护进程所在的机器获取（远程宿主的插件从该宿主获取），窗口端从显示窗口的机器获取。

```lua
tern.fetch("https://api.github.com/repos/neovim/neovim/releases/latest", {
	headers = { Accept = "application/vnd.github+json" },
	timeout_ms = 10000,
}, function(r, cx)
	if r.error then
		tern.log.warn("release check failed", r.error)
	elseif r.status == 200 then
		cx:toast("info", "Neovim " .. tern.json.decode(r.body).tag_name)
	end
end)
```

（一个窗口入口；在宿主入口中 `cx` 为 `nil`。）`opts` 接受 `method`（默认 `"GET"`）、`headers`、`body` 和 `timeout_ms`（默认 30 秒，针对整个交换过程）：

```lua
tern.fetch("https://hooks.example.com/build", {
	method = "POST",
	headers = { ["Content-Type"] = "application/json" },
	body = tern.json.encode({ status = "done" }),
}, function(r)
	if r.error or r.status >= 300 then
		tern.log.warn("webhook failed", r.error or r.status)
	end
end)
```

按以下顺序检查结果：

- 当没有完整响应到达时设置 `error`：无此主机、连接被拒绝、TLS 失败、超时、重定向过多、正文超过 16 MiB。此时 `status` 为 `0`，`headers` 为空，`body` 为 `""`。显示该文本；不要解析它。
- 当超时结束了请求时，`timed_out` 为 `true`（`error` 也会被设置）。
- 否则 `status` 是服务器应答的任何值。404 或 500 是响应，不是错误：请检查它。

网络故障从不抛出异常。只有格式错误的调用会：错误的参数形状、不是绝对 `http://` 或 `https://` 的 URL，或格式错误的 URL、方法或头部。URL 必须已经过百分号编码。重定向会被跟随（最多 10 次），HTTPS 证书针对系统信任库检查，上下文进程的代理变量会被尊重。所有细节见[共享 API](../reference/api-shared.md#network)。

回调像进程回调一样运行，钩子名为 `fetch`：窗口回调获得新的 `cx` 和 50 毫秒；宿主回调没有 `cx`，有 2 秒。被重载丢弃的 VM 的回调永不运行；请求本身仍会运行到结束。

## 定时器与时间

`tern.timer(ms, fn)` 调用 `fn` 一次，从现在起 `ms` 毫秒（负数视为 0），并返回一个句柄，其 `cancel()` 丢弃该定时器；一旦触发过，取消就不起作用。在窗口端，`fn` 收到一个新的 `cx`。对于重复定时器，从回调中重新设定：

```lua
local function tick(cx: WindowCx?)
	if cx then
		cx:toast("info", "Still here")
	end
	tern.timer(60000, tick)
end
tern.timer(60000, tick)
```

一个插件的所有定时器回调都以钩子 `timer` 运行，所有进程回调以钩子 `process` 运行，所有 fetch 回调以钩子 `fetch` 运行。超出预算运行的钩子会暂停（5 秒，反复触发则更久），所以一个缓慢的定时器回调会占住该插件的每个定时器回调，直到暂停结束；期间到期的定时器随后会运行，各运行一次。定时器随其 VM 在重载时消亡。

`tern.now()` 返回单调毫秒数，带小数，从进程中第一次调用起计数。用它来计算时长；它不是墙钟，宿主端和窗口端（通常是不同的进程）也不共享起点。

## JSON：`tern.json`

| 函数 | 作用 |
| --- | --- |
| `tern.json.encode(value, pretty?) -> string` | 编码一个 Lua 值；`pretty` 会缩进。 |
| `tern.json.decode(text) -> any` | 解码 JSON 文本；输入错误时抛出 `tern.json.decode: …`。 |
| `tern.json.array(t?) -> t` | 把 `t`（或一个新表）标记为数组。 |
| `tern.json.null` | 代表 JSON `null` 的值。 |

编码规则：

- 键恰好为 `1..n`（n > 0）的表是数组；任何其他非空表是对象。对象的整数和数字键会变成字符串。
- 空表编码为 `{}`，除非被标记为数组；那时为 `[]`。用 `tern.json.array` 标记可能为空的列表。
- 对象键会排序输出，所以同一个表总是编码成相同的文本。
- ±2^53 内的整数编码为整数。NaN 和无穷大、函数、userdata、字符串和数字以外的键，以及深于 128 层的嵌套（循环）都会抛出异常。
- `nil` 不能出现在表中；`null` 数组项或成员请使用 `tern.json.null`。

解码规则：数组以数组标记返回（重新编码保持 `[]`），`null` 数组项是 `tern.json.null`，`null` 对象成员会从表中省略。

```lua
local doc = tern.json.decode('{"tags": [], "owner": null}')
-- doc.tags is an empty, array-tagged table; doc.owner is nil
tern.json.encode(doc) --> {"tags":[]}
```

## 环境与日志

`tern.getenv(name)` 读取上下文进程的环境：宿主端读取会话守护进程（或没有守护进程时运行窗格的窗口）的环境，窗口端读取 Tern 应用的环境。从 Dock 或桌面启动器启动的应用，其环境可能比你的 shell 更小；不要指望 shell 配置文件中添加的 `PATH`。

`tern.log.debug|info|warn|error(...)` 写入 Tern 的日志，目标为 `tern::plugin`，字段 `plugin = <id>`；参数经过 `tostring` 并用制表符连接。全局 `print` 即 `tern.log.info`。除非 `STENCIL_LOG` 要求更多，日志只记录此目标的警告和错误；见[调试](debugging.md#logs)。

## 绝不要阻塞 UI 线程

窗口处理函数在 UI 线程上运行，窗口在它返回之前不会绘制。50 毫秒的预算能阻止失控的处理函数，但一个在每次接近按键的事件中耗时 30 毫秒的处理函数就已经是可见的卡顿。

- 用 `tern.process.run` 运行程序；绝不要空转等待文件出现。
- 窗口处理函数中的 `tern.fs` 调用只限于小型本地文件；网络挂载上的路径可能停顿数秒。
- 用 `tern.timer` 回调分散工作，或把它移到宿主端，其工作线程只会拖慢自己。
- 缓存格式化器所需的东西：它们在窗口绘制时运行，预算低于 4 毫秒。

## 另见

- [运行时、预算与 JIT](../concepts/runtime.md)：预算以及一次超限暂停什么。
- [共享 API](../reference/api-shared.md)：精确签名。
- [信任与安全](../concepts/security.md)：文件与进程访问对用户意味着什么。
- [长时间运行的命令](../examples/longrun.md)：完整插件中的进程与定时器。