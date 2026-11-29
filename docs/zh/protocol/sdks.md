# SDK

四个库替你说 TSP，分别用 Rust、Python、Go 和 TypeScript 编写。它们位于
[stencil-hq/tern-sdk](https://github.com/stencil-hq/tern-sdk) 仓库中，在
线协议上逐字节一致。

每个 SDK 都以带类型的 prop 构建每一种类型：[`button`](../elements/input.md#button)、
[`stats`](../elements/data.md#stats)、可选择且带文本、徽章、按钮和迷你图单元格的
[`table`](../elements/data.md#table)、带控件的 `card` 头、分段的 `tabs`，以及
`open` 的 `font` 选项。在用它构建应用之前先读
[设计视图](../guides/design.md)：它说明该选用哪一个，从而让你的程序看起来像
Tern 自己的界面，而无需样式表。

| 语言 | 包 | 构建器 |
| --- | --- | --- |
| Rust | crate `tern-sdk`（[`rust/`](https://github.com/stencil-hq/tern-sdk/tree/main/rust)） | `ui::card().head("…").child(…)`，处理程序即你的消息类型 |
| Python | `tern-sdk`，`import tern_sdk`（[`python/`](https://github.com/stencil-hq/tern-sdk/tree/main/python)） | `ui.card(…, head="…")`，处理程序即可调用对象 |
| Go | `github.com/stencil-hq/tern-sdk/go/tern`（[`go/tern/`](https://github.com/stencil-hq/tern-sdk/tree/main/go/tern)） | `ui.Card{Head: ui.T("…")}`，处理程序即函数 |
| TypeScript | `@stencil-hq/tern`（[`typescript/`](https://github.com/stencil-hq/tern-sdk/tree/main/typescript)） | TSX：`<card head="…">`，处理程序即 props |

同一张卡片，在 Tern 中保留在回滚缓冲区里，在其他任何地方则打印为纯文本：

```rust
tern_sdk::print(
	ui::card().head("cargo test").status(ui::Status::Done).child(ui::md("All **42** tests pass.")),
	PrintOptions::new(),
)?;
```

```python
tern_sdk.show(ui.card(ui.md("All **42** tests pass."), head="cargo test", status="done"))
```

```go
tern.Print(ctx, tern.Main(ui.Card{
	Head:     ui.T("cargo test"),
	Status:   ui.Done,
	Children: ui.Nodes(ui.Md{Text: "All **42** tests pass."}),
}), tern.PrintOptions{})
```

```tsx
await print(
   <card head="cargo test" status="done">
      <md>{'All **42** tests pass.'}</md>
   </card>
);
```

## 它们为你做的事

| 协议部分 | SDK 的作用 |
| --- | --- |
| [传输](transport.md) | 为每条消息分帧，在 Tern 解析器会把每一段完整读回的 `apc` 上限处切分消息体，并对 blob 编码，返回为每个 blob 命名的 SHA-256 id。其输入解析器从 pty 输入中分离出 `tsp;r` 和 `tsp;e`（APC 或 OSC 877）并透传按键；位于括号粘贴之内的文本绝不会被当作 TSP 读取。 |
| [握手](handshake.md) | 把 tty 置为 raw 模式，发送带 DA1 的 `hello`，并在 `TERN_TSP=0`、没有 tty、位于 screen 或 zellij 内、DA1 先应答或在第二秒后应答时报告不支持 TSP。在 tmux 内，只有当 Tern 绘制该会话时才探测，仅发送 `hello`，并在停止前关闭窗格的 `allow-set-title`（[在 tmux 内](handshake.md#inside-tmux)）。保持 `cols`、`dark` 和 `reduceMotion` 为最新，并暴露 `hour12`（从不发送它的终端中为 false）。 |
| [界面](surfaces.md) | 打开、设置样式并关闭界面；关闭时发送最后一个待处理帧，然后发送 `x`，撤销其终端模式并排空输入，使任何回复都不会到达 shell。 |
| [文档与帧](documents.md) | 渲染整个视图并只发送差异，其 id 由键派生，方式与 Tern 的[插件工作线程](../guides/blocks.md#regions-node-ids-and-keys)派生它们完全相同：`main.<key or index>…`。通过后缀增长文本会以 `append` 发出。 |
| [输入与事件](input.md) | 解码按键（旧式 xterm、kitty `CSI u`、粘贴），并按每个事件的界面和节点 id 将其路由到该节点上的处理程序；其余事件到达你的循环。 |
| [流控](operations.md#flow-control) | 最多保留 `credits` 个未确认帧，并把等待期间产生的每次渲染合并为一帧。 |
| [调试](operations.md#debugging) | `TERN_TSP_RECORD=<file>` 把每条消息记录为 JSONL，供 `surface-play` 使用。 |

有两个辅助函数覆盖了大多数 CLI：`print`（Python 中为 `show`）在一个保持为
命令输出的 `flow` 界面中绘制静态视图，而 `ask` 显示一个表单并返回提交它的
动作以及表单的 `values`。`plain` 把任何视图渲染为纯文本，用于回退。

每个 SDK 都附带相同的五个示例：`table`（用 `print` 实现的目录列表）、`ask`
（[上文会话](index.md#a-whole-session)中的表单）、`progress`（运行中卡片里的
流式构建日志）、`chat`（一个内联界面，带由程序根据按键驱动的停靠编辑器）和
`dashboard`（一个使用 sans 字体的全屏应用，把
[设计指南](../guides/design.md)的配方组合起来：一行头部、一条扁平统计条、
覆盖三个视图的标签页，每个视图都是一张全宽可选表格，旁边是一张承载主操作的
详情卡，停靠区里有一条确认条和键位图例，以及实时更新）。

在 Tern 之外，`plain` 把每一种类型都写成文本：`button` 写成 `[Label]`，
`stats` 每块写成 `label: value (sub)`，表格单元格写成其文本（按钮单元格为
`[Label]`，迷你图为 `▁▂▅` 块）。