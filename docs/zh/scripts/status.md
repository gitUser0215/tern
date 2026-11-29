# 账户、更新与 Kickoff

这些命令把账户门禁、更新界面和云 kickoff 进度置于已知状态，而无需登录、下载构建或配置机器。可在脚本中或通过 `tern ctl` 使用它们来捕获账户界面、更新偏好设置和进度胶囊。

## 账户

| 命令 | 作用 |
| --- | --- |
| `account signed-out` | 显示登录门禁，并清除账户句柄和头像。 |
| `account waiting` | 显示正在等待浏览器的登录。 |
| `account waitlisted [<username>]` | 显示候补名单门禁，可选地指定账户名。 |
| `account failed <message>` | 用所提供的消息显示登录失败门禁。 |
| `account signed-in [<username>] [picture <file>]` | 隐藏门禁，显示账户头像并提供登出。 |

每条命令都会让门禁生效，即使在通常无门禁的无头窗口中也是如此。它会取消任何等待中的登录等待，但不会对账户进行认证，也不会等待浏览器或网络回复。每条命令稳定耗时 450 ms。

用户名和失败消息可以是带引号的字符串或多个词；多个词会用空格连接。句柄会加一个前导 `@`。不带名称登录时使用 `@ada`；不带名称的候补账户没有句柄。`failed` 需要非空消息。`picture` 后面必须恰好跟一个文件参数，且必须位于可选名称之后。它使用本地图像：绝对路径或已存在的相对路径会直接使用；否则该路径会在 Tern 的 fixture 根目录下解析。fixture 根目录解析可能失败。`account signed-out` 和 `account waiting` 忽略尾随词。

`tern ctl state` 在 `gate` 中反映这些命令：`applies`、`phase`、`signed_in`、`handle` 和 `error`。登录会把 `phase` 设置为 `off`；失败会把 `error` 设置为其消息。等待和失败不会清除先前的句柄或头像。头像本身不包含在状态中。

```text
ready
account signed-out
shot account-signed-out
account waiting
shot account-waiting
account waitlisted "ada"
shot account-waitlisted
account failed "The sign-in server answered 500 (server_error)"
shot account-failed
account signed-in "ada" picture "goldens/fixtures/account-picture.png"
wait 300
shot account-picture
```

## 更新

| 命令 | 作用 |
| --- | --- |
| `update idle` | 显示最新状态，检查时间就在刚才。 |
| `update checking` | 显示正在进行的检查。 |
| `update downloading <percent>[%]` | 显示从 0 到 100 百分比的下载进度。 |
| `update preparing <percent>[%]` | 显示正在准备已下载的构建，进度从 0 到 100 百分比。 |
| `update waiting` | 显示有较新的构建正在等待来自构建服务的补丁。 |
| `update ready` | 显示已下载、可安装的构建。 |
| `update installed` | 显示已由另一个窗口安装的构建。 |
| `update failed <message>` | 显示更新失败。 |
| `update unsupported <message>` | 显示更新不可用的原因。 |

这些命令在 iOS 上不可用。它们替换所显示的状态，而不检查网络，也不下载或安装任何内容。每条命令稳定耗时 450 ms，而不是等待真实更新。`checking`、`downloading` 和 `preparing` 会保持该状态，直到提供另一个状态。

示例发布为 `0.2.0 (abcdef0)`，下载大小为 48,000,000 字节。下载和准备进度接受 0 到 100 的整数，可选地后跟 `%`；缺失、非数字或超出范围的进度会失败。`failed` 和 `unsupported` 需要非空消息，并把剩余的词用空格连接。`idle`、`checking`、`waiting`、`ready` 和 `installed` 忽略尾随词。

新近待处理的发布会宣布一条“Update ready”提示，并暴露“Restart to update”胶囊和命令面板动作。账户门禁显示时该胶囊隐藏。在 `ready` 或 `installed` 之后执行 `checking`、`downloading` 或 `preparing` 会让该发布保持待处理（包括胶囊），直到另一个状态稳定下来。重复相同的示例发布不会再次宣布它，除非是在应答请求的检查。在没有真实更新器的无头窗口中，点击 Restart 只会报告更新已关闭；它不会重启或安装示例构建。

`tern ctl state` 暴露 `update.status`、`release`、`received`、`total` 和 `message`。`asked` 记录一个尚未完成的用户请求检查；`announced` 记录已宣布的发布 ID。下载和准备会填充字节计数（`received` 保存到目前为止已下载或写入的字节）；失败和不支持状态填充 `message`。在任何状态或更新器出现之前，`status` 为 `off`。

```text
ready
update idle
prefs general
prefs search "update"
shot update-prefs-idle
update failed "Could not reach https://build.stencil.so: connection refused"
shot update-prefs-failed
update waiting
shot update-prefs-waiting
update downloading 42
shot update-prefs-downloading
update ready
wait 7000
shot update-prefs-ready
```

## Kickoff

| 命令 | 作用 |
| --- | --- |
| `kickoff packing` | 显示“Packing stencil…”。 |
| `kickoff starting` | 显示“Starting a cloud machine…”。 |
| `kickoff installing` | 显示“Installing Tern…”。 |
| `kickoff connecting` | 显示“Connecting…”。 |
| `kickoff uploading <sent> <total>` | 显示已上传和总兆字节数。 |
| `kickoff setting-up <line>` | 显示“Setting up stencil ·”后接所提供的行。 |
| `kickoff off` | 结束模拟任务并隐藏其进度胶囊。 |

Kickoff 命令仅限桌面端。它们为一个名为 `stencil` 的模拟结账显示进度，无需 `TERN_KICKOFF` 功能标志、已登录账户、结账或云连接。它们不会启动机器、上传文件或打开远程会话。每条命令稳定耗时 450 ms；没有步骤会等待真实工作或自动推进。账户门禁显示时胶囊保持隐藏。

`uploading` 需要恰好两个无符号整数的兆字节大小（十进制 MB，1 MB = 1,000,000 字节），而不是百分比或字节数。它不要求 `sent` 小于或等于 `total`。`setting-up` 需要恰好一个参数：含空格的行要加引号。其他步骤不接受参数；缺失或多余参数以及未知步骤会失败。

`tern ctl state` 中没有 kickoff 字段。用 `tree` 检查可见的进度胶囊，或用 `shot` 捕获它；使用 `kickoff off` 清除模拟进度。

## 另见

- [Scripts](index.md)：运行命令、语法和 fixture 路径。
- [Preferences](prefs.md)：打开 Updates 设置区段。
- [Harness Commands](harness.md)：截图与动画时序。
- [Control Commands](control.md)：检查状态和可见树。
- [Remote Hosts](remote.md)：驱动实际的远程连接。
- [Debugging](../guides/debugging.md#driving-a-window-from-a-script)：驱动正在运行的窗口。
