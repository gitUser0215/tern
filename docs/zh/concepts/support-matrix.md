# 支持矩阵

插件在 macOS、Linux 和 Windows 桌面上完整运行。iOS 客户端只运行窗口端，
网页标签页则完全不运行 Lua；两者仍然显示其宿主插件所产生的区块和透镜视图。
本页按能力逐项说明。

## 各平台的能力

| 能力 | macOS | Linux | Windows | iOS | 网页标签页 |
| --- | --- | --- | --- | --- | --- |
| 宿主端（`host` 入口） | 是，在守护进程中 | 是，在守护进程中 | 是，在守护进程中 | 否；宿主入口被跳过 | 否 |
| 窗口端（`window` 入口） | 是 | 是 | 是 | 是 | 否 |
| 原生代码生成（`tern.runtime.jit`） | 是，在 Luau 代码生成器所支持的 CPU 上 | 同上 | 同上 | 否；始终解释执行 | 不适用 |
| `tern.process.run` | 是 | 是 | 是 | 抛出 `tern.process is not available on iOS` | 不适用 |
| `tern.fetch` | 是 | 是 | 是 | 是 | 不适用 |
| 插件区块可见 | 是 | 是 | 是 | 是，来自已连接的宿主 | 是，来自提供服务的宿主 |
| 透镜视图可见 | 是 | 是 | 是 | 是，来自已连接的宿主 | 是，来自提供服务的宿主 |
| 插件 CSS | 本地包与已连接的远程宿主 | 同上 | 同上 | Files 应用中的包与已连接的宿主 | 服务宿主的清单 `styles`；没有 `tern.css` |
| `tern plugin` CLI | 是 | 是 | 是 | 否 | 否 |
| 插件文件夹监视 | FSEvents | inotify | `ReadDirectoryChangesW` | 每 2 秒轮询一次 | 不适用 |
| `tern.runtime.os` | `"macos"` | `"linux"` | `"windows"` | `"ios"` | 不适用 |

## 说明

**桌面。** 在三个桌面平台上，会话守护进程都运行宿主端，每个插件一个工作线程，
而每个窗口都在其 UI 线程上运行窗口端（[架构](architecture.md)）。一个不借助
守护进程而自行运行窗格的窗口，则在自己的进程中运行宿主端。在 macOS 和 Linux
上通过 Unix 套接字访问守护进程，在 Windows 上通过命名管道；插件察觉不到差别。
原地升级守护进程（保持 shell 继续运行）仅限 Unix；在每个平台上，守护进程重启后，
插件区块都会从已保存的状态中恢复（[生命周期与重载](lifecycle.md#守护进程重启与升级)）。

**JIT。** 桌面发行版包含 Luau 的原生代码生成器，并在 CPU 受支持时使用它；
否则以解释方式运行。macOS 应用以 `com.apple.security.cs.allow-jit` 签名，因此
强化运行时允许它所需的可执行内存。`tern.runtime.jit` 和 `tern plugin list --json`
的 `jit` 字段会报告该状态。插件代码在两种方式下行为相同。参见
[运行时、预算与 JIT](runtime.md#jit)。

**iOS。** iOS 上的 Tern 是客户端：它的 shell 和宿主端运行在它所连接的宿主上。
窗口端从应用的 `Documents/Plugins` 文件夹加载（Files 应用：在我的 iPhone 或 iPad 上
› Tern › Plugins），并在解释器中运行。没有命令行，也没有 `git`：把包文件夹复制到
该文件夹，然后使用“偏好设置”›“插件”或命令面板的“重载插件”。由于该文件夹无法
被原生监视，Tern 每 2 秒轮询一次。`tern.fs` 在 iOS 允许应用访问的范围内工作，
`tern.process.run` 会抛出异常，而 `tern.fetch` 可用。iOS 上的窗口端仍然作用于
窗口中的每个窗格，而它们全都属于远程宿主。

**网页标签页。** 网页标签页（`tern web serve`）只有一个宿主，即提供该页面的机器，
并且不加载自己的任何插件。它接收该宿主的目录，因此会像其他任何副本一样打开
同样的透镜区块，并显示插件区块、透镜视图和效果（toast、剪贴板、打开操作）。
它还会从该目录中安装宿主 Ready 插件的清单 `styles`，名称为
`plugin:0:<id>:styles`，使插件区块和透镜视图的外观与桌面窗口中一致，并在宿主的
插件重载时重新安装它们。窗口端用 `tern.css` 添加的样式表永远不会到达它，
因为那里不运行任何窗口端。

**插件 CSS。** 窗口会以 `plugin:local:<id>:styles` 安装其自身插件文件夹中、
被设置所允许的每个包的清单 `styles`，再加上其窗口端用 `tern.css` 添加的样式表。
每个已连接的远程宿主的 Ready 插件从该宿主的目录贡献 `plugin:<host>:<id>:styles`；
没有窗口运行时的网页标签页，也以同样的方式安装其服务宿主的样式。参见
[Chrome 与样式](../guides/chrome.md)。

**监视。** 在原生监视无法覆盖整棵树的地方（网络卷、Linux 超出 inotify watch 上限），
桌面版会回退到与 iOS 相同的 2 秒轮询。参见
[生命周期与重载](lifecycle.md#监视)。

## 相关页面

- [架构](architecture.md)：每一半在哪里运行，以及为什么。
- [信任与安全](security.md)：每一半在每台机器上能触及什么。
- [限制](../reference/limits.md)：预算与大小，它们在每个平台上都相同。