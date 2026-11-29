# 性能分析区块

`profile` 把采样的调用栈以火焰图打开，记录任务管理器区块中选中的进程，并驱动该图及其
函数表。对可重复的截图使用已记录的样例，或记录一个正在运行的进程以查看它把时间花在
哪里。

## 打开与记录

| 命令 | 作用 |
| --- | --- |
| `profile fixture <name>` | 在焦点窗格旁的新区块中打开名为 `<name>` 的已提交 profile。 |
| `profile open <path>` | 在当前宿主上，于新的 profile 区块中打开采样报告、折叠栈文件或 Chrome/V8 `.cpuprofile`。 |
| `profile record` | 打开一个新区块，记录焦点任务管理器区块中选中的进程。 |
| `profile stop` | 提前结束焦点 profile 区块的记录，并保留采样。 |

样例位于 `crates/tern/goldens/fixtures/profile`。名称省略扩展名：Tern 先尝试
`<name>.sample.txt`，再尝试 `<name>.folded`。未知的样例会使命令失败。关于发行版中的
样例设置，见[样例设置](index.md#fixtures)。含有空格的路径或名称请加引号。

Chrome 和 V8 的 `.cpuprofile` 文件也能通过正常的文件打开路由在分析器中打开，包括文件
窗格、`tern open` 和系统的“打开方式”动作。远程主机上的文件在其宿主上读取。报告按钮
打开 profile 的源文件；导入的 profile 不能再次记录。当存在时间差值时，图和函数占比按
经过时间加权；没有时，它们显示采样计数。

`record` 需要一个已聚焦并选中了一个进程的任务管理器区块；否则它会失败。区块在该任务
管理器的宿主上打开。记录最长持续 20 秒真实时间。开始后它落定 1,500 毫秒，而不是等待
整个记录完成。采样使用平台的记录器：macOS 上为 `sample`，Linux 上为 `perf`，Windows
上为原生采样器。权限和可用的采样工具可能阻止记录。如果 Tern 没有可用于保存记录的缓存
文件夹，它会显示一个 toast 而不是打开区块。

`fixture`、`open` 和 `stop` 会等待焦点区块显示其图或其错误，然后落定 400 毫秒。真实
工作的等待在 20 秒后超时并失败。区块中显示的文件或记录错误会完成该等待；它本身不是
命令失败。`stop` 需要一个已聚焦的 profile 区块，但如果记录已经结束，则无需调用。

这些命令在无头运行和原生窗口中都可工作；网页客户端不运行脚本。profile 区块通过其
宿主的文件中枢读取文件，如同文件区块那样，所以浏览器标签页会显示其服务机器上的桌面
窗口所记录的 profile 的图。超过 256 MiB 的文件会显示错误而不是图。

桌面窗口自行采样本机的进程。其他宿主的进程（远程主机的，或浏览器标签页视角下服务机器
的）由该宿主的会话守护进程采样，后者把 profile 写入自己的缓存。记录属于守护进程：它
会在链接断开、标签页重载和窗口关闭期间继续，显示该区块的每个窗口都会跟随它，并且都可
以停止它。运行着太旧、无法记录 profile 的 Tern 的宿主会打开区块并附上一条更新提示；
而在记录完成之前重启的宿主会将其显示为已中断。

## 导航与高亮

| 命令 | 作用 |
| --- | --- |
| `profile zoom <function>\|root` | 放大到该函数最重的框；`root` 显示整个 profile。 |
| `profile select <function>` | 显示并选中该函数最重的框。 |
| `profile hover <function>` | 显示该函数最重的框，并把指针放在其上。 |
| `profile pick <function>\|none` | 高亮该函数的每次调用；`none` 清除已选取的函数。 |
| `profile find [<text>]` | 搜索 profile 并高亮匹配的函数；没有文本或 `""` 清除搜索。 |

这些命令作用于焦点 profile 区块，下面所有显示命令也是如此。没有焦点区块时它们会失败。
函数查找需要一个已加载的图。它先尝试完整函数名，再尝试其缩短名称，然后尝试包含所给
文本的名称。当有多个匹配时，它选择总采样计数最大的那个。未匹配的函数，或对于 `zoom`、
`select`、`hover` 没有图框的函数，会使命令失败。含有空格的函数名请加引号。

搜索文本以小写存储。`pick` 高亮所有调用，而 `select` 和 `hover` 只针对一个框。`root`
和 `none` 保留给各自的命令。每个命令落定 400 毫秒。

## 显示与函数表

| 命令 | 作用 |
| --- | --- |
| `profile invert on\|off` | 显示自下而上的栈（`on`）或自上而下的栈（`off`）。 |
| `profile idle on\|off` | 显示或隐藏捕捉到的空闲等待采样。 |
| `profile thread <name>\|all` | 显示一个指定的线程，或所有线程。 |
| `profile sort self\|total` | 按自身时间或总时间排序函数表。 |

新区块以自上而下开始，隐藏空闲采样，显示所有线程，搜索为空，函数表按自身时间排序。
线程名必须完全匹配；未知线程会失败。`all` 恢复所有线程。开关要求 `on` 或 `off`；排序
要求 `self` 或 `total`。这些命令落定 400 毫秒。

## 状态

`tern ctl state` 在 `profile_blocks.blocks` 中报告 profile 区块。每个条目有 `id`、
`process`、`pid` 和 `show`。后者可以是 `blank`、`sampling`、`reading`、`elsewhere`、
`interrupted`、`failed` 或 `ready`。在打开或停止记录后检查它，因为显示的失败也会完成
那些命令的等待。

图命令更新 `focus`（缩放）、`selected`、`picked` 和 `query`。`focus` 在根处为 null。
显示命令更新 `inverted`、`show_idle`、`thread`（所有线程时为 null）和 `sort`。条目还会
报告 `samples`、`hidden`、`nodes`、`depth`、`threads`、`span`、`functions` 和 `side`。
`weight_unit` 是 `samples` 或 `microseconds`：`samples` 和 `hidden` 以该单位保存权重。

## 示例

打开已提交的 Tern profile，放大到其样式冲刷，并显示一个匹配函数的悬停卡片：

```text
ready
profile fixture tern
zoom
profile zoom "<stencil_ui::tree::Document>::flush"
profile find "stencil_ui::style"
profile hover "stencil_ui::style::visit_children"
wait 300
shot profile-zoom
```

记录任务管理器区块中选中的 Tern 进程，然后提前停止：

```text
ready
procs open
wait 2500
procs select "tern"
profile record
shot profile-record
profile stop
shot profile-recorded
```

## 另见

- [任务管理器](procs.md)：选择要记录的进程。
- [终端与窗格](terminal.md)：窗格焦点和窗格缩放。
- [Harness 命令](harness.md)：指针输入与截图。
- [脚本](index.md)：语法、时序和样例设置。
- [调试](../guides/debugging.md)：驱动一个运行中的窗口。
