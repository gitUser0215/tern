# 画中画

`pip` 命令在活动标签页中创建并排列悬浮于某个拥有者区块之上的区块。用它们来捕获
浏览器卡片、聚焦与展开视图、堆叠的卡组，或一次拖动的落点，而不必依赖指针坐标。

## 创建与放置卡片

| 命令 | 作用 |
| --- | --- |
| `pip float [<corner>]` | 使聚焦的拆分区块悬浮在接管其空间的区块之上。 |
| `pip new [<corner>] ["<address>"]` | 在聚焦区块之上创建一个浏览器卡片。省略地址则打开一个空白浏览器。 |
| `pip corner [#<n>] <corner>` | 把卡片移到其拥有者的另一个角落。 |

角落有 `tl`、`tr`、`bl` 和 `br`。`float` 默认使用拥有者上最靠近该区块原中心的角落；
`new` 默认使用右下角。浏览器地址可以是 URL 或裸主机名，如 `example.com`；可选
角落之后的所有词构成地址。

`float` 在聚焦区块无法悬浮时失败：它需要另一个符合条件的区块来拥有它。创建浏览器
卡片需要一个可供悬浮其上的区块。

带 `[#<n>]` 的命令选择卡片在活动标签页列表中的从 1 开始的位置：`#1` 是最早的。在
脚本中给它加引号（`"#1"`），以免它被当作注释。没有编号时，命令选择聚焦的卡片，
否则选择最近被抬起的卡片。`#0` 无法读取；超过最后一张卡片的编号会以
`no picture in picture to act on` 失败。裸数字不是卡片选择器。

`tern ctl state` 在 `pips` 中暴露活动标签页的卡片：`id`、`owner`、`corner`、`slot`
和 `rect` 描述它们的放置。

## 聚焦、尺寸与停靠

| 命令 | 作用 |
| --- | --- |
| `pip focus [#<n>]` | 聚焦一张卡片，为交互而放大并压平它。 |
| `pip expand` | 在聚焦卡片的正常聚焦尺寸与填满其框架之间切换。 |
| `pip resize [#<n>] <w> <h>` | 根据卡片当前模式设置其一瞥尺寸或聚焦尺寸。 |
| `pip dock [left\|right\|up\|down]` | 让聚焦卡片回到其拥有者旁的拆分中；若没有聚焦的卡片，先选择默认卡片。 |

尺寸为非负整数 CSS 像素；显示中的卡片被约束在其框架内。一瞥尺寸与聚焦尺寸分别
存储。`expand` 在没有聚焦卡片时什么也不做。没有方向时，`dock` 在可用时恢复原来的
拆分位置，否则使用朝向卡片角落的那一侧。停靠会把卡片从 `pips` 中移除。

状态字段 `mode`、`size`、`focus_size`、`rect` 和 `stage_frame` 描述尺寸与呈现。
`mode` 为 `glance`、`focus`、`expanded` 或 `hidden`。

## 移动与释放

| 命令 | 作用 |
| --- | --- |
| `pip fling [#<n>] <vx> <vy>` | 将卡片从静止状态抬起，并以给定速度释放。 |
| `pip drag [#<n>] <dx> <dy> [steps <k>]` | 把已抬起的卡片按偏移移动，并保持其被握住。 |
| `pip release [<vx> <vy>]` | 释放被握住的卡片，除非两个分量都提供，否则使用拖动采样的速度。 |

偏移为整数 CSS 像素，速度为整数 CSS 像素每秒。x 正方向向右；y 正方向向下。拖动
默认 8 步；步数为正整数。用 `pip release 0 0` 无动量落地。落地可能改变角落、把
卡片重新绑定到另一个拥有者、停靠它，或把它收拢在边缘。

`drag` 和 `fling` 在所选卡片未显示时失败。除非有活动的拖动，否则 `release` 会以
`no picture in picture is held` 失败。落地会更新 `pips.owner`、`corner`、`stashed`
和 `flying`；`pip_commits` 统计已提交的落点手势。`pips` 中没有表示拖动进行中的
字段。

## 收拢、卡组与检查

| 命令 | 作用 |
| --- | --- |
| `pip stash [#<n>] left\|right` | 把卡片隐藏到指定边缘，留下一个标签页以便把它取回。 |
| `pip unstash [#<n>]` | 取回被收拢的卡片。 |
| `pip stash-all` | 在活动标签页中切换所有卡片的收拢与可见状态。 |
| `pip fan [#<n>]` | 展开所选卡片的角落卡组，并让指针在逻辑上仍位于其上方。 |
| `pip see [#<n>]` | 使一瞥卡片半透明且可穿透点击，就像在其上按住 Option。 |
| `pip menu [#<n>]` | 在卡片顶边附近打开其上下文菜单。 |

`see` 只影响一瞥卡片。移开指针或松开 Option 会清除穿透效果。`stash-all` 不需要
已选卡片。其他命令在没有可选卡片时失败。

状态字段 `stashed`、`tab`、`crowded`、`deck`、`slot` 和 `rect` 暴露收拢的标签页
与卡组布局。当已排布时，`deck` 为 `whole`、`peek<n>` 或 `hidden`。穿透效果和
已打开的菜单没有专门的 `pips` 字段；检查渲染树，或使用控制端点的 `menus` 命令。

## 时序与解析

这些命令可在无头场景和受控窗口中工作；没有一个是仅限无头运行的。它们会等待 650 毫秒
动画时间，`drag` 除外，它等待 50 毫秒并让卡片保持被握住。它们不等待浏览器页面加载，
也没有单独的实时超时。当捕获需要特定页面标题或 URL 时，使用 `webview` 报告。

一行必须精确匹配上述形式之一：缺少或多出一个词，或某个参数无法读取（角落、侧、方向、
卡片编号，或超出有符号 32 位整数的数字），都是错误，并会列出这些形式或该参数。
`new` 之后第一个不是角落的词属于地址的一部分。

## 示例

聚焦并展开一个浏览器卡片，如同 `pip-focus` 场景：

```text
ready
run "git log --oneline -30 --color=always"
split right
run "ls -G"
pip new br "example.com"
webview ".tn-pane.pip .kit-web-page" title "Example Domain"
focus left
wait 500
pip focus
wait 700
shot pip-focus
pip expand
wait 700
shot pip-expanded
```

把卡片拖到另一个窗格上以重新绑定它，如同 `pip-rebind` 场景：

```text
ready
run "ls -G"
split right
run "git log --oneline -12 --color=always"
split down
focus left
pip new br "example.com"
focus left
pip drag 640 -380 steps 12
wait 60
pip release 0 0
wait 700
shot pip-rebind
```

## 另见

- [浏览器区块](browser.md)：导航并检查浏览器卡片。
- [终端与窗格](terminal.md)：拆分并聚焦拥有者窗格。
- [测试工具命令](harness.md)：浏览器报告与动画捕获。
- [控制命令](control.md)：检查状态与菜单。
- [调试](../guides/debugging.md#driving-a-window-from-a-script)：从脚本驱动
  运行中的窗口。
