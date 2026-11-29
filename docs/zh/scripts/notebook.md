# Notebook 区块

`notebook` 命令可以打开和编辑 Jupyter notebook、用真实内核运行其单元格，
并驱动搜索、补全和 notebook 面板。用它们来检验 notebook 编辑或捕获真实的
执行结果。它们仅在桌面构建中可用，在 iOS 或 Web 上不可用。

## 打开与选择

| 命令 | 作用 |
| --- | --- |
| `notebook fixture <name>` | 把 notebook fixture 中的 `<name>.ipynb` 复制到一个临时文件夹，并在焦点窗格旁打开它。 |
| `notebook new` | 在一个新的临时文件夹中创建一个 notebook。 |
| `notebook open <path>` | 使用通常的打开放置方式打开一个已有的 notebook。 |
| `notebook select <n>` | 单独选中单元格 `<n>` 并进入命令模式。 |
| `notebook edit` | 在活动单元格上进入编辑模式。 |
| `notebook command` | 返回命令模式。 |
| `notebook type <text>` | 在正在编辑的单元格的光标处插入文本；`\n` 变成换行。 |

单元格编号从零开始。选择超出范围的单元格会失败，并报告该 notebook 的
单元格数量。除非某个单元格正在被编辑，否则输入会失败。除打开类命令和
`wait` 之外，命令都需要一个获得焦点的 notebook 区块；否则它们会以
`no notebook block has focus` 失败。

Fixture 来自 `crates/tern/goldens/fixtures/notebook`。Fixture 是重新复制
的，临时检查点会被移除；编辑它不会改变已提交的 fixture。缺失的 fixture 和
文件系统错误会使命令失败。`new` 会重新创建其特定于进程的临时目录，因此它
不是保留先前工作的办法。

打开类命令会等待 notebook 的工作稳定下来，然后允许 300 ms 的应用时间用于
绘制。检查 `tern ctl state` → `notebook_blocks[]` 中的 `path`、`phase`、
`focused`、`mode`、`active`、`selected` 和 `editing`。加载失败会出现在
`phase` 中；稳定本身并不断言加载成功。如果 notebook 未加载，选择会失败。

## 编辑单元格

| 命令 | 作用 |
| --- | --- |
| `notebook insert above\|below [code\|markdown\|raw]` | 在所选内容的上方或下方插入一个单元格；默认种类是 `code`。 |
| `notebook kind code\|markdown\|raw` | 改变所选单元格的种类。 |
| `notebook delete` | 删除所选单元格。 |
| `notebook undo` | 撤销一次 notebook 编辑。 |
| `notebook redo` | 重做一次已撤销的 notebook 编辑。 |
| `notebook move up\|down` | 把所选单元格上移或下移。 |
| `notebook merge` | 合并所选单元格；当只选中一个时，把活动单元格与下一个单元格合并。 |
| `notebook split` | 在光标或选区边界处拆分正在编辑的单元格；继续编辑最后一部分。 |
| `notebook collapse input\|output` | 切换所选单元格输入或输出的可见性。 |
| `notebook clear [all]` | 清除所选单元格的输出，带 `all` 时清除每个单元格的输出。 |
| `notebook save` | 保存 notebook。 |

`split` 在编辑模式之外什么也不做。没有后继单元格的合并同样什么也不做。
这些编辑命令会稳定 300 ms 的应用时间；它们不会等待内核执行完成。

检查 `notebook_blocks[].dirty`、`can_undo`、`can_redo` 和 `cells`。每个
单元格报告其 `index`、`kind`、`source`（前 80 个字符）、`lines`、
`edited`、`outputs`、`input_hidden` 和 `output_hidden`。保存会反映在
`dirty` 上。

## 执行与内核

| 命令 | 作用 |
| --- | --- |
| `notebook run [all\|<n>]` | 默认运行所选单元格，带 `all` 时运行所有单元格，或运行单元格 `<n>`。 |
| `notebook interrupt` | 中断内核。 |
| `notebook restart` | 重启内核，不弹出确认提示。 |
| `notebook wait` | 等待每个 notebook 的加载、执行、内核启动和待处理的面板工作稳定下来。 |

执行使用真实内核及其已安装的环境，而不是预置的输出。如果该单元格不存在，
`run <n>` 会失败。`run`、`interrupt` 和 `restart` 在派发之后只允许 300 ms
的应用时间；在对结果做断言或截取已完成输出的截图之前，请在其后跟上
`notebook wait`。

`wait` 不需要 notebook 焦点。打开类命令使用同样的等待：它覆盖所有
notebook 区块，而不只是获得焦点的那个，并在 20 秒真实时间后放弃。它不
要求内核已经启动，也不等待补全、工具提示或 Help 请求；那些由它们自己的
命令完成。

State 会暴露 `notebook_blocks[].python` 和 `kernel`，以及每个单元格的
`state`（`idle`、`queued` 或 `running`）、`count`、`prompt`、`outputs` 和
`took_ms`。命令稳定下来并不等于断言所执行的代码成功了；请检查输出。

## 查找与替换

| 命令 | 作用 |
| --- | --- |
| `notebook find <text> [replace <text>]` | 打开 notebook 搜索，可选地设置其替换文本。 |
| `notebook find-next` | 移动到下一个匹配项。 |
| `notebook find-previous` | 移动到上一个匹配项。 |
| `notebook replace [all]` | 替换当前匹配项，带 `all` 时替换所有匹配项。 |
| `notebook find-close` | 关闭查找栏。 |
| `notebook find-option case\|word\|regex\|outputs` | 切换区分大小写、全词匹配、正则表达式或搜索输出。 |

搜索和替换文本接受 `\n` 表示换行。每个都是一个词：带空格的文本要加引号
（`notebook find "total population" replace count`）；`replace ""` 设置一个
空替换。选项是切换而不是设置某个值。这些命令会稳定 300 ms 的应用时间。

`notebook_blocks` 中没有专门的查找栏字段。使用可见的查找栏来检查搜索状态；
替换的改动会出现在 `dirty` 和 `cells[].source` 中。

## 面板与内核辅助

| 命令 | 作用 |
| --- | --- |
| `notebook sheet contents\|properties\|variables\|help\|none` | 显示一个 notebook 面板，或用 `none` 隐藏它。 |
| `notebook complete` | 在正在编辑的代码单元格的光标处请求内核补全，并等待答案。 |
| `notebook accept` | 接受打开的补全列表中选中的条目。 |
| `notebook inspect` | 在正在编辑的代码单元格中请求内核检查；重复执行会展开工具提示。 |
| `notebook help <name>` | 为某个名称打开 Help 面板，并等待内核帮助。 |

在 Tab 会缩进的地方 `complete` 会失败：先编辑一个光标前有文本的代码单元格。
如果没有打开的补全列表，`accept` 会失败。除非正在编辑代码单元格，否则
`inspect` 会失败。

`complete`、`inspect` 和 `help` 会等待所有 notebook 稳定下来，并等待待处理
的补全、检查和 Help 请求完成，然后允许 300 ms 的应用时间用于绘制。它们的
真实时间等待在 20 秒后失败。`sheet` 和 `accept` 只稳定 300 ms；当
Variables 的内核工作重要时，请在打开它之后使用 `notebook wait`。

State 会暴露 `notebook_blocks[].sheet`、`completion`、`tooltip` 和 `help`。

## 示例

运行已提交的执行 fixture 并捕获其结果，如 `notebook-run` 场景所示：

```text
size 1200 800
ready
notebook fixture run
zoom
notebook run all
notebook wait
shot notebook-run
```

搜索 tour fixture、切换正则匹配，然后关闭搜索，使用 `notebook-find` 中的
序列：

```text
ready
notebook fixture tour
zoom
notebook find df replace frame
notebook find-next
shot notebook-find
notebook find-option regex
notebook find (unclosed
shot notebook-find-regex
notebook find-option regex
notebook find-close
notebook select 0
notebook find kernel
shot notebook-find-markdown
```

## 另请参见

- [脚本](index.md)：语法、fixture 与计时。
- [测试工具命令](harness.md)：键盘输入与截图。
- [会话与区块](sessions.md)：聚焦和安排区块。
- [调试](../guides/debugging.md#driving-a-window-from-a-script)：用脚本驱动
  一个运行中的窗口。