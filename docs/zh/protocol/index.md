# 界面协议

Tern 界面协议（TSP）让终端窗格中的程序把其
UI 描述为一棵语义组件树。Tern 以原生方式布局这棵树、绘制它并
为它添加动画。使用 TSP 的程序不再绘制单元格：没有
制表符字形、没有背景填充的内边距、没有换行或截断计算、
没有旋转指示器计时器，也不在调整大小时重绘。它发送屏幕上*有什么*，
例如“一张卡片，pending，其主体是这些 ANSI 字节，折叠到 10 行”，
而 Tern 决定它*看起来如何*。

**在构建 UI 之前，请阅读 [设计视图](../guides/design.md)。** 它将应用布局为一个页面（一个 head 行、一个 `stats` 条、视图之间的 `tabs`、选中项 `card` 旁的全宽 `selectable` `table`），
将每项工作映射到完成它的种类，以 sans 字体打开应用，并
列出使视图看起来像网页的错误。遵循它的视图
无需样式表就能看起来像 Tern 自己的。

插件不需要本书的这一部分：Tern 为插件的区块
和透镜说 TSP，插件只返回[视图](../guides/views.md)。这些页面
面向在窗格中运行并写入其 pty 的程序：打印表格或提问的 CLI、
全屏 TUI、诸如 omp 的编码智能体。TSP
可通过 ssh 和 Tern 的会话守护进程工作，因为它随程序的
其他输出带内传输。

## 谁拥有什么

| | 所有者 | 方式 |
| --- | --- | --- |
| 显示内容 | 程序 | 一份由[元素词汇表](../elements/index.md)中的节点组成的文档，由操作帧更改。 |
| 布局 | Tern | 程序从不测量文本。它只需要以单元格为单位的宽度（hello 回复中的 `cols` 和 `resize` 事件），仅用于 `rows` 回退和 ANSI 输出宽度。 |
| 动画 | Tern | 运动种类（`spinner`、`shimmer`、`elapsed`、……）由 Tern 计时，它遵守“减弱动态效果”。程序不发送逐帧更新。 |
| 状态和输入 | 程序 | 按键作为 pty 输入到达程序。其编辑器、选择列表和模式保留为它自己的状态机，根据它发送的状态绘制。指针操作作为事件返回。 |
| 仅视图状态 | Tern | 悬停和滚动位置仅为 Tern 所有，从不报告。折叠和对 `el` 复选框或单选按钮的点击在窗口中立即改变并被报告（`toggle`、`change`），因此程序可以镜像它们。 |
| 主题 | Tern | Tern 的主题为界面着色；程序可以添加自己的样式表。 |
| 历史 | 程序 | 每个节点在其界面打开期间都可通过 id 寻址，无论在视口中还是深在回滚缓冲区，除非 Tern 在其保留预算下丢弃它（一个 `gone` 事件）。没有“最终”行：滚动离开的卡片仍可改变。关闭的界面用 `keep` 留在屏幕上，但不再接受帧。 |

不识别 TSP 的终端从不响应[握手](handshake.md)，
程序保留自己的 ANSI 渲染器。

## 一次完整会话

一个 CLI 在自己输出下方提一个问题，从提交它的点击中读取答案，
然后退出，将其表单留在回滚缓冲区中（`→` 程序到终端，在 pty 的输出上；`←` 终端到程序，在其输入上）：

```text
→ ESC _ tsp;q;{"q":"hello","v":[1],"app":"create-app"} ESC \  ESC [ c
← ESC _ tsp;r;{"r":"hello","v":1,…,"features":[…,"flow","font"],…} ESC \
← ESC [ ?62;52;c
→ ESC _ tsp;o;{"id":"pick","mode":"flow","font":"sans"} ESC \
→ ESC _ tsp;f;{"sf":"pick","s":1,"ops":[["add","main","pick",null,{"id":"main","k":"col","c":[…form…]}]]} ESC \
← ESC _ tsp;e;{"ev":"ack","sf":"pick","s":1} ESC \
← ESC _ tsp;e;{"ev":"change","sf":"pick","id":"l.r","value":"l","checked":true,"name":"size","values":{"size":"l"}} ESC \
← ESC _ tsp;e;{"ev":"action","sf":"pick","id":"go","act":"submit","values":{"size":"l"}} ESC \
→ ESC _ tsp;x;{"id":"pick","keep":true} ESC \
```

hello 回复在 DA1 答案之前到达，因此 CLI 知道要说 TSP。
它打开一个 [`flow` 界面](surfaces.md)，位于其输出中的光标行处，在 UI 字体（`font`）中，然后添加 `main` 区域的根节点，
其父级是界面 id。问题是一个 `el` `form` 中的 `card`：
`row` 中带标签的单选按钮，以及一个主 [`button`](../elements/input.md#button)。
没有样式表：各种类绘制 Tern 的外观（节点在传输中是一行）：

```json
{"id":"main","k":"col","c":[
 {"id":"ask","k":"el","p":{"tag":"form"},"c":[
  {"id":"q","k":"card","p":{"head":"Which size?","max":{"w":"48ch"}},"c":[
   {"id":"sizes","k":"row","p":{"gap":"lg"},"c":[
    {"id":"s","k":"el","p":{"tag":"label"},"c":[
     {"id":"s.r","k":"el","p":{"tag":"input","type":"radio","name":"size","value":"s"}},
     {"id":"s.t","k":"el","p":{"tag":"span","text":"Small"}}]},
    {"id":"m","k":"el","p":{"tag":"label"},"c":[
     {"id":"m.r","k":"el","p":{"tag":"input","type":"radio","name":"size","value":"m"}},
     {"id":"m.t","k":"el","p":{"tag":"span","text":"Medium"}}]},
    {"id":"l","k":"el","p":{"tag":"label"},"c":[
     {"id":"l.r","k":"el","p":{"tag":"input","type":"radio","name":"size","value":"l"}},
     {"id":"l.t","k":"el","p":{"tag":"span","text":"Large"}}]}]},
   {"id":"go","k":"button","p":{"text":"Create","variant":"primary","actions":{"click":"submit"}}}]}]}]}
```

Tern 在绘制完帧 1 后确认它。点击 Large 会立即选中其单选按钮，
并从单选节点 `l.r` 报告 `change`，带有 `values`，即表单的
命名控件。点击 Create 会发送 `action`，以按钮的 `click`
名称作为 `act`，以及相同的 `values`。CLI 用 `keep` 关闭，这将
表单按最后绘制的样子留在回滚缓冲区中：

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/protocol-index-session.light.png" srcset="/figures/protocol-index-session.light.png 2x" alt="一张标题为 Which size? 的卡片，sans 文本，带有 Small、Medium 和 Large 单选按钮，Large 已选中，以及一个渐变 Create 按钮">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/protocol-index-session.dark.png" srcset="/figures/protocol-index-session.dark.png 2x" alt="一张标题为 Which size? 的卡片，sans 文本，带有 Small、Medium 和 Large 单选按钮，Large 已选中，以及一个渐变 Create 按钮">
<figcaption>会话留下的表单，Large 因点击而选中。</figcaption>
</figure>

更完整的表单见 [HTML 元素](../elements/el.md#recipe-a-styled-form)。

## 页面

| 页面 | 涵盖 |
| --- | --- |
| [传输](transport.md) | 帧格式、动词、分块、Windows |
| [握手](handshake.md) | 检测 Tern、`hello` 查询和回复、特性 |
| [界面](surfaces.md) | 打开和关闭界面、内联、屏幕和流模式、锚定、区域 |
| [文档与帧](documents.md) | 文档模型、帧操作、时间 |
| [输入与事件](input.md) | 按键、原生编辑、指针操作、Tern 发送的每个事件 |
| [样式表与图标](theme.md) | 程序样式表、图标字形 |
| [流控制、持久性与安全](operations.md) | 信用额度、保留、快照、调试、限制 |
| [SDK](sdks.md) | 支持上述全部内容的 Rust、Python、Go 和 TypeScript 库 |

节点词汇表，每种及其属性，见 [元素](../elements/index.md)，
样式见 [样式化视图](../styles/index.md)。