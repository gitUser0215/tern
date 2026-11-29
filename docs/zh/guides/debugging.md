# 调试

当插件行为异常时，Tern 会在三个地方告诉你：窗口中的提示、插件目录（`tern plugin list`、偏好设置 › 插件），以及日志文件。本页介绍每类失败在哪里显示、如何获得插件自己的日志行、用 luau-lsp 做类型检查、从脚本驱动窗口的开发者工具，以及导致大多数错误的那些常见失误。

## 失败在哪里显示

失败会在出错代码运行的地方报告，每次失败报告一次：

| 失败 | 提示（文本 / 第二行） | 另外 |
| --- | --- | --- |
| 清单或文件夹问题：没有 `plugin.toml`、无效的 id、缺少入口或样式文件、重复的 id | "1 plugin has problems" 或 "*N* plugins have problems" / 第一个错误 | `tern plugin list` 中的 `problem DIR: ERROR`；不会列为插件 |
| 宿主入口在加载时抛错，或使已声明的区块或透镜未定义 | 同样的目录提示 | `tern plugin list` 中状态为 `failed`，偏好设置中显示 Failed |
| 窗口入口在加载时抛错 | "Plugin *name* failed to load" / 错误的第一行 | 偏好设置中显示 Failed；**不**出现在 `tern plugin list` 中 |
| 处理函数抛错、返回了错误的形状，或超出预算 | "Plugin *name*: *hook* failed" / 错误的第一行 | 日志中一条 `plugin handler failed` 警告，含回溯 |
| 和弦或状态段命名了一个未加载的插件动作 | "No plugin has this action" / 动作名 | |
| 状态段的 `command` 无法解析 | "A status segment's command is unknown" / 该命令及原因 | |
| `tern.bind` 和弦或动作无法解析，或键已被预设绑定 | 无 | 日志中一条 `plugin bind left out` 警告 |
| 样式表含 CSS 错误 | 无 | 一条 `plugin style sheet has errors` 警告，指出该样式表 |

目录提示会在宿主的目录发生变化时出现（窗口附加时，以及改变了目录的重新加载之后）。如果窗口重新加载失败，且错误与上一次加载完全相同，就不会再次提示，所以一个损坏的插件每次变化只报告一次，而不是每次重新加载都报告。宿主处理函数的提示会送到显示相关窗格的窗口；对于计时器、进程和抓取回调以及 `spawn` 过滤器，则送到该宿主的所有窗口。参见
[运行时、预算与 JIT](../concepts/runtime.md#failures-and-toasts)。

"Plugin *name*: *hook* failed" 中的钩子名指明了处理函数：`command
scratch`、`bind 0`、`override new_tab`、`route.open`、`status`、`timer`、
`counter.view`、`greet.line`、某个事件名。完整列表见
[运行时、预算与 JIT](../concepts/runtime.md#a-tripped-budget)。

## 目录

`tern plugin list` 打印它所在窗格所用的会话守护进程的插件，每个一行，然后每个问题一行：

```text
hello 0.1.0 Hello — 1 blocks, 1 lenses, window  ready
problem /Users/me/Library/Application Support/Tern/plugins/broken: invalid id "Broken" (lowercase letters, digits and -, 1-32 long)
```

一行是 `ID VERSION NAME — N blocks, M lenses[, window]  STATUS`，其中
STATUS 是 `ready`、`disabled`，或 `failed: ` 加错误的第一行。
`--json` 打印整个目录，包括条目、问题和宿主的 `jit`
标志。

这些状态覆盖什么：

- 目录是**宿主的**。加载失败的窗口入口会让插件在这里仍显示 `ready`；
  请查看偏好设置或窗口的提示。
- 没有守护进程运行时，`tern plugin list` 读取插件文件夹
  而不运行任何 Lua：此时的 `ready` 只表示清单有效，且
  设置允许该插件。

`tern plugin reload` 让守护进程重新加载每个插件，并打印
新的目录。当有插件失败或文件夹有问题时，它以 1 退出，所以
它可以用作脚本或编辑器任务中的检查。它需要运行中的守护进程
（否则 `no daemon running`）。`install`、`remove`、`link` 和 `unlink`
也会重新加载，并且只打印失败的内容。参见 [命令行](../reference/cli.md)。

### 偏好设置 › 插件

插件页列出本机的插件，并带一个徽标：Ready、Off，或
"Failed: " 加错误的第一行。徽标显示宿主状态和此窗口状态中
更差的一个，所以失败的窗口入口在
`tern plugin list` 说 `ready` 时仍会显示在这里。每个已附加的远程主机的插件跟在
主机名下，只读。页面的 Reload 按钮重新加载此
窗口的插件以及每个已附加主机的插件，与面板中的 **Reload
plugins** 命令相同。

## 日志

### 你自己的日志行

`tern.log.debug`、`info`、`warn` 和 `error` 写入一行，目标为
`tern::plugin`，字段为 `plugin=<id>`；`print` 等同于 `tern.log.info`。默认过滤器 `warn,stencil=info` 会让 Tern 自己的模块从 info 起放行，其他一切从 warn 起放行。`tern::plugin` 不是 Tern 模块，所以**默认只写入 `tern.log.warn` 和 `tern.log.error`**；`print`、
`info` 和 `debug` 都会被丢弃。

因此，开发时查看值最快的方式是
`tern.log.warn(...)`，或者从窗口处理函数发出提示（`cx:toast("info",
text)`）。要保留每一级别，请用 `STENCIL_LOG` 启动进程，它会
替换日志文件和标准错误的过滤器：

```sh
STENCIL_LOG=warn,stencil=info,tern::plugin=debug
```

进程在启动时读取 `STENCIL_LOG`。这对宿主端很重要，因为它在会话守护进程中运行：守护进程由第一个
窗口启动，并在窗口关闭后继续运行，保持它启动时的环境。要给宿主端一个自己的过滤器，请运行一个单独的
守护进程。用 `TERN_DAEMON_SOCKET` 启动的窗口如果指向一个新套接字，
就会在那里启动自己的守护进程，后者继承该窗口的环境：

```sh
export STENCIL_LOG=warn,stencil=info,tern::plugin=debug
export STENCIL_LOG_DIR=/tmp/tern-plugin-logs
export TERN_DAEMON_SOCKET=/tmp/tern-plugin-dev.sock
tern ~/src/my-plugin
```

这个窗口及其守护进程会把每一行插件日志写到 `/tmp/tern-plugin-logs`。
它打开的窗格属于那个守护进程，是一个与你平常不同的会话；`STENCIL_LOG_DIR` 防止两个守护进程写同一个文件。
窗口端使用相同的过滤器记录日志，因为它运行在窗口
进程中。

### 日志文件

| 平台 | 日志文件夹 |
| --- | --- |
| macOS | `~/Library/Logs/Tern` |
| Linux | `$XDG_STATE_HOME/tern/logs`（`~/.local/state/tern/logs`） |
| Windows | `%LOCALAPPDATA%\Tern\Logs` |
| 任意 | `$STENCIL_LOG_DIR`（若设置） |

宿主端写入 `tern-daemon.log`（当窗口在没有守护进程的情况下运行其窗格时，写入窗口的 `tern.log`）；窗口端写入 `tern.log`。文件在达到 16 MiB 时移到 `<name>.1.log`。面板中的 **Open logs and app
state** 会写出缓冲的行并打开日志文件夹。

Tern 自己关于插件的报告按默认过滤器写入。请搜索这些消息：

| 消息 | 含义 |
| --- | --- |
| `plugin handler failed` | 处理函数抛错；该行有 `plugin`、`hook` 以及带回溯的错误。 |
| `plugin hook exceeded its budget; paused` | 触发了预算；`paused_ms` 说明暂停多久。 |
| `plugin hook resumed after its pause` | 被暂停的钩子再次运行。 |
| `plugin failed to load` | 宿主入口失败。 |
| `plugin window entry failed to load` | 窗口入口失败。 |
| `not a usable plugin` | 文件夹问题。 |
| `plugin bind left out` | 和弦或动作无法解析，或预设已绑定这些键。 |
| `plugin style sheet has errors` | 无法解析的 CSS，并附样式表名。 |
| `plugin spawn filter took over 50 ms; skipped` | 一个慢的 `spawn` 过滤器。 |
| `plugin keeps re-rendering; requests dropped` | 一个区块循环请求渲染。 |

## 把预算当作信号

运行超出预算的处理函数会抛出 `tern: <hook> exceeded <n> ms`，
被提示一次，然后它的钩子会被**暂停**：首次触发后 5 秒，
若在暂停结束后很快再次触发，则每次翻倍（最多 5 分钟）。
暂停期间的调用会被跳过而不提示，并在 debug
级别记录为 `paused plugin hook skipped`；到期的计时器、进程和抓取
回调会等待，并在暂停结束后运行。症状是某个命令、
绑定、格式化器或区块视图抛过一次提示后，一段时间内什么都不做。偏好设置 › 插件以及（对宿主端而言）
`tern plugin list` 会显示被暂停的钩子；窗口端在钩子暂停和恢复时会收到
`tern.on("budget", …)`。
`tern plugin reload <id>` 会立即结束某个插件的暂停。

| 预算 | 适用于 |
| --- | --- |
| 4 ms | chrome 格式化器和 `available` 检查 |
| 50 ms | 其他所有窗口调用，包括窗口入口 |
| 2 s | 每个宿主调用，包括宿主入口 |

触发几乎总是意味着工作在错误的位置：窗口处理函数中的文件遍历或大量
读取、随输入增长的解析、等待某事的循环。因为钩子是
单位，一个慢的计时器回调会禁用该插件在该 VM 中的所有计时器回调。修复原因并
重新加载：面板中的 **Reload plugins**、`tern plugin reload`，或保存
包中的文件。把慢速工作移入 `tern.process.run`，分散到
`tern.timer` 回调中，或移到宿主端。参见 [运行时、预算
与 JIT](../concepts/runtime.md#budgets)。

## 用 luau-lsp 做类型检查

`tern plugin types DIR` 写出 `DIR/tern.d.luau`，即整个 `tern` 模块的
定义。在包目录中把 luau-lsp 指向它：

```sh
cd ~/src/my-plugin
tern plugin types .
```

`.vscode/settings.json`（或你编辑器的 luau-lsp 设置）：

```json
{
  "luau-lsp.platform.type": "standard",
  "luau-lsp.sourcemap.enabled": false,
  "luau-lsp.types.definitionFiles": { "@tern": "tern.d.luau" }
}
```

命令行上的相同检查：

```sh
luau-lsp analyze --platform=standard --definitions=@tern=tern.d.luau host.luau window.luau
```

升级 Tern 后要重新写出定义。检查器不会告诉你的三件事：

- luau-lsp 会把 `require("tern")` 报告为未知的 require。请使用全局
  `tern`，它是同一个表。
- 该文件为两个入口声明了一个 `tern`。一个上下文的成员在它们的文档中
  标有 `Host only` 或 `Window only`，但从 `window.luau` 调用宿主
  成员能通过类型检查，却会在运行时失败。
- 类型在某些地方比运行时更宽：窗格和标签页
  表中的 `cwd` 是 `string?`，因为宿主的 `tern.pane.list` 可能给出 `nil`，
  而窗口的表总是持有一个字符串（未知时为 `""`）。

## 从脚本驱动窗口

Tern 的开发者工具（`tern help dev`）可以运行一个带控制
端点的窗口并给它发送命令，其中三个是给插件用的：

| 命令 | 作用 |
| --- | --- |
| `plugins run <action>` | 按名称运行动作，就像绑定到它的键一样：`plugins run plugin.scratch.scratch`、`plugins run new_tab`。 |
| `plugins expect "<text>"` | 等到聚焦窗格的某个界面（插件区块的视图、透镜区块的原生视图）显示该文本。 |
| `plugins fixtures` | 用 Tern 的测试插件替换插件文件夹并加载它们，包括宿主端，位于 `settings.json` 保存的 `plugins` 和 `plugins_disabled` 之下。 |

用 `--control` 启动的窗口会照常运行你的插件，所以 `plugins
run` 和 `plugins expect` 测试的是真实的包：

```sh
tern --control /tmp/tern-ctl.sock ~/src/my-plugin &
tern ctl --control /tmp/tern-ctl.sock plugins run plugin.counter.open
tern ctl --control /tmp/tern-ctl.sock plugins expect '"Count: 0"'
tern ctl --control /tmp/tern-ctl.sock css
tern ctl --control /tmp/tern-ctl.sock tree "[data-surface='plugin.counter.counter']"
```

在 Tern 窗格中，不带 `--control` 的 `tern ctl` 驱动你输入它的那个
窗口，无需设置端点：在那里 `tern ctl css` 会列出该窗口的
样式表。

[脚本](../scripts/index.md) 记录了脚本或 `ctl` 可以
发送的每条命令。

`ctl` 会把它的词拼成一条命令行，所以在 shell 引号内，对需要引号的文本，
请为场景解析器加上引号。其他控制命令有助于
样式调整：`css` 按层叠顺序列出已安装的样式表（查找
`plugin:local:<id>:styles` 和你的 `tern.css` 名称），`tree SEL` 显示
选择器匹配到的可见元素，`state` 把应用的状态打印为
JSON。

`plugins fixtures` 用于开发 Tern 本身。它从
构建该二进制文件的源码树加载 fixtures，且只在自行运行其
窗格的进程中可用：无头运行（`tern shot`、`tern serve`），它们平时不加载任何
插件。在附加到守护进程的窗口中，它会失败并提示 `a daemon
runs this machine's panes, with its own plugins`。一个场景展示了
大致形状：

```text
ready
plugins fixtures
palette "New Counter"
key Enter
plugins expect "Count: 0"
type "+"
plugins expect "Count: 1"
shot plugin-block
```

## 常见失误

### 把一个 `cx` 留到以后用

窗口 `cx` 只在接收到它的那次调用期间有效。把它存进
上值，并从计时器、进程或抓取回调或之后的事件中使用，会抛出错误。计时器、进程和抓取回调会得到它们自己的
新 `cx`；请使用那个。

```lua
tern.on("window_start", function(_cx)
	tern.timer(1000, function(cx)
		if cx then
			cx:toast("info", "Use the cx you were given")
		end
	end)
end)
```

### `--!strict` 下的属性

节点的 `p` 类型为 `{ [string]: any }?`，所以当 `p` 可能不存在时，`node.p.actions = …` 无法通过
类型检查。请先构建表，再赋值：

```lua
local node = tern.ui.badge("Retry", "accent")
local p: { [string]: any } = node.p or {}
p.actions = { click = "retry" }
node.p = p
```

在 `--!strict` 下，还要让 span 列表只包含 span（在 span 表之间混入裸字符串
无法通过检查），并把条形图和
迷你图的序列标注为 `local series: { { any } } = {}`。参见
[UI 构建器](../reference/ui.md)。

### 通过 `data-role` 给区块加样式

插件区块的种类体现在它的区域元素上，是 `data-surface`，而不是
`data-role`：

| 目标 | 选择器 |
| --- | --- |
| 插件区块 | `.sf-main[data-surface='plugin.<plugin>.<block>']`（还有 `.sf-dock`、`.sf-layer`） |
| 透镜区块 | `.sf-block[data-role='lens.plugin.<plugin>.<lens>']` |
| 你自己的节点 | 来自节点 `role` 属性的 `[data-role='…']` |

对 `--control` 窗口使用 `tern ctl tree SEL` 可以看出选择器
是否匹配。参见 [Chrome 与样式](chrome.md#useful-selectors)。

### 写入插件目录

包目录会被监视，那里的任何变化都会重新加载该上下文中的每个插件。一个在
自己的入口旁边写缓存或日志文件的插件会陷入自我重载的循环。请写入 `tern.plugin.data`。

### 在格式化器中永不变化的值

chrome 格式化器按其输入缓存。一个读取
时钟、文件或进程结果的格式化器会一直显示第一个答案，直到它的输入
变化。请把数据保存在上值中，并在它变化时调用 `tern.chrome.refresh()`
（对时钟来说，从计时器中调用）。参见
[Chrome 与样式](chrome.md#refreshing)。

### 什么都不做的和弦

当默认设置或 `keymap` 预设已经绑定了某个和弦（或它开头的某个序列）时，
插件的绑定会被省略，并给出 `plugin bind left out`
警告且没有提示。请选择默认设置留空的弦，或在 `settings.json` 的 `keybinds` 中绑定该
动作，后者优先于每一层。参见
[命令、按键与覆盖](commands.md#keymap-layering)。

### 检查了错误的机器

`tern.fs` 和 `tern.process` 作用于它们那一半所在的机器。一个窗口
端为远程主机上的窗格读取 `pane.cwd`，检查的是窗口的
磁盘，而不是主机的。把远程窗格的文件检查放在宿主端，
安装在该主机上。

## 另见

- [生命周期与重新加载](../concepts/lifecycle.md)：插件何时加载和
  重新加载。
- [运行时、预算与 JIT](../concepts/runtime.md)：预算、提示和
  日志目标。
- [错误](../reference/errors.md)：错误消息及其原因。
- [命令行](../reference/cli.md)：完整的 `tern plugin`。