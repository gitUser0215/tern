# 包与清单

一个插件是一个目录，其中包含一份 `plugin.toml` 清单、最多两个 Luau
入口文件，以及它们用到的任意模块和样式表。本页介绍包布局、清单、
包及其数据所在的位置、插件产物的命名方式，以及一个不可用的文件夹
如何被报告。完整的逐键规则见
[清单参考](../reference/manifest.md)。

## 包布局

```text
k8s/
  plugin.toml      -- the manifest (schema 1)
  host.luau        -- host half: blocks, lenses, pane hooks
  window.luau      -- window half: commands, keys, routes, chrome, layout
  k8s.css          -- global styles, listed in `styles`
  lib/
    pods.luau      -- require("./lib/pods")
```

只有 `plugin.toml` 以及它指定的入口是必需的。入口和样式路径相对于
包目录，且不能离开该目录。文件夹里的其他内容都不会被读取，除非某个入口
`require` 了它，或某个处理函数通过 `tern.fs` 读取了它。

## 清单

`plugin.toml` 使用 schema 1。未知键是错误，无论在顶层还是在每个表内部，
因此拼写错误会让包加载失败，而不是被忽略。

```toml
schema = 1
id = "k8s"
name = "Kubernetes"
version = "0.1.0"
description = "Pods as a block, kubectl get as a table."
icon = "box"
host = "host.luau"
window = "window.luau"
styles = ["k8s.css"]

[[blocks]]
id = "pods"
title = "Pods"
files = ["*.yaml"]

[[lenses]]
id = "get"
match = ["kubectl get *", "k get *"]
```

| 键 | 用途 |
| --- | --- |
| `schema` | 必须是整数 `1`。 |
| `id` | 插件在本机上的身份标识；它命名的一切都以此为前缀。 |
| `name` | 显示名称：调色板分组、提示条（toast）、偏好设置。 |
| `version` | 自由格式；由 `tern plugin list` 和偏好设置显示。 |
| `description`、`icon` | 可选；未知或不存在的图标会变成 `puzzle`。 |
| `host`、`window` | 两个入口；至少需要一个。每个都是相对的 `.luau` 或 `.lua` 路径。 |
| `styles` | 拼接成一张全局样式表的 CSS 文件，总计最多 256 KiB。 |
| `[[blocks]]` | 区块类型；每个都需要在宿主端入口中调用 `tern.block.define`。 |
| `[[lenses]]` | 命令透镜以及认领命令的 glob；每个都需要在宿主端入口中调用 `tern.lens.define`。 |

区块和透镜在清单中声明、在 Lua 中定义，两者必须一致。清单这一半是
每个副本都能从目录（catalog）中得知的内容（区块标题和图标、透镜认领
范围），无需运行 Lua；Lua 那一半是宿主端实际运行的。定义一个未声明的 id
会在入口内引发错误
（`tern.block.define: block "x" is not declared in plugin.toml`）；声明一个
入口从未定义的 id 则会在入口结束时使插件失败
（`block x is declared in plugin.toml but not defined with tern.block.define`）。
因此，`[[blocks]]` 和 `[[lenses]]` 需要一个 `host` 入口。

## 目录

本组页面中的路径使用两个占位符。`<config>` 是 Tern 的配置目录，`<state>`
是其状态目录：

| 平台 | `<config>` | `<state>` |
| --- | --- | --- |
| macOS | `~/Library/Application Support/Tern` | `~/Library/Application Support/Tern` |
| Linux | `$XDG_CONFIG_HOME/tern`（`~/.config/tern`） | `$XDG_STATE_HOME/tern`（`~/.local/state/tern`） |
| Windows | `%APPDATA%\Tern` | `%LOCALAPPDATA%\Tern` |
| 任意平台，设置了 `TERN_CONFIG_DIR` | `$TERN_CONFIG_DIR` | `$TERN_CONFIG_DIR` |

### 插件文件夹

包位于 `<config>/plugins/`；`tern plugin dir` 会打印该路径。在 iOS 上
该文件夹是应用的 `Documents/Plugins`，文件 App 会将其显示为
"我的 iPhone"（或 iPad）› Tern › Plugins。iOS 没有命令行也没有 `git`：
直接把包文件夹拷进去。

Tern 按名称顺序读取插件文件夹中的条目：

| 条目 | 视为 |
| --- | --- |
| 一个目录（或指向目录的符号链接） | 一个包；其 `plugin.toml` 必须直接位于其中。 |
| 一个名为 `<name>.path` 的文件 | 一个链接包：文件去空白后的内容必须是指向包目录的绝对路径。`tern plugin link DIR` 会写入 `<id>.path`。 |
| 以 `.` 开头的名称 | 跳过。`tern plugin` 会在以点开头的同级条目中暂存更改。 |
| 任何其他文件 | 忽略。 |

已安装的包是 `<config>/plugins/<id>` 处的一份副本
（`tern plugin install`）；链接包留在原处并从那里加载，这正是你在开发
它时想要的效果。参见
[分发](../guides/distribution.md) 和
[命令行](../reference/cli.md)。

### 数据文件夹

每个插件都会获得 `<state>/plugin-data/<id>/`，在其某个 VM 启动时创建。
Lua 通过 `tern.plugin.data` 看到其绝对路径；用
`tern.process.run` 运行的程序通过 `TERN_PLUGIN_DATA` 环境变量获得它。
`tern.kv` 将其值保存在那里的 `kv.json` 中，每次 `tern.kv.set` 都通过
临时文件加重命名的方式重写。

插件的两半，以及每个窗口中的窗口端，共享这个文件夹和一个 `tern.kv`
存储：当文件的修改时间或长度变化时，每个 VM 都会重新读取 `kv.json`，
因此 `get` 能看到其他 VM 的写入，`set` 也绝不会写回过期的副本。同一
瞬间的两次 `set` 仍会竞争，最后的重命名获胜。参见
[文件、进程与存储](../guides/io.md)。

## 设置

`<config>/settings.json` 中的两个键决定加载哪些插件。每台机器读取自己
的设置；主机之间不同步任何内容。

| 键 | 默认值 | 效果 |
| --- | --- | --- |
| `plugins` | `true` | `false` 完全不加载任何插件。 |
| `plugins_disabled` | `[]` | 保持不加载的插件 id（状态为 Disabled）。 |

偏好设置 › 插件 会编辑两者，并在任一变化时重新加载该会话和该窗口的
插件。两半在每次加载和重新加载时都会重新读取 `settings.json`
（守护进程、窗口，以及在没有守护进程运行时窗口自己的宿主端运行时），
因此手动编辑会在下一次重新加载时在所有地方生效。无头运行
（`tern shot`、`tern serve`）仅在带有 `plugins fixtures` 场景命令时
加载插件，该命令同样从 `settings.json` 读取这两个键。

## Id 与名称

插件、区块和透镜的 id 都匹配 `^[a-z][a-z0-9-]{0,31}$`：一个小写字母，
后面最多 31 个小写字母、数字或 `-`。区块和透镜 id 在其插件内唯一。
插件贡献的一切都以其 id 命名：

| 事物 | 名称 | 用于 |
| --- | --- | --- |
| 区块类型（kind） | `<plugin>.<block>` | `cx:new_block`、`launch.block`、路由决策 `{block = …}` |
| 区块界面角色 | `plugin.<plugin>.<block>` | CSS `[data-surface='plugin.k8s.pods']`，设置在区块的区域元素上 |
| 透镜 id | `plugin.<plugin>.<lens>` | 透镜区块：区块的角色是 `lens.` 后跟其透镜 id |
| 透镜区块角色 | `lens.plugin.<plugin>.<lens>` | CSS `.sf-block[data-role='lens.plugin.k8s.get']` |
| 命令动作 | `plugin.<plugin>.<id>` | `tern.bind`、`settings.json` 中的 `keybinds`、状态段 `command` |
| 函数绑定动作 | `plugin.<plugin>.bind.<n>` | 传给 `tern.bind` 的第 `n` 个函数，从 0 开始计数 |
| 清单样式表 | `plugin:local:<plugin>:styles` | 样式级联，位于 Tern 自己的样式表之后 |
| `tern.css` 样式表 | `plugin:local:<plugin>:<name>` | 样式级联 |
| 远程主机的样式表 | `plugin:<host>:<plugin>:styles` | 样式级联 |
| 数据文件夹 | `<state>/plugin-data/<plugin>` | `tern.plugin.data`、`TERN_PLUGIN_DATA` |

命令 id（`tern.command`）和样式表名称（`tern.css`）更宽松：ASCII
字母、数字、`_` 和 `-`。命令不能叫 `bind`，样式表不能叫 `styles`。

## 模块与 `require`

`require("tern")` 返回 `tern` 表，它同时也是全局 `tern`。任何其他字符串
都是相对于调用 `require` 的文件的路径：

| 调用 | 加载 |
| --- | --- |
| `require("./util")` | 调用者旁的 `util.luau`、`util.lua`、`util/init.luau` 或 `util/init.lua` |
| `require("./lib/pods")` | `lib/pods.luau`（或其他三种形式） |
| `require("../shared")` | 上一级目录，前提是它仍在包内 |

解析到其中多个文件的路径是错误，离开包目录的路径同样是错误。不会读取
`.luaurc` 文件和 `@alias` 路径。模块在一个 VM 内按解析后的文件缓存，
因此每一半只加载一次共享模块。参见 [运行时、预算与 JIT](runtime.md#modules)。

## 样式

`styles` 中列出的文件在包加载时被读取，用换行拼接，总计上限 256 KiB；
文件缺失或总量超限都是包的问题。在本机上，窗口运行时会将它们安装为
全局样式表 `plugin:local:<id>:styles`，位于 Tern 自己的样式表之后，
对设置允许的每个插件都如此，无论它是否有窗口端入口，也都在该入口运行
之前。远程主机的 Ready 插件样式从其目录到达，并安装为
`plugin:<host>:<id>:styles`。窗口端可以在运行时用 `tern.css` 添加更多
样式表。参见 [界面外壳与样式](../guides/chrome.md)。

## 问题与状态

一个不能成为插件的文件夹是一个**问题**：它连同其错误一起被列出，且
不加载任何内容。一个有效的包有一个**状态**。

| 问题 | 原因 |
| --- | --- |
| `no plugin.toml` | 一个没有清单的目录。 |
| `plugin.toml is larger than 64 KiB` | 清单过大。 |
| 某条清单规则，例如 `unsupported schema 2`、`invalid id "X"`、`needs a host or window entry`、`blocks need a host entry` | 清单违反了某条 schema-1 规则（[清单参考](../reference/manifest.md)）。 |
| `missing entry host.luau` | 指定的入口文件不存在。 |
| `cannot read style k8s.css: …`、`styles are larger than 256 KiB` | 某个样式表不可读，或总量过大。 |
| `link target … is not an absolute path`、`link target … is not a directory` | 某个 `.path` 文件指向了不可用的内容。 |
| `duplicate id k8s` | 按名称顺序更早的某个条目已经占用了这个 id。 |
| `too many plugins` | 有效包超过 64 个；包按 id 排序，第 64 个之后的被排除。 |

| 状态 | 含义 |
| --- | --- |
| Ready | 已加载；其入口已运行。 |
| Disabled | 被 `plugins` 或 `plugins_disabled` 关闭。 |
| Failed | 某个入口在加载时引发错误，或遗留了声明的区块或透镜未定义；错误被保留。 |

问题和状态会出现在 `tern plugin list`、偏好设置 › 插件 中，以及当某个
主机的目录变化时以提示条形式出现。至于每一半的状态来自何处，参见
[生命周期与重新加载](lifecycle.md#the-catalog-and-statuses)。

## 相关页面

- [清单参考](../reference/manifest.md)：每个键和规则。
- [生命周期与重新加载](lifecycle.md)：何时重新读取包。
- [限制](../reference/limits.md)：大小和数量汇总在一张表中。