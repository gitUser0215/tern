# Carly

Carly 命令让助手进入会话、工具、语音和计划任务状态，用于脚本和截图，或者运行她真正的
Tern 工具。用模拟的轮次在没有 omp 的情况下演练她的 UI，用工具调用在没有 agent 的情况
下查看或改变窗口。这一组命令仅限桌面；无头窗口从不启动 omp。

## 打开与附件

| 命令 | 作用 |
| --- | --- |
| `carly open` | 通过她正常的打开行为打开 Carly。 |
| `carly close` | 关闭 Carly。 |
| `carly new` | 开始新会话，重置其 Lua 环境和画布处理函数。 |
| `carly paste text "<text>"` | 把剪贴板文本粘贴到她的输入框。 |
| `carly paste image <width> <height>` | 粘贴给定像素尺寸的纯灰色位图。 |
| `carly paste file "<path>"` | 从给定的剪贴板路径粘贴文件附件。 |

如果她的输入框尚未接受粘贴，粘贴会先打开 Carly。图像尺寸是无符号 32 位整数；文本和
文件路径必须非空。文件形式提供的是一个剪贴板路径，而不是打开文件区块。会话重置不会
移除持久画布。

查看 `state.carly.open`、`peek`、`target`、`field` 和 `attachments` 以了解所产生的
呈现和输入。

## 会话与步骤

| 命令 | 作用 |
| --- | --- |
| `carly ask "<text>"` | 提交一个问题，并标记其轮次已开始。 |
| `carly queue "<text>"` | 提交一个问题，但不模拟其开始。 |
| `carly stream "<markdown>"` | 为进行中的轮次提供目前已有的答案。 |
| `carly reply "<markdown>"` | 以最终答案开始并结束一个用户轮次。 |
| `carly fail "<message>"` | 以错误结束用户轮次，包括一个正在等待的问题。 |
| `carly step run\|ok\|bad ["<label>"]` | 记录一个运行中、已完成或失败的工具步骤。 |
| `carly command run\|ok\|bad ["<command line>"]` | 记录同样的步骤状态，但显示为 shell 命令。 |
| `carly history "<file>"` | 提供 omp 在此窗口之前保留的内容：omp 消息的 JSON 数组，与其 RPC `get_messages` 的应答一致。 |

这些命令提供会话事件；`command` 不会执行其命令行。重复某个步骤标签会更新该步骤。
`ask`、`queue`、`stream`、`reply` 和 `fail` 的文本必须包含非空白字符；步骤标签可以为
空。在真实窗口中，提交问题也可能到达正在运行的 agent；模拟不会等待 agent 的答案。

`state.carly.phase` 描述当前活动。`turns` 保存整个会话，最早的在前，每个轮次包含
`kind`（`asked`、`spoken`、`task`、`alert` 或 `flush`）、`past`（它来自 `history`）、
`started`、`task`、`asked`、`steps`、`unfolded`、`answer`、`error` 和 `done`。步骤状态
值为 `running`、`done` 和 `failed`。`state.carly.past` 是 `unasked`、`loading`、`loaded`
或 `{ "failed": … }`：表示 Carly 区块（命令面板中的“新建 Carly 区块”）是否已经拥有此
窗口之前的会话。无头窗口从不向 omp 索取它：显示出来的 Carly 区块会将其标记为已加载，
而 `history` 会提供一个。

```text
ready
carly open
carly ask "what sessions did I close today?"
carly step ok "Find session actions"
carly command run "ls -la ~/Library/Application Support/Tern"
shot carly-working
carly command ok "ls -la ~/Library/Application Support/Tern"
carly reply "You closed **3 sessions** today."
shot carly-answer
```

这遵循 `carly-steps` 黄金样例中的会话和步骤推进。`carly-block` 黄金样例显示 Carly
区块中的一个会话，其较早部分来自
`carly history "goldens/fixtures/carly-history.json"`。

## 真实工具与断言

| 命令 | 作用 |
| --- | --- |
| `carly tool <name> [<json>]` | 运行一个真实的 Tern 工具并存储其答案。 |
| `carly lua "<code>"` | 运行 `lua` 工具，并在一个会话轮次中显示其字面输出。 |
| `carly context` | 存储此刻提出的问题将会携带的上下文。 |
| `carly last ["<contains>"]` | 显示最后一个工具答案或排队的画布请求，可选地断言某个子串。 |
| `carly ok` | 断言最后一个工具答案存在且不是错误。 |

工具参数默认是 `{}`。无效 JSON 会使命令失败。未知的工具名和工具执行错误会产生错误
答案，而不是让脚本失败：用 `carly ok` 把它们变成断言。Lua 代码必须非空；其环境会一直
保留到 `carly new`。

可用的工具名有：

| 工具 | 作用 |
| --- | --- |
| `inspect` | 在不移动焦点的情况下读取结构化的窗口、会话、宿主、标签页、窗格、agent、设置、进程或区块数据。 |
| `configure` | 通过正常保存路径应用一个已校验的设置补丁。 |
| `actions` | 发现内置和插件动作，或按 id 或精确标签运行一个动作。 |
| `processes` | 列出本机采样的进程，或向一个正数 PID 发送信号。 |
| `session` | 列出、切换、创建、重命名或关闭会话。 |
| `arrange` | 重命名、重新着色、重新排序和重新分组标签页与区块。 |
| `read_block` | 读取区块的可见内容，包括未保存的文件文本和原生区块数据。 |
| `send_input` | 向终端发送按键、文本和可选的 Enter，可选地等待输出。 |
| `run_command` | 通过其正常处理函数按 id 运行一个 Tern 命令。 |
| `canvas_read` | 列出画布区块的形状（id、页面框、文本、样式）、其视图、选择和步骤计数。 |
| `canvas_shot` | 把一块画布区域（默认：区块所显示的内容）渲染成模型可见的 PNG。 |
| `canvas_edit` | 按 id 添加、移动、调整大小、旋转、重新样式、改变类型、分组、排列或删除形状，作为一个撤销步骤；任何编辑失败则全部不生效。 |
| `canvas_history` | 列出、撤销或重做画布区块的步骤。 |
| `lua` | 针对 Carly 的 Tern API 和已注册的插件导出来运行 Lua。 |

这些是真实操作，不是模拟的工具步骤。关闭会话会结束其程序；在普通窗口中设置可能会被
保留。进程工具针对本机，而不是远程主机；Windows 只支持 terminate 和 kill 信号。

待定的工具会在脚本推进之前落定，使用真实的经过时间。进程检查最多为其第一个采样等待
10 秒。`send_input` 将 `wait_ms` 默认为零，并将其上限设为 120000；提交的命令在至少
250 毫秒之后、一旦 shell 完成信号到达，可能提前结束。其截止时间会返回终端的最后几行，
可能报告命令仍在运行，而不是把截止时间当作错误。已关闭的目标会返回错误答案。脚本
harness 通用的 20 秒落定超时仍然适用于待定的命令。

`state.carly.last_tool` 保存 `{ "text": …, "error": … }`。`context` 使用 Carly 的目标
区块，找不到时回退到焦点区块。`last` 在没有答案或其文本不包含所要求的子串时失败；它
可以显示错误答案。`ok` 在答案缺失或为错误时失败。

```text
ready
carly open
carly lua "scratch = 41; print('hello', 'Lua'); return {answer = scratch + 1, ok = true}"
carly ok
carly lua "scratch += 1; return scratch"
carly last "42"
shot carly-lua-persistence
carly new
carly lua "return scratch == nil"
carly ok
```

这使用了 `carly-lua` 所演练的持久 Lua 状态及其重置。她的 Lua API 见
[扩展 Carly](../guides/carly.md)。

## 语音

| 命令 | 作用 |
| --- | --- |
| `carly voice connecting\|listening\|speaking\|working\|muted\|error\|off [<level>]` | 设置语音呈现和仪表电平；`off` 清除语音状态。 |
| `carly heard "<text>"` | 提供一段最终识别的语音转录。 |
| `carly said "<text>"` | 提供最终说出的答案文本。 |

这些模拟语音事件，而不连接麦克风或语音服务。电平默认为 `0.0`，包括其参数不是数字时。
可视仪表将其上限设为 `1.0`；`state.carly.voice.level` 保留所给的值。`state.carly.voice`
在关闭时为 null，否则包含 `phase` 和 `level`；语音会话事件也会影响 `turns`。`heard` 和
`said` 要求非空白文本。

## 计划任务

| 命令 | 作用 |
| --- | --- |
| `carly task add <json>` | 从调度 API 的 JSON 规范校验并添加一个任务，归属于用户。 |
| `carly task fire <id>` | 立即触发一个任务的检查或模型轮次。 |
| `carly task run <id> ["<text>"]` | 模拟该任务轮次的成功完成，必要时先启动它。 |
| `carly task fail <id> ["<message>"]` | 模拟一次失败的任务轮次，必要时先启动它。 |
| `carly task event command_finished <pane> <status> ["<line>"]` | 向计划任务的检查投递一次模拟的 shell 完成事件。 |

任务 id 是无符号 32 位整数；`0` 是内置心跳。窗格 id 是无符号 64 位整数，退出状态是
有符号 32 位整数。完成文本、错误消息和命令行可以为空。模拟的完成事件固定持续 1200
毫秒；它不会运行 shell 命令。

`add` 规范需要一个字符串 `title`，以及 `when` 或 `on` 之一，不能两者都有。它接受
`id`、`check`、`prompt`、`pane`、`once`、`paused` 和事件的 `expires`。对于一次性触发
和事件触发，`once` 默认为 true，否则为 false；`paused` 默认为 false。事件过期默认是
`12h`，并且必须落在未来七天之内。任务 id `0` 不能以此方式添加或替换。无效的规范和检查
会使命令失败；在任务被存储之前，检查会被编译并试运行。新 id 在
`state.carly.last_tool.text` 中返回。

当 Carly 忙碌时，`fire` 保留重试行为；它不会等待模型答案。`run` 和 `fail` 将其完成
路由到指定的任务，而不是排队的用户问题。`HEARTBEAT_OK` 是安静的完成。成功的一次性
任务会完成其计划；失败会记录一个失败结果。普通窗口会持久化计划；临时的无头会话不会。
结果见 `state.carly.tasks`、`peek` 和带任务标记的 `turns`，调度规范见
[扩展 Carly](../guides/carly.md)。

## 另见

- [脚本](index.md)：运行、语法和落定规则。
- [扩展 Carly](../guides/carly.md)：工具、Lua 和计划检查。
- [会话与区块](sessions.md)：Carly 所使用的区块。
- [Harness 命令](harness.md)：输入与截图。
