# 终端与窗格

这些命令驱动 shell、窗格分屏、标签页以及终端的外观。用它们来布置窗口、
等待输出、演示提醒指示器，或者在不运行产生某插件界面的程序的情况下重放
该界面。

## Shell 与等待

| 命令 | 作用 |
| --- | --- |
| `ready` | 等待活动标签页中每个可见的程序窗格到达其 shell 提示符或退出。 |
| `git-read` | 等待聚焦窗格的目录完成其 git 信息的读取。 |
| `link-read` | 等待指针下的路径完成其存在性检查。 |
| `run "<command>"` | 把命令和回车写入聚焦的 shell。把每个 `{fixtures}` 替换为文件 fixture 目录。 |
| `expect "<text>"` | 等待聚焦窗格中某一可见终端行上出现某个子串。 |
| `completing` | 等待补全弹层打开。 |

`run` 给输出 1.2 秒的真实时间，然后稳定 100 毫秒；它不会等命令结束。当完成
很重要时，用 `expect` 或 `ready` 跟上。`expect` 不会跨行搜索，也不会搜索屏幕
之外的回滚内容。`run` 在没有运行中的 shell 时失败；`expect` 在没有聚焦终端时
失败。空的活动标签页满足 `ready`，而没有聚焦窗格时 `git-read` 也算满足。
真实工作的等待在 20 秒后失败。

状态：`focused.prompt`、`focused.running`、`focused.last`、`focused.exited`
和 `focused.git` 描述该 shell；`term_link` 描述悬停的链接。没有单独的补全或
待处理等待字段。

## 窗格、标签页与菜单

| 命令 | 作用 |
| --- | --- |
| `split right\|down` | 水平或垂直拆分聚焦窗格。 |
| `close` | 关闭聚焦窗格。 |
| `zoom` | 切换聚焦窗格的缩放。 |
| `equalize` | 均匀化活动标签页的分屏。 |
| `focus left\|right\|up\|down\|next\|prev` | 聚焦相邻窗格，或在窗格之间循环。 |
| `resize-pane left\|right\|up\|down` | 移动分屏边界以调整聚焦窗格的大小。 |
| `tab new\|next\|prev\|close\|<n>` | 创建、循环、关闭或选择标签页；`<n>` 是从 1 开始的正整数。 |
| `rename "<name>"` | 重命名活动标签页。 |
| `palette [<query>...]` | 打开命令面板，给出参数时以该行剩余部分过滤（`palette reload settings`）。 |
| `find "<query>"` | 在聚焦窗格的回滚内容中打开搜索。 |
| `context pane\|tab` | 打开聚焦窗格的菜单或活动标签页的菜单。 |
| `layout rail\|float\|tiles\|studio` | 切换窗口布局。 |

布局名称不区分大小写。窗格和标签页操作在可见的 shell 提示符就绪后稳定下来；
因此新开的 shell 可能推迟下一条命令。这里的 `resize` 改变的是窗格，而不是
窗口的视口：`tern ctl resize W H` 见[控制命令](control.md)。

状态：`panes` 给出终端尺寸，`focused.id` 标识焦点，`tabs` 给出标题、窗格数、
活动与缩放标志，`decks` 描述排列方式。`layout`、`palette`、`palette_scope`、
`find` 和 `menu` 反映相应的 UI。

```text
ready
split right
run "git status"
expect "On branch"
focus left
run "ls"
shot split-status
```

## 字体与窗口控制

| 命令 | 作用 |
| --- | --- |
| `font <px>` | 把终端字号设为非负整数，限制在受支持的范围内；跟随它的界面（未设置 `ui-font-size`）会跟随。 |
| `ui-font-size [<px>]` | 设置界面的字号，限制方式同 `font`；不带参数会让它重新跟随终端字号。 |
| `font-family ["<families>"]` | 设置常规终端字体族；不带参数或空字符串恢复内置字体。 |
| `font-family bold\|italic\|bold-italic "<families>"` | 设置某种样式的终端字体；空字符串继承常规字体族。 |
| `font-weight <n>` | 设置终端字体粗细，限制在 100–900。 |
| `adjust-cell-height <px>\|<n>%` | 给终端行高增加整数像素或一个有限百分比。 |
| `adjust-cell-height ""` | 重置行高调整。 |
| `adjust-cell-width <px>\|<n>%` | 给终端单元格宽度增加整数像素或一个有限百分比；字形保持原来的大小。`""` 重置它。 |
| `font-thicken on\|off [<strength>]` | 开启或关闭文字加粗（macOS），给出时以 0 到 255 的强度开启。 |
| `padding <x> [<y>]` | 设置终端文本与其区块边缘之间的空间，横向和纵向（整数 px，最多 40）；只给一个值时两向都设置。 |
| `ui-font ["<families>"]` | 设置 UI 字体族；不带参数或空字符串恢复内置字体。 |
| `code-font ["<families>"]` | 设置代码字体族；不带参数或空字符串恢复内置字体。 |
| `program-icon <program> [<icon>]` | 让 Program icons 设置（`program_icons`）为某个程序键或命令名（`codex`、`nvim`）指定该图标（`provider-openai`）；不带图标会移除该条目。 |
| `decorations system\|lights\|buttons` | 选择系统窗口控件、Tern 红绿灯按钮或标题栏按钮。 |
| `glass <opacity>` | 设置窗口玻璃的不透明度（0–100 %），并在无头截图中让页面保持半透明，其 PNG 然后会带上桌面本会透出的 alpha。 |

把字体族列表作为一个参数加引号，例如 `font-family "A, B"`。样式形式同时需要
样式和字体族字符串。像素调整接受符号（`+3`、`-1`）；百分比也接受小数
（`-12.5%`）。得到的行高会被取整，并限制在未调整高度的一半到三倍之间。
字号和粗细接受无符号整数。

无头帧除此之外是不透明的，后面没有桌面；把 `glass` 截图叠加到壁纸上，就能
像桌面那样展示该窗口。

状态：`font`、`ui_font`、`font_family`、`face` 和 `faces` 暴露终端与界面的
尺寸以及请求的和解析出的字体族。`csd` 指示客户端装饰，但不区分红绿灯按钮和
普通按钮。`opacity` 是玻璃的不透明度。粗细、行高调整和 UI/代码字体族设置没有
专门的状态顶级字段。

## 主题、滚动与复制

| 命令 | 作用 |
| --- | --- |
| `theme [dark\|light] "<name>"` | 为它自己的外观保留一个具名主题，或为明确给出的外观保留。 |
| `themes ["<name>"]` | 打开主题选择器，给出时预览该具名主题。 |
| `scroll <lines>` | 把聚焦终端向后滚动一个有符号整数行数；负值朝实时末尾移动。 |
| `copy` | 复制聚焦窗格的选中内容并显示复制反馈。 |

给 `theme` 的单个参数总是名称，即使是 `dark` 或 `light`。改变一个外观的主题
会保留另一个外观的选择。未知主题名会失败。带多个参数的 `themes` 打开选择器
但不选择任何名称；`copy` 忽略参数。

内联界面随终端一起滚动。对于独立滚动的界面覆盖层或叠加列表，请用 `move X Y`
然后 `wheel DX DY`。`scroll` 在没有聚焦窗格时失败；没有终端的窗格不会滚动。
`copy` 在没有焦点时什么也不做。

状态：`theme_dark`、`theme_light`、`theme_preview` 和 `theme` 显示主题选择
与预览。`focused.selection` 暴露选中的终端文本；没有顶级的滚动位置或剪贴板
字段。

## 提醒与概览

| 命令 | 作用 |
| --- | --- |
| `alert bell ["<detail>"]` | 在聚焦窗格记录一次响铃；省略或为空的 detail 使用其标签。 |
| `alert done <status> "<command>" [<seconds>]` | 记录一条命令的完成，带有符号退出状态和可选的非负整数秒。 |
| `alert exited <status>` | 以有符号状态记录一次程序退出。 |
| `alert waiting "<message>"` | 记录一次对注意力的请求。 |
| `alert agent-done` | 用聚焦窗格的标签记录一次代理完成。 |
| `inbox` | 打开提醒收件箱。 |
| `inbox go` | 转到所选条目的窗格。 |
| `inbox clear` | 清空所有条目。 |
| `inbox close` | 关闭收件箱。 |
| `peek [strip\|mission\|close]` | 打开标签页条或任务控制，或回到终端。默认为 `strip`。 |
| `park` | 把聚焦窗格停放到当前会话的停放窗格中。 |
| `park hand` | 静止地打开停放窗格，并选中第一张卡片。 |
| `park pick <n>` | 选中已打开的停放窗格中的第 `n` 张卡片，从 1 计数。 |
| `park deal` | 把选中的卡片带回到聚焦窗格旁（停放窗格已关闭时，为第一张卡片）。 |
| `park close` | 静止地关闭停放窗格。 |
| `park at <percent>` | 让这一堆静置，使其中心位于底边横向的 `percent` 处（50 为中间），与把它滑到那里相同。 |
| `park size <percent>` | 把这一堆的大小设为它自身尺寸的 `percent`（50 到 200），与用次要按钮上下拖动卡片相同。 |
| `melt [<progress>]` | 关闭当前会话并播放其关闭效果到进度 0–1。默认为 1。 |

`alert` 需要一个聚焦窗格，且不会运行所命名的命令或退出其程序。收件箱关闭
或没有选中项时 `inbox go` 失败。`peek` 静止地打开，不带过渡动画，并等待其
概览捕获就绪。`park` 在没有聚焦窗格时失败，`park hand` 和 `park deal` 在没有
停放任何东西时失败，`park pick` 超出最后一张卡片时失败，`park at` 超出 100
时失败，`park size` 超出 50 到 200 时失败；每一项都会等待卡片的图像被捕获。
`melt 0` 仍会关闭会话；参数只控制效果的时间线。进度取整到千分之一，而减少
动态效果时使用淡出而不是融化。

当窗口没有焦点时（`window-focus off`），一个 `alert waiting` 条目还会发布一条
id 为 `pane:<id>` 的系统通知；一旦 `agents.notify_turn_finished` 开启
（设置 › Agents › Notifications），`alert finished` 和 `alert failed` 也会如此；
`system` 会在 `notifications` 下列出它。`notification-click pane:<id>` 会让 Tern
带着该窗格来到前台：`system` 的日志显示 `activate-app`，且 `focused` 就是该
窗格。

状态：`inbox` 给出条目和选中项，`tabs[].alert` 给出标签页的提醒，`peek`
描述概览层级与卡片，`park` 列出停放的卡片及其堆叠与状态、这一堆的位置、其
大小（`size`，相对于自身的倍数，0.5–2）以及它显示多少张卡片（`cards`，最多
六张）和略去多少张（`more`），还有打开的手牌，`melt` 给出活动效果与进度。
`sessions` 反映已关闭的会话。

## 输出与界面重放

| 命令 | 作用 |
| --- | --- |
| `feed "<path>"` | 把一个文本 fixture 作为终端输出打印进聚焦窗格。 |
| `surface-play "<path>" [from <frame>] [until <frame>] [paced [<times>]]` | 重放一段 JSON-lines 的界面录制，可选地以帧为界或按其录制节奏播放。 |

这些命令会直接读取现有路径，否则在 fixture 根目录下解析它。`feed` 读取
UTF-8、把行尾转换为 CR LF、去掉最后一个换行，并把字面的 `\e` 和 `\a` 展开
为 Escape 和 Bell。必要时，这两条命令都会用一个静默的重放程序重启聚焦窗格，
然后等待它开始监听；它们在没有焦点或文件无法读取时失败。重放不适用于
WebAssembly 构建。

一个帧要么是一个无符号序列号（`3`），要么是界面 ID 加序列号（`chat#3`）。
`from` 不包含所命名的帧，并要求聚焦窗格中存在现有的重放；`until` 包含其帧。
选项可以以任意顺序出现，重复的选项会替换其先前的值。无效的录制 JSON 会以
行号失败。

不带 `paced` 时，重放会一次性送入输出。`paced` 默认为 1 倍；`paced 2` 以
两倍速度播放。倍率必须是有限正数。按节奏的重放不会等待其最后一条消息就
开始：用 `wait MS` 推进文档时间。同一个窗格中的第二段按节奏录制的播放会在
一段仍在播放时失败；关闭其窗格会停止播放。

状态通过 `focused` 和 `panes` 暴露结果窗格，但没有录制进度字段。用 `tree`
或 `dump` 检查渲染出的界面。

```text
ready
surface-play "goldens/fixtures/omp-chat.jsonl" until 3
wait 300
shot chat
```

## Fixture 插件

| 命令 | 作用 |
| --- | --- |
| `plugins fixtures` | 加载源码树的测试插件，并重载它们的宿主端和窗口端条目。 |
| `plugins run <action>` | 运行一个具名键位映射动作，包括诸如 `plugin.hello.ask` 的插件动作。 |
| `plugins expect "<text>"` | 等待属于聚焦终端的某个界面中出现文本。 |

Fixture 插件位于 `crates/plugins/fixtures`。加载它们需要 fixture 根目录，并且
在窗口连接到会话守护进程时会失败，因为后者的插件是单独管理的。该命令会从
保存的设置中恢复插件的启用/禁用选择，即使在无头运行中也是如此。无效的动作
语法会失败。`plugins expect` 等待的是界面内容而不是终端行，如果文本从未出现，
会在 20 秒后超时。

没有专门的插件状态字段。用 `tree` 或 `dump` 检查渲染出的界面，并用
`plugins expect` 等待其内容。

## 另见

- [脚本](index.md)：运行、引用、fixture 与计时。
- [测试台命令](harness.md)：输入、截图与文档时间。
- [标签页与导航](navigation.md)：导航与窗格布置。
- [会话与区块](sessions.md)：会话与区块操作。
- [调试](../guides/debugging.md)：从脚本驱动插件。
- [命令行](../reference/cli.md)：管理已安装的插件。