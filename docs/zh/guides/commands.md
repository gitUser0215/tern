# 命令、按键与覆盖

插件的窗口端可以向命令调色板添加行、将组合键绑定到操作，并接管 Tern 的
内置命令。这三者都只在窗口中生效：它们在窗口的 UI 线程上、在插件的窗口
VM 中运行，每次调用都会获得一个新的窗口 `cx`。

```lua
tern.command({
	id = "scratch",
	title = "Open scratch file",
	icon = "file",
	keys = { "ctrl+alt+shift+s" },
	run = function(cx)
		cx:open(tern.plugin.data .. "/scratch.md", "beside")
	end,
})
```

## 命令

`tern.command(def)` 添加一行调色板条目和一个运行它的操作。该行列在
`group` 之下，在从调色板选择、通过绑定的组合键按下、作为状态分段点击，
或在用户的 `keybinds` 中被指名时运行 `run(cx)`。

| 字段 | 必需 | 含义 |
| --- | --- | --- |
| `id` | 是 | ASCII 字母、数字、`_` 和 `-`；不能是 `bind`。操作名为 `plugin.<plugin>.<id>`。 |
| `title` | 是 | 调色板标签。 |
| `icon` | 否 | 一个 Tern 图标名（`file`、`terminal`、`sparkle`、`branch`，……）。缺失或未知：`puzzle`。 |
| `group` | 否 | 调色板分组。默认：清单的 `name`。 |
| `keys` | 否 | 默认组合键，正如 `tern.bind` 添加它们那样加入到插件绑定层。 |
| `available` | 否 | `fn(cx) -> boolean`：该行现在是否显示。 |
| `run` | 是 | `fn(cx)`：该命令做什么。 |

错误的 `id` 会在调用时抛错：`tern.command: bad id`。注册一个插件已经注册过
的 id 会替换该行；较早注册的 `keys` 中的组合键仍然绑定着。

`available` 在调色板每次列出该插件的行时运行，受 4 ms 格式化器预算限制。
除 `nil` 或 `false` 以外的任何值都会显示该行。错误或超出预算都会隐藏该行
并提示失败；超出预算的检查会暂停（先是 5 s，如果持续触发则更久），其行
在暂停结束前保持隐藏。请把它限制在几次表查找：它在每次打开调色板时都会
运行。

`run` 拥有通常的 50 ms 窗口预算。它的失败会以
`Plugin <name>: command <id> failed` 提示，而 `available` 的失败会以
`available plugin.<plugin>.<id>` 提示。参见[运行时、预算与
JIT](../concepts/runtime.md)。

## 操作名

操作名是组合键、状态分段的 `command` 或 `keybinds` 条目所运行的东西。插件
可以像命名自己的操作一样自由地命名内置操作和其他插件的操作。

| 形式 | 运行什么 |
| --- | --- |
| 命令 id：`new_tab`、`split_right`、`close_pane`、`layout:rail`、`move_pane:left`，…… | 一个内置调色板命令。 |
| `palette`、`goto_tab:N`、`last_tab`、`focus_pane:DIR`、`resize_split:DIR`、`find_older`、`find_newer`、`scroll_top_at_shell`、`scroll_bottom_at_shell` | 不是调色板命令的内置操作。 |
| `text:BYTES` | 向焦点终端的程序写入字节（`\e`、`\r`、`\n`、`\t`、`\\` 转义）。 |
| `edit.*`、`editor.*`、`markdown.*`、`git.*`、`sqlite.*`、`notebook.*`、`board.*` | 接受这些的视图的组合键。 |
| `plugin.<plugin>.<id>` | 插件的 `tern.command`。 |
| `plugin.<plugin>.bind.<n>` | 插件的第 `n` 个函数绑定。 |

[内置操作](../reference/actions.md)列出了每个名称。插件操作只在运行时才
被检查：`plugin.<plugin>.<id>` 指名一个未加载的插件或命令会解析正常，并在
按下时提示 `No plugin has this action`。

## 绑定

`tern.bind(chord, action)` 把一个组合键绑定到一个操作名或一个函数。

```lua
tern.bind("ctrl+alt+shift+n", "new_tab")
tern.bind("ctrl+alt+shift+j", "plugin.scratch.scratch")
tern.bind("ctrl+alt+shift+y", function(cx)
	local pane = cx.session:focused()
	if pane then
		cx:run(pane, "git status\r")
	end
end)
```

组合键的拼写与 `settings.json` 的 `keybinds` 一致：用 `+` 连接的修饰键
（`ctrl`、`alt` 或 `opt`、`shift`、`cmd` 或 `super`）加一个键，用 `>` 连接
一个序列（`ctrl+a>c`）。单独的修饰键就是点击它本身，只在连续点击的序列中
使用（`shift>shift`：半秒内按两次 Shift；Tern 的 `cmd>cmd` 会唤起 Carly）。
在 PC 键盘上（Windows、Linux，以及使用 `swap_ctrl_cmd` 的 macOS），`cmd`
指 Windows 或 Super 键，与 `keybinds` 中一致。

函数绑定获得操作名 `plugin.<plugin>.bind.<n>`，从 0 开始按插件创建函数绑定
的顺序编号。当插件添加或重排绑定时，该编号会变动，因此插件之外的任何东西
都不应指名它；当用户应当能够重新绑定该操作时，请注册一个 `tern.command`。

`tern.bind` 只在 `action` 既不是字符串也不是函数时抛错。无法解析的组合键，
或无法解析的操作名，会被排除在键位图之外，并在日志中留下
`plugin bind left out` 警告。

## 键位图分层

键位图按层构建，每一层从它下面的层取用按键：

| 层，从最低开始 | 来源 |
| --- | --- |
| 默认 | Tern 的内置键位图。 |
| 预设 | `settings.json` 的 `keymap`（另一款终端的默认值，比如 `tmux`）和 `keymap_prefix`。 |
| 插件绑定 | 每个插件的 `tern.bind` 和命令 `keys`，按插件 id 顺序。 |
| 用户 | `settings.json` 的 `keybinds`。 |

插件只能添加按键。当默认或预设已经绑定了相同的按键、绑定了这些按键开头
的一个序列，或绑定了以它们开头的一个组合键（预设只绑定 `ctrl+b` 就会把
插件的 `ctrl+b>x` 排除在外）时，插件绑定会被排除，并留下警告
`plugin bind left out: the preset binds these keys`。插件可以在预设前缀之下
添加新序列，只要那个确切的序列是空闲的。两个插件绑定相同的按键会共享该
绑定：两个操作按插件顺序都保留在其上，按下时运行第一个适用的。

用户层总是获胜。`keybinds` 条目会替换其按键的所有绑定，包括插件绑定，而
`"unbind"` 或 `[]` 会移除插件的组合键而不替换它。

选择默认值未占用的组合键：hello 示例使用
`ctrl+alt+shift+h`。绑定会在每次重新加载时、以及每当插件在运行时注册
绑定或命令时重建。

## `settings.json` 中的插件操作

用户绑定插件操作的方式与绑定内置操作一样，他们的条目位于每个插件的条目
之上：

```json
{
	"keybinds": {
		"cmd+shift+j": "plugin.scratch.scratch",
		"ctrl+alt+shift+h": "unbind"
	}
}
```

一个条目也可以是一个按优先级排列的操作名列表；按下时运行在焦点所在处
第一个适用的。偏好设置的键盘页面会列出生效中的插件操作，描述为
"A plugin's action."。

## 覆盖

`tern.override(command_id, fn)` 在内置命令 `command_id` 之前运行 `fn(cx)`。
返回 `true`（除 `nil` 或 `false` 外的任何值）会跳过内置命令。

```lua
tern.override("new_tab", function(cx)
	cx:toast("info", "Opening a tab")
	cx:command("new_tab") -- Tern's own new_tab; this override doesn't run again
	return true
end)
```

`command_id` 是任意内置命令 id：上面操作表第一行中的名称，比如 `new_tab`、
`split_right`、`close_pane`、`reload_config` 或 `move_pane:left`。未知的 id
会抛出 `tern.override: unknown command`。不是调色板命令的操作（`palette`、
`goto_tab:N`、`focus_pane:DIR`、`edit.*` 系列，……）无法被覆盖。

无论命令是如何启动的（调色板、组合键、菜单栏、工具栏按钮），覆盖都会运行。
每个插件对该命令的覆盖按插件 id 顺序运行，然后按插件内的注册顺序，直到
其中一个返回 true。失败的覆盖会提示并算作 `false`，因此下一个覆盖、然后
内置命令仍会运行。

## 递归防护

当任何插件处理器运行时，窗口的整个插件运行时会被从窗口中取出，并在处理器
返回时放回。处理器所触及的、本应查询插件的任何东西都找不到插件：

- `cx:command(id)` 运行 Tern 自己的命令。它的任何覆盖都不会运行，无论是
  调用插件的还是其他插件的。
- `cx:open(target)` 运行 Tern 自己的打开操作。没有任何 `tern.route.open` 或
  `tern.route.link` 处理器会看到它。
- 处理器运行的、会打开文件或链接的内置命令也会跳过路由。

这正是让 `new_tab` 的覆盖可以调用 `cx:command("new_tab")` 而不会递归、
让路由可以对其被询问的路径调用 `cx:open` 的原因。这也意味着处理器无法
触发另一个插件的覆盖或路由。

由此带来两个后果。`cx:command` 只接受内置命令 id：
`cx:command("plugin.other.thing")` 会抛出 `unknown command`，因为插件操作在
调用期间是不可及的。而在处理器期间做出的注册（运行时注册的
`tern.command`、`tern.bind`、`tern.css` 或 chrome 格式化器）会在处理器返回时
生效；在处理器期间请求的重新加载会在它之后运行。

## 窗口 `cx`

每个窗口处理器都会收到一个仅对该次调用有效的 `cx`（参见
[布局与工作区](layout.md#the-window-cx)）。它的操作：

| 成员 | 效果 |
| --- | --- |
| `cx:run(pane, text)` | 把 `text` 输入到窗格的程序中；以 `"\r"` 结尾来运行一行。当那里没有程序在运行时抛出 `no program runs in that pane`。 |
| `cx:open(target, how?)` | Tern 自己的打开路径或 URL；路由不会运行。带 `how` 时，路径会在由 `how` 放置的文件区块中打开。不带它时，该目标会像在焦点窗格中点击链接一样打开。 |
| `cx:new_block(kind, args?, how?, opts?)` | 在当前主机上打开插件区块 `kind`（`"<plugin>.<block>"`）；返回其窗格，或当那里没有 Ready 插件定义该种类时返回 `nil`。`opts` 接受 `focus`，以及 `target`、`dir` 和 `ratio` 来[以保存的尺寸打开它](../reference/api-window.md#opening-at-a-saved-size)。 |
| `cx:command(id)` | 按 id 运行内置命令；覆盖不会运行。 |
| `cx:pick(opts)` | 请用户在焦点窗格上方从 `opts.items` 中选择一个；一个可等待对象，返回所选项，被取消时为 `nil`（[询问用户](../reference/api-window.md#asking-the-user)）。 |
| `cx:prompt(opts?)` | 请用户在焦点窗格上方输入一行；一个可等待对象，返回文本，被取消时为 `nil`。 |
| `cx:toast(level, text, sub?)` | 显示一个提示；`level` 是 `"success"`、`"info"` 或 `"error"`。 |
| `cx:copy(text)` | 把 `text` 放入剪贴板。 |
| `cx.session` | 窗口的窗格和标签页（[布局与工作区](layout.md#reading-the-session)）。 |
| `cx.layout` | 分割、标签页、焦点和工作区（[布局与工作区](layout.md#arranging-panes)）。 |

`how` 是 `default`、`beside`、`below`、`split`、`tab`、`replace`、`over` 或
`preview` 之一；其他任何值都会抛出 `unknown how`。`over` 把新区块放入焦点
窗格的槽位，并在区块关闭时把该窗格放回（[how 取值](../reference/api-window.md#window-cx)）。
参见[路由打开与链接](routing.md#open-requests)。

## 示例演练

### 只在其适用处显示的命令

```lua
local function focused_pane(cx)
	local id = cx.session:focused()
	if id == nil then
		return nil
	end
	for _, pane in cx.session:panes() do
		if pane.pane == id then
			return pane
		end
	end
	return nil
end

tern.command({
	id = "cargo_test",
	title = "Run cargo test",
	icon = "terminal",
	group = "Rust",
	keys = { "ctrl+alt+shift+t" },
	available = function(cx)
		local pane = focused_pane(cx)
		return pane ~= nil and pane.cwd ~= "" and tern.fs.exists(pane.cwd .. "/Cargo.toml")
	end,
	run = function(cx)
		local pane = focused_pane(cx)
		if pane then
			cx:run(pane.pane, "cargo test\r")
		end
	end,
})
```

`available` 读取窗口所运行机器上的磁盘。对于远程主机上的窗格，`pane.cwd`
指的是那台主机上的一个目录，因此该检查回答的是错误的机器；改用窗口所
知道的某个东西来把关，或者接受在那里也显示该行。

### 复制焦点目录

```lua
tern.bind("ctrl+alt+shift+c", function(cx)
	local id = cx.session:focused()
	for _, pane in cx.session:panes() do
		local cwd = pane.cwd
		if pane.pane == id and cwd and cwd ~= "" then
			cx:copy(cwd)
			cx:toast("success", "Copied directory", cwd)
			return
		end
	end
end)
```

### 在仓库根目录打开新标签页

这个覆盖在焦点窗格的 git 仓库根目录处打开新标签页，并将其他一切交给内置
命令：

```lua
local function repo_root(dir: string): string?
	local at = dir
	while at ~= "" and at ~= "/" do
		if tern.fs.exists(at .. "/.git") then
			return at
		end
		at = string.match(at, "^(.*)/[^/]*$") or ""
	end
	return nil
end

tern.override("new_tab", function(cx)
	local id = cx.session:focused()
	for _, pane in cx.session:panes() do
		local cwd = pane.cwd
		if pane.pane == id and cwd and cwd ~= "" then
			local root = repo_root(cwd)
			if root then
				cx.layout:new_tab({ cwd = root })
				return true
			end
		end
	end
	return false -- Tern's own new_tab runs
end)
```

返回 `false` 会把命令交还回去。调用 `cx:command("new_tab")` 并返回 `true`
也能做到同样的事，并且还有机会在其前后执行操作。

### 先询问名称，再询问远程

需要输入的命令会在其作用的窗格上方就地询问，而不是打开一个分割去读取它。
`cx:prompt` 和 `cx:pick` 返回可等待对象；每个答案都带着一个新的 `cx` 到达，
`nil` 表示用户取消了问题：

```lua
local function quote(s: string): string
	return "'" .. s:gsub("'", "'\\''") .. "'"
end

tern.command({
	id = "push_branch",
	title = "Push a new branch…",
	icon = "branch",
	run = function(cx)
		local pane = cx.session:focused()
		if not pane then
			return
		end
		cx:prompt({ placeholder = "Branch name", icon = "branch", action = "next" })
			:next(function(name, _err, cx)
				if not name or name == "" or not cx then
					return
				end
				cx:pick({
					placeholder = "Push " .. name .. " to…",
					icon = "branch",
					action = "push",
					items = {
						{ label = "origin", detail = "your fork", remote = "origin" },
						{ label = "upstream", detail = "the main repository", remote = "upstream" },
					},
				}):next(function(item, _err, cx)
					if item and cx then
						cx:run(pane, "git switch -c " .. quote(name) .. " && git push -u "
							.. item.remote .. " HEAD\r")
					end
				end)
			end)
	end,
})
```

第二个问题从第一个问题的答案打开：选择器在答案到达之前关闭，因此一串
问题读起来就像一个流程。

## 另请参见

- [内置操作](../reference/actions.md)：每个操作和命令 id。
- [窗口 API](../reference/api-window.md)：`tern.command`、`tern.bind`、
  `tern.override` 以及 `cx` 类型。
- [Chrome 与样式](chrome.md#status-segments)：点击时运行操作的状态分段。
- [调试](debugging.md)：查找被排除的绑定和失败的处理器。