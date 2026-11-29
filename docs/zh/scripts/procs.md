# 任务管理器

`procs` 打开并驱动任务管理器区块：实时进程、机器仪表、平铺或树形排列、过滤和进程选择。用它来捕获进程视图，或打开所选进程的菜单和退出确认。

## 打开区块

| 命令 | 作用 |
| --- | --- |
| `procs open` | 在聚焦窗格旁打开一个任务管理器区块并聚焦它。等待其首个显示样本。 |

新区块以按 CPU 排序的平铺列表开始，最繁忙的在前。它列出其窗格所在主机的进程，而不一定是窗口所在机器的进程。样本是实时的，包括在无头运行中；没有进程 fixture。

`open` 等待真实采样，使用脚本的 20 秒超时，然后稳定 450 ms。本地采样取决于平台支持；远程采样需要支持进程列表的已连接主机。样本不可用可能让 `open` 一直等待直到超时。这些命令不仅限于无头；它们的脚本实现是原生的，而不是 Web 客户端。

`tern ctl state` 在 `task_manager_blocks.blocks[]` 中记录区块，包含 `id` 和 `sampled`。包含对象还报告 `paused`、`interval_ms` 以及本地样本的 `seq`。当某台机器的区块在当前标签页中可见且更新未暂停时，采样器运行。

## 排列与过滤

| 命令 | 作用 |
| --- | --- |
| `procs sort name\|pid\|user\|cpu\|memory\|gpu\|threads\|disk` | 按该列对聚焦的任务管理器区块排序；重复其当前列会反转顺序。 |
| `procs tree on\|off` | 把子项嵌套到父项下，或返回平铺列表。 |
| `procs filter ["<text>"]` | 设置过滤器；省略或空文本则清除它。 |

选择不同列时，name、PID 和 user 以升序开始；CPU、memory、GPU、threads 和 disk 以降序开始。在树中，排序决定同级项的次序。过滤匹配 name、user 或命令行，不区分大小写；全数字过滤器还会匹配 PID 的开头。

除 `open` 外的所有命令都需要一个聚焦的任务管理器区块，否则会以 `no task-manager block has focus` 失败。缺失或未知的排序列和树值属于解析错误。每条命令稳定耗时 450 ms，而不是等待新样本。

每个区块的状态字段为 `sort`、`descending`、`tree`、`filter` 和 `rows`（排列后的行数）。排序和树模式是共享的会话状态；过滤和选择属于此窗口。

## 选择与操作

| 命令 | 作用 |
| --- | --- |
| `procs select ["<name>"]` | 仅选择第一个显示行中进程名完全匹配的行，并滚动到它。 |
| `procs menu` | 为选择打开进程行菜单。 |
| `procs quit [force]` | 请求退出所选进程；`force` 改为请求强制退出。 |

选择会在当前排列的行中搜索，因此过滤或折叠的树分支可能隐藏目标。没有样本时会以 `no sample yet` 失败，没有完全匹配的名称时会以 `no row is called …` 失败。省略名称会被视为空名称，而不是清除选择的请求。

`quit` 打开确认，而不是立即发送信号，且在没有选中进程时什么都不做。确认的 Quit 发送终止请求；Force Quit 杀死目标。在 Windows 上，Quit 使用进程终止。对于远程区块，信号会发往该主机。用 harness 的 `dialog` 命令回答确认。这些命令稳定耗时 450 ms；它们不等待进程退出。

区块的 `selected` 状态字段包含所选 PID。菜单和待处理确认通过控制端点的 `menus` 和 `system` 命令检查，而不是额外的任务管理器字段。

解析器忽略 `open`、`sort`、`tree` 和 `menu` 之后的尾随词。对于 `quit`，只有紧跟其后且等于 `force` 的词才会启用强制退出；另一个词仍解析为普通 Quit。`filter` 和 `select` 会把所有剩余词作为其文本，因此含空格的名词和过滤器要加引号。

## 示例

按内存排序的全标签页进程树，如同 `procs-tree` golden 所示：

```text
ready
procs open
zoom
procs tree on
procs sort memory
wait 2500
shot procs-tree
```

选择 Tern 的进程并显示其详细信息，如同 `procs` golden 所示。这要求有一个显示名恰好为 `tern` 的进程：

```text
ready
procs open
wait 2500
procs select "tern"
wait 450
shot procs
```

额外的等待允许实时样本积累；它们不会使进程名、PID 或使用率变得确定。

## 另见

- [Scripts](index.md)：运行脚本、语法和时序。
- [Harness Commands](harness.md)：截图和确认对话框。
- [Control Commands](control.md)：状态、菜单和系统检查。
- [Profile Blocks](profile.md)：记录所选进程。
- [Remote Hosts](remote.md)：附着列出进程的主机。
- [Debugging](../guides/debugging.md)：从脚本驱动窗口。
