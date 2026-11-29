# 会话与区块

这些命令将标签页归入命名会话、在会话之间切换、保护工作不被关闭，并选择新的终端区块运行什么。用它们在脚本中搭建工作区，或为 agent 区块提供可预测的命令。

## 会话

| 命令 | 作用 |
| --- | --- |
| `session new [<name>]` | 创建一个会话，切换到它并打开其第一个标签页。 |
| `session switch <name>` | 切换到第一个名称匹配的会话，忽略 ASCII 字母大小写。 |
| `session rename <name>` | 重命名当前会话。 |
| `session close` | 请求关闭当前会话及其各标签页的程序。 |
| `session lock` | 切换当前会话的锁定。 |
| `session end-on-success` | 让聚焦区块在其程序以状态 0 退出后结束其会话，如同 `tern new … --end-on-success` 启动的会话。 |
| `sessions [<query>]` | 打开命令面板的「会话」范围，并填入查询。 |

含空格的名称和查询要加引号。省略或为空的新会话名称会产生一个唯一的随机双词名称。新会话启动时是未锁定的；其第一个标签页使用新标签页目录和 `new-blocks` 设置。显式名称不必唯一。切换到未知名称会以 `no session named …` 失败；切换和重命名需要非空名称。未知的 `session` 子命令会失败。`session close`、`session lock` 和 `session end-on-success` 不接受参数，尽管解析器会为它们忽略尾随的词。当前会话没有标签页时，`session end-on-success` 会以 `no focused block` 失败。被标记的区块以任何其他状态退出时仍会保留，其状态会显示，如同任何其他区块；在锁定的会话中，成功退出只会关闭该区块。

关闭当前会话会回到窗口在它之前显示的会话；当那些都不剩时，它会选择下一个会话，如果没有下一个会话则选择上一个。关闭唯一的会话会使其保留但没有标签页。锁定会拒绝关闭该会话、其标签页及其区块，显示 toast 而不是让脚本失败。再次切换锁定以解锁。确认和未保存数据的询问可能让会话保持打开；命令回复成功并不意味着它已关闭。

`session close` 和 `sessions` 在 450 ms 后结束，不等待对询问或命令面板选择的答复。其他命令按实际时间等待，直到可见的程序窗格处于提示符处或已结束，然后以 450 ms 结束。通常的 20 秒超时适用；繁忙的会话可能使切换到它超时。

在 `tern ctl state` 中，`sessions` 列出每个会话的 `name`、标签页数量和 `current` 标志。`tabs`、`panes` 和 `focused` 显示结果工作区。锁定不在状态中暴露。`palette` 持有切换器的查询，`palette_scope` 标识其范围。

## 关闭策略

| 命令 | 作用 |
| --- | --- |
| `confirm-close never\|running\|always` | 设置关闭区块、标签页、会话或窗口时何时询问确认。 |

默认是 `running`：当一个空闲 shell 之外的程序将结束时询问，包括正在运行的命令、编辑器或回合中的 agent。空闲 shell 和回合之间的 agent 会不加询问地关闭。`always` 每次都询问；`never` 跳过此确认。无效或缺失的值会失败。

这不会绕过锁定，也不会绕过关于未保存的数据库或笔记本数据的询问。使用 harness 的对话框命令来回答无头运行中的询问。该策略也适用于退出。它不在 `tern ctl state` 中暴露；在回答后观察受影响的 `sessions` 和 `tabs`。设置它使用与上述相同的提示符等待和 450 ms 结束。

## Shell 与 agent 区块

| 命令 | 作用 |
| --- | --- |
| `block shell\|agent` | 打开显式选择的区块类型并聚焦它。 |
| `agent-command <command>` | 设置未来 agent 区块通过登录 shell 运行的命令。 |
| `new-blocks shell\|agent` | 选择新标签页和分屏打开的区块类型。 |

shell 区块在聚焦窗格旁打开，位于其目录中；没有打开的标签页时，它会得到自己的标签页。Agent 区块遵循 agent 摆放偏好：默认向右分屏，可选新标签页或替换该标签页中唯一的空闲 shell。显式的 `block` 命令忽略 `new-blocks`。

新标签页和分屏默认使用 `shell`。默认的 agent 命令是 `omp`；为截图设置一个确定性的命令，而不是依赖已安装的 agent。更改 `agent-command` 不会重启现有区块。它需要非空文本。`block` 和 `new-blocks` 只接受 `shell` 或 `agent`；缺失、多余或无效的词会失败。

这些命令按实际时间等待可见的程序窗格处于提示符处或已结束，然后以 450 ms 结束，具有通常的 20 秒超时。让程序保持繁忙的命令因此可能超时。这一组命令都没有仅限桌面或仅限无头的使用限制。

状态会在 `tabs[].panes`、`panes` 和 `focused` 中显示新区块（包括其 `label`、`running`、`prompt` 和 `error`）。配置的 agent 命令和新区块类型都不会直接在 `tern ctl state` 中暴露。

## 示例

创建会话并筛选切换器，如同 sessions 黄金测试：

```text
ready
session rename "tern"
tab new
session new "website"
tab new
tab new
session new
run "printf 'deploying…\\n'"
session switch "website"
shot sessions-tabs
sessions "web"
shot sessions-filter
```

使用 blocks 黄金测试所用的确定性命令打开 shell 和 agent 区块：

```text
ready
agent-command "printf '\\033[1m✻ Agent\\033[0m ready in %s\\n\\n> ' \"$PWD\"; sleep 600"
block shell
block agent
ready
shot blocks
```

## 另请参见

- [终端与窗格](terminal.md)：标签页、分屏与提示符等待。
- [标签页与导航](navigation.md)：显示和导航会话标签页。
- [Harness 命令](harness.md)：回答对话框和截屏。
- [脚本](index.md)：语法、时序和控制端点。
- [调试](../guides/debugging.md)：从脚本驱动窗口。
