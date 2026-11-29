# 文档与帧

界面的内容是一份文档：一棵节点树，由程序构建，并用操作帧来修改。

## 文档

节点是 `{"id": string, "k": kind, "p": props, "c": [children]}`。`p` 和 `c` 是可选的。

- id 由你决定：非空字符串，在界面内唯一，且简短（omp 使用 36 进制计数器）。组件的 id 在其生命周期内保持稳定，这样 Tern 在多次更新之间保留其元素、高亮和折叠状态。
- `k` 必须是 `hello` 应答所列出词汇表中的一种节点种类。
- 属性是该种类自己的属性，加上每个节点都接受的属性。种类及其属性见[元素](../elements/index.md)。值为 `null` 的属性会被丢弃，如同不存在。
- 文本存在于属性中（`text`、`spans`）。文本种类（`text`、`md`、`code`、`ansi`、`math`、`editor`、`input`、`shimmer`、`el`）把其主文本保存在 `text` 中，`text` 和 `splice` 操作寻址的就是它。任何东西都不会从程序继承字体度量。

根就是界面本身：一个 `col`，其 id 是界面的 `id`，它不可移动或删除。它的子节点是[区域](surfaces.md#regions)：你以 `main`、`dock` 和 `layer` 为 id 添加到根下的节点（通常是 `col`）。界面开始时只有根，所以它的第一帧会添加它使用的区域。

## 帧

帧是 `{"sf": surface, "s": seq, "ops": [op…]}`，原子地应用：Tern 只在帧之间绘制文档，因此对于界面，一帧取代了同步输出。`s` 随界面的每一帧递增，Tern 用 `ack` 事件确认它绘制了什么（[流控](operations.md#flow-control)）。Tern 不检查 `s` 的顺序；它在 `ack` 和 `error` 中原样回显它。

## 帧操作

| 操作 | 形状 | 效果 |
| --- | --- | --- |
| `add` | `["add", id, parent, before\|null, node]` | 把 `node`（整棵子树）插入 `parent` 之下，位于同级节点 `before` 之前，或当 `before` 为 `null` 时位于最后。`id` 必须等于 `node.id`，且 `before` 是必需的。如果子树中任何节点失败（未知种类、重复 id、某个限制），则一个都不添加。 |
| `set` | `["set", id, props]` | 浅层合并属性：每个键整体替换该属性。值为 `null` 则删除属性。 |
| `text` | `["text", id, "append"\|"replace", string]` | 更新文本种类（`text`、`md`、`code`、`ansi`、`math`、`editor`、`input`、`shimmer`、`el`）的主文本。对没有文本的节点使用 `append` 会设置它。`append` 是流式路径：`md` 节点从其最后一个打开的区块起重新渲染。 |
| `splice` | `["splice", id, at, del, string]` | 在主文本中 `at` 处替换 `del` 个 UTF-16 代码单元（编辑器编辑、大量粘贴）。`at` 和 `del` 是整数，`at + del` 在文本范围内，且任一端都不得拆分代理对。 |
| `move` | `["move", id, parent, before\|null]` | 重新指定父节点或重排子树。`before` 必须是 `parent` 的子节点（或 `null` 表示最后），且不能是节点自身。节点不能移动到自己的子树中。 |
| `del` | `["del", id]` | 删除子树。其中的焦点随之消失。 |
| `settle` | `["settle", id]` | 提示该子树不太可能很快变化。Tern 可以将其扁平化并释放其视图状态。之后对它（任意深度）的任何操作都会把它带回来。`settle` 不限制任何操作，但在其[保留预算](operations.md#retention)下，Tern 会先丢弃 `main` 中最旧的已 settle 子节点，并发送 `gone` 事件。 |
| `focus` | `["focus", id\|null]` | 拥有光标和 IME 的 `editor` 或 `input`，或没有（[输入与事件](input.md#keys)）。 |
| `reveal` | `["reveal", id, "start"\|"end"\|"nearest"]` | 将节点滚动到可视区域（选中的列表项、搜索结果）。节点所在的 `list` 会滚动到它。`main` 中的节点会滚动窗格（屏幕界面自己的 `main`）；`dock` 或 `layer` 中的节点只滚动它所在的容器。`start` 尊重滚动容器的 `scroll-padding`；任何其他位置都按 `nearest` 处理。只有最新的 `reveal` 生效。 |
| `scroll` | `["scroll", id, "line-up"\|"line-down"\|"page-up"\|"page-down"\|"start"\|"end"]` | 你转发的键盘滚动（PgUp、PgDn 和 End 会到达程序）：把节点处或其上最近的滚动容器（带 `max.h` 的 `ansi` 区块、`list`、选择器窗格、屏幕界面的 `main`）移动一行、一屏减一行，或移动到一端。把后面的 `ansi` 滚离其尾部会停止跟随；`end` 恢复它。内联界面的 `main` 随窗格滚动，忽略此操作。特性 `scroll`。 |
| `suspend`、`resume` | `["suspend"]`、`["resume"]` | 把窗格交还给网格并再次取回（[界面](surfaces.md#open-and-close)）。 |

操作仅通过 id 寻址节点，所以修改滚动回溯深处的节点与修改屏幕上节点的代价相同：`["set","t9",{"collapsed":false}]` 不管卡片在哪里都会展开它。

Tern 逐操作应用帧。命名未知 id、添加词汇表之外的种类、违反限制或参数格式错误的操作会单独被拒绝，并发送一个命名其从 0 开始的索引的事件；帧的其余部分照常应用，所以后续操作看到的文档不含它：

```text
← ESC _ tsp;e;{"ev":"error","sf":"s1","s":2,"op":1,"msg":"unknown id t7"} ESC \
```

Tern 完全无法接受的帧（没有 `sf`、未知或已关闭的界面、`ops` 不是数组、正文不是 JSON）会整体丢弃，并发送一个没有 `op` 的 `error`。

### 示例

向一个流式界面发送两帧。第一帧添加 `main`，其中有一行 Markdown、一张折叠的卡片和一个 shimmer：

```text
→ ESC _ tsp;f;{"sf":"s1","s":1,"ops":[["add","main","s1",null,{"id":"main","k":"col","c":[
    {"id":"m1","k":"md","p":{"text":"Checking the build"}},
    {"id":"t9","k":"card","p":{"head":"cargo check","status":"running","collapsible":true,"collapsed":true},"c":[
      {"id":"o9","k":"code","p":{"lang":"text","text":"Checking stencil-term v0.1.0\n    Finished dev profile in 4.2s"}}]},
    {"id":"w1","k":"shimmer","p":{"text":"Working"}}]}]]} ESC \
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/protocol-documents-before.light.png" srcset="/figures/protocol-documents-before.light.png 2x" alt="一行文字 Checking the build，一张折叠的卡片 cargo check，带 Running 标签，以及一个 Working 标签">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/protocol-documents-before.dark.png" srcset="/figures/protocol-documents-before.dark.png 2x" alt="一行文字 Checking the build，一张折叠的卡片 cargo check，带 Running 标签，以及一个 Working 标签">
<figcaption>第 1 帧之后。</figcaption>
</figure>

第二帧向 Markdown 追加文本，把卡片标记为完成并展开它，移除 shimmer，并添加一行结尾：

```text
→ ESC _ tsp;f;{"sf":"s1","s":2,"ops":[
    ["text","m1","append",", then the tests."],
    ["set","t9",{"status":"done","collapsed":false}],
    ["del","w1"],
    ["add","m2","main",null,{"id":"m2","k":"md","p":{"text":"All **42** tests pass."}}]]} ESC \
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/protocol-documents-after.light.png" srcset="/figures/protocol-documents-after.light.png 2x" alt="该行现在显示 Checking the build, then the tests；卡片显示 Done 及其输出；Working 标签已消失，后面是 All 42 tests pass">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/protocol-documents-after.dark.png" srcset="/figures/protocol-documents-after.dark.png 2x" alt="该行现在显示 Checking the build, then the tests；卡片显示 Done 及其输出；Working 标签已消失，后面是 All 42 tests pass">
<figcaption>第 2 帧之后：一次绘制，没有中间状态。</figcaption>
</figure>

## Tern 决定的部分

- **间距。** `main` 中区块之间的间隙以及一个区块内各部分之间的间隙是 Tern 的节奏。不要为此发送空白的 `text` 或 `spacer` 节点。
- **用户设置。** 有些外观属于用户，而不是属性：Markdown 标题的样子（按正文尺寸标注，或按级别定尺寸）、`mode` 缺省或为 `auto` 的差异如何布局（内联或分栏）、连续的工具栏调用是否折叠在一个标题下，以及转录的聊天风格（Reader、Spine 或 Console）。它们都会实时切换。
- **回退。** 终端在其 `hello` 应答中未列出的种类可以按 `rows` 发送：在公布的 `cols` 处预先渲染的 ANSI 行（[文本与代码](../elements/text.md#rows)）。它用于逐个组件迁移渲染器。

## 时间与动画

- 你从不发送逐帧更新。运动种类（`spinner`、`shimmer`、`elapsed`、`rate`）和 span 效果（`fx`）由 Tern 按显示刷新率计时，并在窗格隐藏时暂停。
- **年龄，而非时刻。** 时长以年龄传递：`elapsed.age`（以及 `tool` 的 `age`、`agent` 的 `stats.age`、`tool.age` 和 `retry.age`）是你写帧时已经过去的毫秒数，倒计时为负，Tern 存储 `start = receive time − age`。没有需要同步的时钟，修补其他属性不会让计数停止，重放快照也仍然正确，因为 Tern 在取快照时会重写年龄。
- **减弱动态效果**（系统设置或 Tern 的设置）会把运动变成静止的等价物：静止的 spinner 及其标签，没有 shimmer，定时器仍会跳动。`hello` 应答的 `reduceMotion` 和 `motion` 事件会告诉你，因此你可以去掉仅用于运动的节点。各分类的细节见[进度与运动](../elements/motion.md)。