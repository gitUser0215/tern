# 远程宿主

`remote` 驱动宿主连接、「添加远程宿主」对话框、宿主浮出层和远程 shell 链接条件。用它来在没有远程机器的情况下演练远程 UI：回环宿主在本地运行真实的会话守护进程，而连接状态、SSH 设置进度和在线状态可以被摆布出来。

## 宿主与连接

| 命令 | 作用 |
| --- | --- |
| `remote loopback <address>` | 将一个进程内守护进程作为宿主附加，显示其会话，并把其第一个 shell 移动到之前聚焦窗格的目录。 |
| `remote state <name> connected\|connecting\|stalled` | 直接设置宿主的连接状态。 |
| `remote state <name> reconnecting [<message>...]` | 设置第 2 次尝试处的重连状态。 |
| `remote state <name> failed [<message>...]` | 设置失败的连接状态。 |
| `remote state <name> verify <fingerprint>` | 设置主机密钥验证状态。 |
| `remote identity <name> <principal> local\|ssh-key\|tailscale <from> <user>` | 将宿主的身份链替换为一跳：主体、认证方式、来源机器和操作用户。 |
| `remote service <name> <version>\|old [system]` | 摆布宿主的 Tern 服务版本和更新能力。 |
| `remote switch <name>` | 切换到指定宿主。 |
| `remote disconnect <name>` | 断开指定宿主。 |
| `remote pair-refused <address>` | 添加一个宿主，如同扫描移动端 Connect 码那样，然后使其失败，如同计算机拒绝该码那样：拒绝 toast 会显示。 |

宿主名称匹配时不区分 ASCII 大小写；未知名称会失败。在设置状态之前，使用 `remote loopback` 或 `remote stage` 创建宿主。无效地址会失败。像 `can@devbox` 这样的回环地址会创建名为 `devbox` 的宿主。

回环最多等待三秒让守护进程答复，然后等待 shell 就绪，受脚本 20 秒实时超时的约束。此组中的其他命令以 450 ms 结束；设置 `connected` 本身不会创建可用的连接。

默认的重连消息是 `the network went away`；默认的失败消息是 `the connection timed out`。只有这两种状态接受消息。消息是剩余的词，用空格连接。远程参数在脚本解析后会再次按空白拆分，因此引号无法让宿主名称或身份参数包含空格。

`service` 接受版本字符串而不验证其格式。常规版本摆布一个接受通过链接更新的用户服务；`system` 摆布一个没有该能力的系统服务。`old` 代表版本报告之前的服务，并忽略 `system`。较旧的服务可以在「偏好设置 › 宿主」中显示更新提议。

在 `tern ctl state` 中查看 `hosts.current` 和 `hosts.hosts[]`。每个宿主条目包括 `name`、`address`、`state`、`sessions`、`identity`、`tern`（报告的版本）和 `update`（提供的更新或其进度）。

## 对话框与宿主选择

| 命令 | 作用 |
| --- | --- |
| `remote add [<address>]` | 打开「添加远程宿主」，可选地填入其地址。 |
| `remote stage <address> [<fingerprint>]` | 摆布一个正在连接的宿主，或一个等待密钥验证的宿主，并在对话框中跟随它。 |
| `remote peers [<name>...]` | 替换对话框的 tailnet 对等体列表。 |
| `remote ssh-hosts [<alias>...]` | 替换对话框的 SSH 配置宿主列表。 |
| `remote popover [<name>]` | 打开宿主浮出层；默认为当前宿主。 |
| `remote hosts` | 打开命令面板的「宿主」范围以切换宿主。 |

不带地址的 `add` 以空字段开始。`stage` 必要时打开对话框；其地址必须能解析。指纹是为验证而显示的，不会与真实远程密钥核对。将被跟随的宿主设为 `connected` 会关闭对话框。

对等体和 SSH 宿主列表可以为空，从而清空已摆布的列表。Tailnet 对等体得到合成的在线 Linux 详情和 8376 端口上的地址；`ssh-hosts` 提供别名而不是读取 `~/.ssh/config`。这些命令摆布的是发现结果，而不是网络发现。此组中的所有命令以 450 ms 结束。

状态将浮出层的宿主暴露为 `hosts.popover`。`hosts.dialog` 在关闭时为 null；否则包括 `address`、待定的 `host` 和 `state`、`peers` 和 `ssh` 计数、`primary` 按钮标签和 `setup`。「宿主」命令面板在 `hosts` 中没有专用字段；用 `tree` 查看它。

## SSH 设置

| 命令 | 作用 |
| --- | --- |
| `remote setup <destination>` | 需要时打开对话框，并在不启动 SSH 引擎的情况下摆布 SSH 设置。 |
| `remote setup-step login\|inspect\|install\|service\|route [<note>...]` | 将已摆布的设置推进到某一步，可选地提供其进度说明。 |
| `remote setup-fail login\|inspect\|install\|service\|route <error>... [terminal]` | 在某一步使设置失败；末尾的 `terminal` 标记需要交互终端的失败。 |
| `remote setup-offer <name>` | 将已摆布的宿主标记为可进行 SSH 设置，并在对话框中跟随它。 |

这四种形式仅限桌面，在 iOS 上不可用。它们摆布 UI 进度；它们不会安装 Tern 或通过 SSH 登录。在发送进度或失败事件之前，先以 `setup` 开始。要显示设置提议，先摆布一个宿主，将其状态设为 `failed`，然后使用 `setup-offer`。

未知步骤会解析失败。说明和错误会消耗剩余的词，用空格连接。错误是必需的。末尾的 `terminal` 只有在它之前至少有一个错误词时才是标志；单独出现时它就是错误文本。命令以 450 ms 结束，而不是等待真实的 SSH 操作。

查看 `hosts.dialog.setup`：`destination`、`step`、`note`、`failed`、`needs_terminal` 和 `done`。`step` 使用首字母大写的名称，如 `Install`。

```text
ready
remote add
remote peers devbox
remote ssh-hosts spark build-01 gpu-box pi-garage
shot remote-setup-hosts
remote setup spark
remote setup-step login
remote setup-step inspect
remote setup-step install Downloading Tern 0.5.1 for linux-arm64 on spark…
shot remote-setup-install
```

## 链接条件与在线状态

| 命令 | 作用 |
| --- | --- |
| `remote rtt <name> <ms>\|off` | 覆盖链接的往返估计，或恢复其自身的估计。 |
| `remote hold <name>` | 让在途输出落地，然后扣住后续的宿主输出。 |
| `remote release <name>` | 释放被扣住的输出，并应用期间到达的内容。 |
| `remote peer-join <name> <identity>` | 在当前宿主上摆布来自机器 `<name>` 的另一个客户端。 |
| `remote peer-leave <name>` | 在当前宿主上移除来自该机器的已摆布客户端。 |

`rtt` 接受一个非负整数毫秒数。预测回显在超过 30 ms 时开始猜测，并对超过 80 ms 的猜测加下划线。这改变的是窗格所看到的估计，而不是网络的实际延迟。

`hold` 为在途输出留出 300 ms 实际时间，然后扣住其余部分。它等待扣住生效，然后以 100 ms 结束；通常的 20 秒实时等待超时适用。`release`、`rtt` 和在线状态命令以 450 ms 结束。

对于在线状态命令，`<name>` 是另一个客户端的来源机器，而不是要查找的宿主。摆布的身份使用 tailnet 认证和当前宿主的操作用户，或者，如果宿主没有身份链，则使用 `<identity>` 中 `@` 之前的部分。当来自该机器的人没有附加时，`peer-leave` 会失败。

`tern ctl state` 没有专用的 RTT、输出扣住或对等体在线字段。用窗格输出和 `shot` 查看预测回显；打开宿主浮出层查看在线状态。`hosts.current` 标识受在线状态命令影响的宿主。

```text
ready
remote loopback can@devbox
agent-command "env -i HOME=$HOME TERM=$TERM PS1='devbox$ ' /bin/sh -i"
block agent
zoom
ready
remote rtt devbox 400
type "e"
remote hold devbox
type "cho hello"
shot remote-echo
remote release devbox
shot remote-echo-landed
```

## 另请参见

- [脚本](index.md)：运行命令、语法和时序。
- [终端与窗格](terminal.md)：shell 就绪、键入和输出。
- [偏好设置](prefs.md)：宿主设置和更新提议。
- [控制命令](control.md)：状态和 UI 查看。
- [调试](../guides/debugging.md)：驱动正在运行的窗口。
