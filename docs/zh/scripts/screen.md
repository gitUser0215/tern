# 屏幕区块

`screen` 打开某个主机显示的视图，并驱动其显示器选择、尺寸模式和主机
输入。用它来截取屏幕共享布局，或在不于工具栏中寻找控件的情况下演练
远程输入。

## 打开与显示模式

| 命令 | 作用 |
| --- | --- |
| `screen open` | 在获得焦点的窗格旁打开一个屏幕区块并聚焦它；没有打开的标签页时，创建自己的标签页。 |
| `screen display <id>\|main` | 共享指定的显示器，或主机的主显示器。 |
| `screen fit` | 将显示适配到区块内，可缩小但绝不放大。 |
| `screen actual` | 每个设备像素显示一个帧像素，可滚动。 |
| `screen control on\|off` | 启用主机输入，或使区块仅可查看。 |

新区块共享当前主机的主显示器，适配显示，控制开启。除 `open` 外的每个
命令都需要一个获得焦点的屏幕区块；否则会以 `no screen block has focus`
失败。显示器 ID 来自 `tern ctl state` → `screen_blocks[].displays`。
`main` 选择默认显示器，而不是字面上的显示器 ID。显示器选择和模式在
查看同一区块的多个窗口之间共享。

`open` 等待首帧显示满 250 ms 真实时间，或等待共享失败，然后落定 300 ms
应用时间。`display`、`fit` 和 `actual` 使用下面的输入等待规则等待主机的
下一帧。`control` 只落定 300 ms 应用时间；它不等待帧，也不等待权限批准。

在 `screen_blocks` 中，`chosen` 记录请求的显示器（`main` 时为 `null`）；
`display` 和 `display_name` 描述实际的显示器。`actual` 和 `control`
记录选中的模式。`frame` 和 `fit` 报告帧尺寸和适配尺寸，`frames` 统计
已显示的帧数。

## 主机输入与等待

| 命令 | 作用 |
| --- | --- |
| `screen click <x> <y>` | 在显示自身像素的浮点坐标处发送一次主按钮点击。 |
| `screen key <name>` | 按下并释放一个受支持的键，不带修饰键。 |
| `screen type ["<text>"]` | 以输入法提交方式发送文本；省略文本时发送空字符串。 |
| `screen wait` | 等待主机绘制最后发送的输入。 |

键名为小写 `a`–`z`、`0`–`9`、`enter`、`escape`、`backspace`、
`tab`、`space`、`left`、`right`、`up` 和 `down`。其他名称会导致解析
失败；`screen key` 中没有修饰键组合。坐标是显示像素，不是窗口坐标，
在 Fit 模式下含义不变。`type` 将剩余的词作为文本消费；包含空格的文本
要加引号。其他命令消费其必需参数并忽略多余的词。缺失显示器 ID、无效的
控制值以及非数字或缺失的点击坐标会导致解析失败。

`click`、`key` 和 `type` 需要一个开启控制的实时共享连接；否则会以
`the screen block isn't sharing with control` 失败。这些命令和 `wait`
会等待在上次输入之后有一帧到达，并且 250 ms 真实时间内没有显示新帧。
如果主机什么都不绘制，它们会在两秒真实时间后结束。共享失败也会结束
等待。没有挂起的输入时，`wait` 使用首帧规则。每次帧等待之后都会落定
300 ms 应用时间；测试台的 20 秒超时仍然适用。等待完成并不证明捕获或
输入成功了：请检查 `screen_blocks[].failure` 和 `input_refused`。
`connected` 报告实时连接，`cursor` 报告主机是否提供了光标形状。

## 无头运行与主机权限

无头运行使用合成的测试图案，而不是捕获或驱动真实桌面。它包含编辑器、
滚动器和照片窗口，并标记输入以便截图。要在无头运行之外使用它，请在
屏幕主机的环境中设置 `STENCIL_SCREEN_SOURCE=synthetic`。对于本地守护
进程，这必须是守护进程启动时的环境，而不仅仅是已连接窗口的环境。

真实屏幕托管在 macOS、Windows 和 Linux 上受支持；iOS 和 Web 查看者
可以查看远程主机的屏幕，但不能托管自己的屏幕。macOS 需要为守护进程的
应用授予"屏幕录制"权限以进行捕获，授予"辅助功能"权限以进行输入。
Wayland 会针对每个会话通过桌面门户请求；门户选择显示器并允许远程控制。
X11 不请求任何权限。Windows 无法向更高完整性级别的窗口（例如提权的
程序）注入输入。捕获失败出现在 `failure` 中；输入拒绝出现在
`input_refused` 中，即使控制已启用。

这遵循屏幕输入黄金测试：点击合成编辑器、在共享画布中输入，并在捕获
之前发送一次文本提交。

```text
ready
screen open
screen click 300 200
click .sc-canvas
type hello
screen type "!"
screen wait
shot screen-input
```

## 另请参见

- [脚本](index.md)：语法、运行脚本和时序。
- [远程主机](remote.md)：连接到要共享其屏幕的主机。
- [测试台命令](harness.md)：窗口输入和截图。
- [控制命令](control.md)：检查 `state`。
- [调试](../guides/debugging.md)：驱动正在运行的窗口。