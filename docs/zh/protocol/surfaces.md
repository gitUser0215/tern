# 界面

一个**界面**是程序在其窗格中显示的文档。活动界面中的一切
在任何时候都保持可编辑，包括滚动进入历史的那些部分：回滚缓冲区是文档的一部分，而不是过去行的封闭记录。
一个窗格在其回滚缓冲区中容纳任意数量的已关闭界面，但
每个屏幕缓冲区每种模式最多一个活动界面。

## 模式

| 模式 | 用于 | 位置 | 程序之后 |
| --- | --- | --- | --- |
| `inline`（默认） | 在窗格中运行会话的程序（omp） | 主屏幕的光标行处，活动时拥有该窗格 | 在下一个 shell 提示符处丢弃 |
| `screen` | 全屏视图（一个应用、一个全屏覆盖层） | 覆盖整个窗格，像备用屏幕 | 关闭时丢弃 |
| `flow` | 非全屏的程序：打印表格、提问或显示进度然后退出的 CLI（特性 `flow`） | 主屏幕的光标行处，位于其周围输出之中 | 像输出一样保留在回滚缓冲区中 |

## 打开与关闭

```json
// tsp;o
{"id":"s1","mode":"inline","title":"omp","role":"omp.session"}
```

| 字段 | 含义 |
| --- | --- |
| `id` | 你对界面的名字：帧和事件以 `sf` 携带它。必需；没有它的 `o` 是错误。给每个打开的界面它自己的 id：`f` 和 `x` 会前往第一个具有该 id 的打开界面，即活动屏幕缓冲区的第一个。 |
| `mode` | `inline`、`screen` 或 `flow`。未知模式是错误。 |
| `title` | 命名窗格，直到你的程序设置自己的标题（OSC 0/2）。 |
| `role` | 为样式表命名界面：它是界面三个区域元素（`omp.session`、`omp.rewind`）上的 `data-surface`。不是 `data-role`，那属于区域节点。 |
| `adopt` | `true` 重新打开一个已关闭的内联界面（见下文）。 |
| `listen` | `false` 表示程序从不读取其输入（见下文）。默认 `true`。 |
| `closable` | `true` 表示关闭窗格不会丢失任何东西，因此 Tern 会不询问就关闭它（见下文）。默认 `false`。 |
| `font` | `"sans"` 以 UI 字体绘制界面，`"mono"` 以终端字体（见下文）。默认 `"mono"`；任何其他值都是 `"mono"`。 |

- **内联。** 锚定在主屏幕的光标行；它随
  回滚缓冲区流动。活动时它像备用屏幕一样拥有窗格
  （**干净窗格**）：shell 的行、启动程序的命令、
  回滚缓冲区和更旧的已关闭界面都不绘制，且界面第一行之上
  不滚动任何内容。它们会在界面关闭或挂起时回来。在备用屏幕上打开
  一个是错误。
- **屏幕。** 像备用屏幕一样填充窗格，包括覆盖层。
  关闭时丢弃，无论 `keep` 说什么。
- **流。** 像 `inline` 一样锚定在主屏幕的光标行（在备用屏幕上
  是错误），但它从不拥有窗格：其上方的 shell 行
  和下方的输出保留，它像那些行一样横跨窗格，
  没有转录的聊天样式。它是命令输出：关闭它
  （`x` 带 `keep:true`，或程序退出）会将它留在原处，下一个 shell 提示符也一样，如果程序让它开着，提示符会先关闭它。它
  一直保留到其锚定行离开回滚缓冲区。打开时它像内联界面一样是活动
  界面，带帧、事件、`dock` 和 `layer`。
- **可安全关闭。** 在**运行中的程序**上开启**关闭前确认**
  （`confirm_close`，默认值），Tern
  在关闭仍在运行程序的窗格前会询问。一个不保留任何会因关闭而丢失的东西的程序（一个查看器、一个仪表盘）以
  `closable:true` 打开其界面：在该界面打开期间，窗格关闭时无需
  提示。它仅适用于那一个界面；一旦它关闭，或通过一个不重复它的
  `adopt`，程序再次守护关闭。一个有时有未保存工作的程序改为用
  程序状态序列 `ESC ] 7501 ; state=idle ESC \`（或 `BEL` 代替
  `ESC \`）报告其状态：一旦程序报告，Tern 只在最后报告
  说 `state=working` 或 `state=blocked` 时询问，因此在有未保存内容时写
  `state=working`，在重新安全时写 `state=idle`。
- **不监听。** `listen:false`（任何模式）表示程序从不读取
  其输入。Tern 随后不发送任何关于界面的东西：没有确认（发送帧
  而不等待信用额度），没有事件，没有错误，在你下一次 `q` 或监听 `o` 之前完全没有
  答案。其控件不会翻转。以这种方式打印静态视图的程序
  不需要原始模式，也不会在输入队列中为 shell 留下任何东西：

  ```text
  ESC _ tsp;o;{"id":"ls","mode":"flow","listen":false} ESC \
  ESC _ tsp;s;{"sf":"ls","name":"main","css":".size{text-align:right}"} ESC \
  ESC _ tsp;f;{"sf":"ls","s":1,"ops":[["add","main","ls",null,{"id":"main","k":"col","c":[
    {"id":"t","k":"el","p":{"tag":"table"},"c":[
      {"id":"a","k":"el","p":{"tag":"tr"},"c":[
        {"id":"a.n","k":"el","p":{"tag":"td","text":"Cargo.toml"}},
        {"id":"a.s","k":"el","p":{"tag":"td","class":"size","text":"2.1K"}}]},
      {"id":"b","k":"el","p":{"tag":"tr"},"c":[
        {"id":"b.n","k":"el","p":{"tag":"td","text":"README.md"}},
        {"id":"b.s","k":"el","p":{"tag":"td","class":"size","text":"14K"}}]},
      {"id":"c","k":"el","p":{"tag":"tr"},"c":[
        {"id":"c.n","k":"el","p":{"tag":"td","text":"build.rs"}},
        {"id":"c.s","k":"el","p":{"tag":"td","class":"size","text":"312"}}]}]}]}]]} ESC \
  ESC _ tsp;x;{"id":"ls","keep":true} ESC \
  ```

  <figure class="tn-figure">
  <img class="tn-light" loading="lazy" decoding="async" src="/figures/protocol-surfaces-ls.light.png" srcset="/figures/protocol-surfaces-ls.light.png 2x" alt="一张三行的文件名表格，其大小右对齐，作为命令输出保留在窗格中">
  <img class="tn-dark" loading="lazy" decoding="async" src="/figures/protocol-surfaces-ls.dark.png" srcset="/figures/protocol-surfaces-ls.dark.png 2x" alt="一张三行的文件名表格，其大小右对齐，作为命令输出保留在窗格中">
  <figcaption>已关闭的流界面：表格像其周围的行一样横跨窗格。</figcaption>
  </figure>

- **字体。** 界面默认以终端的 mono 字体绘制，这
  适合 shell 输出中的输出。`font:"sans"`（特性 `font`）改为以
  UI 字体绘制它，如同 Tern 自己的应用，这是应用（仪表盘、
  表单、会话）应该打开的方式（[设计视图](../guides/design.md#typography)）。
  它的三个区域元素获得类 `sf-sans`：文本为 `13px/18px` Geist
  （`--sans`），随界面缩放，区域的行（`--sf-lh`、
  `"lines"` 范围、列表行、表格行）为 18px 而非终端的。
  机器字符串保持 mono：跨度标记 `mono`、`code`、`num`、`path` 和
  `key` 以 12.5px 在终端字体中绘制，带 `mono` 的表格列也是如此，显示机器文本的种类（`code`、`diff`、`ansi`、
  `rows`、`editor`、`input`、`json`、`kbd`、`math`，以及 `md` 中的围栏代码）
  保持终端字体、大小和行高。其他一切（`text`、`md` 散文、
  卡片和节标题、`kv`、列表、标签页、徽章、表格、树）跟随
  区域。采用性的 `o` 接受它携带的 `font`。

  ```text
  ESC _ tsp;o;{"id":"app","mode":"screen","title":"Deploys","font":"sans"} ESC \
  ```

- **屏幕覆盖内联。** 不使用备用屏幕的程序
  在其内联界面活动时通过打开屏幕界面来显示全屏视图。屏幕
  界面覆盖窗格：网格行和内联界面的 `main`、`dock` 和覆盖层被隐藏，指针输入、
  光标和视图事件（`resize`、`visible`）前往屏幕界面。它
  从不关闭或更改内联界面：其文档、`dock`、`layer`、
  焦点和帧序列保持原样，发往它的帧仍然
  适用。当屏幕界面关闭时，内联界面再次完全按原样显示。无需
  重新发送任何东西。
- **替换。** 新的 `o` 替换缓冲区的相同模式活动界面：内联或流界面会像 `keep:true` 一样关闭，屏幕界面则
  丢弃。新的内联 `o`（程序启动其会话）也会丢弃
  任何仍覆盖该缓冲区的屏幕界面。屏幕 `o` 从不触碰
  内联界面，两者也不触碰流界面。
- **关闭。** `x` 带 `{"id":"s1","keep":true}` 关闭界面：其
  仅活动区域（`dock`、覆盖层、焦点）消失，其 `main` 留在
  回滚缓冲区中，内联界面直到 shell 的下一个提示符，流界面则永久。
  `keep:false` 移除它。`keep` 默认为 `true`。
- **采用。** `o` 带 `{"id":"s1","adopt":true}` 重新打开此窗格回滚缓冲区中仍具有该 id 的最新已关闭
  内联界面：相同的
  文档，再次完全可编辑，没有 `dock` 或 `layer`（关闭时丢弃了
  它们；请再次添加）。`mode` 被忽略；`title` 和 `role` 在给定时替换
  旧的，`listen` 像任何 `o` 一样适用。像新的内联
  `o` 一样，它关闭缓冲区的活动内联界面（如同 `keep:true`）并
  丢弃屏幕界面；采用已经活动的 id 什么也不做。程序在停止/启动循环（一个外部编辑器）之后采用，使其转录继续在原处，而不是打印第二个副本。如果
  id 不在窗格中，Tern 回答 `{"ev":"gone","ids":["s1"]}`（除非
  `o` 说 `listen:false`），然后你打开一个新界面。
- **挂起。** `["suspend"]` 和 `["resume"]` 帧操作将窗格交还给
  网格一段时间（一个交互式 shell 命令、一个外部
  `$EDITOR`）。挂起的界面保留其位置且不获得指针焦点；
  网格输出出现在其下方。
- **崩溃安全。** 当窗格的进程退出时，每个活动界面都关闭：
  内联和流界面像 `keep:true` 一样（死窗格保留以供阅读），
  屏幕界面丢弃。RIS（`ESC c`）清除屏幕及其界面。
  之后程序被确知已消失，Tern 不再发送任何东西，直到
  有东西请求（`q`）或打开界面（`o`）。
- **回到提示符。** 一个 shell 提示符（OSC 133;A）意味着程序已
  消失。Tern 丢弃窗格的每个内联和屏幕界面，包括
  以 `keep:true` 关闭的那些，因此退出会话程序会将其
  转录从窗格上移除，shell 的行按原样显示。如果程序在其内联界面锚定行下方的网格中未写入任何内容，
  锚定行被撤销，shell 的光标回到程序
  找到它的位置。流界面和 Tern 自己的命令透镜区块保留：它们是
  命令输出。
  因此内联界面上的 `keep:true` 只在程序
  拥有窗格且中间没有提示符期间有效。在作业控制挂起
  （`^Z`、`fg`）之后，`adopt` 会听到 `gone`。
- **离开。** 在你停止读取输入*之前*关闭你的界面（`x`），然后
  短暂排空输入，使在途的回复和事件永远不会到达
  pty 的下一个读取者。那个读取者通常是 shell，它会将它们
  当作输入的文本：zsh 将 `ESC _` 读作插入上一个词。永不打印或回显
  TSP 输入。不读取输入的程序改为以 `listen:false` 打开。
- **标题。** 当命令打开其第一个监听界面（不是
  `listen:false`）时，Tern 丢弃 shell 给窗格的标题（zsh 的
  preexec 标题是命令行），因此 `o` 的 `title` 命名窗格，
  直到程序设置自己的；在 `o` 之后设置你的。同一命令的后续界面
  不干扰程序的标题。
- **杂散输出。** 界面活动时不是 TSP 的字节（一个
  库的日志、stderr）照常前往网格。当内联界面
  拥有窗格时，它们与网格的其余部分一起保持隐藏，直到它关闭或
  挂起。
- **备用屏幕。** 切换到备用屏幕的程序（你的程序启动的
  `vim`）照常覆盖窗格。内联和流
  界面属于主屏幕，在其结束时回来。屏幕
  界面属于它打开时活动的缓冲区：在备用屏幕上打开的一个
  在程序离开（或清除）备用屏幕时消失，监听的程序会听到
  `{"ev":"gone","sf":"s1","ids":["s1"]}`。

## 在网格中锚定

内联或流界面恰好占据一个网格行，其**锚定行**。在
`o` 时，如果光标所在行有任何内容（光标越过第 0 列、文本、另一个锚定行），Tern 先结束它，将光标所在行变成锚定行，并将光标移到下一行的开头。锚定行是
界面在网格计算中占据的唯一行，因此深在
回滚缓冲区中的节点可以增长、收缩、出现或消失，而无需移动、插入或
重新换行任何网格行。锚定行在调整大小时从不加入换行行，不被当作空白修剪，并像任何行一样滚入历史。
快照随其文档携带它。

界面的寿命恰好与其锚定行一样长。当该行从
回滚缓冲区的末端掉落、被擦除（`ESC [2J`、`clear`）或在滚动区域内滚走，或回滚缓冲区被清除时，界面也随之消失，一个程序在监听的打开界面会听到
`{"ev":"gone","sf":"s1","ids":["s1"]}`。

Tern 将窗格绘制为固定高度的网格行段，由
天然高度的界面块分隔。选择、鼠标报告、链接、
查找和光标都通过该布局进行。

**滚动锚定。** 当内容在用户正在查看的内容上方改变高度时（回滚缓冲区中一个折叠的卡片展开，一个过去的条目被
替换），视图停留在视口下方的内容上；没有东西跳动。
在界面内部，滚动位置是 `main` 的子项及其中的深度，
因此其上方的子项改变高度会带着它一起移动。当视图跟随
活动末端时，尾部反而保持固定。对视野外节点的操作会立即
应用于文档；其布局等到它们进入视野，期间使用
估算值。

## 区域

界面的根（其 id 是界面的 `id`）最多有三个
固定 id 的子节点：

| Id | 容纳 |
| --- | --- |
| `main` | 流动的文档（一个转录）。它随窗格滚动。 |
| `dock` | 界面活动时粘在窗格底部：一个编辑器、一个状态行、一个工作指示器。关闭时移除。窗格将 `main` 布局在其上方，并保持尾部在视野中，直到用户向上滚动。 |
| `layer` | 浮在所有内容之上的覆盖层（[覆盖层](../elements/chrome.md#overlay)）。关闭时移除。 |

```text
ESC _ tsp;f;{"sf":"s1","s":1,"ops":[
  ["add","main","s1",null,{"id":"main","k":"col","c":[
    {"id":"m1","k":"text","p":{"text":"Checked 214 crates."}},
    {"id":"m2","k":"text","p":{"text":"Cargo.lock pins serde 1.0.219."}},
    {"id":"m3","k":"text","p":{"text":"serde 1.0.228 is out."}},
    {"id":"m4","k":"text","p":{"text":"Run cargo update -p serde?"}}]}],
  ["add","dock","s1",null,{"id":"dock","k":"col","c":[
    {"id":"ed","k":"editor","p":{"placeholder":"Ask anything"}},
    {"id":"bar","k":"status","c":[
      {"id":"br","k":"seg","p":{"icon":"branch","text":"main"}},
      {"id":"st","k":"seg","p":{"side":"right","text":"ready"}}]}]}],
  ["add","layer","s1",null,{"id":"layer","k":"col","c":[
    {"id":"ask","k":"overlay","p":{"anchor":"top","size":"sm","head":[{"t":"Update serde"}]},"c":[
      {"id":"ask.t","k":"text","p":{"text":"1.0.219 → 1.0.228"}}]}]}],
  ["focus","ed"]]} ESC \
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/protocol-surfaces-regions.light.png" srcset="/figures/protocol-surfaces-regions.light.png 2x" alt="一个内联界面：main 中四行转录，一个编辑器和一条状态条停靠在底部，一张覆盖层卡片浮在转录上方">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/protocol-surfaces-regions.dark.png" srcset="/figures/protocol-surfaces-regions.dark.png 2x" alt="一个内联界面：main 中四行转录，一个编辑器和一条状态条停靠在底部，一张覆盖层卡片浮在转录上方">
<figcaption>一个内联界面：上方 <code>main</code>，底部 <code>dock</code>，<code>layer</code> 的覆盖层浮在两者之上。</figcaption>
</figure>

每个区域绘制到它自己的元素中，而不是其种类的节点：区域节点的种类及其除 `role` 外的属性都被忽略（一个 `col` 不绘制 `.sf-col`，其 `gap` 或 `class` 不起作用），其子节点
直接进入区域元素。通过这些来设置区域样式：

```html
<div class="sf-region sf-main" data-scope="sf1" data-surface="omp.session" data-role="…">…</div>
<div class="sf-region sf-dock" data-scope="sf1" data-surface="omp.session">…</div>
<div class="sf-region sf-layer" data-scope="sf1" data-surface="omp.session">…</div>
```

| 目标 | 选择器 |
| --- | --- |
| 任何区域 | `.sf-region` |
| 一个区域 | `.sf-main`、`.sf-dock`、`.sf-layer` |
| 按 `o` 的 `role` | `[data-surface='omp.session']`（全部三个区域） |
| 按程序的 `hello` `app` | `[data-app='hermes']`（全部三个区域） |
| 按区域节点的 `role` 属性 | `.sf-main[data-role='…']` |
| 在模态或完整覆盖层下，或一个 `picker` | `.sf-main.sf-covered`、`.sf-dock.sf-covered` |

屏幕界面的区域共享其覆盖层：`main` 占据高度并
自行滚动（`reveal` 滚动它，而不是窗格），`dock` 位于
`main` 下方。

**侧边**（特性 `aside`）。内联界面 `layer` 中的 `prefs` 节点是
停靠在窗格右边缘的一个面板，而不是覆盖层：窗格为它保留 Tern 自己的设置面板的宽度（最多窗格的 60%），网格
行、`main` 和 `dock` 在其旁结束，你在 `resize` 中得到更窄的 `cols`。界面的其余部分在面板旁保持活动；按键前往你的 `focus` 所指示之处，点击会通过 `focus` 事件移动它们。关闭
节点或界面会归还宽度。