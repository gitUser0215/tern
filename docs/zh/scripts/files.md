# 文件窗格

`files` 驱动 Tern 区块旁的目录树：它的根、展开的文件夹、选择、筛选和
实时更新。用它来浏览真实的文件夹，或把窗格置为可重复的状态，以便截图、
观察加载状态和测量大树。

## 窗格与根

| 命令 | 作用 |
| --- | --- |
| `files show` | 打开文件窗格。 |
| `files hide` | 关闭文件窗格。 |
| `files toggle` | 在打开和关闭之间切换窗格。 |
| `files focus` | 将键盘焦点交给文件窗格。 |
| `files root <path>` | 打开窗格，并把当前标签页的根固定到一个本地路径。 |
| `files follow` | 移除当前标签页的固定，使根重新跟随获得焦点的区块。 |
| `files width <px>` | 以像素设置窗格宽度。 |

包含空格的路径要加引号。`root` 不要求目录可读：不可读或缺失的根会
显示为窗格错误，而不是让命令失败。宽度接受 0 到 65535 的整数；缺失或
无效的值会导致解析失败。固定是按标签页的。

除行列表和筛选文本外，命令只消费所示的参数；多余的词会被忽略。
缺失必需的路径会导致解析失败。

`tern ctl state` 在 `files` 下报告这些变化：`shown`、`focused`、
`width`、`root`、`host`、`pinned` 和 `error`。没有根时，该条目只有
`shown` 和 `root: null`。

## 行与筛选

| 命令 | 作用 |
| --- | --- |
| `files expand [<rel> …]` | 打开指定的文件夹，包括其列表尚未到达的祖先。 |
| `files collapse [<rel> …]` | 关闭指定的文件夹。 |
| `files select [<rel> …]` | 用第一行替换选择，然后依次将每个后续行切换进或切换出选择。 |
| `files cursor [<rel> …]` | 依次单独选中每个指定的行；最后一个成为光标和唯一选择。 |
| `files reveal <rel>` | 打开窗格，显示相对路径并聚焦这些行。 |
| `files filter [<query> …]` | 打开筛选并设置其文本；没有词或 `""` 会清除它。 |

路径相对于显示的根。`expand` 可以请求尚未列出的路径，并安排它们在
列表到达时打开。其他行命令在路径未列出时会失败；如果行未显示，
`select` 和 `cursor` 也会失败，例如在折叠的文件夹内。非空的行操作
需要有根。空的参数列表会被接受，并保持选择不变。选择命令在选中任何
内容时会聚焦这些行。

筛选词用空格连接，因此 `files filter "view rows"` 和
`files filter view rows` 设置相同的查询。

检查 `files.visible`、`rows` 和 `loaded` 以了解树，检查 `cursor` 和
`selected` 以了解选择。`visible` 最多包含 200 行，深度以缩进表示；
`selected` 最多包含 64 个路径。`files.filter` 报告查询、匹配数和索引数、
完成标志以及耗时。当存在行池时，`files.pool` 报告可见行范围、滚动位置
和延迟工作。

## 生成的夹具与性能

这些夹具构建在临时目录中，而不是从源码树的夹具文件夹读取。每次构建
都有自己的目录。夹具会打开窗格、更改获得焦点的区块的工作目录，并在其
有 shell 时向该 shell 发送 `cd`。如果没有获得焦点的区块，或创建夹具
失败，它会失败。固定的根仍然优先；如有必要，先使用 `files follow`。
当下一步需要 shell 提示符时，之后使用 `ready`。

| 命令 | 作用 |
| --- | --- |
| `files fixture small` | 构建混合文件类型、点文件、紧凑的文件夹链，以及在 Unix 上的一个目录符号链接。 |
| `files fixture git` | 构建一个包含已修改、已暂存、未跟踪、冲突和已忽略文件的仓库，提交日期固定。 |
| `files fixture wide` | 在 `wide` 内构建 10000 个文件，外加一个根 README。 |
| `files fixture deep` | 构建一条嵌套的紧凑链和适合三级粘性标题堆叠的文件夹。 |
| `files fixture denied` | 构建小树外加 `locked/secret.txt`；在 Unix 上移除访问 `locked` 的权限。 |
| `files fixture empty` | 构建一个空目录。 |
| `files fixture synth [<n>]` | 构建一棵平衡树，使用每层 32 个条目的文件夹，文件之前最多三层文件夹。 |
| `files model <n>` | 用一个合成的打开文件夹和文件替换根的内存列表，不写入磁盘。 |

`synth` 接受一个可选的非负计数。缺失或无法解析的计数会变成 0，构建器
至少使用 1。其他夹具名称也接受可选计数，但不使用它。未知的夹具名称会
失败。Git 夹具需要一个可用的 `git` 可执行文件。denied 夹具的权限更改和
small 夹具的符号链接仅限 Unix；权限失败取决于运行 Tern 的用户。

`model` 需要一个根和一个非负整数计数。它创建
`min(100, max(1, n))` 个名为 `dir000`、`dir001`、… 的文件夹，每个包含
`n / folder-count` 个文件，向下取整。文件每第七个使用 `.md`，其余使用
`.rs`。所有文件夹都展开，选择被清除；0 产生一个空文件夹。磁盘列表
随后可以替换这棵合成树。

夹具结果出现在 `files.root`、`repo`、`error`、`visible` 和 `loaded` 中。
对于大树，除了 `rows` 和 `loaded` 之外，还检查 `files.mem`、
`firstRowsMs`、`lastListMs`、`status`、`filter` 和 `pool`。

## 磁盘变化与实时更新

| 命令 | 作用 |
| --- | --- |
| `files touch <rel>` | 创建父目录并写入一个空文件，截断已存在的文件。 |
| `files rm <rel>` | 删除一个文件或递归删除一个目录。 |
| `files storm <n>` | 在根下创建从 `storm/f0` 到 `storm/f<n-1>`。 |
| `files hold` | 扣住列表应答，以保持加载状态可见。 |
| `files release` | 释放扣住的应答并处理可用的回复。 |
| `files poll` | 从监视切换到轮询，显示 "Not live" 状态。 |
| `files watch` | 重新启用监视。 |
| `files wait` | 等待直到没有待处理的列表、状态、筛选或操作工作。 |

**磁盘命令会更改当前根下的真实文件。** 测试它们时请使用生成的夹具。
它们需要一个根，并在文件系统错误时失败；`rm` 在路径缺失时失败。
`storm` 接受一个非负整数计数，并且不会移除更早一次 storm 留下的文件。
这些命令执行本地文件系统操作，即使窗格显示的是远程根；它们是为本地
夹具设计的。

命令会等待待处理的文件工作落定，然后将脚本时间推进 350 ms。`touch` 和
`rm` 使用 600 ms；`storm` 使用 1000 ms。等待真实工作受脚本的 20 秒超时
限制。被扣住的窗格即使还有工作也算已落定，因此 `files wait` 不会释放
扣住的应答，也不会在它们上阻塞。`release` 恢复正常的落定。这一族命令
没有仅限桌面或仅限无头的限制。

`files.pending` 反映正在进行的工作；在扣住期间它可能保持为 true。
`files.live` 反映监视状态。`events` 和 `relists` 统计监视器事件和
重新列表次数，而 `lastListMs` 记录列表时间。扣住标志没有单独的状态字段。

## 示例

一个带有嵌套文件夹和选中已更改文件的 Git 夹具，如文件布局场景中所用：

```text
ready
files fixture git
ready
files expand src src/view
files select src/view/rows.rs
files wait
shot files-git-selection
```

一个带匹配项、随后一个无匹配项的筛选，来自文件筛选场景：

```text
ready
files fixture small
ready
files filter "vfr"
files wait
shot files-filter
files filter "zzqx"
files wait
shot files-filter-none
```

## 另请参见

- [脚本](index.md)：语法、时序和运行脚本。
- [文件区块](file.md)：在区块中打开和编辑文件。
- [远程主机](remote.md)：浏览已连接的主机。
- [测试台命令](harness.md)：键盘输入和截图。
- [调试](../guides/debugging.md)：从脚本驱动窗口。