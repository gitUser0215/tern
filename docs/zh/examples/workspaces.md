# 项目工作区

`workspaces` 会打开项目在 `.tern/workspace.json` 中描述的标签页：具名标签页、
分屏窗格，每个都有自己的目录和命令。它是一个仅窗口端的插件，也是
`cx.layout:tab`、内置命令覆盖，以及一个保持纯粹同时反映插件所改状态的
状态格式化器的示例。

## 它演示的内容

| 界面 | 用于 |
| --- | --- |
| `tern.command`、`tern.bind` | “Open workspace”与“Edit workspace file” |
| `cx.session:focused()`、`cx.session:panes()` | 聚焦窗格的目录 |
| `tern.fs.exists`、`tern.fs.read`、`tern.json.decode` | 查找并读取工作区文件 |
| `cx.layout:tab(spec)` | 从分屏树构建每个标签页，并报告无法启动的窗格 |
| `tern.on("window_start")`、`tern.getenv`、`cx.session:tabs()` | 启动时打开 `TERN_WORKSPACE`，收养已恢复的标签页 |
| `tern.on("tab_closed")` | 在最后一个标签页关闭时忘掉某个工作区 |
| `tern.override("new_tab", fn)` | 在工作区根目录新建标签页 |
| `cx.layout:new_tab`、`cx:open` | 覆盖所建的标签页；打开该文件 |
| `tern.chrome.status`、`tern.chrome.refresh` | 状态行中的工作区名称，在工作区打开或关闭时重绘 |
| 清单中的 `styles` | 为插件自己的片段设置样式 |

## 安装


```sh
tern plugin install github.com/stencil-hq/tern-sdk/plugins/examples/workspaces
```

在修改它的时候，改为克隆 SDK 并链接该文件夹，这样 Tern 会在每次保存时
重载它：


```sh
git clone https://github.com/stencil-hq/tern-sdk
tern plugin link tern-sdk/plugins/examples/workspaces
```

然后在一个含有 `.tern/workspace.json` 的项目里打开 shell（插件文件夹中有一个
示例），从命令面板运行 **Open workspace**，或使用 `cmd+alt+shift+o`
（macOS 之外为 `ctrl+alt+shift+o`）。要在 Tern 启动时打开工作区，就把
`TERN_WORKSPACE` 设为项目的根目录或其 `workspace.json` 再启动 Tern：


```sh
TERN_WORKSPACE=~/src/webapp tern
```

## 工作区文件


```json
{
  "name": "webapp",
  "tabs": [
    {
      "name": "code",
      "split": "right",
      "panes": [
        { "command": "nvim ." },
        {
          "split": "down",
          "panes": [
            { "cwd": "web", "command": "npm run dev" },
            { "cwd": "api", "command": "cargo watch -x run" }
          ]
        }
      ]
    },
    {
      "name": "shell",
      "panes": [{}, { "block": "longrun.slow" }]
    },
    {
      "name": "infra",
      "cwd": "infra"
    }
  ]
}
```

| 字段 | 位置 | 含义 |
| --- | --- | --- |
| `name` | 顶层 | 在提示和状态行中显示；默认：根文件夹的名称 |
| `tabs` | 顶层 | 非空的标签页数组，按顺序打开 |
| `name` | 标签页 | 标签页的名称 |
| `cwd` | 标签页、组、窗格 | 目录，相对于外层目录（顶层为根）；绝对路径和 `~/` 路径可用 |
| `split` | 标签页、组 | `right`（默认）、`down`、`left` 或 `up`：`panes` 如何划分 |
| `panes` | 标签页、组 | 窗格与组的数组；没有 `panes` 的标签页含一个 shell |
| `command` | 窗格 | 登录 shell 运行的命令行（`$SHELL -l -c`） |
| `block` | 窗格 | 插件区块类型，例如 `longrun.slow` |
| `args` | 窗格 | 区块的启动参数（字符串）；仅在带 `block` 时可用 |

既没有 `command` 也没有 `block` 的窗格是一个 shell。命令窗格的行为与任何
程序结束的窗格一样：当命令成功并退出时，该窗格关闭。

## 设计

### 从窗格列表到分屏树

`cx.layout:tab` 接受一个 `TabSpec`，即一棵二叉树：叶子有一个 `launch`，内部
节点有 `split` 和两个子节点 `[1]` 与 `[2]`，`cwd` 向下继承。人们把标签页
想成“这三个窗格并排”，因此文件使用列表，由 `workspace.luau` 转换它们。
`group` 递归地把列表一分为二，先放较小的一半：


```text
panes: [a, b, c], split: right

        right
       /     \
      a      right
            /     \
           b       c
```

`a` 得到标签页的一半，`b` 和 `c` 共享另一半，这适合“编辑器旁边有两个工具”
的常见布局。`panes` 内部的组（自身带 `panes` 的条目）以自己的方式划分自己
那一份，就像示例中的 `code` 用 `split: "down"` 所做的那样。

转换时每个目录都会被解析成绝对路径，因此规格绝不依赖构建时聚焦窗格在何处。
Tern 把第一个叶子创建为新标签页，然后每遇到一个内部节点就分屏一次，并在
规格带有 `name` 时为标签页命名。

### 指到行的错误

文件在被人编辑时常常写出格式错误，因此 `workspace.load` 在转换的同时进行
校验，并抛出指明字段的消息：`tabs[1].panes[2].cwd: must be a string`。
它以级别 `0` 抛出，从而略去 Lua 的文件与行前缀，窗口端用 `pcall` 捕获该
错误并在提示中显示。整个文件转换完成之前不会构建任何东西，因此第三个标签页
中的错误不会留下两个标签页。

### 查找根目录

“Open workspace”取聚焦窗格的目录，并用 `tern.fs.exists` 向上走，直到找到
`.tern/workspace.json`，与 `git` 查找 `.git` 的方式相同。窗口端在你的机器上
运行，因此这项遍历不需要守护进程往返，只花费几次 `stat` 调用。

### 记住已打开的内容

窗口端维护 `opened`，一张从根目录映射到工作区名称及其所建标签页 id 的表。
每个窗口有自己的 VM，因此每个窗口有自己的表，插件重载会让它从空开始。
`tab_closed` 移除一个标签页 id，并在最后一个标签页消失时移除该工作区。打开
一个已经打开的工作区只会弹出提示，而不会把它的标签页开两遍。

### 启动时打开

`window_start` 每个窗口每个插件运行一次，在窗口的会话恢复之后。它从窗口
进程的环境中读取 `TERN_WORKSPACE`，接受根目录或它的 `workspace.json` 路径，
并拒绝相对路径，因为窗口进程的工作目录并不能说明用户的本意。

已恢复的会话可能已经有上次留下的工作区标签页。构建之前，处理程序会查找名称
与文件中某个名称相符、且目录位于根目录之内的标签页，并把它们收养进 `opened`，
而不是再打开一套。

### 在根目录新建标签页

`tern.override("new_tab", fn)` 在内置“新建标签页”之前运行，无论它来自哪里：
命令面板、菜单还是其按键。当聚焦窗格位于某个已打开的工作区内时（工作区嵌套
时，最深的根目录获胜），覆盖会用 `cx.layout:new_tab` 在根目录打开一个 shell
并返回 `true`，因此内置逻辑不会运行。在其他任何地方它返回 `false`，Tern 打开
其通常的标签页。见
[命令、按键与覆盖](../guides/commands.md)。

### 纯粹的状态片段

对位于已打开根目录内的窗格，状态格式化器返回工作区的名称。它只读取内存中的
`opened` 表，从不读磁盘：格式化器在 Tern 绘制时运行，预算为 4 毫秒，而 Tern
会按输入（`{pane, cwd, program, title, busy}`）缓存每个答案，直到插件重载、
注册了某些东西或调用 `tern.chrome.refresh()`。

`opened` 不属于该输入，因此一个已存在于根目录内的窗格在工作区打开后会保留其
缓存的答案，即没有片段。于是对 `opened` 的每次改动（一次构建、启动时收养
已恢复的标签页、工作区的最后一个标签页关闭）都会调用
`tern.chrome.refresh()`，它会丢弃缓存的答案并用当前的 `opened` 重绘状态行。

点击该片段会运行“Edit workspace file”。清单中的 `workspaces.css` 让该片段
加粗；Tern 把它安装为样式表 `plugin:local:workspaces:styles`，而选择器
`#statusline .sl-plugin[data-plugin="workspaces"]` 只作用于本插件的片段。见
[Chrome 与样式](../guides/chrome.md)。

## 限制

- **每个窗口都会运行 `window_start`。** 之后用“新建窗口”打开的窗口启动时
  没有工作区标签页，因此在设置了 `TERN_WORKSPACE` 时它也会打开该工作区。
- **本地文件。** 遍历和读取使用窗口所在的机器。对于远程宿主上的窗格，该目录
  命名的是远程路径，只有本地存在相同路径时才会找到该工作区。
- **目录缺失。** 不存在的 `cwd` 会让窗格从主目录启动。
- **区块缺失。** `cx.layout:tab` 会略过这样一种分屏：其新的一侧将以没有任何
  已加载插件定义的区块类型启动；连同其下的一切一起略过，并构建其余部分；
  首窗格是这种区块的标签页不会被打开。无论哪种情况，它都会把错误作为第二个
  返回值返回，`build` 把它们收集进“Opened *name* incomplete”提示。
- **纯 JSON。** 没有注释，也没有尾随逗号。

## 代码

`plugin.toml`：


```toml
schema = 1
id = "workspaces"
name = "Project Workspaces"
version = "0.1.0"
description = "Opens the tabs a project's .tern/workspace.json describes."
icon = "folder"
window = "window.luau"
styles = ["workspaces.css"]
```

`workspace.luau`：

```lua
--!strict
-- Finds and reads `.tern/workspace.json`, turning it into the tab specs
-- `cx.layout:tab` builds.
--
-- {
--   "name": "webapp",                      -- default: the root's folder name
--   "tabs": [{
--     "name": "dev",                       -- tab name
--     "cwd": "web",                        -- relative to the root (default: the root)
--     "split": "right",                    -- how `panes` divide (default "right")
--     "panes": [                           -- default: one shell
--       {"command": "npm run dev"},        -- a login shell runs it with -c
--       {"block": "longrun.slow", "args": []},
--       {"cwd": "api"},                    -- a shell, relative to the tab's cwd
--       {"split": "down", "panes": [...]}  -- a group, divided its own way
--     ]
--   }]
-- }

local workspace = {}

local FILE = ".tern/workspace.json"
local HOME = tern.getenv("HOME")
local SIDES: { [string]: boolean } = { right = true, down = true, left = true, up = true }

export type Workspace = {
	name: string,
	root: string,
	tabs: { TabSpec },
	-- The tab names, to recognize a restored session's tabs.
	names: { string },
}

-- `path` without trailing slashes.
local function trim(path: string): string
	local out = string.gsub(path, "(.)/+$", "%1")
	return out
end

-- `path` made absolute against `base`; `~` is the home directory.
function workspace.resolve(base: string, path: string): string
	if path == "~" or string.sub(path, 1, 2) == "~/" then
		if HOME == nil then
			error("HOME is not set, so " .. path .. " can't be resolved", 0)
		end
		return trim(HOME .. string.sub(path, 2))
	end
	if string.sub(path, 1, 1) == "/" then
		return trim(path)
	end
	path = string.gsub(path, "^%./", "")
	if path == "" or path == "." then
		return base
	end
	return trim(if base == "/" then "/" .. path else base .. "/" .. path)
end

-- The nearest directory at or above `dir` holding `.tern/workspace.json`.
function workspace.find(dir: string): string?
	local at: string? = trim(dir)
	while at do
		local candidate = if at == "/" then "/" .. FILE else at .. "/" .. FILE
		if tern.fs.exists(candidate) then
			return at
		end
		if at == "/" then
			return nil
		end
		local up = string.match(at, "^(.*)/[^/]*$")
		at = if up == nil or up == "" then "/" else up
	end
	return nil
end

-- Raises `where: message` (no Lua position: the toast shows it as is).
local function fail(where: string, message: string): never
	error(string.format("%s: %s", where, message), 0)
end

local function optional_string(value: any, where: string): string?
	if value ~= nil and type(value) ~= "string" then
		fail(where, "must be a string")
	end
	return value
end

local function side(value: any, where: string): Dir
	local name = optional_string(value, where) or "right"
	if not SIDES[name] then
		fail(where, "must be right, down, left or up")
	end
	return name :: Dir
end

local node: (entry: any, cwd: string, where: string) -> TabSpec

-- `list` divided `split`-wise: the first half on one side, the rest on the
-- other, recursively. With an odd count the first side holds fewer panes,
-- so the first pane (often an editor) gets the most room.
local function group(list: { any }, split: Dir, cwd: string, where: string): TabSpec
	if #list == 0 then
		return {}
	end
	local function range(from: number, to: number): TabSpec
		if from == to then
			return node(list[from], cwd, string.format("%s[%d]", where, from))
		end
		local middle = from + (to - from + 1) // 2 - 1
		return { split = split, range(from, middle), range(middle + 1, to) }
	end
	return range(1, #list)
end

-- One `panes` entry: a group (it has `panes`) or a leaf.
node = function(entry: any, cwd: string, where: string): TabSpec
	if type(entry) ~= "table" then
		fail(where, "must be an object")
	end
	local own = optional_string(entry.cwd, where .. ".cwd")
	local here = if own then workspace.resolve(cwd, own) else cwd
	if entry.panes ~= nil then
		if type(entry.panes) ~= "table" then
			fail(where .. ".panes", "must be an array")
		end
		local spec = group(entry.panes, side(entry.split, where .. ".split"), here, where .. ".panes")
		spec.cwd = spec.cwd or here
		return spec
	end
	local command = optional_string(entry.command, where .. ".command")
	local block = optional_string(entry.block, where .. ".block")
	if command and block then
		fail(where, "has both command and block")
	end
	local args: { string }? = nil
	if entry.args ~= nil then
		if block == nil then
			fail(where .. ".args", "only blocks take args")
		end
		if type(entry.args) ~= "table" then
			fail(where .. ".args", "must be an array of strings")
		end
		args = {}
		for i, arg in entry.args do
			table.insert(args :: { string }, optional_string(arg, string.format("%s.args[%d]", where, i)) :: string)
		end
	end
	return { cwd = here, launch = { command = command, block = block, args = args } }
end

-- The workspace at `root`; raises a readable message when the file is
-- missing or malformed.
function workspace.load(root: string): Workspace
	local path = root .. "/" .. FILE
	local ok, text = pcall(tern.fs.read, path)
	if not ok then
		fail(path, "can't be read")
	end
	local decoded, data = pcall(tern.json.decode, text)
	if not decoded then
		fail(path, "isn't valid JSON (" .. tostring(data) .. ")")
	end
	if type(data) ~= "table" then
		fail(path, "must hold an object")
	end
	local folder = string.match(root, "([^/]+)$") or root
	local name = optional_string(data.name, "name") or folder
	if type(data.tabs) ~= "table" or #data.tabs == 0 then
		fail("tabs", "must be a non-empty array")
	end
	local tabs: { TabSpec } = {}
	local names: { string } = {}
	for i, tab in data.tabs do
		local where = string.format("tabs[%d]", i)
		if type(tab) ~= "table" then
			fail(where, "must be an object")
		end
		local cwd = workspace.resolve(root, optional_string(tab.cwd, where .. ".cwd") or ".")
		local panes = tab.panes or {}
		if type(panes) ~= "table" then
			fail(where .. ".panes", "must be an array")
		end
		local spec = group(panes, side(tab.split, where .. ".split"), cwd, where .. ".panes")
		spec.cwd = spec.cwd or cwd
		spec.name = optional_string(tab.name, where .. ".name")
		if spec.name then
			table.insert(names, spec.name :: string)
		end
		table.insert(tabs, spec)
	end
	return { name = name, root = root, tabs = tabs, names = names }
end

return workspace
```

`window.luau`：

```lua
--!strict
-- workspaces, window half: opens the tabs a project's
-- `.tern/workspace.json` describes, from the palette or at launch
-- (`TERN_WORKSPACE`), starts new tabs at the root of the workspace the
-- focused pane is in, and names that workspace in the status line.

local workspace = require("./workspace")

local OPEN = "plugin.workspaces.open"
local EDIT = "plugin.workspaces.edit"
local HOME = tern.getenv("HOME")

-- A workspace this window opened (or found restored), and its tab ids.
type Opened = {
	name: string,
	root: string,
	tabs: { [number]: boolean },
}

-- Opened workspaces by root. Only this window's VM sees it, and a plugin
-- reload starts it empty.
local opened: { [string]: Opened } = {}

local function tilde(path: string): string
	if HOME and string.sub(path, 1, #HOME + 1) == HOME .. "/" then
		return "~" .. string.sub(path, #HOME + 1)
	end
	return path
end

local function inside(path: string, root: string): boolean
	return path == root or string.sub(path, 1, #root + 1) == root .. "/" or root == "/"
end

-- The opened workspace holding `path`; the deepest root wins when
-- workspaces nest.
local function owner(path: string?): Opened?
	if path == nil then
		return nil
	end
	local best: Opened? = nil
	for root, entry in opened do
		if inside(path, root) and (best == nil or #root > #best.root) then
			best = entry
		end
	end
	return best
end

local function focused_cwd(cx: WindowCx): string?
	local id = cx.session:focused()
	for _, pane in cx.session:panes() do
		if pane.pane == id then
			return pane.cwd
		end
	end
	return nil
end

-- Builds `w`'s tabs and remembers them.
local function build(cx: WindowCx, w: workspace.Workspace)
	local entry: Opened = { name = w.name, root = w.root, tabs = {} }
	local count = 0
	-- What couldn't start: a tab whose first pane failed is missing, a
	-- split whose new side failed is left out of its tab.
	local problems: { string } = {}
	for _, spec in w.tabs do
		local tab, err = cx.layout:tab(spec)
		if tab then
			entry.tabs[tab] = true
			count += 1
		end
		if err then
			table.insert(problems, err)
		end
	end
	if count == 0 then
		local why = if #problems > 0 then table.concat(problems, "; ") else tilde(w.root)
		cx:toast("error", "Workspace " .. w.name .. " opened no tabs", why)
		return
	end
	opened[w.root] = entry
	-- Panes already inside the root get the segment too.
	tern.chrome.refresh()
	if #problems > 0 then
		cx:toast("error", "Opened " .. w.name .. " incomplete", table.concat(problems, "; "))
	else
		cx:toast("success", "Opened " .. w.name, string.format("%d tabs · %s", count, tilde(w.root)))
	end
end

-- Reads the workspace at `root`, toasting the problem when it doesn't load.
local function read(cx: WindowCx, root: string): workspace.Workspace?
	local ok, result = pcall(workspace.load, root)
	if not ok then
		cx:toast("error", "Workspace not opened", tostring(result))
		return nil
	end
	return result
end

local function open_at(cx: WindowCx, root: string)
	local current = opened[root]
	if current then
		cx:toast("info", current.name .. " is already open", tilde(root))
		return
	end
	local w = read(cx, root)
	if w then
		build(cx, w)
	end
end

tern.command({
	id = "open",
	title = "Open workspace",
	icon = "folder",
	run = function(cx: WindowCx)
		local cwd = focused_cwd(cx)
		local root = if cwd then workspace.find(cwd) else nil
		if root == nil then
			cx:toast("error", "No workspace here", "No .tern/workspace.json above " .. tilde(cwd or "this pane"))
			return
		end
		open_at(cx, root)
	end,
})

tern.command({
	id = "edit",
	title = "Edit workspace file",
	icon = "folder",
	run = function(cx: WindowCx)
		local cwd = focused_cwd(cx)
		local root = if cwd then workspace.find(cwd) else nil
		if root == nil then
			cx:toast("error", "No workspace here", "No .tern/workspace.json above " .. tilde(cwd or "this pane"))
			return
		end
		cx:open(root .. "/.tern/workspace.json", "beside")
	end,
})

tern.bind(if tern.runtime.os == "macos" then "cmd+alt+shift+o" else "ctrl+alt+shift+o", OPEN)

-- At launch: the workspace TERN_WORKSPACE names (its root, or its
-- workspace.json). A restored session already has its tabs, so tabs named
-- like the workspace's and inside its root are adopted instead of opened
-- twice.
tern.on("window_start", function(cx: WindowCx)
	local target = tern.getenv("TERN_WORKSPACE")
	if target == nil or target == "" then
		return
	end
	local first = string.sub(target, 1, 1)
	if first ~= "/" and first ~= "~" then
		cx:toast("error", "TERN_WORKSPACE must be an absolute path", target)
		return
	end
	local root = workspace.resolve("/", target)
	root = string.gsub(root, "/%.tern/workspace%.json$", "")
	local w = read(cx, root)
	if w == nil then
		return
	end
	local names: { [string]: boolean } = {}
	for _, name in w.names do
		names[name] = true
	end
	local restored: Opened = { name = w.name, root = root, tabs = {} }
	for _, tab in cx.session:tabs() do
		if tab.name and names[tab.name] and tab.cwd and inside(tab.cwd, root) then
			restored.tabs[tab.id] = true
		end
	end
	if next(restored.tabs) then
		opened[root] = restored
		tern.chrome.refresh()
	else
		build(cx, w)
	end
end)

tern.on("tab_closed", function(ev: TabEvent, _cx: WindowCx)
	for root, entry in opened do
		if entry.tabs[ev.tab] then
			entry.tabs[ev.tab] = nil
			if next(entry.tabs) == nil then
				opened[root] = nil -- the last of its tabs closed
				tern.chrome.refresh()
			end
		end
	end
end)

-- A new tab from a pane inside an opened workspace starts at its root;
-- anywhere else the built-in runs (returning false).
tern.override("new_tab", function(cx: WindowCx): boolean
	local entry = owner(focused_cwd(cx))
	if entry == nil then
		return false
	end
	return cx.layout:new_tab({ cwd = entry.root }) ~= nil
end)

-- Pure: reads only `opened`, never the disk. Tern caches the answer per
-- pane input, so every change to `opened` calls `tern.chrome.refresh()`.
tern.chrome.status(function(pane: PaneInfo): { StatusSegment }?
	local entry = owner(pane.cwd)
	if entry == nil then
		return nil
	end
	return { { text = entry.name, icon = "folder", command = EDIT } }
end)
```

`workspaces.css`：

```css
/* The workspace's status segment reads as a label, not a hint. */
#statusline .sl-plugin[data-plugin="workspaces"] {
	font-weight: 600;
}
```
