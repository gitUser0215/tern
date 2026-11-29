# 错误

插件作者或用户可能遇到的每条消息，按出现位置分组，并附其原因和修复方法。引号中的文本是原样内容；`<…>` 标记可变部分。大多数消息通过五个渠道之一到达你：

| 渠道 | 落入其中的内容 | 在哪里查看 |
| --- | --- | --- |
| Raised error | 对 `tern` 的调用拒绝了其参数 | 调用方的处理函数失败；`pcall` 会捕获它 |
| Handler toast | 处理函数抛出错误、超出其预算，或返回了错误值 | 带错误首行的“Plugin *name*: *hook* failed” |
| Problem | 文件夹条目不是可用的插件 | `tern plugin list`、偏好设置 › 插件、“plugins have problems”提示 |
| Failed status | 插件的入口未加载 | `tern plugin list`（宿主）、偏好设置、“Plugin *name* failed to load”（窗口） |
| Log | 运行时报告，含追溯的完整错误文本 | `tern-daemon.log` 或窗口的 `tern.log`；参见 [Debugging](../guides/debugging.md) |

## 处理函数失败

当处理函数抛出错误时，该调用失败，其他都不会：插件继续运行，其状态是处理函数抛出前留下的状态。Tern 记录 `plugin handler failed`（warn），包含插件、钩子以及带追溯的完整错误，并显示一条提示：

```text
Plugin Kubernetes: pods.view failed
/Users/me/src/tern-k8s/host.luau:42: attempt to index nil with 'items'
```

第一行是插件（其清单中的 `name`）和 **hook**；第二行是错误的首行。钩子名称列在 [Runtime, Budgets, and JIT](../concepts/runtime.md#a-tripped-budget) 中。宿主失败会在显示相关窗格的窗口中提示；对于定时器、进程和 fetch 回调以及 `spawn`，则在该主机的每个窗口中提示；窗口失败会在该窗口中提示。

| 消息 | 原因 | 修复 |
| --- | --- | --- |
| `tern: <hook> exceeded <n> ms` | 调用超过其预算：2000（宿主）、50（窗口）或 4（格式器、`available`）。该调用中之后的每次中断都会再次抛出，因此 `pcall` 无法恢复 | 把工作移到 `tern.process.run`，用 `tern.timer` 回调拆分它，或限制输入。该钩子会在该虚拟机中暂停，首次 5 秒，反复超限则更久 |
| `tern: <hook> is paused for <n> s after exceeding its budget` | 之前超限且仍在暂停的钩子的调用；不运行而跳过，以 debug 记录，从不提示 | 修复慢钩子；暂停结束后它会再次运行，或在 `tern plugin reload <id>` 后立即运行 |
| A Luau memory error | 虚拟机达到 256 MiB | 保留更少状态；丢弃对大型字符串和表的引用 |
| `cx is already in use` | 在同一个 `cx` 的另一次调用仍在运行时发起的窗口 `cx` 调用（例如来自嵌套处理函数） | 使用处理函数收到的 `cx`，一次一个调用 |
| `the plugin is gone` | 在其虚拟机被丢弃后（来自超出重新加载生命的回调）调用了 `tern.timer` | 无需处理；旧虚拟机已消失 |

区块抛出错误的 `init` 也会结束该区块：错误和追溯会打印在窗格中，窗格以状态 1 退出。

## 加载失败

入口失败的插件为 **Failed**；其他插件正常加载。

| 消息 | 位置 | 原因 | 修复 |
| --- | --- | --- | --- |
| 提示“Plugin *name* failed to load”，下方是错误首行 | 窗口 | `window.luau` 抛出错误、超出 50 ms 预算或无法读取 | 修复入口；仅当失败发生变化时提示才会重复 |
| `tern plugin list` 中的 `failed: <first line>`，偏好设置中的状态为 Failed | 宿主 | `host.luau` 抛出错误或超出 2 秒预算 | 修复入口；重新加载 |
| `block <id> is declared in plugin.toml but not defined with tern.block.define` | 宿主 | 清单声明了一个入口从未定义的区块 | 在 `host.luau` 中调用 `tern.block.define("<id>", …)`，或删除 `[[blocks]]` 表 |
| `lens <id> is declared in plugin.toml but not defined with tern.lens.define` | 宿主 | 同上，但针对透镜 | 调用 `tern.lens.define`，或删除 `[[lenses]]` 表 |
| `cannot read <path>: <io error>` | 两者皆可 | 入口文件消失或不可读 | 恢复该文件 |
| `the plugin's worker stopped` | 宿主 | 工作线程在报告前结束 | 检查日志是否有崩溃 |
| `cannot start the plugin's worker: <error>` | 宿主 | 操作系统拒绝创建新线程 | 释放资源；重新加载 |
| 提示“1 plugin has problems”或“*N* plugins have problems”，下方是首个错误 | 窗口 | 宿主的目录发生变化并包含问题或 Failed 插件 | 运行 `tern plugin list` 查看全部 |

与它们一起记录：`plugin failed to load`（宿主）、`plugin window entry failed to load`（窗口）、`not a usable plugin`（每个问题）。

## 插件文件夹问题

不能成为插件的文件夹条目会连同其目录列为问题，且不加载任何内容。修复方法见 [Manifest Reference](manifest.md)。

| 消息 | 原因 |
| --- | --- |
| `no plugin.toml` | 其顶层没有清单的目录 |
| `cannot read plugin.toml: <io error>` | 清单不可读或不是 UTF-8 |
| `plugin.toml is larger than 64 KiB` | |
| `missing schema`, `unsupported schema <n>`, `schema must be an integer` | `schema` 缺失、不是 `1`，或不是整数 |
| `invalid id "<id>" (lowercase letters, digits and -, 1-32 long)` | |
| `name must be 1-64 characters` | |
| `needs a host or window entry` | 既没有 `host` 也没有 `window` |
| `<host\|window\|style> "<path>" must be a relative path inside the plugin` | 绝对路径、`..` 或空路径 |
| `<host\|window> "<path>" must be a .luau or .lua file` | |
| `blocks need a host entry`, `lenses need a host entry` | 没有 `host` 的 `[[blocks]]` 或 `[[lenses]]` |
| `invalid block id "<id>"`, `duplicate block id "<id>"` | |
| `invalid lens id "<id>"`, `duplicate lens id "<id>"`, `lens "<id>" needs at least one match pattern` | |
| ``unknown field `<key>`, expected one of …``, ``missing field `<key>` ``, `invalid type: …` | TOML 键和类型（解析器的文本） |
| `missing entry <path>` | `host` 或 `window` 文件不存在 |
| `cannot read style <path>: <io error>`, `styles are larger than 256 KiB` | |
| `duplicate id <id>` | 名称顺序更早的某个条目已拥有此 id；删除或重命名其中一个 |
| `too many plugins` | 超过 64 个有效包；按 id 排在 64 之后的会被排除 |
| `cannot read link: <io error>` | `<name>.path` 文件不可读 |
| `link target "<text>" is not an absolute path` | `.path` 文件内容为相对路径；用 `tern plugin link` 重新链接 |
| `link target <dir> is not a directory` | 链接的包已移动或被删除；`tern plugin unlink` 或重新链接它 |

## 注册错误

由注册调用抛出，通常是在入口加载时（导致插件失败）或来自处理函数。

| 消息 | 原因 |
| --- | --- |
| `tern.block.define: block "<id>" is not declared in plugin.toml` | 先在 `[[blocks]]` 表中声明该区块 |
| ``tern.block.define: <id>: `<init\|view>` must be a function`` | 缺少必需的处理函数，或它不是函数 |
| `tern.block.define: <id>: unknown font "<x>" (mono, sans)` | `font` 既不是 `"sans"` 也不是 `"mono"` |
| `tern.lens.define: lens "<id>" is not declared in plugin.toml` | 先在 `[[lenses]]` 表中声明该透镜 |
| ``tern.lens.define: <id>: `<open\|line\|finish\|view>` must be a function`` | 缺少必需的处理函数，或它不是函数 |
| `tern.on: unknown host event "<name>" (spawn, command_started, command_finished, cwd, title, pane_exited)` | 宿主上下文不传递的名称（[Events](events.md#host-events)） |
| ``tern.on: unknown window event `<name>` `` | 窗口上下文不传递的名称（[Events](events.md#window-events)） |
| ``tern.command: bad id `<id>` (letters, digits, `_` and `-`; not `bind`)`` | |
| `tern.bind: the action is a name or a function` | 第二个参数既不是名称也不是函数 |
| ``tern.override: unknown command `<id>` `` | 不是内置命令 id（[Built-in Actions](actions.md#commands)） |
| ``tern.css: bad name `<name>` (letters, digits, `_` and `-`; not `styles`)`` | |
| ``tern.files.button: bad id `<id>` (letters, digits, `_` and `-`)`` | |
| ``attempt to index nil with 'define'``, `attempt to call a nil value` | 另一个上下文的成员：`window.luau` 中的 `tern.block.define`、`host.luau` 中的 `tern.command`（[Contexts](api.md#contexts)） |

`tern.bind` 在调用时不再检查其他内容。重建快捷键映射时，和弦或动作无法解析的绑定会被排除，并记录为 `plugin bind left out` 及其原因（``unknown action `<name>` ``、``unknown modifier `<m>` ``）；其按键已被预设绑定的绑定会记录为 `plugin bind left out: the preset binds these keys`。

## 返回值

返回错误形状的处理函数会像抛出的错误一样失败，并冠以其钩子名称。

| 消息 | 钩子 | 原因 |
| --- | --- | --- |
| `view: expected {main?, dock?, layer?}, got <value>`，以及 [View model](api-host.md#view-model) 下所列的节点错误 | `<block>.view` | 区块视图格式错误；最后一个有效视图会保留 |
| `spawn must return a spec table or nil, got <type>` | `spawn` | 过滤器返回了字符串、数字或布尔值；其结果被忽略 |
| `a route returns a decision table or nil` | `route.open`、`route.link` | |
| `a route decision sets block, url, path or handled = true` | `route.open`、`route.link` | 一个不含任何决策键的表 |
| ``a route decision has an unknown how `<how>` `` | `route.open`、`route.link` | `how` 不是 `default`、`beside`、`below`、`split`、`tab`、`replace`、`over` 或 `preview` |
| `a title formatter returns a string or nil` | `tab_title`、`window_title` | |
| `a status formatter returns a list of segments or nil` | `status` | |

失败的路由处理函数视为拒绝；下一个处理函数，或 Tern 自己的打开逻辑会运行。

## API 错误

由 `tern` 成员抛出；各成员页面在上下文中给出每一条。

| 消息 | 抛出者 | 原因 |
| --- | --- | --- |
| `cannot encode a <type> as JSON`, `cannot encode a <type> key as JSON`, `cannot encode <n> as JSON`, `cannot encode tables nested this deep (or cyclic) as JSON` | `tern.json.encode`、`tern.kv.set`，以及任何发送 Lua 值的东西（视图、`save`、`spawn`） | 函数、userdata、非字符串键、NaN 或无穷大、循环或超过 128 层 |
| `tern.json.decode: <parser message>` | `tern.json.decode` | 无效 JSON |
| `tern.base64.decode: <reason>` | `tern.base64.decode` | 不是 base64：``invalid character `<c>` ``（包括与文本起始时所依据的字母表不同的字符）、`invalid byte 0x<hh>`、`misplaced padding`、`truncated input` 或 `nonzero trailing bits` |
| ``tern.secrets.get: bad name `<name>` …``, ``tern.secrets.set: bad name `<name>` …`` | `tern.secrets.get`、`set`（可等待对象失败） | 名称不匹配 `[a-z0-9][a-z0-9._-]{0,63}` |
| `tern.secrets.set: the value is <n> bytes, more than 65536` | `tern.secrets.set`（可等待对象失败） | 值超过 64 KiB |
| `tern.secrets.get: <store error>`, `tern.secrets.set: <store error>` | `tern.secrets.get`、`set`（可等待对象失败） | 系统钥匙串不可用或已锁定，且用户拒绝解锁 |
| `tern.kv.set: <io error>` | `tern.kv.set` | `kv.json` 无法写入 |
| `tern.fs.<verb> <path>: <io error>` | `tern.fs.read`、`write`、`list`、`mkdir`、`remove` | 操作失败 |
| `tern.process.run: argv is empty` | `tern.process.run` | |
| `tern.process.run <program>: <io error>` | `tern.process.run` | 程序无法启动（未找到、不可执行） |
| `tern.process.run(argv, opts?, cb): bad arguments` | `tern.process.run` | `argv` 之后的参数不是 `cb` 或 `opts, cb` |
| `tern.process is not available on iOS` | `tern.process.run` | iOS 禁止启动进程；根据 `tern.runtime.os` 分支 |
| `tern.fetch(url, opts?, cb): bad arguments` | `tern.fetch` | 参数不是 `(url, cb)`、`(url, opts, cb)` 或 `(url, nil, cb)` |
| `tern.fetch <url>: not an absolute http or https URL` | `tern.fetch` | 其他 scheme、相对 URL，或没有 host |
| `tern.fetch <url>: <reason>` | `tern.fetch` | URL、方法、头名称或头值格式错误；`<reason>` 来自 HTTP 库（`invalid uri character`、`invalid HTTP method`、`invalid HTTP header name`、`failed to parse header value`）。网络失败从不抛出；它们出现在 `result.error` 中 |
| `tern.ui.<builder>: <argument>: <problem>` | `tern.ui.*` | 参见 [Argument conversion](ui.md#argument-conversion) |
| `tern.parse.<f>: lines…: expected …` | `tern.parse.*` | 参见 [Parsers](ui.md#parsers) |
| `cx:frame: ops must be a list` | 区块 `cx:frame` | |
| `no program runs in that pane` | 窗口 `cx:run` | 该窗格没有运行中的终端 |
| ``unknown command `<id>` `` | 窗口 `cx:command` | 不是内置命令 id |
| ``unknown toast level `<level>` (success, info or error)`` | 窗口 `cx:toast` | 宿主 `cx:toast` 则接受任意级别 |
| ``unknown how `<how>` `` | 窗口 `cx:open`、`cx:new_block` | |
| ``unknown direction `<dir>` (right, down, left or up)`` | `cx.layout` 方法 | |
| `tern.chrome.refresh: not from a formatter` | `tern.chrome.refresh` | 在界面格式器运行时调用；要从定时器、事件或命令中调用 |
| ``tern.chrome.program_icon: unknown icon `<name>` `` | `tern.chrome.program_icon` | 没有名为该名称的 Tern 图标；参见 [Icon names](../elements/data.md#icon-names) |
| `tern.chrome.program_icon: empty program` | `tern.chrome.program_icon` | 程序为空 |

## 无法启动的区块

| 消息 | 原因 | 修复 |
| --- | --- | --- |
| 提示“Could not start the block” / `no block type <kind> on this host` | 区块窗格的宿主上没有定义其类型的 Ready 插件：会话守护进程（或没有守护进程时的窗口）被要求启动它。窗格显示相同的“Could not start the block”卡片并提供 Retry | 在运行该窗格的主机上安装或启用该插件；检查其状态 |
| 提示“Could not open the block” / `No plugin on <host> defines block type <kind>` | `tern.route.open` 或 `tern.route.link` 决策指定了文件（或链接窗格）所在主机上没有任何 Ready 插件定义的 kind；未打开任何内容 | 在该主机上安装插件，或仅对拥有它的主机返回该决策（`req.host`） |
| 窗格中打印 `no block type <kind> on this host`，退出状态 1 | 重新加载后区块的插件或类型已消失 | 恢复插件，然后再次启动区块 |
| ``could not start block `<kind>` ``，`cx.layout:tab` 返回的第二个值（不抛出、不提示） | 工作区的某个叶子指定了主机上没有 Ready 插件定义的 kind。第一个叶子：不打开标签页（id 为 `nil`）。后续叶子：它及其子树被排除，其余部分会构建并命名。多个则以逗号分隔 | 在该主机上安装插件，或修正 kind |

区块类型存在于运行窗格的宿主上：远程主机需要在那里安装插件。iOS 不运行宿主端，因此插件区块只在 iOS 设备所连接的主机上运行。

## 仅日志消息

这些消息以 warn 级别写入日志，从不提示：

| 消息 | 含义 |
| --- | --- |
| `plugin spawn filter took over 50 ms; skipped` | 插件的 `spawn` 回答来得太晚，已被丢弃 |
| `plugin keeps re-rendering; requests dropped` | 8 轮之后 `cx` 请求仍在排队（一个调用 `cx:render` 的 `view`） |
| `plugin hook exceeded its budget; paused` | 预算超限（还会提示一次），带有 `paused_ms` |
| `plugin hook resumed after its pause` | 超限钩子的暂停已结束 |
| `plugin style sheet has errors` | `styles` 或 `tern.css` 中的 CSS 未能干净解析；有效规则仍然生效 |
| `plugin worker didn't retire in time` | 重新加载为旧工作线程等待了 3 秒 |
| `cannot create the plugin data directory` | `<state>/plugin-data/<id>` 无法创建；`tern.kv` 写入会失败 |
| `cannot hand a process result to Lua` | 已完成进程的输出无法转换为 Lua 表 |

## 命令行

`tern plugin` 在标准错误上以 `tern plugin: <message>` 打印错误。用法错误以 2 退出并打印用法；其余以 1 退出，或在守护进程未及时应答时以 124 退出。

| 消息 | 动词 | 原因 |
| --- | --- | --- |
| `plugin takes other arguments` | 任意 | 缺少动词、未知动词或词数不对 |
| `unknown flag --<name>` | 任意 | |
| `--window takes a value` | 任意 | |
| `no daemon running` | `reload` | 启动 Tern，或使用 `list` |
| `the session daemon did not answer` | `reload` | 60 秒后以 124 退出；宿主入口可能加载较慢 |
| `no config directory for plugins` | `dir`、`install`、`remove`、`link`、`unlink` | 该机器没有配置目录 |
| `<id> is already installed (<dir>); --force replaces it` | `install` | |
| `<id> is linked (<dir>); use unlink first` | `install` | 无论是否带 `--force` |
| `<id> is already installed (<dir>)` | `link` | 已安装的副本拥有该 id |
| `<id> is linked; use unlink` | `remove` | |
| `<id> is installed, not linked; use remove` | `unlink` | |
| `no plugin <id> in <dir>` | `remove`、`unlink` | |
| `no plugin id <id>` | `remove`、`unlink` | 为空、以 `.` 开头或包含路径分隔符 |
| `no directory <path>: <io error>`, `<path> is not a directory` | `install`、`link` | |
| `<dir> is not a plugin: <why>` | `install`、`link` | `no plugin.toml` 或加载器报告的任一[文件夹问题](#plugins-folder-problems)（`missing entry <path>`、`cannot read style <path>: <io error>`、…） |
| `<dir> is not UTF-8` | `link` | |
| `installing from git needs git` | `install` | |
| `git clone <url> failed: <git's message>` | `install` | |

成功更改后，以下内容可能出现在输出中（带 `--json` 时为标准错误），而不改变退出码：`no daemon running; changes apply at next start`、`the daemon did not reload its plugins: <error>`，以及 Failed 插件和问题的 `list` 行。参见 [Command Line](cli.md)。

## 相关页面

- [Debugging](../guides/debugging.md)：阅读日志和复现失败。
- [Runtime, Budgets, and JIT](../concepts/runtime.md#failures-and-toasts)。
- [Limits](limits.md)。
