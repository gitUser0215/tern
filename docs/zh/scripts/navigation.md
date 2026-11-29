# 标签页与导航

这些命令安排标签页和窗格、改变它们的 chrome，并驱动样式和路径选择器。用它们来搭建工作区、截取导航状态，或在不逐层点击菜单的情况下移动窗格。

## 标签页与 chrome

| 命令 | 作用 |
| --- | --- |
| `tabs [horizontal\|vertical\|toggle]` | 设置标签页方向，省略时切换它。 |
| `tabs autohide on\|off` | 在窗口边缘隐藏或保留垂直标签栏。 |
| `filter ["<query>"]` | 设置垂直标签列表的过滤器；省略查询以清除它。 |
| `status-bar [on\|off]` | 显示或隐藏状态行；省略则切换。 |
| `pane-headers never\|split\|always` | 不显示窗格头部、仅在拆分的标签页中显示头部，或在每个窗格上显示头部。 |
| `style rail\|float\|tiles\|studio\|glass\|clear\|solid\|islands\|compact` | 保留一个布局、材质或密度选择。 |
| `cross-session-click switch\|stay` | 让对另一个会话标签页的单次按下切换到它，或保持当前会话。 |

`tabs` 的落定时间为 900 ms，包括标签页的移动。其他命令
落定 450 ms。`style` 的选择不区分大小写，只改变所选
类别。使用 `cross-session-click stay` 时，双击或
显式选择仍然会切换会话。

状态暴露 `tab_orientation`、`status_bar`、`pane_headers`、`layout`、
`material` 和 `density`。`pane_headers` 使用标签 `Never`、`When
split` 和 `Always`。过滤器、自动隐藏或跨会话点击设置没有专门的状态字段；
用 `tree` 或 `dump` 检查可见列表，用 `sessions` 检查会话选择。

## 选择器与路径

| 命令 | 作用 |
| --- | --- |
| `interface-style` | 打开“更改界面样式”。 |
| `picker up\|down [<n>]` | 按行数移动打开的选择器的高亮，预览样式选择。 |
| `picker enter` | 选择高亮的行；在插件的 `cx:prompt` 中，用字段的文本作答。 |
| `picker split` | 用拆分动作选择，类似 Command–Enter。 |
| `picker esc` | 取消选择器，恢复未提交的样式预览；插件的问题作答为 `nil`。 |
| `goto ["<path/query>"]` | 在聚焦窗格的目录处打开“转到目录”。 |
| `insert-path ["<path/query>"]` | 在聚焦窗格的目录处打开“插入路径”。 |

行数默认为 1。它是有符号整数：负值反转方向，零则让高亮
留在原处。步进会在各行之间环绕。没有打开的选择器时 `picker` 失败；没有匹配行时选择
什么也不做。

在路径查询中，斜杠分隔的段会像键入 `/` 那样向下深入；
最后一段是模糊查询。省略查询时以空过滤器开始。
`goto` 列出目录；选择会在聚焦窗格的主机上打开新标签页，或用 `picker split` 拆分。`insert-path` 也会列出文件，
并把选定的路径插入原窗格的光标处。选择
父级行会向上移动，而不是关闭选择器。

两个路径命令在没有窗格聚焦时都会失败。它们以真实时间等待
目录列表和后台遍历，然后落定 450 ms。脚本的
20 秒真实工作超时适用。其他选择器命令落定
450 ms；选择目录本身不会等待 shell 提示符，
所以在新 shell 中运行命令之前请使用 `ready`。这些命令
也能在远程主机上浏览；它们不限于桌面。

关闭时状态中的 `picker` 为 null。打开时它报告 `mode`、`query`、
`dir`、`rows`、`walked` 和 `selected`。样式选择器使用模式 `style`；
路径选择器使用 `goto` 和 `insert`；插件的 `cx:pick` 和 `cx:prompt`
使用 `pick` 和 `prompt`。样式预览也会出现在 `layout`、
`material` 和 `density` 中。

```text
ready
goto ""
shot goto-dir
goto "crates/tern/"
shot goto-dir-descend
goto "crates/tern/srcview"
shot goto-dir-fuzzy
picker esc
insert-path "crates/tern/sessrs"
shot insert-path
picker enter
shot insert-path-typed
```

这是 `goto-dir` golden 中的导航序列，从检出目录的根运行。

## 移动窗格

| 命令 | 作用 |
| --- | --- |
| `drag-pane <n> [<m> left\|right\|up\|down\|center\|tl\|tr\|bl\|br]` | 开始拖动窗格 `n`，可选地悬停在窗格 `m` 的放置区上。 |
| `move-pane left\|right\|up\|down` | 把聚焦窗格向该方向移动。 |
| `move-pane tab <n> ["<session>"]` | 把聚焦窗格移到当前会话或指定会话中的第 n 个标签页。 |
| `move-pane new-tab` | 把聚焦窗格移入一个新标签页。 |
| `move-pane session "<session>"` | 把聚焦窗格移入该会话中的一个新标签页。 |

窗格编号按活动标签页中的阅读顺序从 1 开始。标签页编号在
目标会话内从 1 开始；会话名不区分大小写。
`center` 交换窗格；`tl`、`tr`、`bl` 和 `br` 把窗格浮动到目标的
左上、右上、左下或右下角。`drag-pane` 只
开始拖动并设置它的悬停浮层。用 harness 的
`drop <x> <y> text "tern-pane:<id>" move` 完成它，id 取自
状态中正在拖动的窗格，或用 `drag-end` 取消。

缺少窗格、标签页或命名会话会失败。移到某个标签页时，如果
窗格已在那里或属于另一主机则失败。移到某个会话时，如果它已经是
该标签页在目标会话中唯一的窗格，或目标
在另一主机上则失败。移到新标签页时，对标签页唯一的窗格会失败。三种
标签页/会话形式都要求有聚焦窗格，并在移动后保持
它聚焦。方向性移动没有这样的显式失败结果。所有
这些命令落定 450 ms。

状态中的 `pane_drag` 报告正在拖动的 `pane` ID 和 `over` 目标/区域，
没有拖动进行时为 null。移动会改变 `tabs`、`panes`、`focused`，
以及跨会话时的 `sessions`。

## 运行标签与标签页历史

| 命令 | 作用 |
| --- | --- |
| `running "<command line>"` | 让聚焦窗格报告某命令正在运行，而不真正启动它。 |
| `tidy` | 按窗格中的程序为活动标签页命名，聚焦窗格在前。 |
| `previous-tab` | 显示先前查看的标签页，必要时切换会话。 |

`running` 对于截取无头运行无法启动的程序的截图很有用。
它需要非空的命令行和聚焦的窗格。它改变
窗格的运行/忙碌状态，而不是它的终端输出。`tidy` 最多使用两个
不同的程序标签，用 ` · ` 连接；重命名标签页会替换那个
名称。没有先前的标签页仍打开时 `previous-tab` 失败；重复它
会回到你刚离开的标签页。这些命令落定 450 ms。

状态在 `focused.running`、`focused.busy` 和
`tabs`（`title`、`busy`、`active`）中反映这些变化；`sessions[].current` 反映会话
切换。没有单独的标签页历史字段。

```text
ready
running "btop"
tab new
running "claude"
split right
tab new
running "nvim notes.md"
split down
running "lazygit"
shot deck
tabs vertical
shot deck-vertical
```

这使用了 `deck` golden 中的程序标签和窗格设置。

## 另见

- [终端与窗格](terminal.md)：创建标签页、拆分和 shell 命令。
- [会话与区块](sessions.md)：创建和选择会话。
- [Harness 命令](harness.md)：输入、drop 和截图。
- [控制命令](control.md)：检查状态和可见树。
- [调试](../guides/debugging.md#driving-a-window-from-a-script)：对窗口运行
  脚本。