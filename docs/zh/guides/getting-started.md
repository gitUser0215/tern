# 入门

本页带你从一个空文件夹走到一个可用的插件，两端俱全：一个宿主端的透镜，把 `seq` 的输出变成摘要和迷你折线图；以及一个窗口端的命令面板命令，弹出一个提示。沿途还会设置类型检查、重载，以及错误显现的地方。

你需要 Tern，并且窗格中的 shell 集成为启用状态（默认如此）；做类型检查还需要 [luau-lsp](https://github.com/JohnnyMorganz/luau-lsp)。

## 创建软件包

插件是一个文件夹，里面放一个 `plugin.toml` 以及它指定的 Luau 文件。可以在任意位置创建；它不必位于 Tern 的插件文件夹中：

```sh
mkdir -p ~/src/first
cd ~/src/first
```

`plugin.toml` 声明插件以及任何 Lua 运行之前 Tern 必须知道的一切：它的 id、两个入口文件，以及带有所认领命令行的透镜。

```toml
schema = 1
id = "first"
name = "First"
version = "0.1.0"
description = "A seq lens and a hello command."
host = "host.luau"
window = "window.luau"

[[lenses]]
id = "seq"
match = ["seq *"]
```

`id` 由小写字母、数字和 `-` 组成，以字母开头，最多 32 个字符。`match` 是一组针对命令程序及参数的 glob；`seq *` 匹配 `seq 12` 和 `seq 1 2 10`，但不匹配裸的 `seq`。[软件包与清单](../concepts/packages.md)列出了每个键。

`host.luau` 是宿主端。它运行在你的窗格运行的地方（通常是 Tern 的会话守护进程），并实现透镜：

```lua
--!strict
-- The host half: a lens that reads `seq` output as numbers.

type State = { values: { number } }

local ui = tern.ui

local seq: LensDef<State> = {
	open = function(_run, _cx)
		return { values = {} }
	end,
	line = function(state, l)
		local n = tonumber(l.text)
		if n then
			table.insert(state.values, n)
		end
	end,
	finish = function(_state, _status) end,
	view = function(state)
		if #state.values == 0 then
			return nil -- not numbers: keep the raw output
		end
		local sum = 0
		local series: { { any } } = {}
		for i, n in state.values do
			sum += n
			series[i] = { tostring(i), n }
		end
		return ui.col({
			ui.text({
				ui.span(tostring(#state.values), "strong num"),
				ui.span(" numbers, sum "),
				ui.span(tostring(sum), "num"),
			}),
			ui.spark(series),
		})
	end,
}

tern.lens.define("seq", seq)
```

`window.luau` 是窗口端。它在本机的每个 Tern 窗口中运行，并添加一个命令面板命令：

```lua
--!strict
-- The window half: a palette command.

tern.command({
	id = "hello",
	title = "Say hello",
	icon = "sparkle",
	run = function(cx)
		local how = if tern.runtime.jit then "native code" else "the interpreter"
		cx:toast("info", "Hello from " .. tern.plugin.name, "running on " .. how)
	end,
})
```

API 就是全局 `tern`。`require("tern")` 在运行时返回同一个表，但 luau-lsp 会把它报告为未知的 require，所以这些示例使用全局。哪些成员存在于哪一端，见 [API 参考](../reference/api.md#contexts)；这种划分本身在[架构](../concepts/architecture.md)中说明。

## 链接它

`tern plugin link` 注册文件夹所在位置，这样你就可以就地编辑：

```sh
tern plugin link ~/src/first
```

```text
linked first 0.1.0 → /Users/you/src/first
```

链接会把 `first.path` 写入插件文件夹（`tern plugin dir` 会打印它）。在 Tern 的守护进程运行时，守护进程会重载其插件，然后该命令会打印任何加载失败的插件以及任何文件夹问题。没有守护进程时，它打印 `no daemon running; changes apply at next start`。

`tern plugin list` 显示加载了什么：

```text
first 0.1.0 First — 0 blocks, 1 lenses, window  ready
```

没有守护进程运行时，`list` 只读取文件夹而不运行任何 Lua，因此那里的 `ready` 只表示清单解析通过。

## 设置类型检查

`tern plugin types` 把 API 的类型定义写入文件夹：

```sh
tern plugin types ~/src/first
```

```text
wrote /Users/you/src/first/tern.d.luau
```

把 luau-lsp 指向该文件作为定义文件。在 VS Code 中，把以下内容放入工作区的 `.vscode/settings.json`：

```json
{
	"luau-lsp.platform.type": "standard",
	"luau-lsp.sourcemap.enabled": false,
	"luau-lsp.types.definitionFiles": { "@tern": "tern.d.luau" }
}
```

`definitionFiles` 把一个名称映射到一个路径。`platform.type = "standard"` 关闭 Roblox 的全局，源映射设置则阻止 luau-lsp 去寻找 Rojo 项目。不需要 `.luaurc`。从 shell 做同样的检查是：

```sh
luau-lsp analyze --platform=standard --definitions=@tern=tern.d.luau host.luau window.luau
```

用 `LensDef<State>` 和 `BlockDef<State>` 标注定义，以给处理函数共享的状态加上类型；并以 `--!strict` 开始文件，以获得完整的检查。升级 Tern 之后请重新生成 `tern.d.luau`。

## 重载

Tern 监视插件文件夹和每个已链接的文件夹。保存文件会在约 300 毫秒内重载插件两端，所以大多数时候你只需保存。手动重载：

- `tern plugin reload` 重载守护进程的插件，打印与 `list` 相同的行，并在某个插件失败或某个文件夹有问题时以 1 退出。当守护进程把新目录发送给窗口时，本机的窗口会重载它们的端。
- 命令面板中的 **Reload plugins**，或 Preferences › Plugins 中的 **Reload**，会让窗口所连接的每个宿主（你的守护进程及任何远程宿主）重载，然后重载窗口自己的端。

重载会保留什么、重启什么，见[生命周期与重载](../concepts/lifecycle.md)。

## 看它运行

在任何 Tern 窗格中运行：

```sh
seq 12
```

输出会变成一个区块，在迷你折线图上方显示「12 numbers, sum 78」。区块的 **Raw** 切换显示原始输出，Tern 始终保留它。运行 `seq 3 x`：`seq` 会打印错误而不是数字，`view` 返回 `nil`，区块显示原始输出。

透镜只能看到 shell 集成所报告的命令行，而且只限于简单的命令行：`seq 12 | tail -3` 或 `clear; seq 12` 仍然是普通终端输出。[命令透镜](lenses.md)解释了这些规则。

打开命令面板并输入「Say hello」。该行位于以插件命名的分组中；选择它会弹出一个提示「Hello from First」，下面带着「running on native code」（或「the interpreter」）。

## 出问题的时候

| 什么失败了 | 在哪里显示 |
| --- | --- |
| `plugin.toml` 无法解析或违反规则 | `tern plugin list`：`problem DIR: <error>`（例如 ``unknown field `bogus`, expected one of …``）；插件不加载 |
| 某个入口在加载时抛出异常 | `tern plugin list`：`failed: <first line>`，例如 `failed: runtime error: …/host.luau:2: attempt to index nil with 'y'`；完整回溯在日志中 |
| 以上任一情况发生在重载之后 | 窗口中的提示：「1 plugin has problems」 |
| 窗口端加载失败 | 提示「Plugin First failed to load」，下面带错误 |
| 处理函数抛出异常或超出预算 | 提示「Plugin First: seq.view failed」（钩子名视情况而定），带错误的第一行，以及日志行 `plugin handler failed` |

失败的处理函数只丢失那一次调用；插件继续运行。超出预算的处理函数会暂停：其钩子被跳过的 5 秒，反复触发则更久。

`print` 和 `tern.log` 写入 Tern 的日志，目标为 `tern::plugin`，默认日志过滤器会丢弃它。用 `STENCIL_LOG=warn,stencil=info,tern::plugin=debug` 启动 Tern（或守护进程）即可看到它们。[调试](debugging.md)涵盖日志、预算和常见错误。

## 下一步

- [命令透镜](lenses.md)：认领、行形状、实时视图与再水化。
- [区块](blocks.md)：程序就是你的 Lua 的窗格。
- [构建视图](views.md)：节点模型、构建器、操作与样式。
- [宿主钩子与生成过滤器](hooks.md)：对命令作出反应并塑造新 shell。
- [命令、按键与覆盖](commands.md)和[路由打开与链接](routing.md)，用于窗口端。
- 插件准备好给他人时，见[分发](distribution.md)。