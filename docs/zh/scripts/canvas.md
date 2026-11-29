# 画布区块

`canvas` 命令会打开画布区块并在其上绘制：墨迹、形状、箭头和文本，可用任意画布组合键。用它们来为截图构建画布，或用来验证编辑是否到达画布的宿主及其其他区块。

## 打开与等待

| 命令 | 作用 |
| --- | --- |
| `canvas new` | 在当前宿主上，于聚焦区块旁边打开一个新的空画布。 |
| `canvas second` | 在聚焦区块的画布上，于其旁边再打开一个区块。 |
| `canvas wait` | 等到每个画布区块都显示其画布，且其宿主已接收每次编辑。 |

`new` 和 `second` 会等到新区块的画布打开（或失败），然后稳定 350 毫秒；`wait` 等待宿主的确认，受脚本的 20 秒超时限制。

## 绘制

| 命令 | 作用 |
| --- | --- |
| `canvas tool <name>` | 选择工具：`select`、`hand`、`draw`、`highlight`、`eraser`、`arrow`、`line`、`rect`、`ellipse`、`diamond`、`triangle`、`hexagon`、`parallelogram`、`star`、`cylinder`、`pill`、`bracket`、`brace`、`polygon`、`curve` 或 `text`。 |
| `canvas draw <x,y> <x,y> …` | 在第一个点按下，并用当前工具拖过其余点。 |
| `canvas rect <x> <y> <w> <h>` | 绘制一个矩形（先选矩形工具，再拖动）。 |
| `canvas text <x> <y> "<text>"` | 用文本工具点击并输入文本。 |
| `canvas key <chord>` | 按 id 运行画布组合键（`undo`、`group`、`copy`、`zoom_to_fit`；见 [`canvas.*`](../reference/actions.md#canvas-blocks-canvas)），或按下画布自己接收的键：`escape`、`delete`、`enter`、`space`、`tab`、`left`、`right`、`up`、`down`。 |
| `canvas select-all` | 选中所有形状。 |
| `canvas look clean\|mono\|sketch` | 设置画布外观。 |

坐标点是画布从其左上角起的视图像素；开始时画布以 100% 显示其原点，所以它们也是页面单位。拖动以最多 6 像素的步长移动，每 8 毫秒采样一次，且从不静止，因此墨迹永远不会被吸附成形状。这些命令作用于聚焦的画布区块，并稳定 350 毫秒；当没有画布区块获得焦点时它们会失败。

## 状态

`tern ctl state` 在 `canvas_blocks[]` 中报告每个区块：`id`、`canvas`（`canvas:<id>`）、`phase`（`loading`、`ready` 或 `failed`，并带 `error`）、`synced`（宿主已接收每次编辑）、`focused`、`saved_camera`，以及编辑器的 `tool`、`toolLocked`、`selection`、`focus`、`camera`、`shapes`、`canUndo`、`canRedo`、`editing`、`look` 和 `paper`。