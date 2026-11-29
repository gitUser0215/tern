# 设计视图

Tern 自己的视图（omp 的会话、git 区块、设置、选择器）共享同一种外观：一个用
Geist 的精度绘制的、沉静的桌面应用。给人看的文字用无衬线，机器字符串用等宽，
安静的灰色，用细线而非边框，只在有意义的地方使用颜色，屏幕上只有一个主要操作，
每一个状态都经过设计。[元素](../elements/index.md)中的各种类型会替你绘制这种
外观。用它们构建并遵循本页规则的视图，看起来就像 Tern 的一部分，而不需要你写
一行 CSS。

本页面向任何构建视图的人：一个用 Luau 写的插件区块，或一个通过
[SDK](../protocol/sdks.md) 使用[界面协议](../protocol/index.md)的程序。示例采用
TSX（TypeScript SDK）并附 Luau 等价写法；Rust、Python 和 Go SDK 使用相同的
prop 名称，每个 SDK 都附带一个 `dashboard` 示例，把下面每个配方组合在一起。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/guides-design-dashboard.light.png" srcset="/figures/guides-design-dashboard.light.png 2x" alt="一张用无衬线文字呈现的 Deploys 页面：头部行有标题 Deploys，弱化的元信息 prod · eu-west-1 · updated 2 min ago，Canary running 与 Connected 徽章，以及一个带 R 键帽的 Refresh 按钮；一条由细线分隔的四项统计扁平条（Services 6、琥珀色的 Error rate 0.42%、p95 latency 182 ms、紫色的 Awaiting promotion 2）；下划线标签 Services 6、Deploys 41、Alerts 2 和 Config；其下是一行弱化说明和 All / Needs attention 分段筛选器，位于一张全宽的六服务表格之上，表格有状态圆点、彩色的状态词、等宽版本号、延迟和错误率以及迷你图，金丝雀 search 处于选中状态；表格旁是一张 search 卡片，其头部有一个带 P 键帽的渐变 Promote 按钮、键/值事实以及小的 Logs、Restart 和红色调的 Roll back 按钮；底部有一条按键图例">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/guides-design-dashboard.dark.png" srcset="/figures/guides-design-dashboard.dark.png 2x" alt="一张用无衬线文字呈现的 Deploys 页面：头部行有标题 Deploys，弱化的元信息 prod · eu-west-1 · updated 2 min ago，Canary running 与 Connected 徽章，以及一个带 R 键帽的 Refresh 按钮；一条由细线分隔的四项统计扁平条（Services 6、琥珀色的 Error rate 0.42%、p95 latency 182 ms、紫色的 Awaiting promotion 2）；下划线标签 Services 6、Deploys 41、Alerts 2 和 Config；其下是一行弱化说明和 All / Needs attention 分段筛选器，位于一张全宽的六服务表格之上，表格有状态圆点、彩色的状态词、等宽版本号、延迟和错误率以及迷你图，金丝雀 search 处于选中状态；表格旁是一张 search 卡片，其头部有一个带 P 键帽的渐变 Promote 按钮、键/值事实以及小的 Logs、Restart 和红色调的 Roll back 按钮；底部有一条按键图例">
<figcaption>一个页面，而不是一堆卡片：头部行、统计条、标签页，以及所选服务卡片旁的表格。没有任何样式表。</figcaption>
</figure>

## 规则

1. **应用以无衬线打开。** 在界面（或区块）上设置 `font: "sans"`，文字以 UI
   字体绘制；机器字符串通过 span 记号与列标志保持等宽。（[排版](#typography)）
2. **构建一个页面，而不是一堆卡片。** 一个头部行、一个统计条、视图之间的标签页，
   每个视图中全宽的表格在所选条目卡片旁边。卡片各容纳一个对象；绝不放表格、
   `stats` 统计条或另一张卡片。（[页面结构](#page-structure)）
3. **先用类型，再用 `el`。** 一个 `button`、一个 `table`、一个 `stats` 统计条、
   一个 `tabs` 条、一张 `card`：每一个都由 Tern 绘制、定尺寸、复制、朗读和
   设定主题。（[该用哪个](#what-to-reach-for)）
4. **颜色只承载含义。** 色调与 span 记号，绝不用十六进制，绝不用你自己的颜色类。
   （[颜色](#color-only-for-meaning)）
5. **屏幕上只有一个主要操作。** 它作用于选中项：位于所选条目的卡片中，或没有
   卡片时位于所选行上。其他一切都是默认按钮或 `quiet` 按钮。（[按钮](#buttons)）
6. **两种密度。** 头部行、栏和表单用 `md` 控件；行、表格和详情卡片用 `sm`。
   （[密度](#density)）
7. **每个视图都有四种状态：** 加载、空、错误和成功。（[四种状态](#the-four-states)）
8. **按键属于你，并且可见。** 你的程序处理每一个按键；`keys` 和快捷键图例
   把它们显示出来。（[键盘](#keyboard)）
9. **指针由 Tern 掌管。** 任何可点击的东西本来就显示手形；绝不要设置 `cursor`。
   （[光标](#cursor)）
10. **CSS 最后。** 很少用，限定在你的界面内，用记号着色。
    （[何时写 CSS](#when-to-write-css)）

## 页面结构

屏幕应用（一个仪表盘、工具自己的窗口、一个会话）是一个从顶部读起的页面：它是
什么、状况如何、你能去哪里，然后是你正在看的那样东西。

```text
head row     Deploys  prod · eu-west-1 · updated 2 min ago     [Canary running] [Connected] [Refresh R]
stats strip  Services 6 │ Error rate 0.42% │ p95 latency 182 ms │ Awaiting promotion 2
tabs         Services 6   Deploys 41   Alerts 2   Config
view         description ··········· [All | Needs attention]   ┌ search 3.2.0-rc.1  [Promote P] ┐
             table, full width, one grow column              │ facts and actions               │
dock         key legend (and a confirm strip while one is open)
```

1. **头部行**，不是卡片：一个 `justify: "between"`、`align: "center"` 的 `row`，
   直接放在 `main` 中。左侧是一个 `text`，应用名用 `title` 记号，后面跟弱化的元
   信息（它监视的地址、运行时长、上次更新时间）；右侧是状态徽章和页面的全局
   控件（Refresh）。不需要图标。
2. **统计条**：页面所关涉的少数几个数字，最多四块，紧贴在头部行下方，直接放在
   `main` 中。`stats` 节点没有自己的框；绝不要把它放进卡片。没什么可汇总的页面
   可以跳过它。
3. **标签页**用于超过两个面板的情况：头部和统计条下方一条 [`tabs`](../elements/lists.md#tabs)
   条（默认的下划线变体），每个视图一个标签，以其名称标注，并在有帮助的地方
   加上弱化计数（`Steps 1,240`、`Alerts 2`）。一次显示一个视图，全宽，你的程序
   只渲染活动的那一个。Tab 和 ⇧Tab（或 `[` 与 `]`）切换视图；快捷键图例会
   说明这一点。两个面板可以直接堆叠。
4. **视图**就是它的数据，直接放在页面上：一个没有卡片包裹的全宽 `table`，可选
   在其上方有一个工具栏 `row`（左侧弱化描述，右侧分段 `tabs` 或按钮），旁边是
   所选条目的卡片。主列表和详情放在 `align: "stretch"`、`gap: "lg"` 的 `row`
   中：表格在 `grow: 1`、`basis: 0` 的 `col` 里，卡片带 `min: { w: '44ch' }` 和
   `max: { w: '56ch' }`。并排只用于主列表和详情，绝不用于两个不相关的面板。
5. **卡片是对象**：所选条目的详情、确认条、错误、同级中的一个实体（用量页上的
   一个提供方）。绝不用来框住表格、`stats` 统计条或另一张卡片。
6. **停靠区**放留在底部的东西：打开时的确认条，以及快捷键图例（一个带 `key`
   span 的弱化 `text`）或一个 [`status`](../elements/chrome.md#status) 栏。

## 该用哪个

| 你想要 | 使用 | 不要 |
| --- | --- | --- |
| 页面的名称和状态 | 头部 `row`：一个带 `title` 记号的 `text` 加弱化元信息；右侧是徽章和全局按钮 | 一张容纳一切内容的头部卡片 |
| 几个头条数字 | 头部行正下方的 [`stats`](../elements/data.md#stats) | 卡片里的统计；一行 `text` 和徽章 |
| 多个面板 | 头部下方的 [`tabs`](../elements/lists.md#tabs)，一次一个视图 | 所有面板同时显示；卡片网格 |
| 应用的顶层分区，其中一些包含几个子页面 | [`nav`](../elements/lists.md#nav)（工具栏中的胶囊、页面头下方的链接）；当每个分区都是一个扁平视图时用 `tabs` | 一排用于切换视图的 `button` |
| 按 Mac 应用菜单栏的方式分组的应用命令（文件、编辑、视图） | [`menubar`](../elements/lists.md#menubar)：头部行或停靠区中的 `strip`，带标记悬浮在应用上的 `pill` | 每个分组一个 `menu` 按钮排成一行；超过五六项时用 `button` 工具栏 |
| 共享列的行；从中选择一个 | 带 `selectable`、`selected` 的 [`table`](../elements/data.md#table)，在页面上全宽 | 卡片里的表格；带样式表的 `html.table` |
| 同时作用于多行（重启、删除、导出） | 带 `multi: true` 和 `bar` 操作的 `table`；密集、键盘驱动的表格中复选框会显得拥挤时用 `variant: "bar"` | 每一行一个 `el` 复选框；每一行一个按钮 |
| 一次一页的长表格或列表 | 其下方的 [`pager`](../elements/lists.md#pager)：表格脚部的 `range`，人们来回跳转时用 `pages`，不断增长的订阅源用 `more` | 上一页/下一页 `button` 和一个“第 3 页”`text` |
| 所选行的事实和操作 | 表格旁的详情 [`card`](../elements/layout.md#card)：一个 `kv`，主要操作放在其头部的 `end` | 每一行一个按钮 |
| 用户可调整大小的两三个视图（列表及其详情、查询及其结果） | [`split`](../elements/layout.md#split)：一个带框盒子中用 `hairline`，独立卡片用 `tiles` | 固定 `basis` 的 `card` 排成 `row`；一次一个视图足够时用 `tabs` |
| 同级中的一个对象、一次确认、一个错误 | 带 `icon`、`head`、`meta`、`end` 的 [`card`](../elements/layout.md#card) | 框住表格、统计或卡片的卡片 |
| 少量带标签的事实 | [`kv`](../elements/data.md#kv) | 一个 `el` `dl` 网格 |
| 一列可供选择的东西（标签、详情、值） | 由 `item` 组成的 [`list`](../elements/lists.md#list) | 单列的表格 |
| 固定高度中的长列表、日志或聊天 | 带 `max.h` 的 [`scroll`](../elements/layout.md#scroll)；输出不断增长时用 `stick: "end"` | 在 `col` 上设 `max.h`，它会切掉超出部分 |
| 一个操作 | [`button`](../elements/input.md#button) | 带样式表的 `html.button` |
| 两到五个相关操作或开关（撤销/重做、视图切换、一个操作及其菜单、窗格的工具条） | 围绕 `button` 节点的 [`buttons`](../elements/input.md#buttons) | `row` 中零散的 `button` |
| 命令多到工具栏放不下；一个排序或视图菜单 | [`menu`](../elements/lists.md#menu)：操作用 `default`，排序/筛选组用 `dense`，少数重要选项用 `detail` 行；右键用 `actions.menu` | 一排 `button`；一个 `picker`（那是用于查找的，不是用于命令的） |
| 栏中的开/关切换 | 带 `on` 的 `button` | 表单之外的复选框 |
| 处于开或关状态的设置 | [`switch`](../elements/input.md#switch)：设置中用带 `label` 和 `hint` 的 `default`，密集列表中用 `compact` | 一个 `el` 复选框；栏之外带 `on` 的 `button` |
| 一个筛选器或视图的模式 | 视图工具栏行中带 `variant: "segmented"` 的 `tabs` | 画成分段的单选按钮；第二条下划线条 |
| 从一组中选一个值（一个模型、一个区域、一个分支） | [`select`](../elements/input.md#select)：表单中用 `field`，头部和栏中用 `quiet`，选项超过十来个时用 `search` | 在按钮上打开的 `list`；一排按钮；超过三个选项时用 `el` 单选按钮 |
| 一个状态词 | 带 `tone` 的 [`badge`](../elements/data.md#badge)、表格文本单元格的 `dot`，或使用该词其色调 span 记号的文字 | 你自己的颜色类 |
| 谁做的、谁负责、哪个模型或仓库 | 名称旁的 [`avatar`](../elements/data.md#avatar)；多个人（审阅者、观察者）用 [`avatars`](../elements/data.md#avatars)，`max` 取 3–5 | `badge` 中的首字母；一排 `image` |
| 按键提示 | `button` 上的 `keys`；页面的其他按键放在 `dock` 中的快捷键图例里 | 写成文本的 `[r] refresh` |
| 一个趋势 | 表格的[迷你图单元格](../elements/data.md#table)，或 [`chart`](../elements/motion.md#chart) 的 `kind: "spark"` | `▁▂▃▅` 字形 |
| 一个随时间变化的值及其最新读数，或同一时间段上的多条序列（p50/p95/p99） | `chart` 的 `kind: "line"`；多条序列用 `values` 序列和 `labels` | 数字组成的 `table`；拉得很高的 `spark`；每条序列一张图堆叠起来 |
| 某个东西的占比 | [`meter`](../elements/motion.md#meter)、表格的计量单元格、[`progress`](../elements/motion.md#progress) | 单独一个文本百分比 |
| 整体如何分成若干部分 | 带 `caption` 的 `chart` `kind: "donut"` | 用手工图例表示多个部分的 `meter` |
| 正在进行的工作 | 指明所做工作的 [`spinner`](../elements/motion.md#spinner) 或 [`shimmer`](../elements/motion.md#shimmer)，[`elapsed`](../elements/motion.md#elapsed)（表格之外） | “Loading…” |
| 数据尚在途中的视图 | 在视图位置放 [`skeleton`](../elements/motion.md#skeleton)，形状为将要到来的内容（表格用 `rows`，统计块用 `card`），并带上视图的 `key` | 空窗格中一个赤裸的转圈，“Loading…” |
| 尚无可显示内容的视图、列表或区域 | 在视图位置放 [`empty`](../elements/layout.md#empty)：缺什么、为什么，以及修复它的那一个 `button` | 空框、孤零零的“No data”`text` |
| 对话框或表单页 | 用 `foot` 放按钮的 [`overlay`](../elements/chrome.md#overlay) | `main` 中的卡片 |
| 视图旁所选内容的详情或设置 | 用 `side: "right"`（检查器表单页）的 [`overlay`](../elements/chrome.md#sheets-and-drawers)，`foot` 放应用按钮 | 覆盖在所描述内容上的居中对话框 |
| 从底部升起的日志、终端或预览 | 用 `side: "bottom"` 的 `overlay`（抽屉） | 替换页面的第二个视图 |
| 短暂的确认 | [`toast`](../elements/chrome.md#toast)（区块中用 `cx:toast`） | 一直停留的一行文字 |
| 底部的事实 | `dock` 中带 `seg` 的 [`status`](../elements/chrome.md#status) | 一个 `text` 页脚 |
| 散文、日志、代码 | [`md`](../elements/text.md#md)、[`ansi`](../elements/text.md#ansi)、[`code`](../elements/text.md#code) | 手工折行的 `text` |
| 标明来源的回答 | 带 `cite` 的 [`text`](../elements/text.md#text) span；长文用 `cite: "note"` 加来源列表 | 裸 URL；把 `[1]` 敲进文本 |
| 一段对话（智能体聊天、团队讨论串、变更上的评论） | `col` 中的 [`message`](../elements/work.md#message) 节点，智能体聊天用 `variant: "auto"`，人用 `"flat"`；正文用 `md` 和 `code` 子节点 | 每条消息一张 `card`；用 `el` 自己画气泡 |
| 消息携带的文件或输入区将要发送的文件 | [`attachment`](../elements/data.md#attachment)：消息中用 `chip`，图片用 `tile`，输入区托盘用 `pill` | 每个文件一张 `card` 或一个 `badge`；不是图片的文件用 `image` |
| 用户翻看的少量图片或面板（截图、渲染图、备选方案） | 由 `image`（或任意）幻灯片组成的 [`carousel`](../elements/data.md#carousel) | 全尺寸图片组成的 `col`；用 `tabs` 展示图片 |
| 提供接下来可以问智能体的事情 | 最后一条回答下方的 [`suggestions`](../elements/work.md#suggestions)：几个短提示用 chip，程序绑定 1–9 时用带数字键的 `rows`，每个都需要理由时用 `cards` | 一排 `button`，一个项目符号的 `md` 提示列表 |
| 向用户提一个或多个选择题并等待 | [`questions`](../elements/work.md#questions)（流程中单个快速问题用 `inline`） | `md` 中的编号选项加一个输入的回答 |
| 智能体做了什么，逐步展示，或它带来源的推理 | [`trace`](../elements/work.md#trace)：实时日志用 `rail`，稳定后用 `summary`，推理用 `card` | 一个 `checklist`（那是计划，不是日志）；一列带 emoji 的 `text` 行 |
| 在执行有风险的步骤前询问（删除、推送、花费） | 带 `status: "ask"` 和 `confirm` 的 [`tool`](../elements/work.md#tool) | 一张含“允许”和“拒绝”`button` 的 `card` |
| 异常或崩溃及其堆栈 | [`stacktrace`](../elements/work.md#stacktrace)：记录中用 `frames`，有源码时用 `split`，紧凑可复制的日志用 `mono` | 原始追踪的 `code` 块；带彩色行的 `ansi` |
| 在记录或日志中标记一个时刻（可恢复的检查点、有人加入、上下文压缩） | 带 `variant: "note"` 或 `"pin"` 的 [`rule`](../elements/layout.md#rule)，恢复按钮作为其 `end` 子节点 | 每个事件一张 `card`；一行加粗的 `text` |
| 一个文本字段 | [`input`](../elements/input.md#input)、[`editor`](../elements/input.md#editor) | — |
| 带快捷键的搜索或筛选框 | 带 `icon: "search"`、`keys`、`clear` 的 [`input`](../elements/input.md#addons) | 由图标、`input` 和 `button` 组成的 `row` |
| 一个 URL、一个尺寸、一个带单位的数量 | 带 `prefix`/`suffix` 或 `stepper` + `unit` 的 `input` | 字段旁的文本；字段旁的 `+`/`-` 按钮 |
| 带发送按钮的消息框 | 带 `buttons`（其中一个 `primary`）的 `input`（或 `editor`） | 一个字段加单独的一行按钮 |
| 令牌或密码 | 带 `secret` 的 `input`（以及一个 `copy` 按钮） | 自己画 `•` |
| 验证码或一次性代码 | [`otp`](../elements/input.md#otp)：你的程序接管按键并设置 `text` | 占位符像 `______` 的 `input`；六个 `input` |
| 用户凭感觉设定的数值（不透明度、尺寸、温度、时间窗） | [`slider`](../elements/input.md#slider)，范围用 `[lo, hi]` 的 `value` | 让用户输入数字的 `input`；`+`/`−` 按钮 |
| 用户选择的一天或日期范围 | 表单中的 [`date`](../elements/input.md#date)；月份本身就是视图时用 [`calendar`](../elements/input.md#calendar) | 解析 `2026-10-30` 的 `input`；由日期组成的 `table` |
| 表单或设置：带标签、帮助和错误的控件 | 围绕每个控件的 [`field`](../elements/input.md#field)（表单中用 `stacked`，设置用 `row`，对话框用 `grid`） | 控件上方你自己的标签 `text` 和下方的红色 `text` |
| 由选项组成的表单 | 由带标签的单选按钮和复选框组成的 `el` `form`（[HTML 元素](../elements/el.md#controls)），由 `button` 提交 | — |

## 排版

**给人看的用无衬线，机器字符串用等宽。** 程序的界面默认用终端的等宽字体绘制，
这适合与 shell 输出共处的输出。应用（一个 `screen` 界面、一个会话、一个仪表盘、
一个表单）则以 UI 字体打开：

```tsx
const surface = session.open({ mode: 'screen', title: 'Deploys', font: 'sans' });
```

```lua
tern.block.define("deploys", {
	font = "sans",
	init = function(cx, args, saved) … end,
	view = function(state, cx) … end,
})
```

在无衬线界面中（[`font`](../protocol/surfaces.md#open-and-close)），文字是 13px 的 Geist，
而一个人会复制的东西保持等宽：

- span 记号 `mono`、`num`、`path`、`code` 和 `key` 以 12.5px 的等宽绘制：
  id、哈希、版本、尺寸、时间、`+12 −3`；
- 带 `mono: true` 的表格列以等宽绘制其单元格；
- `code`、`diff`、`ansi`、`json`、`kbd`、`editor` 和 `input` 保持等宽。

**页面的名称**使用 `title` 记号：Geist 15px，粗一级，仅用于头部行。页面内部的
各级标题是卡片的 `head` 或标签的标签文字，不是更多的标题。

**数字要对齐。** `align: "end"` 的表格列以及 `num` 和 `mono` 记号使用等宽数字。
列中的每个数字都右对齐。在 `kv` 值或行文中，数字用 `mono` 而不是 `num`：`num`
会把它涂成代码数字的颜色，读起来像语法高亮。

**强调是粗一级**，不是颜色：`strong` 用于那个重要的词，`muted` 用于元信息
（计数、单位、“2 分钟前更新”），`dim` 用于几乎无关的内容。一律使用句首大写
（“Error rate”，而不是“ERROR RATE”）；列头不带冒号；请求更多内容的命令以
“…”结尾。

**在最不具区分度的地方截断长字符串。** 路径、分支和引用从中间截断（列上
`truncate: "middle"`，或 `path` 记号），散文从末尾截断；完整值放进 `title`。

## 颜色只用于表达含义

视图的大部分都是中性的。每次使用的颜色只表达一个意思：

| 色调 | 含义 |
| --- | --- |
| `accent` | 选择、主要操作、焦点、链接；进行中的工作（运行中、思考中） |
| `info` | 与第一个并行运行的第二个进行中状态（其他人在思考时进行评估）；中性的消息 |
| `pending` | 等待某人：排队中、等待批准、尚未开始 |
| `success` | 健康、通过、完成、已添加 |
| `warning` | 降级、缓慢、需要尽快关注、冲突 |
| `error` | 失败、宕机、已删除、破坏性 |
| `muted` | 空闲、陈旧、关闭、跳过、已取消 |
| `user` | 用户自己的内容 |

- **节点**获得 `tone`（徽章、卡片、文本单元格的 `dot`、计量条）；**词**获得 span 记号
  （`{ t: '3 failed', s: 'error' }`）。span 记号有 `accent`、`info`、`pending`、
  `success`、`warning`、`error`、`muted` 和 `dim`：等待步骤的名称在其 `pending`
  圆点旁也可以是 `pending`。
- 给词或圆点着色，而不是给行着色。按状态把整行染色的表格读起来像噪音；名称前
  一个 6px 的圆点一眼就能读到。
- 只有当整个面板都表达某种色调时卡片才使用它：一次失败的运行、一个确认条。只有
  一个坏数字的面板保持中性边框，只给那个数字着色。
- 绝不用十六进制值，绝不用你自己的类，比如 `.ok { color: … }`：色调和记号会跟随
  浅色、深色和用户的主题，屏幕阅读器和复制得到的是不带你的样式的文本。

## 密度

两个层级，与 macOS 相同：

| 层级 | 位置 | 控件 | 文字 |
| --- | --- | --- | --- |
| Chrome | 头部行、工具栏、停靠区、表单、对话框、确认条 | `md` 按钮（28px）、分段标签（28px） | 13px |
| 内容 | 表格、列表、树、行、详情卡片 | `sm` 按钮（22px）、徽章（18px）、圆点、迷你图 | 12.5–13px，等宽为 12.5px |

- 用 `gap` 留白（`xs` 2px、`sm` 6px、`md` 10px、`lg` 16px），绝不用外边距。
  `main` 已自动将其顶层节点间隔 16px：头部行、统计、标签页和视图无需再加。
- 阅读性文本宽度上限约 66 个字符：在其 `md` 上设 `max: { w: '66ch' }`。
- 更少、更大的东西。一个视图是一张表格加所选条目的卡片，而不是六张三行的卡片；
  更多面板改用[标签页](#page-structure)。

## 按钮

[`button`](../elements/input.md#button) 类型绘制 Tern 的按钮：

| `variant` | 用于 | 屏幕上 |
| --- | --- | --- |
| `default` | 大多数操作：Refresh、Open、Retry | 任意 |
| `primary` | 该屏幕存在的那个操作，作用于所选条目：Promote、Approve、Commit；重要确认条的确认按钮 | 一个 |
| `quiet` | 栏或头部中的次要操作、Cancel、位于文字中的开关 | 任意 |
| `danger` | 破坏性操作：其确认条或对话框的确认按钮，或打开该确认条的触发按钮（绝不直接执行） | 一个，在上下文中 |

- `size: "sm"` 用于行、表格和详情卡片内部（包括其头部）；头部行、栏、表单和
  确认条中用 `md`（默认）。
- `keys` 显示你的程序处理的快捷键（`keys: ['cmd', 'enter']`）；工具提示也会重复它。
- 操作运行时用 `busy`：按钮保持宽度，显示转圈并且不再发送任何东西。带原因字符串的
  `disabled` 说明为什么不能点。
- `on` 构成开关（`Follow`、`Wrap`）。
- 标签是句首大写的动词（“Roll back”、“Open logs”），不是“OK”。
- 绝不要给 `html.button` 设样式：`button` 类型已具备外观、按下效果、键帽和状态。
  `el` 的 `button` 是为表单存在的，在那里它获得相同的默认外观
  （[HTML 元素](../elements/el.md#default-look)）。

```tsx
<row gap="sm">
   <button icon="repeat" keys={['r']} onClick={refresh}>Refresh</button>
   <button variant="quiet" on={state.follow} onClick={toggleFollow}>Follow</button>
   <button variant="primary" keys={['cmd', 'enter']} busy={state.deploying} onClick={deploy}>
      Deploy
   </button>
</row>
```

```lua
ui.row({
	ui.button("Refresh", { key = "refresh", icon = "repeat", keys = { "r" }, actions = { click = "refresh" } }),
	ui.button("Follow", { key = "follow", variant = "quiet", on = state.follow, actions = { click = "follow" } }),
	ui.button("Deploy", { key = "deploy", variant = "primary", keys = { "cmd", "enter" }, busy = state.deploying,
		actions = { click = "deploy" } }),
})
```

## 表格

一个 [`table`](../elements/data.md#table) 会为它的列定尺寸，在窄时隐藏最不重要的列，
只挂载屏幕上的行，复制时输出为文本，并对辅助技术朗读为表格。使用 `selectable`
时，它的行就是原生应用可选取的行：

- `selectable` 使行可点击：单击发送 `select`，以行的 id 作为 `item`，双击发送
  `activate`。选择权在你手上：把它作为 `selected` 送回，以绘制强调色底色和前导
  条。用同样的方式从你的按键处理器（↑/↓、j/k）移动它。
- `selected` 变化时，只要表格在屏幕上，就会把该行滚动到可见处。滚动到视野之外的
  表格不会被处理，因此从别处设置的选择不会把页面拉回它那里。
- **一个 `grow` 列**：主文本列（名称、步骤 id、描述），它占取多余宽度。绝不要在
  数字、迷你图、徽章或按钮上设 `grow`：多余宽度会落在名称和它的值之间，留下一段
  空隙。网格是例外：行 × 同类列（泳道 × 模型）给每个值列 `grow: 1`，等分，
  行标签列不设。
- **数字**使用 `align: "end"` 和 `mono: true`，并带单位（`182 ms`）；次要值用
  `muted`。id、版本、尺寸和时间也用 `mono: true`；路径用 `truncate: "middle"`。
- **`priority`** 说明表格变窄时先隐藏什么：未设的视为 `0`，最先去掉。给 `grow`
  列最高值，使它永不隐藏；数字其次；迷你图、计量条和次要列最低。
- 单元格表明它所容纳的内容：带状态 `dot` 或 `icon` 的文本、一个 `badge`、一个
  `button`（`sm`，其点击发送 `action`，以该行为 `item`，并且不会选中）、一个
  `spark`、一个 `meter`。
- 行：`menu` 用于右键操作，`title` 用于工具提示，`disabled`（带原因）用于无法
  选取的行。
- `empty` 是没有行时显示的文本。
- **操作。** 表格旁有详情卡片时，所选条目的操作是卡片头部中带其按键的 `primary`
  按钮，行上不带按钮：等待该操作的行在文本单元格中用 `pending` 圆点说明这一点。
  没有详情卡片时，行的操作是一个 `sm` 按钮单元格，只有**所选**行的按钮是
  `primary`，带其按键（`keys: ['a']`）；其他每一行都是 `default`。无论哪种方式，
  屏幕上只有一个 primary，它跟随选择。
- **长度。** 在屏幕应用中表格不需要 `max.h`：页面会滚动。详情卡片内的列表显示几
  行（最近十个步骤）：从数据中切片，而不是限制高度。`max.h` 在某个高度处切断，
  而不是在某一行或某一段处，因此被切掉的部分会淡出；把它留给那些说明其余部分在
  哪里的预览（一个打开全部内容的 Enter）。
- 没有已用时长单元格。把持续时间写成文本（`4m 12s`）并随其增长重新渲染：视图
  diff 只修补改变了的单元格。[`elapsed`](../elements/motion.md#elapsed) 类型是用于
  表格之外的。

绝不要用 `html.table` 展示数据：它没有上述任何能力，而且它的行若不借助与每个主题
对抗的样式表，就无法看起来像 Tern。

## 卡片

一张 [`card`](../elements/layout.md#card) 是一个对象：所选条目的详情、一个确认条、
一个错误、同级中的一个实体（用量页上的一个提供方）。它的头部就是对象的标题栏：

- `icon`：它是什么（`server`、`branch`、`activity`），在有帮助的地方使用。
- `head`：它的名称（`search`、`step-41`、“Couldn't fetch services”）。
- `meta`：关于它的弱化事实（`3.2.0-rc.1`、“2 分钟前更新”）。
- `end`：右侧的控件：该条目的主要操作（`sm`，带其按键）、状态 `badge`。在那里
  点击绝不会折叠卡片。
- `status` 用于运行中/完成/失败的标记，`selected` 用于持有按键的卡片，
  `collapsible` 用于用户可以折叠的卡片。

主体占据其余部分。没有图标时，主体与头部文字对齐。

卡片绝不框住表格、`stats` 统计条或另一张卡片。页面本身就是框：围绕表格的卡片会
损失它的宽度，并且平白多出一个边框环，而卡片里的卡片读起来像杂乱。

## 配方

### 应用外壳

一个无衬线的 `screen` 界面。`main` 容纳页面：头部行、统计条、标签页和活动视图，
相隔 16px；`dock` 在确认条打开时容纳它，以及快捷键图例。每个处理器都改变状态并
调用 `render`；按键通过循环到达。只渲染活动视图：标签页的 `select` 和 Tab/⇧Tab
改变 `view`，下一次渲染就替换它。

在 Tern 之外，`plain()` 会把同一个视图打印为文本。

```tsx
import { connect, plain, span, type Key } from '@stencil-hq/tern';

type View = 'services' | 'deploys' | 'alerts' | 'config';
const VIEWS: View[] = ['services', 'deploys', 'alerts', 'config'];

const session = await connect({ app: 'deploys' });
if (!session) {
   console.log(plain(page(state).main));
   process.exit(0);
}
const surface = session.open({ mode: 'screen', title: 'Deploys', font: 'sans', closable: true });
const render = (): void => surface.render(page(state));

function page(s: State) {
   return {
      main: (
         <col gap="lg">
            <Head s={s} />
            <Overview s={s} />
            <tabs
               key="nav"
               active={s.view}
               items={[
                  { id: 'services', label: ['Services ', span(String(s.services.length), 'muted')] },
                  { id: 'deploys', label: ['Deploys ', span(String(s.deploys.length), 'muted')] },
                  { id: 'alerts', label: ['Alerts ', span(String(s.alerts.length), 'muted')] },
                  { id: 'config', label: 'Config' },
               ]}
               onSelect={ev => { s.view = ev.item as View; render(); }}
            />
            {s.view === 'services' && <Services s={s} />}
            {s.view === 'deploys' && <Deploys s={s} />}
            {s.view === 'alerts' && <Alerts s={s} />}
            {s.view === 'config' && <Config s={s} />}
         </col>
      ),
      dock: (
         <col>
            {s.confirm && <Confirm s={s} />}
            <Legend />
         </col>
      ),
   };
}

/** Applies one key; false quits. */
function onKey(k: Key): boolean {
   const s = state;
   if (k.name === 'tab' || k.name === '[' || k.name === ']') {
      const step = k.shift || k.name === '[' ? -1 : 1;
      s.view = VIEWS[(VIEWS.indexOf(s.view) + step + VIEWS.length) % VIEWS.length];
   } else if (k.name === 'escape' && s.confirm) s.confirm = null;
   else if (k.name === 'escape' || k.name === 'q') return false;
   else if (k.name === 'up' || k.name === 'k') move(s, -1);
   else if (k.name === 'down' || k.name === 'j') move(s, 1);
   else if (k.name === 'r') refresh();
   else viewKey(s, k); // p, l, ⇧R, b: the selected service's actions
   return true;
}

render();
for await (const input of session) {
   if (input.type === 'key' && !onKey(input.key)) break;
   render();
}
await session.close();
```

```lua
local ui = tern.ui
local VIEWS = { "services", "deploys", "alerts", "config" }
local VIEW = { services = services, deploys = deploys, alerts = alerts, config = config }

local function nav(state)
	return ui.node("tabs", { key = "nav", active = state.view, items = {
		{ id = "services", label = { ui.span("Services "), ui.span(tostring(#state.services), "muted") } },
		{ id = "deploys", label = { ui.span("Deploys "), ui.span(tostring(#state.deploys), "muted") } },
		{ id = "alerts", label = { ui.span("Alerts "), ui.span(tostring(#state.alerts), "muted") } },
		{ id = "config", label = "Config" },
	} })
end

tern.block.define("deploys", {
	font = "sans",
	init = function(cx, args, saved)
		return { view = "services", services = {}, deploys = {}, alerts = {}, selected = nil, filter = "all", loading = true }
	end,
	view = function(state, cx)
		local dock = { legend() }
		if state.confirm then
			table.insert(dock, 1, confirm_strip(state))
		end
		return {
			main = ui.node("col", { gap = "lg" }, { head(state), overview(state), nav(state), VIEW[state.view](state) }),
			dock = ui.col(dock),
		}
	end,
	key = function(state, key, cx)
		if key.name == "tab" or key.name == "[" or key.name == "]" then
			local step = (key.shift or key.name == "[") and -1 or 1
			local at = table.find(VIEWS, state.view) or 1
			state.view = VIEWS[(at - 1 + step) % #VIEWS + 1]
			return true
		end
		return on_key(state, key, cx)
	end,
	event = function(state, ev, cx)
		if ev.ev == "select" and ev.id == "main.nav" then
			state.view = ev.item
		else
			on_event(state, ev, cx)
		end
	end,
})
```

给每个视图的根节点自己的键（`services`、`deploys`），这样切换时会替换视图，而不是
把一个视图修补进另一个。

### 头部行

应用的名称用 `title` 记号，其身份事实弱化地跟在后面；状态徽章和页面的全局控件
在右侧，`md`。

```tsx
function Head({ s }: { s: State }) {
   return (
      <row key="head" justify="between" align="center">
         <text key="title">
            <span s="title">Deploys</span>
            <span s="muted">{`   ${s.env} · ${s.region} · updated ${ago(s.updated)}`}</span>
         </text>
         <row key="end" gap="sm" align="center">
            {s.canary && <badge key="canary" tone="pending">Canary running</badge>}
            <badge key="link" tone={s.connected ? 'success' : 'error'}>{s.connected ? 'Connected' : 'Offline'}</badge>
            <button key="refresh" icon="repeat" keys={['r']} busy={s.refreshing} onClick={refresh}>Refresh</button>
         </row>
      </row>
   );
}
```

```lua
local function head(state)
	local status = {}
	if state.canary then
		status[#status + 1] = ui.badge("Canary running", "pending")
	end
	status[#status + 1] = state.connected and ui.badge("Connected", "success") or ui.badge("Offline", "error")
	status[#status + 1] = ui.button("Refresh", { key = "refresh", icon = "repeat", keys = { "r" }, busy = state.refreshing,
		actions = { click = "refresh" } })
	return ui.node("row", { key = "head", justify = "between", align = "center" }, {
		ui.text({ ui.span("Deploys", "title"),
			ui.span("   " .. state.env .. " · " .. state.region .. " · updated " .. ago(state.updated), "muted") }),
		ui.node("row", { key = "end", gap = "sm", align = "center" }, status),
	})
end
```

### 统计条

页面所关涉的少数几个数字，平铺在头部行下方的页面上：没有卡片，没有框；各块按
自身宽度排列，之间用细线分隔，窄时换行。最多四块：更多的数字放进某一块的 `sub`
或视图中。`tone` 为需要注意的值着色；`sub` 说明与什么相比。

```tsx
function Overview({ s }: { s: State }) {
   const canaries = s.services.filter(svc => svc.state === 'canary').map(svc => svc.name);
   return (
      <stats
         key="stats"
         items={[
            { label: 'Services', value: String(s.services.length), sub: `${count(s, 'degraded')} degraded · ${count(s, 'down')} down` },
            { label: 'Error rate', value: '0.42%', tone: 'warning', sub: 'last 15 min' },
            { label: 'p95 latency', value: '182 ms', sub: 'target 250 ms' },
            { label: 'Awaiting promotion', value: String(canaries.length), tone: 'pending', sub: canaries.join(', ') },
         ]}
      />
   );
}
```

```lua
local function overview(state)
	local canaries = names(state, "canary")
	return ui.node("stats", { key = "stats", items = {
		{ label = "Services", value = tostring(#state.services),
			sub = count(state, "degraded") .. " degraded · " .. count(state, "down") .. " down" },
		{ label = "Error rate", value = "0.42%", tone = "warning", sub = "last 15 min" },
		{ label = "p95 latency", value = "182 ms", sub = "target 250 ms" },
		{ label = "Awaiting promotion", value = tostring(#canaries), tone = "pending", sub = table.concat(canaries, ", ") },
	} })
end
```

### 一个视图：表格与详情

Services 视图：一个工具栏行（弱化描述、分段筛选器）、一个带一个 `grow` 列的全宽
可选中表格，以及旁边所选服务的卡片。表格的 `select` 设置选择，`activate` 打开它，
行菜单发送 `action`，以该行为 `item`。卡片头部持有屏幕唯一的 primary——Promote，
带其 `p` 键；它的其他操作位于其事实下方，`sm`。行上不带按钮：金丝雀的 `pending`
圆点和状态词说明它在等待。

```tsx
const TONE = { live: 'success', degraded: 'warning', down: 'error', canary: 'pending' } as const;
const WORD = { live: 'muted', degraded: 'warning', down: 'error', canary: 'pending' } as const;

function ServicesView({ s }: { s: State }) {
   return (
      <row key="services" gap="lg" align="stretch">
         <col key="list" grow={1} basis={0}>
            <row key="bar" justify="between" align="center">
               <text key="about"><span s="muted">Canaries first, then by health</span></text>
               <tabs
                  key="filter"
                  variant="segmented"
                  active={s.filter}
                  items={[{ id: 'all', label: 'All' }, { id: 'attention', label: 'Needs attention' }]}
                  onSelect={ev => { s.filter = ev.item; render(); }}
               />
            </row>
            <table
               key="table"
               selectable
               selected={s.selected}
               empty="No service needs attention"
               cols={[
                  { id: 'name', head: 'Service', grow: 1, truncate: 'middle', priority: 9 },
                  { id: 'state', head: 'State', priority: 6 },
                  { id: 'version', head: 'Version', mono: true, priority: 2 },
                  { id: 'p95', head: 'p95', align: 'end', mono: true, priority: 8 },
                  { id: 'errors', head: 'Errors', align: 'end', mono: true, priority: 7 },
                  { id: 'trend', head: 'Latency', priority: 3 },
                  { id: 'deployed', head: 'Deployed', align: 'end', priority: 1 },
               ]}
               rows={shown(s).map(svc => ({
                  id: svc.name,
                  menu: ['logs', 'restart'],
                  cells: {
                     name: { text: svc.name, dot: TONE[svc.state] },
                     state: [{ t: svc.state, s: WORD[svc.state] }],
                     version: svc.version,
                     p95: `${svc.p95} ms`,
                     errors: svc.errors < 0.01 ? pct(svc.errors) : [{ t: pct(svc.errors), s: svc.state === 'down' ? 'error' : 'warning' }],
                     trend: { spark: { values: svc.latency } },
                     deployed: [{ t: ago(svc.deployedAt), s: 'muted' }],
                  },
               }))}
               onSelect={ev => { s.selected = ev.item; render(); }}
               onActivate={ev => openLogs(ev.item)}
               onAction={{ logs: ev => openLogs(ev.item), restart: ev => askRestart(ev.item) }}
            />
         </col>
         <Detail svc={s.services.find(svc => svc.name === s.selected)} />
      </row>
   );
}

function Detail({ svc }: { svc?: Service }) {
   if (!svc)
      return (
         <card key="detail" head="No service selected" min={{ w: '44ch' }} max={{ w: '56ch' }}>
            <text key="hint"><span s="muted">Select a service</span></text>
         </card>
      );
   return (
      <card
         key="detail"
         head={svc.name}
         meta={svc.version}
         min={{ w: '44ch' }}
         max={{ w: '56ch' }}
         end={
            svc.state === 'canary' && (
               <button variant="primary" size="sm" keys={['p']} onClick={() => promote(svc.name)}>Promote</button>
            )
         }
      >
         <kv
            key="facts"
            items={[
               { k: 'State', v: [{ t: svc.state, s: WORD[svc.state] }, { t: ` · ${svc.note}`, s: 'muted' }] },
               { k: 'Instances', v: [{ t: `${svc.ready}/${svc.instances}`, s: 'mono' }] },
               { k: 'p95', v: [{ t: `${svc.p95} ms`, s: 'mono' }, { t: `  ${svc.was.p95} ms on ${svc.was.version}`, s: 'muted' }] },
               { k: 'Errors', v: [{ t: pct(svc.errors), s: 'mono' }, { t: `  ${pct(svc.was.errors)} on ${svc.was.version}`, s: 'muted' }] },
               { k: 'Image', v: [{ t: svc.image, s: 'mono' }] },
               { k: 'Deployed by', v: [{ t: svc.deployedBy }, { t: ` · ${ago(svc.deployedAt)}`, s: 'muted' }] },
            ]}
         />
         <row key="actions" gap="sm">
            <button size="sm" keys={['l']} onClick={() => openLogs(svc.name)}>Logs</button>
            <button size="sm" keys={['shift', 'r']} onClick={() => askRestart(svc.name)}>Restart</button>
            <button variant="danger" size="sm" icon="history" keys={['b']} onClick={() => askRollback(svc.name)}>
               Roll back
            </button>
         </row>
      </card>
   );
}
```

```lua
local TONE = { live = "success", degraded = "warning", down = "error", canary = "pending" }
local WORD = { live = "muted", degraded = "warning", down = "error", canary = "pending" }

local function detail(state)
	local svc = find(state, state.selected)
	if not svc then
		return ui.card("No service selected", { ui.text({ ui.span("Select a service", "muted") }) },
			{ key = "detail", min = { w = "44ch" }, max = { w = "56ch" } })
	end
	local children, props = {}, { key = "detail", meta = svc.version, min = { w = "44ch" }, max = { w = "56ch" } }
	if svc.state == "canary" then
		children[#children + 1] = ui.button("Promote", { key = "end", variant = "primary", size = "sm", keys = { "p" },
			actions = { click = "promote" } })
		props["end"] = "main.services.detail.end"
	end
	children[#children + 1] = ui.kv({
		{ "State", { ui.span(svc.state, WORD[svc.state]), ui.span(" · " .. svc.note, "muted") } },
		{ "Instances", { ui.span(svc.ready .. "/" .. svc.instances, "mono") } },
		{ "p95", { ui.span(svc.p95 .. " ms", "mono"), ui.span("  " .. svc.was.p95 .. " ms on " .. svc.was.version, "muted") } },
		{ "Errors", { ui.span(pct(svc.errors), "mono"), ui.span("  " .. pct(svc.was.errors) .. " on " .. svc.was.version, "muted") } },
		{ "Image", { ui.span(svc.image, "mono") } },
		{ "Deployed by", { ui.span(svc.deployed_by), ui.span(" · " .. ago(svc.deployed_at), "muted") } },
	})
	children[#children + 1] = ui.node("row", { key = "actions", gap = "sm" }, {
		ui.button("Logs", { key = "logs", size = "sm", keys = { "l" }, actions = { click = "logs" } }),
		ui.button("Restart", { key = "restart", size = "sm", keys = { "shift", "r" }, actions = { click = "restart" } }),
		ui.button("Roll back", { key = "rollback", variant = "danger", size = "sm", icon = "history", keys = { "b" },
			actions = { click = "rollback" } }),
	})
	return ui.card(svc.name, children, props)
end

local function services(state)
	local rows = {}
	for i, svc in shown(state) do
		local errors = pct(svc.errors)
		if svc.errors >= 0.01 then
			errors = { ui.span(errors, svc.state == "down" and "error" or "warning") }
		end
		rows[i] = {
			id = svc.name,
			menu = { "logs", "restart" },
			cells = {
				name = { text = svc.name, dot = TONE[svc.state] },
				state = { ui.span(svc.state, WORD[svc.state]) },
				version = svc.version,
				p95 = svc.p95 .. " ms",
				errors = errors,
				trend = { spark = { values = svc.latency } },
				deployed = { ui.span(ago(svc.deployed_at), "muted") },
			},
		}
	end
	return ui.node("row", { key = "services", gap = "lg", align = "stretch" }, {
		ui.node("col", { key = "list", grow = 1, basis = 0 }, {
			ui.node("row", { key = "bar", justify = "between", align = "center" }, {
				ui.text({ ui.span("Canaries first, then by health", "muted") }),
				ui.node("tabs", { key = "filter", variant = "segmented", active = state.filter, items = {
					{ id = "all", label = "All" },
					{ id = "attention", label = "Needs attention" },
				} }),
			}),
			ui.node("table", {
				key = "table",
				selectable = true,
				selected = state.selected,
				empty = "No service needs attention",
				cols = {
					{ id = "name", head = "Service", grow = 1, truncate = "middle", priority = 9 },
					{ id = "state", head = "State", priority = 6 },
					{ id = "version", head = "Version", mono = true, priority = 2 },
					{ id = "p95", head = "p95", align = "end", mono = true, priority = 8 },
					{ id = "errors", head = "Errors", align = "end", mono = true, priority = 7 },
					{ id = "trend", head = "Latency", priority = 3 },
					{ id = "deployed", head = "Deployed", align = "end", priority = 1 },
				},
				rows = rows,
			}),
		}),
		detail(state),
	})
end

-- event(state, ev, cx): the table is main.services.list.table, the filter main.services.list.bar.filter
if ev.ev == "select" and ev.id == "main.services.list.table" then
	state.selected = ev.item
elseif ev.ev == "select" and ev.id == "main.services.list.bar.filter" then
	state.filter = ev.item
elseif ev.ev == "activate" or (ev.ev == "action" and ev.act == "logs") then
	open_logs(cx, ev.item or state.selected)
elseif ev.ev == "action" and ev.act == "promote" then
	promote_service(state, state.selected)
elseif ev.ev == "action" and ev.act == "restart" then
	ask_restart(state, ev.item or state.selected)
elseif ev.ev == "action" and ev.act == "rollback" then
	ask_rollback(state, state.selected)
end
```

`p`、`l`、⇧R 和 `b` 键作用于所选服务，正如其卡片所示。没有选中任何东西时保留
卡片，带一行弱化文字（“Select a service”），这样布局不会跳动。自身持有列表的卡片
（该服务最近的部署）显示最后几行，从数据中切片；长文本（报告、日志）则完整显示：
卡片变高，页面滚动。

### 没有详情卡片时

一个短列表，其每一行各有一个操作，可以跳过卡片：操作是一个 `sm` 按钮单元格。
只有所选行的按钮是 `primary`，带其按键；其他可以执行该操作的行获得一个 `default`
按钮，这样屏幕保持一个 primary，并且它跟随选择。

```tsx
act:
   svc.state !== 'canary'
      ? ''
      : svc.name === s.selected
        ? { button: { text: 'Promote', act: 'promote', variant: 'primary', keys: ['p'] } }
        : { button: { text: 'Promote', act: 'promote' } },
```

```lua
local promote = nil
if svc.state == "canary" then
	promote = { text = "Promote", act = "promote" }
	if svc.name == state.selected then
		promote.variant, promote.keys = "primary", { "p" }
	end
end
-- in the row's cells
act = promote and { button = promote } or "",
```

`act` 列使用 `align: "end"`，不设 `grow`。

### 快捷键图例

页面的按键放在 `dock` 中：一个带 `key` span 的弱化 `text`，按照人们伸手去按的顺序
排列。位于按钮上的按键也会在那里显示。

```tsx
const LEGEND: [string[], string][] = [
   [['tab'], 'views'], [['up', 'down'], 'select'], [['p'], 'promote'], [['l'], 'logs'],
   [['shift+r'], 'restart'], [['b'], 'roll back'], [['r'], 'refresh'], [['q'], 'quit'],
];

function Legend() {
   return (
      <text key="keys">
         {LEGEND.flatMap(([keys, what]) => [...keys.map(k => span(k, 'key')), span(` ${what}  `, 'muted')])}
      </text>
   );
}
```

```lua
local LEGEND = {
	{ { "tab" }, "views" }, { { "up", "down" }, "select" }, { { "p" }, "promote" }, { { "l" }, "logs" },
	{ { "shift+r" }, "restart" }, { { "b" }, "roll back" }, { { "r" }, "refresh" }, { { "q" }, "quit" },
}

local function legend()
	local spans = {}
	for _, entry in LEGEND do
		for _, k in entry[1] do
			spans[#spans + 1] = ui.span(k, "key")
		end
		spans[#spans + 1] = ui.span(" " .. entry[2] .. "  ", "muted")
	end
	return ui.node("text", { key = "keys", spans = spans })
end
```

有事实要沿底部显示的程序（一个分支、一个时钟）改用
[`status`](../elements/chrome.md#status) 栏，其按键提示放在一个分段中。

### 确认条

破坏性操作就地询问：一张错误色调的卡片，用一句话说明后果，Cancel 和该操作本身
放在其头部的 `end`。Cancel 是 `quiet`，带 `keys: ['esc']`，操作是 `danger`，带
`keys: ['enter']`：Escape 取消，Enter 确认。任何可撤销的东西都直接撤销，而不是
请求确认。

一个重要但不具破坏性的操作（它消耗配额或无法撤回，例如对已评分运行执行 Approve）
以同样方式询问，用 `tone="accent"` 和 `primary` 确认按钮。该确认条打开期间，它的
按钮就是屏幕唯一的 primary：在确认条关闭之前，把详情卡片（或行）的按钮画成
`default`。

```tsx
<card
   key="confirm"
   tone="error"
   icon="history"
   head={`Roll back ${s.confirm.service} to ${s.confirm.to}?`}
   end={
      <row gap="sm">
         <button variant="quiet" keys={['esc']} onClick={cancel}>Cancel</button>
         <button variant="danger" keys={['enter']} busy={s.rollingBack} onClick={rollBack}>Roll back</button>
      </row>
   }
>
   <text>
      <span s="muted">Traffic moves to </span>
      <span s="mono">{s.confirm.to}</span>
      <span s="muted"> at once; the current version keeps running for 10 minutes.</span>
   </text>
</card>
```

```lua
ui.card("Roll back " .. c.service .. " to " .. c.to .. "?", {
	ui.node("row", { key = "end", gap = "sm" }, {
		ui.button("Cancel", { key = "cancel", variant = "quiet", keys = { "esc" }, actions = { click = "cancel" } }),
		ui.button("Roll back", { key = "go", variant = "danger", keys = { "enter" }, busy = state.rolling_back,
			actions = { click = "rollback-confirm" } }),
	}),
	ui.text({ ui.span("Traffic moves to ", "muted"), ui.span(c.to, "mono"),
		ui.span(" at once; the current version keeps running for 10 minutes.", "muted") }),
}, { key = "confirm", tone = "error", icon = "history", ["end"] = "main.confirm.end" })
```

重要但不具破坏性的那种，TSX 写法：

```tsx
<card
   key="confirm"
   tone="accent"
   icon="check"
   head={`Approve ${s.ask.step} as a scored run?`}
   end={
      <row gap="sm">
         <button variant="quiet" keys={['esc']} onClick={cancel}>Cancel</button>
         <button variant="primary" keys={['enter']} onClick={approve}>Approve</button>
      </row>
   }
>
   <text><span s="muted">It uses 1 of today's 3 scored runs.</span></text>
</card>
```

把确认条放在 `dock` 中、快捷键图例上方，这样页面滚动时它仍在视野内。需要超过
一句话的决策使用模态 [`overlay`](../elements/chrome.md#overlay)，按钮放在其 `foot`。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/guides-design-confirm.light.png" srcset="/figures/guides-design-confirm.light.png 2x" alt="一张带红环和历史图标的卡片，询问 Roll back api-gateway to 2.3.0?，其头部右侧是一个带 esc 键帽的安静 Cancel 按钮和一个带回车键帽的红色调 Roll back 按钮，下面是一句弱化句子，版本以等宽显示">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/guides-design-confirm.dark.png" srcset="/figures/guides-design-confirm.dark.png 2x" alt="一张带红环和历史图标的卡片，询问 Roll back api-gateway to 2.3.0?，其头部右侧是一个带 esc 键帽的安静 Cancel 按钮和一个带回车键帽的红色调 Roll back 按钮，下面是一句弱化句子，版本以等宽显示">
<figcaption>一个确认条：用一句话说明后果，危险按钮用着色而非填充。</figcaption>
</figure>

## 四种状态

每一种都要设计；没有一种是事后补的。

| 状态 | 显示 | 不要 |
| --- | --- | --- |
| 加载 | 它将来的样子：在数据将要出现的位置放一个形状与该视图一致的 [`skeleton`](../elements/motion.md#skeleton)，或一个指明工作的 `shimmer` 或 `spinner`（“Fetching services…”） | 空窗格中一个赤裸的转圈、“Loading…” |
| 空 | 表格的 `empty` 行，或在视图位置放一个 [`empty`](../elements/layout.md#empty)：缺什么、为什么，以及修复它的那一个 `button` | 空框、缺失的视图 |
| 错误 | 在视图位置放一张 `tone: "error"` 的 `card`：头部说明什么失败了，`code` 中是工具自己的消息，以及一个 Retry `button` | 一条滚动就消失的红线、为持续失败弹出的 toast |
| 成功 | 变更本身：行状态翻转、计数跳动。只有当效果在视野之外时才用 `toast` | 一个对话框、一条常驻的横幅 |

```tsx
function Services({ s }: { s: State }) {
   if (s.loading && s.services.length === 0) return <shimmer key="services">Fetching services…</shimmer>;
   if (s.error)
      return (
         <card key="services" icon="server" head="Couldn't fetch services" tone="error"
            end={<button icon="repeat" keys={['r']} onClick={refresh}>Retry</button>}>
            <code>{s.error}</code>
         </card>
      );
   return <ServicesView s={s} />;
}
```

```lua
local function services_state(state)
	if state.loading and #state.services == 0 then
		return ui.node("shimmer", { key = "services", text = "Fetching services…" })
	end
	if state.error then
		return ui.card("Couldn't fetch services", {
			ui.button("Retry", { key = "end", icon = "repeat", keys = { "r" }, actions = { click = "refresh" } }),
			ui.code(state.error),
		}, { key = "services", icon = "server", tone = "error", ["end"] = "main.services.end" })
	end
	return services(state)
end
```

跨这些状态保持视图的 `key` 不变，这样内容变化时它留在原地。头部行、统计和标签页
始终绘制。

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/guides-design-states.light.png" srcset="/figures/guides-design-states.light.png 2x" alt="Services 视图在带标签的分隔线下的三种状态：加载，表格位置一条闪烁的 Fetching services… 行；空，工具栏中 Needs attention 在其分段筛选器中处于活动状态，位于表格表头之上，以及居中的弱化行 No service needs attention；错误，一张带红环、标题为 Couldn't fetch services 的卡片，里面以等宽显示工具的错误，头部有一个带 R 键帽的 Retry 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/guides-design-states.dark.png" srcset="/figures/guides-design-states.dark.png 2x" alt="Services 视图在带标签的分隔线下的三种状态：加载，表格位置一条闪烁的 Fetching services… 行；空，工具栏中 Needs attention 在其分段筛选器中处于活动状态，位于表格表头之上，以及居中的弱化行 No service needs attention；错误，一张带红环、标题为 Couldn't fetch services 的卡片，里面以等宽显示工具的错误，头部有一个带 R 键帽的 Retry 按钮">
<figcaption>加载、空和错误，出现在 Services 视图的位置。</figcaption>
</figure>

## 键盘

凡是指针可及的操作，按键也都可及，而且按键会显示出来。

- 按键归你的程序所有：它们到达区块的 `key` 处理器或 TSP 程序的输入，从不到达
  节点。`button` 从不接受焦点，因此点击它之后按键仍在你手中。
- 在每个操作所在处显示它的按键：按钮上的 `keys`，页面的按键放在 `dock` 中的
  快捷键图例（带 `key` span 的弱化 `text`，或一个 `status` 分段）。
- 使用常用按键：Tab 和 ⇧Tab（或 `[` 与 `]`）切换视图，↑/↓ 和 j/k 移动选择，
  Enter 打开，`r` 刷新，`/` 筛选，⌘Enter 提交。
- Escape 一次退出一层：一个确认条，然后是一个筛选器或搜索，然后是一个打开的
  详情。选择不是一层，因此 Escape 不会清除它。没有可退出之物时，Escape 和 `q`
  退出全屏应用。
- 用按键移动选择会改变 `selected`；表格会把它滚动到可见处。不要为一天要发生
  上百次的事加动画。

## 光标

Tern 在视图中一切可点击的东西上显示手形指针：按钮、可选中行、标签页、列表项、
可折叠头部、链接、带 `click` 操作的节点，以及 `el` 的标签、复选框和单选按钮。
禁用和忙碌的控件显示箭头（[`.sf-act`](../styles/index.md#on-node-elements)）。
绝不要自己设置 `cursor`：有 `cursor: pointer` 的行旁边配一个没有它的按钮，
正是这些类型所避免的不一致。

## 何时写 CSS

很少。先找一个 prop：`tone`、span 记号、`gap`、`grow`、`min`/`max`、`variant`、
`size`、`mono`、`align`。当某样东西确实没有对应的 prop 时：

- 把每条规则限定在你的界面（`[data-surface='plugin.<plugin>.<block>']`）或你
  自己的 `role` 内；
- 用记号着色（`--t1`…`--t4`、`--l1`…`--l4`、`--accent`、`--ok`、`--warn`、
  `--bad`、`--tc`），底色用 `rgb(from var(--accent) r g b / 10%)`，绝不用十六进制
  值或 `#fff`；
- 细线是 `box-shadow: inset 0 0 0 1px var(--l2)`，不是边框；
- 不要重设 Tern 的类型样式，不要设置 `cursor`，不要从头给 `button` 和 `table`
  元素设样式：它们的默认值已经匹配。

关于作用域和钩子见[为视图设置样式](../styles/index.md)。

## 反模式

这些来自用本文档早期版本构建的真实仪表盘。每一个都靠结构和 prop 解决，而不是靠
更多 CSS。

**卡片中的卡片。** 一张头部卡片里嵌着一个 `stats` 槽，或一张面板卡片里装着它自己
的卡片：环套着环，每一层内边距都在吃掉宽度。

```tsx
<card key="head" head="Arena">
   <stats key="stats" items={tiles} />
   <card key="lanes" head="Lanes"><table key="t" … /></card>
</card>
```

改后：头部行和统计条直接放在 `main` 中，表格直接放在其视图中；一张卡片容纳一个
对象，不含任何像卡片的东西。

**把仪表盘做成卡片网格。** 一个 `wrap` 的 `row` 装六张卡片，每张都带 `grow` 和
一个 `min.w`，高度各不相同：它们的边缘永远对不齐，视线来回折返。改后：一条
`tabs` 条，每个标签一个全宽视图，只有主列表/详情这一对并排。

**在迷你图或数字列上设 `grow`。** `{ id: 'trend', grow: 1 }` 把表格撑开：多余
宽度落在名称和它们的数字之间，迷你图留下一段空隙。改后：只在名称列上设
`grow: 1`；数字用 `align: "end"` 和 `mono`。

**把页面头部做成一张容纳一切的卡片。** 第一张卡片承载名称、一行事实、徽章、一个
统计槽和一个 Refresh 按钮，于是页面顶部看起来既沉重又半空。改后：头部行（`title`
记号、弱化元信息、右侧的徽章和 Refresh）和它下方的统计条，两者都在页面上。

**所有面板同时显示。** 泳道、工作线程、步骤、检查项和模型堆叠或并排，每一个都被
挤到几行。改后：带计数的标签页（`Steps 1,240`）、只显示活动视图、Tab/⇧Tab 切换，
以及一个说明这一点的快捷键图例。

**一张手工表格、按钮和颜色的样式表。** 七十行 CSS 重建这些类型所绘制的东西，带
在主题中会破裂的字面 `#fff`，以及只在行上出现的指针光标：

```css
.g { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.g th { text-align: left; font-weight: 400; color: var(--sf-c-muted); padding: 1px 6px; … }
.g tr.pick { cursor: pointer; }
.g tr.pick:hover td { background: var(--l1); }
.g tr.sel td { background: rgb(from var(--sf-c-accent) r g b / 14%); }
.ok { color: var(--sf-c-success); }
.warn { color: var(--sf-c-warning); }
.bad { color: var(--sf-c-error); }
button.btn { padding: 0 9px; margin-left: 6px; border-radius: 5px; background: var(--l1); … }
.g td button.btn { padding: 0 6px; line-height: 1.2; }
button.btn.go { background: var(--accent-fill); color: #fff; box-shadow: none; }
```

改后：没有样式表。`selectable` 和 `selected` 给出悬停、手形和选择；色调和 span
记号给出颜色；`button` 类型和按钮单元格给出按钮。

**一个 `html.table` 仪表盘，单元格里塞着一块强调色板。** 行是带 `onClick` 的
`html.tr`，迷你图嵌套在 `td` 里，颜色靠类，一个强调色填充的 `html.button` 被
挤进行里：

```tsx
<card key="lanes" head={[{ t: 'Lanes', s: 'strong' }, { t: '  1-5 select', s: 'dim' }]}>
   <html.table key="t" class="g">
      <html.tr key="h">
         <html.th key="a">Lane</html.th>
         <html.th key="b" class="n">Our best</html.th>
         <html.th key="c">Trend</html.th>
         <html.th key="f" class="n">Gap</html.th>
         <html.th key="i">Awaiting approval</html.th>
      </html.tr>
      {lanes.map(lane => (
         <html.tr key={lane.id} class={lane.id === m.lane ? 'pick sel' : 'pick'} onClick={() => selectLane(lane.id)}>
            <html.td key="lane" class="lane">{lane.name}</html.td>
            <html.td key="best" class="n"><html.span key="x" class="b">{x3(lane.best)}</html.span></html.td>
            <html.td key="trend" class="trend"><chart key="c" kind="spark" token="success" series={lane.series} /></html.td>
            <html.td key="gap" class={`n ${lane.gap < 0.1 ? 'warn' : 'bad'}`}>{pct(lane.gap)}</html.td>
            <html.td key="aw">
               {lane.awaiting ? <html.button key="b" class="btn go" onClick={() => askApprove(lane.id)}>Approve</html.button> : null}
            </html.td>
         </html.tr>
      ))}
   </html.table>
</card>
```

改后：页面结构。一个头部行和一个统计条；泳道、步骤及余下内容的标签页；在泳道视图中
一个全宽的表格，它自行定尺寸、选择、复制和隐藏列，`grow` 只在泳道名称上，旁边是
所选泳道的卡片。卡片头部持有屏幕唯一的 primary——Approve，带其 `a` 键；行上不带
按钮，等待中的步骤在一个 `pending` 圆点之后的文本单元格中显示。

```tsx
<row key="lanes" gap="lg" align="stretch">
   <col key="list" grow={1} basis={0}>
      <table
         key="table"
         selectable
         selected={m.lane}
         cols={[
            { id: 'lane', head: 'Lane', grow: 1, priority: 9 },
            { id: 'best', head: 'Our best', align: 'end', mono: true, priority: 8 },
            { id: 'trend', head: 'Trend', priority: 2 },
            { id: 'gap', head: 'Gap', align: 'end', mono: true, priority: 7 },
            { id: 'awaiting', head: 'Awaiting', priority: 6 },
         ]}
         rows={lanes.map(lane => ({
            id: lane.id,
            cells: {
               lane: lane.name,
               best: x3(lane.best),
               trend: { spark: { values: lane.series, tone: 'success' } },
               gap: [{ t: pct(lane.gap), s: lane.gap < 0.1 ? 'warning' : 'error' }],
               awaiting: lane.awaiting ? { text: lane.awaiting, dot: 'pending' } : '',
            },
         }))}
         onSelect={ev => selectLane(ev.item)}
      />
   </col>
   <card
      key="detail"
      head={sel.name}
      meta={`lane ${sel.n}`}
      min={{ w: '44ch' }}
      max={{ w: '56ch' }}
      end={
         sel.awaiting && (
            <button variant="primary" size="sm" keys={['a']} onClick={() => askApprove(sel.awaiting)}>
               {`Approve ${sel.awaiting}`}
            </button>
         )
      }
   >
      <kv
         key="facts"
         items={[
            { k: 'Our best', v: [{ t: x3(sel.best), s: 'mono' }, { t: `  CI ${ci(sel)}`, s: 'muted' }] },
            { k: 'Leader', v: [{ t: x3(sel.leader), s: 'mono' }] },
            { k: 'Gap', v: [{ t: `${pct(sel.gap)} to match`, s: 'error' }] },
            { k: 'Awaiting', v: sel.awaiting ? [{ t: sel.awaiting, s: 'pending' }] : [{ t: 'nothing', s: 'muted' }] },
         ]}
      />
   </card>
</row>
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/guides-design-before.light.png" srcset="/figures/guides-design-before.light.png 2x" alt="改前：一张等宽、手工设样式、内边距不均的表格，浅淡的选择，彩色文字，以及单元格里一个局促的强调色填充 Approve 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/guides-design-before.dark.png" srcset="/figures/guides-design-before.dark.png 2x" alt="改前：一张等宽、手工设样式、内边距不均的表格，浅淡的选择，彩色文字，以及单元格里一个局促的强调色填充 Approve 按钮">
<figcaption>改前：<code>html.table</code>、一张样式表，以及处处等宽。</figcaption>
</figure>

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/guides-design-after.light.png" srcset="/figures/guides-design-after.light.png 2x" alt="改后：一张无衬线的 Kernel arena 页面：标题以及弱化的地址和运行时长，右侧是 Live judge 和 Connected 徽章，一条四项统计的扁平条（紫色的 Awaiting approval 1、红色的 Checks left 0/100、GPU queue、Cost），下划线标签 Lanes、Steps 1,240、Checks 和 Models，以及一张全宽的四泳道表格，等宽数字右对齐、带迷你图和彩色差值，所选 softmax 行在紫色圆点后显示其等待中的 step-41；旁边是一张 softmax 卡片，其头部有一个带 A 键帽的渐变 Approve step-41 按钮，下面是键/值事实；底部有一条按键图例">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/guides-design-after.dark.png" srcset="/figures/guides-design-after.dark.png 2x" alt="改后：一张无衬线的 Kernel arena 页面：标题以及弱化的地址和运行时长，右侧是 Live judge 和 Connected 徽章，一条四项统计的扁平条（紫色的 Awaiting approval 1、红色的 Checks left 0/100、GPU queue、Cost），下划线标签 Lanes、Steps 1,240、Checks 和 Models，以及一张全宽的四泳道表格，等宽数字右对齐、带迷你图和彩色差值，所选 softmax 行在紫色圆点后显示其等待中的 step-41；旁边是一张 softmax 卡片，其头部有一个带 A 键帽的渐变 Approve step-41 按钮，下面是键/值事实；底部有一条按键图例">
<figcaption>改后：同样的数据作为一个页面：头部行、统计条、标签页，以及所选泳道卡片旁的表格。</figcaption>
</figure>

**把事实写成一串文本。** 一行 `muted` 标签和值的表头
（`tokens 1.2M in / 340k out · cost ≈ $4.10`）把数字挤在眼睛找不到的地方。改后：
头部行把身份事实（arena URL、运行时长）弱化地放在标题之后，状态事实（实时或
试运行评审、连接）作为徽章放在其右侧，然后是一个最多四块的 `stats` 条，单位和
其他内容放在 `sub` 中。

**处处等宽。** 界面打开时没有 `font`，于是标签、头部和散文读起来像终端输出。
改后：`font: "sans"`，并在机器字符串上使用 `mono: true` 或 `mono` 记号。

**手工颜色。** 基于 `--sf-c-*` 变量的 `.ok`、`.warn`、`.bad` 和 `.acc` 类。改后：
`success`、`warning`、`error` 和 `accent` span 记号，或节点上的 `tone`。

**行上有指针，按钮上却是箭头。** 只在 `tr.pick` 上设 `cursor: pointer`。改后：
什么也不设；Tern 在一切可点击的东西上显示手形。

## 审查清单

在发布一个视图之前，检查：

- [ ] 应用以 `font: "sans"` 打开；id、版本、路径、尺寸和时间都是等宽（`mono`
      列、`mono`/`path` 记号）；`kv` 和文本中的数字用 `mono`，而不是 `num`。
- [ ] 页面从顶部读起：一个头部行（`title` 记号中的名称、弱化元信息、右侧的徽章
      和全局控件），然后最多四块 `stats`，然后超过两个面板时用标签页。
- [ ] 没有卡片容纳表格、`stats` 统计条或另一张卡片；卡片是对象（所选条目、
      确认条、错误）。
- [ ] 一次显示一个视图，全宽；只有主列表和详情并排，卡片宽度 44–56ch。
- [ ] 没有 `html.table` 承载数据；表单之外没有 `html.button`；没有样式表重建某个
      类型。
- [ ] 没有十六进制颜色，没有你自己的颜色类，没有 `cursor`。
- [ ] 屏幕上最多一个 `primary` 按钮：在详情卡片头部，或没有卡片时在所选行上（带其
      按键），其他每一行都是 `default`。
- [ ] 每张表格恰好有一个 `grow` 列，即它的主文本（网格：每个值列 `grow: 1`，行标签
      列不设）；数字是 `align: "end"` 和 `mono`，并带单位；`grow` 列具有最高的
      `priority`，迷你图和次要列最低。
- [ ] 破坏性操作在错误色调的确认条中用 `danger` 按钮询问；重要的操作在强调色调的
      条中用 `primary` 按钮询问；Cancel 是 `quiet`，带 `esc`，确认带 `enter`，两者
      都在确认条的 `end` 中。
- [ ] 行、表格和详情卡片中的按钮是 `sm`；头部行、栏和确认条中的按钮是 `md`。
- [ ] 每张卡片都有 `head`，在有帮助处有 `icon`，其事实在 `meta` 中，其操作和状态
      徽章在 `end` 中。
- [ ] 状态采用其色调：等待 `pending`，工作 `accent`（第二个工作状态 `info`），
      健康 `success`，降级 `warning`，失败 `error`，空闲 `muted`。
- [ ] 表格中的持续时间是文本，随变化重新渲染。
- [ ] 长路径从中间截断，完整值放在 `title` 中。
- [ ] 颜色只出现在表示状态的地方：圆点、徽章、一个词。
- [ ] 加载、空、错误和成功看起来都经过设计。
- [ ] 每个操作都有按键，按键有效，并且 `keys` 或快捷键图例显示它；Tab 和 ⇧Tab
      切换视图。
- [ ] Escape 一次退出一层（确认条、筛选器、打开的详情；不包括选择），没有可退之
      物时用 `q` 退出。
- [ ] 浅色和深色主题都读得通；在 80 列宽下没有内容被裁切。
- [ ] 在 Tern 之外，程序打印一个读得通的纯文本回退（或传入你自己的 `fallback`）。

## 相关页面

- [元素](../elements/index.md)：每一个类型、prop 和事件。
- [构建视图](views.md)和[区块](blocks.md)：插件中的视图。
- [界面协议](../protocol/index.md)和 [SDK](../protocol/sdks.md)：来自程序的视图。
- [为视图设置样式](../styles/index.md)：当 prop 不够用时。
