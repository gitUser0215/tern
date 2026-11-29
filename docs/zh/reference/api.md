# API 参考

`tern` 模块就是整个插件 API。插件的每一端都有自己的副本：共享成员在两端都存在，而每个上下文还会添加自己的成员。本页按上下文索引该模块，并说明三个成员页面使用的记法。

## 获取模块

该模块在入口运行前就已安装为全局 `tern`，且 `require("tern")` 会返回同一个表。全局 `print` 就是 `tern.log.info`。

```lua
print(tern.context, tern.plugin.id, tern.runtime.jit)
```

`require` 传入任何其他字符串时，会加载相对于发起 require 的文件所在的 Luau 模块（`require("./util")` 会查找 `util.luau`、`util.lua` 或 `util/init.luau`），且绝不会离开插件目录；`.luaurc` 别名不会被读取。见 [运行时、预算与 JIT](../concepts/runtime.md)。

## 为 luau-lsp 提供的类型

`tern plugin types DIR` 会写出 `DIR/tern.d.luau`，即运行时附带的定义文件。把它作为定义文件注册到 luau-lsp，两个入口都会针对声明的全局 `tern` 进行类型检查：

```sh
tern plugin types ~/src/my-plugin
```

```json
{
  "luau-lsp.platform.type": "standard",
  "luau-lsp.sourcemap.enabled": false,
  "luau-lsp.types.definitionFiles": { "@tern": "tern.d.luau" }
}
```

luau-lsp 无法解析 `require("tern")`（它会报告未知的 require）；在你进行类型检查的代码中请使用全局 `tern`。把定义标注为 `BlockDef<MyState>` 或 `LensDef<MyState>` 以给它们的状态标注类型。该定义文件在文档中把某一上下文的成员标记为 `Host only` 或 `Window only`；但它为两个入口只声明一个 `tern`，所以类型检查器不会阻止窗口端调用宿主成员。

## 上下文

`tern.context` 在运行 `host.luau` 的 VM 中为 `"host"`，在运行 `window.luau` 的 VM 中为 `"window"`。另一上下文的成员是缺失的（`nil`）：使用它会引发 Luau 自身的错误（窗口入口中使用 `tern.block.define` 会得到 `attempt to index nil with 'define'`，宿主入口中使用 `tern.command` 会得到 `attempt to call a nil value`）。当一个模块同时服务两个入口时，请按 `tern.context` 分支。

| 成员 | 宿主 | 窗口 | 页面 |
| --- | --- | --- | --- |
| `tern.context`、`tern.plugin`、`tern.runtime` | 是 | 是 | [共享](api-shared.md#identity) |
| `tern.log`、`tern.json`、`tern.now`、`tern.getenv`、`tern.timer` | 是 | 是 | [共享](api-shared.md) |
| `tern.base64` | 是 | 是 | [共享](api-shared.md#base64) |
| `tern.kv`、`tern.fs`、`tern.process` | 是 | 是 | [共享](api-shared.md#storage) |
| `tern.secrets` | 否 | 是 | [窗口](api-window.md#ternsecrets) |
| `tern.fetch` | 是 | 是 | [共享](api-shared.md#network) |
| `tern.ui`、`tern.parse` | 是 | 是 | [UI 构建器](ui.md) |
| `tern.block.define` | 是 | 否 | [宿主](api-host.md#ternblockdefine) |
| `tern.lens.define` | 是 | 否 | [宿主](api-host.md#ternlensdefine) |
| `tern.pane.write`、`tern.pane.list` | 是 | 否 | [宿主](api-host.md#ternpane) |
| `tern.on` | 宿主事件 | 窗口事件 | [宿主](api-host.md#ternon)、[窗口](api-window.md#ternon)、[事件](events.md) |
| `tern.command`、`tern.bind`、`tern.override` | 否 | 是 | [窗口](api-window.md) |
| `tern.route.open`、`tern.route.link` | 否 | 是 | [窗口](api-window.md#ternrouteopen) |
| `tern.chrome.tab_title`、`window_title`、`status` | 否 | 是 | [窗口](api-window.md#chrome-formatters) |
| `tern.chrome.refresh` | 否 | 是 | [窗口](api-window.md#ternchromerefresh) |
| `tern.chrome.program_icon` | 否 | 是 | [窗口](api-window.md#ternchromeprogram_icon) |
| `tern.files.button` | 否 | 是 | [窗口](api-window.md#ternfilesbutton) |
| `tern.css` | 否 | 是 | [窗口](api-window.md#terncss) |

`tern.on` 在两个上下文中都存在，但事件集不同；该上下文不认识的事件名会在调用时引发错误。

处理器的上下文 `cx` 随调用处理器的主体而不同：

| `cx` | 接收者 | 成员 | 页面 |
| --- | --- | --- | --- |
| Effect cx | 透镜的 `open` 和 `event`、宿主事件处理器 | `toast`、`open`、`copy` | [宿主](api-host.md#effect-cx) |
| Block cx | 每个区块处理器 | Effect cx 加上 `pane`、`cwd`、`cols`、`rows`、`render`、`save`、`exit`、`frame`、`blob` | [宿主](api-host.md#block-cx) |
| Window cx | 命令、快捷键、覆盖、路由、Files 窗格按钮、窗口事件、窗口计时器、进程和 fetch 回调 | `session`、`layout`、`run`、`open`、`new_block`、`command`、`toast`、`copy` | [窗口](api-window.md#window-cx) |

Chrome 格式化器不接收 `cx`。宿主计时器、进程和 fetch 回调也不接收。

## 记法

- 签名使用 `tern.d.luau` 所声明的 Luau 类型语法。`T?` 是可选值（`T` 或 `nil`）；写作 `name: T?` 的字段可以缺省。
- 写作 `cx:name(...)` 的方法用 `:` 调用。
- **引发**表示该调用抛出带引号文本的 Lua 错误；除非调用方用 `pcall` 捕获该错误，否则调用处理器会失败。
- 失败的处理器，或运行超出其预算的处理器，会以 toast 形式报告“Plugin *name*: *hook* failed”并记录到日志；各页面给出的 hook 名称就是那里出现的名称。见 [错误](errors.md#handler-failures)。
- 字节偏移、行和列都从 1 开始。时间以毫秒计。
- 窗格和标签 id 是 Lua 数字。请原样传回；远程 id 如何打包见 [窗口 API](api-window.md#pane-and-tab-ids)。

## 声明与运行时不一致之处

运行时是权威。当 `tern.d.luau` 声明得更窄或不同时，成员页面会在其注释中说明：

- 对于没有窗格的链接（系统交给 Tern 的 URL），`LinkRequest.pane` 为 `nil`；声明中写的是 `number`。
- `cx.layout:move` 和 `cx.layout:resize` 返回布尔值（是否有任何东西移动）；声明不返回任何内容。
- `LensDef.finish` 总是接收一个数字；声明允许 `nil`。
- 区块 `cx:exit` 接受一个可选的代码（默认 `0`）。
- `tern.ui.badge` 接受缺失的 `tone`。
- 宿主 `cx:toast` 接受任意级别字符串；见 [Effect cx](api-host.md#effect-cx)。
- 窗口上下文还会投递一个 `title` 事件，而声明中 `tern.on` 的列表省略了它。
- `tern.css` 安装样式表 `plugin:local:<plugin>:<name>`。

## 页面

- [共享 API](api-shared.md)：身份、日志、JSON、时间、计时器、键/值存储、文件、进程、HTTP 请求。
- [宿主 API](api-host.md)：区块、透镜、宿主事件、窗格及其 `cx` 类型。
- [窗口 API](api-window.md)：命令、快捷键、覆盖、路由、chrome、CSS、窗口事件，以及带 `cx.session` 和 `cx.layout` 的窗口 `cx`。
- [UI 构建器](ui.md)：每个 `tern.ui` 构建器和 `tern.parse` 辅助函数。
- [事件](events.md)：每个 `tern.on` 事件及其载荷。