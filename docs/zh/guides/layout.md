# 布局与工作区

插件的窗口端可以跟随窗口中发生的事（焦点移动、
窗格和标签页的出现与消失、命令运行）并安排窗口
本身：打开标签页、分割窗格、移动、调整大小和关闭它们，以及构建完整
工作区。两者都通过窗口 `cx` 进行。

```lua
tern.on("window_start", function(cx)
	local pane = cx.layout:new_tab({ cwd = "/tmp" })
	if pane then
		cx.layout:split(pane, "down", { command = "htop" })
	end
end)
```

## 窗口事件

窗口端中的 `tern.on(name, fn)` 订阅窗口的事件。
未知名称会抛出 `tern.on: unknown window event`。

| 事件 | 处理函数 | 时机 |
| --- | --- | --- |
| `window_start` | `fn(cx)` | 每个窗口和插件一次，在窗口的会话稳定之后（已恢复或全新启动）。 |
| `focus` | `fn({pane, tab}, cx)` | 聚焦的窗格改变了。 |
| `pane_created` | `fn({pane}, cx)` | 添加了任意种类的窗格（浏览器区块也算）。 |
| `pane_closed` | `fn({pane}, cx)` | 一个窗格消失了。 |
| `tab_created` | `fn({tab}, cx)` | 打开了一个标签页。 |
| `tab_closed` | `fn({tab}, cx)` | 一个标签页消失了。 |
| `command_started` | `fn({pane, line}, cx)` | shell 开始运行一条命令行。 |
| `command_finished` | `fn({pane, line, status, took_ms}, cx)` | 命令行以退出码 `status` 结束，耗时 `took_ms` 毫秒。 |
| `cwd` | `fn({pane, path}, cx)` | 窗格的工作目录改变了。 |
| `title` | `fn({pane, title}, cx)` | 窗格的程序设置了其标题。 |

事件描述此窗口的会话所看到的内容，包括远程主机的窗格；
每个窗口传递自己的事件。它们在会话改变时排队，并在窗口绘制之后传递，从不在会话改变的过程中，每个事件按插件 id 顺序传递给每个插件的处理函数。
`command_started` 和 `command_finished` 需要一个会报告其
命令行的 shell，正如 Tern 的 shell 集成那样。

窗口端的 `command_started` 没有 `cwd`，不同于同名的[宿主
钩子](hooks.md)；从
`cx.session:panes()` 或 `cwd` 事件读取目录。宿主端在窗格运行处
看到相同的 shell 事件一次；窗口端在显示该会话的每个窗口中看到它们。

`window_start` 对每个插件在每个窗口中运行一次。重载不会对已在该窗口中运行过它的插件再次运行它，但会对新出现的插件（刚安装或已开启）运行。打开第二个窗口
也会在那里运行它。响应事件而更改会话的处理函数会导致更多事件：一个聚焦另一个窗格的 `focus` 处理函数会在下一次传递时再次听到
`focus`，因此要防范循环。

## 窗口 `cx`

每个窗口处理函数都会得到一个 `cx` 作为最后一个参数：事件处理函数、
命令、绑定、覆盖、路由和 `available` 检查。它仅在接收它的调用
期间有效。保存在上值中并稍后使用的 `cx`
会抛出错误。

定时器、进程和获取回调不会继承启动它们的调用的 `cx`；
它们接收一个新的：

```lua
tern.on("window_start", function(_cx)
	tern.timer(2000, function(cx)
		if cx then
			cx:toast("info", "Two seconds in")
		end
	end)
end)
```

定时器的 `cx` 参数被标注为可选，因为宿主定时器不会得到它；
在窗口端它总是被设置。参见 [文件、进程与
存储](io.md#timers-and-time)。

## 读取会话

`cx.session` 读取窗口的窗格和标签页：

| 方法 | 返回 |
| --- | --- |
| `cx.session:panes()` | 标签页中的每个窗格：各自 `{pane, cwd, program, title, busy}`（未知时 `cwd` 为 `""`；`busy` 报告正在运行的 shell 集成命令）。 |
| `cx.session:tabs()` | 每个标签页：`{id, name?, cwd, program, title, panes, busy}`，描述每个标签页聚焦的窗格。 |
| `cx.session:focused()` | 聚焦窗格的 id，或 `nil`。 |
| `cx.session:resolve(spec)` | `spec` 命名的窗格，或 `nil`。 |

`resolve` 命名窗格的方式与 `tern` 脚本命名区块相同：`"@focused"`、
以字符串书写的窗格 id、精确标题、任意大小写的标题，然后是
程序名。在多个匹配中，活动标签页中的获胜。

### Ids

窗格和标签页 id 是 Lua 数字。远程主机的窗格在其 id 的
高位携带主机；Tern 为 Lua 将该标记移到较低位，使 id 在
双精度浮点数中保持精确。将 id 完全按你收到的形式传回 `cx`，并且
不要在窗口之间或与宿主端或 `tern`
脚本的 id 进行比较：远程窗格的 id 在那些地方拼写不同。

## 安排窗格

`cx.layout` 更改窗口的布局：

| 方法 | 效果 |
| --- | --- |
| `cx.layout:new_tab(launch?)` | 在当前会话中打开一个运行 `launch` 的标签页，使其活动，返回其窗格。 |
| `cx.layout:split(target, dir, launch?)` | 在 `target` 窗格的 `dir` 侧用运行 `launch` 的新窗格分割它；新窗格获得其标签页的焦点。返回新窗格。 |
| `cx.layout:focus(pane)` | 聚焦此窗口中的一个窗格。 |
| `cx.layout:close(pane)` | 关闭一个窗格。 |
| `cx.layout:move(pane, target, dir)` | 将 `pane` 移到 `target` 的 `dir` 侧。当任一窗格缺失或它们在不同主机上时返回 `false`。 |
| `cx.layout:resize(pane, dir, cells)` | 将窗格最近的分隔线朝 `dir` 方向移动约 `cells` 个窗格单元格；负数向另一方向移动。当没有沿该方向的分割时返回 `false`。 |
| `cx.layout:tab(spec)` | 构建一个工作区标签页（见下文）；返回其标签页 id。 |

`dir` 是 `"right"`、`"down"`、`"left"` 或 `"up"`；其他任何值都会抛出
`unknown direction`。

当启动项命名了宿主缺少的区块类型时，`new_tab` 和 `split` 返回 `nil`；
当 `target` 不在任何标签页中时，`split` 也如此。新标签页在当前会话的主机上启动，目录为新标签页应有的目录（`new_tabs` 设置），除非启动项命名了某个目录。分割在
`target` 的主机上启动，目录为 `target` 的目录，除非启动项命名了某个目录。

布局更改是会话更改：它们复制到显示该会话的每个窗口。
焦点是例外。`cx.layout:focus` 只移动此窗口的
焦点，其他窗口保留自己的。

### 启动表

一个 `launch` 表说明新窗格运行什么：

| 字段 | 含义 |
| --- | --- |
| `cwd` | 它启动时所在的目录。 |
| `command` | 窗格通过登录 shell 运行的命令行，代替交互式 shell。 |
| `block` | 一个插件区块种类，`"<plugin>.<block>"`，代替 shell 打开。 |
| `args` | 区块的启动参数（字符串），传递给其 `init`。 |

没有启动项，或空的启动项时，窗格运行交互式 shell。`block`
必须是窗格主机上某个 Ready 插件的区块类型。参见
[区块](blocks.md)。

## 工作区

`cx.layout:tab(spec)` 在一次调用中从一棵分割树构建标签页：

| 字段 | 含义 |
| --- | --- |
| `cwd` | 此节点的目录，由其下的一切继承。 |
| `name` | 标签页的名称（仅顶层）。 |
| `split` | `[1]` 和 `[2]` 之间分割的方向：`"right"`（默认）、`"down"`、`"left"` 或 `"up"`。 |
| `[1]`, `[2]` | 分割的两侧，各是一个 spec。 |
| `launch` | 叶子（没有 `[1]` 和 `[2]` 的 spec）运行什么；默认为 shell。 |

标签页以最左叶子的窗格打开，然后每个分割添加其第二
侧。树中较深的 `cwd` 覆盖其上方的，叶子的
`launch.cwd` 覆盖两者。`tab` 返回标签页的 id，并命名它所
构建的标签页，即使在其完成时另一个标签页已活动。

第二个返回值报告无法启动的窗格。当第一个
窗格无法打开时，没有标签页打开，`tab` 返回 `nil` 和错误。当后来的分割的新侧无法启动时，例如宿主上没有 Ready 插件定义的 `launch.block`，
Tern 会略过该侧及其子树，构建并命名其余部分，并返回标签页的 id 和一个错误，如
``could not start block `<kind>` ``。Tern 不弹出任何提示，因此请检查它：

```lua
local tab, err = cx.layout:tab(spec)
if err then
	cx:toast("error", "Workspace opened incomplete", err)
end
```

```lua
tern.command({
	id = "api",
	title = "Open the api workspace",
	run = function(cx)
		cx.layout:tab({
			name = "api",
			cwd = "/srv/api",
			split = "right",
			{ launch = { command = "nvim" } },
			{
				split = "down",
				{ launch = { command = "cargo watch -x test" } },
				{},
			},
		})
	end,
})
```

从调色板运行时，这会打开一个名为 `api` 的标签页：左侧 `nvim`；右侧
`cargo watch` 在一个交互式 shell 上方，全部在 `/srv/api` 中。

## 启动时的工作区

一个窗口端在每次窗口启动时打开项目工作区，
除非会话已有它（恢复的会话会带回其标签页）：

```lua
local ROOT = (tern.getenv("HOME") or "") .. "/work/stencil"

tern.on("window_start", function(cx)
	for _, tab in cx.session:tabs() do
		if tab.name == "stencil" then
			return
		end
	end
	if not tern.fs.exists(ROOT) then
		return
	end
	cx.layout:tab({
		name = "stencil",
		cwd = ROOT,
		split = "right",
		{ launch = { command = "nvim" } },
		{ launch = { command = "cargo watch -x check" } },
	})
end)
```

`window_start` 在每个窗口中运行，所以检查很重要：没有它，每个
新窗口都会向会话添加另一个工作区标签页。

### 在构建旁保留日志窗格

事件和布局调用可以结合。此插件在任何命令失败
的窗格下方打开一个窗格，在同一目录中运行 shell，每个
窗格最多一个：

```lua
local opened: { [number]: boolean } = {}

tern.on("command_finished", function(ev, cx)
	if ev.status == 0 or opened[ev.pane] then
		return
	end
	opened[ev.pane] = true
	cx.layout:split(ev.pane, "down")
	cx.layout:focus(ev.pane)
end)

tern.on("pane_closed", function(ev, _cx)
	opened[ev.pane] = nil
end)
```

`split` 给新窗格焦点；`focus` 调用将焦点交还给
运行该命令的窗格。

## 另见

- [命令、按键与覆盖](commands.md)：诸如
  `cx:run` 和 `cx:new_block` 的 `cx` 操作。
- [宿主钩子与 spawn 过滤器](hooks.md)：宿主端对
  相同 shell 的视图。
- [事件](../reference/events.md)：两个端中的每个事件和载荷。
- [项目工作区](../examples/workspaces.md)：一个完整的工作区
  插件。