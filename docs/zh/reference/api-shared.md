# 共享 API

这些成员在宿主上下文和窗口上下文中都存在。它们在两处的行为相同，除非某条说明指明
涉及的是哪个上下文的机器、线程或 `cx`。视图构建器（`tern.ui`）和解析器
（`tern.parse`）也是共享的，并且有自己的页面[UI 构建器](ui.md)。

## 身份

### `tern.context`

```lua
tern.context: "host" | "window"
```

这个 VM 运行的是哪一半：`host` 入口为 `"host"`，`window` 入口为 `"window"`。
在两者都 `require` 的模块中使用它。

### `tern.plugin`

```lua
tern.plugin: PluginInfo

type PluginInfo = {
	id: string,
	name: string,
	dir: string,
	data: string,
}
```

| 字段 | 值 |
| --- | --- |
| `id` | 清单 `id` |
| `name` | 清单 `name` |
| `dir` | 包目录的绝对路径（链接包则为链接目标） |
| `data` | 插件数据目录的绝对路径 `<state>/plugin-data/<id>`，在入口运行之前创建 |

数据目录属于插件；`tern.kv` 在其中保存 `kv.json`，用 `tern.process.run` 启动的进程
会将它视为 `TERN_PLUGIN_DATA`。

### `tern.runtime`

```lua
tern.runtime: RuntimeInfo

type RuntimeInfo = {
	os: string,
	jit: boolean,
}
```

| 字段 | 值 |
| --- | --- |
| `os` | `"macos"`、`"linux"`、`"windows"` 或 `"ios"` |
| `jit` | 当此 VM 启用了 Luau 原生代码生成时为 `true`；在 iOS 和开发构建中始终为 `false` |

参见[运行时、预算与 JIT](../concepts/runtime.md#jit)。

## 日志

### `tern.log`

```lua
tern.log.debug: (...any) -> ()
tern.log.info: (...any) -> ()
tern.log.warn: (...any) -> ()
tern.log.error: (...any) -> ()
```

在该级别向 Tern 的日志写入一条记录，target 为 `tern::plugin`，字段 `plugin` 设为插件
id。参数用 `tostring` 转换并用制表符连接，与 `print` 相同。全局 `print` 就是
`tern.log.info`。

```lua
tern.log.warn("cache miss", key, #entries)
```

不返回任何值，也不抛出任何异常。Tern 的默认日志过滤器是 `warn,stencil=info`，因此只
保留 `tern::plugin` 的 `warn` 和 `error` 记录；设置
`STENCIL_LOG=warn,stencil=info,tern::plugin=debug` 可保留 `info`（以及 `print`）和
`debug`。日志文件的位置见[调试](../guides/debugging.md)。

## JSON

同一套转换承载视图树、区块状态、`kv` 值和事件，因此只要 Lua 值变成 JSON，其规则就
适用。

| Lua | JSON |
| --- | --- |
| `nil`、`tern.json.null` | `null` |
| boolean | boolean |
| 整数，或在 ±2^53 内没有小数部分的浮点数 | 整数 |
| 其他有限浮点数 | 数字 |
| string | 字符串（无效 UTF-8 会被替换） |
| 键恰好为 `1..n` 且 `n > 0` 的表 | 数组 |
| 由 `tern.json.array` 标记或从 `[]` 解码得到的空表 | `[]` |
| 未标记的空表 | `{}` |
| 任何其他表 | 对象，键已排序；数字键变成其文本 |

函数、除 `tern.json.null` 之外的 userdata、线程、NaN 和无穷大无法编码；嵌套超过 128
个表（循环引用会达到该深度）会被拒绝。

### `tern.json.encode`

```lua
tern.json.encode: (value: any, pretty: boolean?) -> string
```

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `value` | `any` | 要编码的值 |
| `pretty` | `boolean?` | 缩进输出（默认 `false`） |

返回 JSON 文本。

抛出 `cannot encode a <type> as JSON`、`cannot encode a <type> key as JSON`、
`cannot encode <n> as JSON`（非有限数字）或
`cannot encode tables nested this deep (or cyclic) as JSON`。

### `tern.json.decode`

```lua
tern.json.decode: (text: string) -> any
```

解码 `text`。数组以标记为数组的表返回（因此即使为空也会重新编码为数组）；数组内的
`null` 变成 `tern.json.null`；值为 `null` 的对象成员被丢弃。整数以整数返回。

对无效 JSON 抛出 `tern.json.decode: <parser message>`。

```lua
local cfg = tern.json.decode(tern.fs.read("config.json"))
local port = cfg.port or 8080
```

### `tern.json.array`

```lua
tern.json.array: (<T>(t: T) -> T) & (() -> { any })
```

将 `t`（或一个新的空表）标记为 JSON 数组并返回它，这样空表会编码为 `[]` 而不是 `{}`。
键为 `1..n` 的非空表无论是否带标记都会编码为数组。

```lua
tern.json.encode({ items = tern.json.array() })  --> {"items":[]}
```

### `tern.json.null`

```lua
tern.json.null: JsonNull
```

一个代表 JSON `null` 的值，用于 Lua `nil` 无法胜任之处（数组项、对象中显式的 null）。

## Base64

### `tern.base64`

```lua
tern.base64.encode: (bytes: string, opts: { url: boolean? }?) -> string
tern.base64.decode: (text: string) -> string
```

在二进制字符串与 base64 文本之间转换，用于 HTTP API、令牌和文件。两半以及 Carly 的
VM 都有它。

| 函数 | 行为 |
| --- | --- |
| `encode(bytes)` | 标准字母表（`+`、`/`），带 `=` 填充 |
| `encode(bytes, { url = true })` | URL 安全字母表（`-`、`_`），无填充，正如 JWT 和 Gmail 的 `raw` 所用 |
| `decode(text)` | `text` 在任一字母表（不是同一段文本中混用两种）中编码的字节，填充可选；ASCII 空白（MIME 正文的换行）被忽略 |

对其他任何情况，`decode` 抛出 `tern.base64.decode: <reason>`：
``invalid character `<c>` ``, `invalid byte 0x<hh>`, `misplaced padding`,
`truncated input` 或 `nonzero trailing bits`。

```lua
local auth = "Basic " .. tern.base64.encode(user .. ":" .. password)
local body = tern.base64.decode(part.body.data) -- URL-safe, unpadded
```

## 时间与环境

### `tern.now`

```lua
tern.now: () -> number
```

单调时钟上的毫秒数，带小数部分。起点是进程中第一次调用的时刻，所以只有差值有意义。

### `tern.getenv`

```lua
tern.getenv: (name: string) -> string?
```

此上下文进程中的环境变量 `name` 的值，当它未设置或不是有效 Unicode 时为 `nil`。宿主
上下文读取会话守护进程的环境（没有守护进程运行时读取窗口的）；窗口上下文读取 Tern
应用的。

### `tern.timer`

```lua
tern.timer: (ms: number, fn: (cx: WindowCx?) -> ()) -> TimerHandle

declare extern type TimerHandle with
	function cancel(self): ()
end
```

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `ms` | `number` | 延迟毫秒数；负数按 0 计 |
| `fn` | function | 延迟过后调用一次 |

返回一个句柄；`handle:cancel()` 移除定时器，若它已触发或 VM 已消失则什么也不做。

回调在拥有该 VM 的线程上运行，从不同时与该插件同一上下文的另一个处理函数并发，在
该上下文的常规预算下运行，钩子名为 `timer`。在窗口上下文中它收到一个新的窗口 `cx`；
在宿主上下文中它什么也收不到。失败的宿主定时器会向每个窗口弹出 toast。

在 VM 被丢弃后调用（从一个比重载存活的回调中）会抛出 `the plugin is gone`。

```lua
local function tick(cx)
	cx:toast("info", "Still here")
	tern.timer(60000, tick)
end
tern.timer(60000, tick)
```

定时器不会重复；请从回调中重新调度。重载会随其 VM 丢弃所有待定的定时器。

### 可等待对象与 `tern.sleep`

```lua
type Awaitable<T> = {
	kind: string,
	id: number,
	next: (self: Awaitable<T>, fn: (result: T?, err: string?, cx: WindowCx?) -> ()) -> (),
}
tern.sleep: (ms: number) -> Awaitable<nil>
```

可等待对象持有某个异步操作的 VM 本地身份和结果。`a:next(fn)` 在 VM 所属线程上以钩子
`await` 排队调用 `fn(result, err, cx?)`，处于常规回调预算之内。成功时 `err` 为 nil；
失败时 `result` 为 nil，`err` 为字符串。窗口回调会收到一个新的 `cx`。在完成之后注册的
回调仍会被排队，绝不在调用处内联执行。多个回调可以观察同一个结果。

`tern.sleep(ms)` 在有限、非负的毫秒数之后以 nil 兑现。所有者将它和普通定时器一起调度；
它不会阻塞 VM。

```lua
tern.sleep(100):next(function(_, err, cx)
	if err then error(err) end
	cx:toast("info", "Finished waiting")
end)
```

Carly 的 `lua` 调用使用 `await(a)` 而不是回调。她的 VM 捕获 `print`，有 64 MiB 内存
上限，并暴露 `loadstring`。`require("name")` 加载已保存的片段；要从任意路径取源文件，
请使用 `tern.fs.read` 和 `loadstring`。她的环境、文件系统、进程和网络 API 具有普通
窗口插件的能力，包括在异步回调中。相对文件系统路径基于她 VM 的工作目录解析；插件注册
API 仍然不可用。常规参数校验、操作失败、截止时间和资源预算仍然适用。普通插件全局变量
和预算不变。

## 存储

### `tern.kv`

```lua
tern.kv.get: (key: string) -> any
tern.kv.set: (key: string, value: any) -> ()
```

`<data>/kv.json` 中一个持久的 JSON 值映射。它是纯文件：窗口端把凭据保存在
[`tern.secrets`](api-window.md#ternsecrets) 中。

| 函数 | 行为 |
| --- | --- |
| `get(key)` | 存储在 `key` 下的值，从 JSON 转换而来，或 `nil` |
| `set(key, value)` | 存储 `value`；`nil`（或 `tern.json.null`）删除该键。整个文件被原子重写（临时文件加重命名），并美化打印 |

缺失的存储是一个空映射。当存储无法读取或包含无效 JSON 时，`get` 和 `set` 都会抛出；
这些失败不会悄悄返回 `nil` 或覆盖它。最后一次成功加载的缓存会被保留，但不作为成功的
回退来提供：下一次调用会重试加载。`set` 还会抛出 [JSON](#json) 下列出的转换错误，以及
文件无法写入时的 `tern.kv.set: <io error>`。

两半和每个窗口的窗口端共享这一个文件。每个 VM 在内存中保存该映射，并在其修改时间或
长度变化时重新读取 `kv.json`，因此 `get` 能看到其他 VM 的写入，`set` 改变当前映射而
不是回写一份过时的副本。两个 VM 同时 `set` 会产生竞争；最后一次重命名胜出。

```lua
local runs = (tern.kv.get("runs") or 0) + 1
tern.kv.set("runs", runs)
```

### `tern.fs`

```lua
tern.fs.read: (path: string, max_bytes: number?) -> string
tern.fs.write: (path: string, text: string) -> ()
tern.fs.list: (path: string) -> { string }
tern.fs.exists: (path: string) -> boolean
tern.fs.mkdir: (path: string) -> ()
tern.fs.remove: (path: string) -> ()
```

在此上下文所运行的机器上的同步文件访问。相对路径基于插件目录
（`tern.plugin.dir`）解析，而不是窗格的工作目录；`~` 不会被展开。

| 函数 | 行为 | 抛出 |
| --- | --- | --- |
| `read(path, max_bytes?)` | 原始字节（不检查 UTF-8）；可选的非负整数字节上限要求是常规、非符号链接文件 | `tern.fs.read <path>: <error>` |
| `write(path, text)` | 创建或截断文件并写入 `text`；父目录必须存在 | `tern.fs.write <path>: <error>` |
| `list(path)` | 目录的条目名，已排序，作为数组返回 | `tern.fs.list <path>: <error>` |
| `exists(path)` | 路径是否存在（跟随符号链接） | 从不 |
| `mkdir(path)` | 创建目录及缺失的父目录；已存在的目录没有问题 | `tern.fs.mkdir <path>: <error>` |
| `remove(path)` | 删除文件或符号链接，或删除目录及其全部内容 | `tern.fs.remove <path>: <error>` |

错误中的路径是解析后的绝对路径。

对不可信的小文件使用 `tern.fs.read(path, 64 * 1024)`。带上限时，目录、FIFO、设备以及
末段为符号链接/重解析点的情况都会被拒绝。检查的是已打开的句柄，而不只是先前的路径
stat：替换竞争无法把一次读取重定向到阻塞的 FIFO 或设备中。过大的文件会在其内容被分配
或读取之前被拒绝；检查之后的增长最多用 `max_bytes` 的缓冲字节加一次单字节探测来发现。
这在 Unix 和 Windows 上都有实现。祖先目录中的符号链接仍按常规解析。没有上限时，`read`
保留普通的文件系统读取语义，包括跟随符号链接和无界分配。上限不是挂钟截止时间：慢磁盘
或网络文件系统上的常规文件读取仍可能阻塞。

每次调用都会阻塞上下文的线程。在窗口上下文中，那就是处于 50 毫秒预算下的 UI 线程：
保持读取量小，把大型或缓慢的工作交给 `tern.process.run`。

```lua
local notes = tern.plugin.data .. "/notes"
tern.fs.mkdir(notes)
tern.fs.write(notes .. "/today.md", "# Today\n")
```

## 进程

### `tern.process.run`

```lua
tern.process.run: ((argv: { string }, opts: ProcessOptions?, cb: (result: ProcessResult, cx: WindowCx?) -> ()) -> ())
	& ((argv: { string }, cb: (result: ProcessResult, cx: WindowCx?) -> ()) -> ())
	& ((argv: { string }, opts: ProcessOptions?) -> Awaitable<ProcessResult>)

type ProcessOptions = {
	cwd: string?,
	env: { [string]: string }?,
	stdin: string?,
	timeout_ms: number?,
}

type ProcessResult = {
	status: number,
	stdout: string,
	stderr: string,
	timed_out: boolean,
}
```

在此上下文的机器上，直接以参数 `argv[2..]` 启动 `argv[1]`（不经过 shell），并立即返回。
当进程退出且其输出被读取后，`cb` 在 VM 的线程上以钩子 `process` 运行。

没有 `cb` 时，`run(argv, opts?)` 返回一个 `Awaitable<ProcessResult>`。在插件中使用
`:next(function(result, err, cx) ... end)`，在 Carly 的 `lua` 工具中使用
`await(tern.process.run(argv, opts))`。启动失败仍会在调用处抛出；进程失败由结果的
status 表示，而不是 await 错误。

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `argv` | `{ string }` | 程序和参数；程序在 `PATH` 上查找 |
| `opts` | `ProcessOptions?` | 可以完全省略：`run(argv, cb)` |
| `cb` | function | 接收结果；在窗口上下文中还会收到一个新的窗口 `cx` |

| 选项 | 默认值 | 含义 |
| --- | --- | --- |
| `cwd` | 插件目录 | 工作目录；相对路径基于插件目录解析 |
| `env` | 无 | 添加到继承环境中的变量 |
| `stdin` | 空 | 写入 stdin 的字节，随后该流关闭 |
| `timeout_ms` | 无 | 在此毫秒数之后杀掉进程（值 ≤ 0 表示不设限） |

| 结果字段 | 含义 |
| --- | --- |
| `status` | 退出码；被超时杀掉或因信号结束时为 `-1` |
| `stdout` | 捕获的标准输出，最多 16 MiB（其余被读取并丢弃） |
| `stderr` | 捕获的标准错误，最多 16 MiB |
| `timed_out` | 当 `timeout_ms` 到期且进程被杀掉时为 `true` |

每个进程还会得到设为 `tern.plugin.data` 的 `TERN_PLUGIN_DATA`。在窗口上下文中，它还会
得到设为该窗口键的 `TERN_WINDOW_KEY`（[`cx:window_key()`](api-window.md#window-cx)），
因此它运行的 `tern …` 命令作用于该窗口的会话；`opts.env` 可以覆盖其中任何一个。

在调用处抛出：

- 当参数不是 `(argv, cb)`、`(argv, opts, cb)` 或 `(argv, nil, cb)` 时，
  `tern.process.run(argv, opts?, cb): bad arguments`；
- `tern.process.run: argv is empty`；
- 当程序无法启动（未找到、不可执行、`cwd` 错误）时，
  `tern.process.run <program>: <error>`；
- 在 iOS 上，任何情况下都抛出 `tern.process is not available on iOS`。

非零退出不是错误：请检查 `status`。当 VM 被丢弃时（一次重载），待定的回调被丢弃；
进程本身会继续运行到结束。失败的宿主回调会向每个窗口弹出 toast。

```lua
local repo = (tern.getenv("HOME") or "") .. "/src/project"
tern.process.run({ "git", "rev-parse", "--abbrev-ref", "HEAD" }, { cwd = repo, timeout_ms = 2000 }, function(r, cx)
	if r.status == 0 then
		cx:toast("info", "On branch " .. r.stdout:gsub("%s+$", ""))
	end
end)
```

（本示例是窗口入口；在宿主入口中 `cx` 为 `nil`。）

## 网络

### `tern.fetch`

```lua
tern.fetch: ((url: string, opts: FetchOptions?, cb: (result: FetchResult, cx: WindowCx?) -> ()) -> ())
	& ((url: string, cb: (result: FetchResult, cx: WindowCx?) -> ()) -> ())
	& ((url: string, opts: FetchOptions?) -> Awaitable<FetchResult>)

type FetchOptions = {
	method: string?,
	headers: { [string]: string }?,
	body: string?,
	timeout_ms: number?,
}

type FetchResult = {
	status: number,
	headers: { [string]: string },
	body: string,
	error: string?,
	timed_out: boolean,
}
```

从此上下文的机器上、在它自己的线程上发送一个 HTTP/1.1 请求，并立即返回（带回调时不返回
任何值，不带回调时返回一个可等待对象）。在宿主上下文中，那是会话守护进程的机器，所以
远程主机的插件从该主机发起请求；在窗口上下文中，那是显示窗口的机器。当整个响应被读取
完毕，或请求失败时，`cb` 在 VM 的线程上以钩子 `fetch` 运行。与 `tern.process.run`
不同，它在 iOS 上可用。

没有 `cb` 时，`fetch(url, opts?)` 返回一个 `Awaitable<FetchResult>`。网络错误仍会设置
`result.error`；格式错误的参数仍会在调用处抛出。回调形式保留其既有的签名和钩子。

| 参数 | 类型 | 含义 |
| --- | --- | --- |
| `url` | `string` | 一个绝对 `http://` 或 `https://` URL，已做百分号编码（不会替你编码任何内容） |
| `opts` | `FetchOptions?` | 可以完全省略：`fetch(url, cb)` |
| `cb` | function | 接收结果；在窗口上下文中还会收到一个新的窗口 `cx` |

| 选项 | 默认值 | 含义 |
| --- | --- | --- |
| `method` | `"GET"` | 任意 HTTP 方法 token，大小写不敏感（以大写发送），所以 `"propfind"` 可用 |
| `headers` | 无 | 请求头，名称 → 值；除非在此设置，`User-Agent` 为 `Tern` |
| `body` | 无 | 请求体字节，随 `Content-Length` 发送。没有 `body` 就不发送正文；`""` 发送空正文 |
| `timeout_ms` | `30000` | 整个交换（连接、TLS、发送、响应头和正文、每次重定向）必须在此时间内完成，否则请求失败并置 `timed_out = true`。值 ≤ 0 表示默认值；`math.huge` 表示没有实际限制 |

| 结果字段 | 含义 |
| --- | --- |
| `status` | HTTP 状态。每个状态都是响应：404 或 500 不是错误。设置了 `error` 时为 `0` |
| `headers` | 按小写名称索引的响应头；重复的头，其值用 `", "` 连接。设置了 `error` 时为空 |
| `body` | 响应体字节（不检查 UTF-8），最多 16 MiB。设置了 `error` 时为 `""` |
| `error` | 完整响应到达时为 `nil`；否则为未到达的原因（主机不存在、连接被拒、TLS 失败、超时、重定向过多、正文超过 16 MiB……） |
| `timed_out` | 当 `timeout_ms`（或默认 30 秒）结束了请求时为 `true` |

`error` 文本来自 HTTP 客户端（例如 `timeout: global`、`too many redirects`、
`io: Connection refused (os error 61)`）；显示它，不要解析它。

在调用处抛出（网络失败从不抛出；它们出现在 `result.error` 中）：

- 当参数不是 `(url, cb)`、`(url, opts, cb)` 或 `(url, nil, cb)` 时，
  `tern.fetch(url, opts?, cb): bad arguments`；
- 对其他协议、相对 URL 或没有主机时，
  `tern.fetch <url>: not an absolute http or https URL`；
- 当 URL、方法、某个头名称或头值格式错误时，`tern.fetch <url>: <reason>`；
  `<reason>` 来自 HTTP 库（例如 `invalid uri character`、`invalid HTTP method`、
  `invalid HTTP header name`、`failed to parse header value`）。

重定向会被跟随，最多 10 次（更多则失败并设置 `error`）。重定向后不会再次发送
`Authorization` 头。带正文的请求遇到 307 或 308 重定向会失败并设置 `error`，而不是
重发正文。

HTTPS 证书按操作系统的信任库检查。上下文进程的代理变量（`ALL_PROXY`、`HTTPS_PROXY`、
`HTTP_PROXY`、`NO_PROXY`，大小写皆可）会被遵循。不请求压缩，请求之间不保留 cookie。
连接会保持存活并在同一个 VM 的请求之间复用。对进行中的请求数量没有上限。

当 VM 被丢弃时（一次重载），待定的回调被丢弃；请求本身会运行到结束。失败的宿主回调会
向每个窗口弹出 toast。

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

（本示例是窗口入口；在宿主入口中 `cx` 为 `nil`。）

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

## 相关页面

- 关于 `tern.ui` 和 `tern.parse`，见 [UI 构建器](ui.md)。
- 关于基于这些成员构建的模式（包括 `tern.fetch`），见
  [文件、进程与存储](../guides/io.md)。
- 关于此处提到的每个上限，见[限制](limits.md)。
