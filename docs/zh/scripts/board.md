# 看板区块

`board` 命令打开 Markdown 任务看板，并驱动其中的卡片、泳道、内联编辑器和菜单。用它们来演练看板工作流、截取看板或列表视图，并检查看板如何重新加载对其文件所做的更改。

## 打开与重载

| 命令 | 作用 |
| --- | --- |
| `board fixture <name>` | 将看板 fixture 复制到一个全新的临时项目，并在获得焦点的窗格旁打开它。 |
| `board new` | 打开一个不带任务文件的全新临时项目。 |
| `board open <path>` | 在获得焦点的窗格旁打开一个任务文件。 |
| `board write "<markdown>"` | 替换获得焦点的看板在磁盘上的文件，然后等待看板重新加载该内容。 |
| `board wait` | 等待获得焦点的看板读取完它的文件。 |

fixture 来自 `crates/tern/goldens/fixtures/board/<name>.md`。每个都会复制到与 fixture 同名的临时项目中的 `TODO.md`；再次打开它会重置该副本。`board new` 也会重置它的临时项目。它以 Todo、Doing 和 Done 三个泳道开始；提交第一张卡片会创建 `TODO.md`。新打开的看板使用看板视图并显示已完成的卡片。

打开、`write` 和 `wait` 会等待真实的文件工作，使用脚本的 20 秒超时，然后安定 350 ms。`wait` 检查的是初始读取已经完成，而不是后续的外部编辑已经到达。`write` 检查所显示的磁盘内容与当前文件一致，或者看板在一次内联编辑或拖拽期间看到了该更改（该更改结束后与编辑一起显示）。在其 Markdown 参数中使用 `\n` 表示换行。fixture 复制和文件写入错误会使命令失败；始终无法到达所需状态的读取会超时。

`tern ctl state` 在 `board_blocks[]` 中报告每个看板：`path`、`phase`（`loading`、`ready` 或 `failed`）、`exists`、`open` 和 `done`，以及它的泳道和卡片。新的未保存看板具有 `exists: false`。

## 视图、选择与菜单

| 命令 | 作用 |
| --- | --- |
| `board view board\|list` | 设置卡片列视图或分区列表视图。 |
| `board hide-done on\|off` | 隐藏或显示已完成的卡片。 |
| `board select "<text>"` | 选中第一张标题包含该文本的卡片。 |
| `board lane <n>` | 选中一个泳道并清除选中的卡片。 |
| `board filter ["<text>"]` | 设置过滤器；不带文本则清除它。 |
| `board fold <n>` | 在列表视图中切换某个泳道的折叠分区。 |
| `board menu` | 打开选中卡片的菜单。 |
| `board menu lane` | 打开当前泳道的菜单。 |

泳道编号从零开始。选择使用区分大小写的子串匹配，按文件顺序搜索泳道和卡片，而不只是当前显示的卡片。找不到匹配、泳道不存在，或在没有选中卡片时调用卡片菜单，都会失败。`fold` 即使在看板视图激活时也会存储折叠状态。

这些命令作用于获得焦点的看板，并安定 350 ms。除打开之外的命令在没有看板获得焦点时会失败；缺少看板视图也会失败。这一族没有仅限桌面或仅限无头的限制。

状态字段为 `view`、`hide_done`、`cursor`（选中的标题）、`lane`、`filter` 和 `lanes[].folded`。每个泳道还报告 `title`、`complete`、`shown` 和 `cards`（每张卡片的 `text` 和 `done`）。菜单内容可以用控制命令 `menus` 检查。

## 内联编辑与拖拽

| 命令 | 作用 |
| --- | --- |
| `board type ["<text>"]` | 替换当前内联编辑器的文本；不带文本则清空它。 |
| `board commit` | 提交当前内联编辑，如同按下 Enter。 |
| `board drag <lane> <slot> [hold] "<card>"` | 将第一张标题包含该文本的卡片拖到目标泳道和位置。 |

用下面的看板动作开始一次内联编辑。当没有正在进行的内联编辑时，`type` 和 `commit` 会失败；它们安定 350 ms，而不是等待单独的磁盘读取条件。

拖拽的泳道和位置编号从零开始。位置计入目标的已显示卡片，排除被拖拽的卡片。超过最后一张卡片的位置会将其追加。不带 `hold` 时拖拽会放下卡片；带 `hold` 时卡片保持抬起以便截图。卡片不存在、渲染出的卡片缺失或泳道不存在都会失败。拖拽安定 350 ms。移动进或移出完成泳道会更新卡片的完成状态。

状态暴露 `editing`、`dragging`、结果 `lanes[].cards`，以及 `can_undo` / `can_redo`。

## 看板动作

`board key <id>` 直接调用一个动作：使用下面的标识符，而不是物理键名或 `board.` 前缀。未知标识符会失败。动作安定 350 ms。需要选中卡片的动作在没有选中时通常什么也不做；不可用的撤销/重做或处于边界的移动也同样什么也不做。

| 命令 | 作用 |
| --- | --- |
| `board key up\|down` | 选中上方或下方的卡片。 |
| `board key left\|right` | 选中上一个或下一个泳道中的卡片。 |
| `board key first\|last` | 选中第一张或最后一张卡片。 |
| `board key move_up\|move_down` | 在其泳道内移动选中的卡片。 |
| `board key move_left\|move_right` | 将选中的卡片移到上一个或下一个泳道。 |
| `board key toggle` | 将选中的卡片标记为已完成，或重新标记为未完成。 |
| `board key edit` | 开始编辑选中卡片的标题。 |
| `board key new_below\|new_above` | 在选中项下方或上方，或在当前泳道中开始一张新卡片。 |
| `board key delete` | 删除选中的卡片。 |
| `board key undo\|redo` | 撤销或重做一次看板更改。 |
| `board key details` | 切换选中卡片的备注和子任务面板。 |
| `board key filter` | 聚焦过滤器字段。 |
| `board key switch_view` | 在看板视图和列表视图之间切换。 |
| `board key hide_done` | 切换是否隐藏已完成的卡片。 |
| `board key clear` | 清除详情、过滤器或选择。 |
| `board key new_lane` | 在当前泳道之后开始一个新泳道。 |
| `board key rename_lane` | 开始编辑当前泳道的标题。 |
| `board key move_lane_left\|move_lane_right` | 将当前泳道向左或向右移动。 |
| `board key delete_lane` | 删除当前泳道。 |
| `board key done_lane` | 切换当前泳道是否为完成泳道。 |
| `board key open_markdown` | 在旁边的文件区块中打开看板的文件。 |

在创建或重命名卡片或泳道的动作之后，使用 `board type` 和 `board commit`。动作结果出现在 `board_blocks[]` 中的 `cursor`、`lane`、`editing`、`details`、`view`、`hide_done`、`filter`、`done_lane`、`lanes`、`can_undo` 和 `can_redo` 中。`open_markdown` 会聚焦一个文件区块；在发送更多看板命令之前重新聚焦看板。

## 示例

在一个全新项目中创建第一个任务：

```text
ready
board new
zoom
shot board-new
board key new_below
board type "Sketch the onboarding flow"
board commit
shot board-new-created
```

以列表形式显示一个 fixture，折叠 Backlog，然后隐藏已完成的任务：

```text
ready
board fixture launch
zoom
board view list
board fold 0
board select "Notarize"
shot board-list
board hide-done on
shot board-list-hide
```

## 另见

- [脚本](index.md)：运行脚本、计时和 fixture 设置。
- [文件区块](file.md)：驱动从看板打开的 Markdown 文件。
- [控制命令](control.md)：检查状态和菜单。
- [Harness 命令](harness.md)：指针输入和截图。
- [调试](../guides/debugging.md)：从脚本驱动窗口。