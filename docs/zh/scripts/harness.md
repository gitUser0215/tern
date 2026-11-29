# Harness 命令

Harness 命令驱动窗口本身：输入、视口、时间、截图和模拟的系统事件。把它们与 Tern 命令一起使用，以重现用户交互、截取过渡过程，或提供无头窗口无法从操作系统收到的事件。

## 视口、时间与截图

| 命令 | 作用 |
| --- | --- |
| `size <W> <H> [scale]` | 以 CSS 像素设置视口；可选地设置无头设备缩放。 |
| `wait <MS>` | 让时间流逝，单位毫秒。 |
| `freeze-anims` | 停止文档时间线，包括计时器。 |
| `thaw` | 恢复停止的时间线。 |
| `motion-at <MS>` | 停止时间，并把每个运行中的动画定位到它自身运行的相应毫秒处。 |
| `shot <name>` | 写出一个 PNG 和对应的布局 JSON。 |
| `record start <name> [fps N] [speed X]` | 开始把窗口录制成 `<name>.mp4`。 |
| `record speed <X>` | 从下一帧起以另一个节奏录制。 |
| `record stop` | 完成视频并报告其路径、帧数、有多少帧发生了变化（`encoded`）、时长和大小。 |

省略 `scale` 会保留当前缩放。它必须为正；活动窗口会忽略它。`size` 会让调整尺寸落定；控制命令 `resize` 不会。`wait` 在无头时推进模拟时间，在活动窗口中等待真实时间。它不是等待 shell、文件或网络结果：那些请使用相关命令族的等待命令。在
[概览](index.md#timing) 中描述的真实工作等待会在 20 秒后失败。

`motion-at` 要求非负时间。如果中间的等待会结束某个动作，请把 `freeze-anims` 放在启动该动作的操作之前。
冻结的时间不会触发动作结束计时器。`shot` 的名称只能包含
ASCII 字母、数字、`_`、`.` 和 `-`，且不能为空。截图会写入
运行器的输出目录。

`record` 用于录制无头运行（`shot`、`serve`），需要 `PATH` 上有 `ffmpeg`。它按脚本时间的每 `X × 1000 / N` 毫秒取一帧，所以每次 `wait`、键入的按键、手势和落定都会按发生的样子显示：`fps` 默认 60（不超过 240 的整数），`speed` 默认 1，即实时。
更高的速度会做成延时（`speed 20` 把 20 秒播成一秒），
更低的是慢动作（`speed 0.25`）。等待真实工作的命令，例如
`run` 后跟 `expect`，会按真实节奏录制。视频放在
截图旁边，命名与它们类似（深色运行时带 `-dark`），并显示
聚焦文本字段的光标。与前一个完全相同的帧不会再次
编码：前一帧留在屏幕上，所以静止的窗口几乎不花什么代价，
`.mp4` 也是可变帧率。脚本结束会停止仍在进行的录制。
在 `serve` 中，命令之间的安静时间会被略去。录制期间调整窗口大小会使录制失败；同一时间只能有一个录制。

```text
size 1280 800
ready
record start palette-demo
palette theme
wait 600
key Escape
wait 400
record stop
record start steps fps 30 speed 10
run "for i in $(seq 1 20); do echo step $i; sleep 0.5; done"
expect "step 20"
record stop
```

状态：`viewport` 报告尺寸和缩放；`panes` 报告终端尺寸。
`melt` 报告正在播放的屏幕效果及其进度。`tern ctl state` 中没有通用的
动画时钟或截图字段；时钟信息用 `stats`，路径用截图的回复。

## 指针与滚动

| 命令 | 作用 |
| --- | --- |
| `move <X> <Y>` | 移动指针，包括按住按钮时。 |
| `down [X Y]` | 按下主按钮，可选先移动。 |
| `up [X Y]` | 释放主按钮，可选先移动。 |
| `click <X> <Y> [right\|middle] [ctrl] [meta] [alt] [shift]` | 用可选的辅助或中键及修饰键点击坐标。请求粘贴主选择的中键点击在 Linux 上会粘贴它，而无头时从会话自己的主选择粘贴。 |
| `click <selector> [right\|middle] [ctrl] [meta] [alt] [shift]` | 点击第一个匹配元素的中心。 |
| `dblclick <X> <Y> [right\|middle] [ctrl] [meta] [alt] [shift]` | 点击两次，第二次按下标记为双击。 |
| `dblclick <selector> [right\|middle] [ctrl] [meta] [alt] [shift]` | 双击第一个匹配元素。 |
| `hover <selector>` | 移动到第一个匹配元素的中心。 |
| `wheel <DX> <DY> [ctrl] [meta] [alt] [shift] [lines] [phase <phase>] [momentum <phase>]` | 在当前指针处滚动。 |

坐标是视口的 CSS 像素。没有坐标时，`down` 和 `up`
使用当前指针。点击修饰键和 `right` 可以按任意顺序出现在
末尾；如果选择器的最后一个词否则会被当成选项，请给它加引号。
点击和悬停选择器也可以跨多个不加引号的词，这些词会用空格连接。选择器必须
非空并且匹配某个元素。
`hover` 本身不等待工具提示：请在它后面跟上 `wait 700`。

滚轮增量默认是精确像素；`lines` 选择按行增量。
两个阶段默认都是 `none`。每个都接受 `none`、`began`、`changed`、
`ended`、`canceled` 或 `maybegin`；滚轮选项可以按任意顺序出现。
输入在送达之前会关闭打开的上下文菜单。

状态：`focused_element` 标识 DOM 焦点，`focused.selection` 报告
终端选择，`pane_drag` 报告窗格拖动。指针位置
和滚轮阶段不是状态字段；检查 `stats` 获取指针。

## 键盘与输入法

| 命令 | 作用 |
| --- | --- |
| `key <combo>` | 按下并释放一个按键组合。 |
| `keydown <combo>` | 只发送按键按下。 |
| `keyup <combo>` | 只发送按键释放。 |
| `type <text>` | 把文本键入聚焦元素。 |
| `preedit <text>` | 提供 IME 组合文本，光标在末尾。 |
| `commit <text> [combo]` | 提交 IME 文本，可选地带上结束组合的按键。 |
| `window-focus on\|off` | 让窗口获得或失去键窗口焦点。 |

文本和组合都是单个参数：含空格的文本要加引号。
键名使用 `Meta+k`、`Shift+Tab`、`Escape`、`ArrowLeft`、
`F1` 和 `[` 等形式。未知的键或修饰键会失败。`preedit ""` 结束组合。
带组合时，`commit` 在该键按下时提交，并把
该键继续传递，就像 IME 对 Enter、Tab 或 Escape 那样。`type` 发送字符输入，
而不是 shell 命令；`run` 负责命令及其提示符等待。

状态：`focused_element`、`focused`、`palette`、`find` 和 `file_blocks`
反映接收控制端的变化。没有单独的 IME 或
键窗口焦点字段。

## 手势与触摸

| 命令 | 作用 |
| --- | --- |
| `pinch <X> <Y> <scale> [steps N]` | 在该点锚定发送一个分阶段的捏合手势。 |
| `rotate <X> <Y> <degrees> [steps N]` | 发送一个分阶段的旋转，正值顺时针。 |
| `smart-magnify <X> <Y>` | 发送一个双指双击。 |
| `swipe left\|right [X Y] [discrete]` | 发送一个双指导航滚动，或一次离散的三指轻扫。 |
| `swipe up\|down [X Y] [discrete]` | 发送一个三指轻扫，可选离散。 |
| `swipe up\|down [X Y] [fingers] [to P] [hold]` | 把三根手指一起移动到指定进度。 |
| `swipe left\|right [X Y] fingers [to P] [hold]` | 把三根手指水平移动到指定进度。 |
| `force-click <X> <Y>` | 按下，发送 Force Touch 压力阶段 1、2、1，然后释放。 |
| `force-click <selector>` | 对第一个匹配元素执行 Force 点击。 |
| `touch down\|up <ID> <X> <Y>` | 放置或抬起一根触摸屏手指。 |
| `touch move <ID> <X> <Y> [steps N]` | 通过插值的步骤移动一根按住的手指。 |
| `touch cancel <ID>` | 取消一根按住的手指。 |

捏合缩放必须为正。捏合和旋转默认有八个变化
步骤；触摸移动默认一个。`N` 必须是 1 到
4294967295 之间的整数。手势步骤相隔一个 120 Hz 帧，所以回复等待的是
手势播放，而不是单独的真实工作超时。

轻扫使用当前指针，除非提供了点。水平
非离散的滚动轻扫会移动视口宽度的 60%，当没有任何东西滚动时
变成导航。手指轻扫默认进度为 1；`P` 必须在
`(0, 1]` 中。`hold` 会省略按住手势截图所需的结束事件。`discrete`
不能与 `fingers`、`to` 或 `hold` 组合。垂直手指轻扫也接受
显式的 `fingers` 词。Force 点击选择器遵循与点击选择器相同的规则，
但不接受按钮或修饰键选项。

触摸 ID 是 0 到 4294967295 之间的整数。第一个按下的手指
是主指针。对按住中的 ID 再次 `down`，或移动、抬起或
取消一个未按下的 ID，都会失败。长按是 `touch down`、
`wait 600`，然后 `touch up`。

状态：效果取决于接收界面（例如 `panes`、`pane_drag`、
`file_blocks`）。没有手势进度或触摸 ID 字段。

## 拖放

| 命令 | 作用 |
| --- | --- |
| `drop <X> <Y> [file PATH]... [text TEXT] [url URL]... [copy\|move\|link] [hold]` | 在坐标处发送一个进入的系统拖动。 |
| `drop <selector> [file PATH]... [text TEXT] [url URL]... [copy\|move\|link] [hold]` | 在第一个匹配项的中心发送一个进入的拖动。 |
| `drag-end [copy\|move\|link\|none]` | 结束一个拖出窗口的拖动。 |

一次 drop 必须至少携带一个文件、文本或 URL。文件和 URL 可以重复；
文本和操作只能出现一次。载荷选项、操作和
`hold` 可以按任意顺序出现。选择器是单个参数。默认
操作允许目标自行选择；指定一个则把来源限制为它。拒绝的目标
得不到 drop，命令会失败。回复报告
`at` 和选定的 `op`；`hold` 还会报告 `held: true` 并让拖动
保持悬停。下一次 `drop` 会把它移走。`drag-end` 默认 `none`（取消），
并且除非有外出的拖动正在进行，否则失败。

状态：打开的文件出现在 `file_blocks` 中；终端插入会出现在
接收终端中。没有通用的进入拖动状态字段；
`stats` 报告外出的拖动。基于 `file-drop-split` golden：

```text
size 1280 800
ready
drop 1230 450 file crates/tern/goldens/fixtures/files/sample.rs hold
wait 300
shot file-drop-split-over
drop 1230 450 file crates/tern/goldens/fixtures/files/sample.rs
file wait
shot file-drop-split
```

## 外观与无障碍偏好

| 命令 | 作用 |
| --- | --- |
| `appearance light\|dark` | 改变模拟的系统外观。 |
| `reduce-motion on\|off` | 让动画和过渡直接跳到它们的结束状态。 |
| `battery on\|off` | 机器使用电池供电（默认关闭）：只重绘的无尽动画（不透明度、颜色、阴影、滤镜）按 50 ms 节拍步进；动作保持流畅。活动时它会覆盖目标窗口的系统电源状态，直到该窗口关闭。 |
| `reduce-transparency on\|off` | 改变会话的减少透明度偏好。 |
| `increase-contrast on\|off` | 改变会话的增加对比度偏好。 |
| `differentiate-without-color on\|off` | 改变会话的无需颜色区分偏好。 |

这些影响会话，而不是全局操作系统设置或保存的 Tern 偏好。
无头的外观和无障碍更改会到达每个文档；活动输入则送往目标窗口。状态：`theme` 反映解析后的 Tern
外观。无障碍偏好标志没有专门的状态字段；
用 `shot` 或 `dump` 检查渲染结果。

## 文档、菜单与辅助技术

| 命令 | 作用 |
| --- | --- |
| `target <name>` | 把之后的输入和检查路由到指定的文档或活动窗口。 |
| `menu <id>` | 选择一个启用的上下文、菜单栏、Dock 或托盘动作。 |
| `menu-close` | 关闭打开的上下文菜单。 |
| `a11y click\|focus\|blur\|scroll-into-view\|scroll-up\|scroll-down\|scroll-left\|scroll-right\|show-context-menu\|expand\|collapse\|increment\|decrement <selector>` | 执行一个不带值的辅助技术动作。 |
| `a11y set-scroll-offset <selector> <X,Y>` | 设置滚动偏移。 |
| `a11y set-scroll-offset <selector> <X> <Y>` | 用分开的数字设置相同的偏移。 |
| `a11y set-text-selection <selector> <anchor,focus>` | 在字段中设置字符索引的选择端点。 |
| `a11y set-text-selection <selector> <anchor> <focus>` | 用分开的索引设置相同的选择。 |
| `a11y set-value\|replace-selected-text <selector> <text>` | 设置字段的值或替换其选中的文本。 |

`main` 是第一个文档。未知目标会失败并列出可用名称；
目标必须已经存在。从 `menus` 获取菜单 ID。未知或禁用的
菜单动作会失败；选择上下文动作会关闭该菜单。`menu-close`
在没有上下文菜单打开时失败。

动作的选择器是单个参数。如果匹配项未暴露、缺少所请求的动作
或不执行它，无障碍动作会失败。
无值动作拒绝多余的值。成对的值接受逗号或
空白分隔，包括带引号的成对值。文本动作也接受
多个不加引号、用空格连接的词；`""` 会清空值。

状态：`focused_element` 和接收特性的字段反映动作
结果。Tern 的 `menu` 字段是它自己的应用菜单，不是完整的原生菜单
列表；检查请使用 `menus` 和裸 `a11y`。Tern 的应用状态中没有目标
字段。

## 对话框与系统事件

| 命令 | 作用 |
| --- | --- |
| `dialog [ID] open <PATH>...` | 用一个或多个路径回答待处理的文件选择器。 |
| `dialog [ID] save <PATH>` | 用一个路径回答待处理的保存对话框。 |
| `dialog [ID] cancel` | 取消待处理的对话框。 |
| `dialog [ID] button <N> [checked\|unchecked]` | 选择消息框按钮，可选地设置其复选框状态。 |
| `haptic-reply [ID] submitted` | 确认待处理的触感请求。 |
| `haptic-reply [ID] unsupported` | 报告不支持触感。 |
| `haptic-reply [ID] failed <message>` | 报告触感失败。 |
| `notification-click <ID> [action]` | 点击已发布的通知或其操作按钮。 |
| `global-shortcut <accelerator>` | 按下已注册的全局快捷键。 |
| `open-files <PATH>...` | 发送系统打开文件的请求。 |
| `open-url <URL>` | 发送系统打开 URL 的请求。 |
| `second-instance [arg...]` | 传递来自第二次启动的参数。 |
| `power suspend\|resume\|lock\|unlock` | 发送电源或会话变更事件。 |
| `share-finish [service\|cancel]` | 完成或取消显示的分享界面。 |

`dialog`、`haptic-reply` 和 `share-finish` 仅限无头。活动窗口
需要它的原生对话框、触感后端或分享界面。这些
命令回答已经待处理的请求；它们不会等待请求出现。
没有 `ID` 时，对话框和触感回复回答最旧的待处理请求。
从 `system` 获取 ID 和待处理请求。对话框按钮索引从
零开始。请求不存在、答案类型错误、按钮不可用或路径对
单文件选择器来说过多都会失败。保存待处理的文件保存请求
会写入文件。触感的 `submitted` 回复确认提交，而不是
物理送达；只有 `failed` 接受消息。

通知点击对未知通知或动作会失败。全局
快捷键使用诸如 `CmdOrCtrl+Shift+K` 的加速键语法，除非
已注册否则失败。`open-files` 至少需要一个路径。第二实例事件
携带接收进程的工作目录；无头的 `--open-url` 和
`--open-file` 参数也会产生各自的打开事件。电源
更改会到达所有无头文档。分享完成默认 `cancel`，
在没有分享界面显示时失败。

状态：系统请求和注册不是 `tern ctl state` 字段；
对话框、触感、通知、快捷键和分享请使用 `system`。
应用效果会出现在相应字段中，例如 `file_blocks` 和
`tabs`。

## Web 视图与拼写

| 命令 | 作用 |
| --- | --- |
| `webview <selector> title <text>` | 报告嵌入页面的标题。 |
| `webview <selector> url <URL>` | 报告它显示的地址。 |
| `webview <selector> loading <P>` | 报告从 0 到 1 的加载进度。 |
| `webview <selector> failed <message>` | 报告加载失败。 |
| `webview <selector> history <true\|false> <true\|false>` | 报告是否存在后退和前进历史。 |
| `webview <selector> focus on\|off` | 报告页面的键盘焦点。 |
| `webview <selector> new-window <URL>` | 报告页面请求新窗口。 |
| `webview <selector> inspector-page <URL>` | 报告页面把 Web 检查器作为此地址上的页面提供。 |
| `webview <selector> inspector-unavailable <message>` | 报告页面的 Web 检查器在何处打开，而不是为用户打开它。 |
| `webview <selector> security-key` | 报告页面的安全密钥或通行密钥（WebAuthn）请求被引擎拒绝。 |
| `webview <selector> media-blocked <hint>` | 报告页面的音频或视频无法在引擎中加载，以及用户可以做什么。 |
| `spelling [WORD[=GUESS,...]...]` | 把这些词标记为拼写错误，并可带替换建议。 |
| `spelling off` | 关闭拼写检查。 |

Web 视图选择器是单个参数，必须匹配带 web
视图的元素。文本、URL 和失败载荷都是单个参数。这些命令
报告页面事件；它们不导航，也不等待真实页面。无头
窗口没有页面，所以脚本以这种方式提供它们的报告。浏览器
报告没有专门的 `tern ctl state` 字段；用
`tree` 或 `dump` 检查它们的工具栏。文件 web 视图影响 `file_blocks`。`stats` 列出嵌入的
web 视图。

拼写匹配不区分大小写。没有参数时，`spelling`
不标记任何东西。无头会话以这个空字典开始；活动
窗口用它替换平台拼写检查器。建议会出现在
字段的上下文菜单中。没有拼写字典状态字段；
请检查该字段或其菜单。基于 `browser-toolbar` golden：

```text
ready
browser open "example.com"
webview ".tn-pane.on .kit-web-page" url "https://example.com/"
webview ".tn-pane.on .kit-web-page" title "Example Domain"
webview ".tn-pane.on .kit-web-page" history true false
webview ".tn-pane.on .kit-web-page" loading 1
browser address
shot browser-toolbar
```

## 另见

- [脚本](index.md)：运行、引用、计时和 fixtures。
- [控制命令](control.md)：检查、时钟和系统状态。
- [终端与窗格](terminal.md)：shell 命令和提示符等待。
- [文件区块](file.md)：文件编辑和文件就绪。
- [浏览器区块](browser.md)：打开和控制浏览器区块。
- [调试](../guides/debugging.md#driving-a-window-from-a-script)。