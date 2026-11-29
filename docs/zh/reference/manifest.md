# 清单参考

`plugin.toml` 声明一个包：它的身份、它的入口、它的样式
表，以及其宿主端定义的区块类型和命令透镜。宿主端的每个
副本都从目录中学习这些声明而无需运行任何 Lua，所以清单决定了插件声明哪些命令
以及面板提供哪些区块类型。

本页列出每个键及其类型、默认值和验证规则，以及每条规则失败时的确切文本。关于它们背后的概念参见
[包与清单](../concepts/packages.md)。

## 示例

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

[[blocks]]
id = "logs"
title = "Logs"
icon = "file"
palette = false

[[lenses]]
id = "get"
match = ["kubectl get *", "k get *"]
```

## 如何读取清单

清单分两步检查：

1. **文本规则**，只需要文件：大小、TOML 语法、schema、键
   名称和类型、id、名称长度、入口和样式路径，以及
   `[[blocks]]`/`[[lenses]]` 规则。`tern plugin install` 和
   `tern plugin link` 在触及 plugins 文件夹之前应用它们。
2. **包规则**，需要包目录：具名入口文件
   存在，且样式表可读取并符合大小上限。加载器
   每次扫描 plugins 文件夹时都会应用它们。

第一个被破坏的规则是唯一被报告的。破坏规则的包是一个**问题**，在 `tern plugin list`、首选项 ›
插件和"plugins have problems"toast 中连同消息一起列出；它不加载任何内容。下面的消息按加载器
报告的原样引用；`tern plugin install` 和 `link` 会在它们前面加上 `<dir> is not a plugin: `（参见
[命令行](cli.md#errors)）。

未知键是错误，在顶层以及每个 `[[blocks]]` 和
`[[lenses]]` 表中。拼错的键会使包失败而不是被
忽略。

## 顶层键

| 键 | 类型 | 必需 | 默认值 | 规则 |
| --- | --- | --- | --- | --- |
| `schema` | integer | 是 | | 必须为 `1` |
| `id` | string | 是 | | `^[a-z][a-z0-9-]{0,31}$`；在已安装的包中唯一 |
| `name` | string | 是 | | 1–64 个字符 |
| `version` | string | 是 | | 自由格式 |
| `description` | string | 否 | `""` | 自由格式，一行 |
| `icon` | string | 否 | `"puzzle"` | 一个 Tern 图标名称；未知名称变为 `puzzle` |
| `host` | string | `host`、`window` 之一 | 缺失 | 包内的相对路径，以 `.luau` 或 `.lua` 结尾 |
| `window` | string | `host`、`window` 之一 | 缺失 | 包内的相对路径，以 `.luau` 或 `.lua` 结尾 |
| `styles` | 字符串数组 | 否 | `[]` | 每个都是包内的相对路径；总共 256 KiB |
| `blocks` | 表数组（`[[blocks]]`） | 否 | `[]` | 需要 `host` |
| `lenses` | 表数组（`[[lenses]]`） | 否 | `[]` | 需要 `host` |

### `schema`

清单格式版本。只存在 `1`。检查在任何
其他键被读取之前运行，所以未来的 schema 会以清晰的消息失败而不是
一列未知键。

| 清单 | 消息 |
| --- | --- |
| 没有 `schema` 键 | `missing schema` |
| `schema = 2` | `unsupported schema 2` |
| `schema = "1"` | `schema must be an integer` |

### `id`

插件在机器上的身份。它命名插件贡献的一切：区块类型 `<id>.<block>`、透镜 id `plugin.<id>.<lens>`、
操作 `plugin.<id>.<command>`、样式表 `plugin:local:<id>:…`，以及
数据文件夹 `<state>/plugin-data/<id>`。参见
[包与清单](../concepts/packages.md#ids-and-names)。

id 必须是 1–32 字节：一个小写 ASCII 字母，然后是小写字母、
数字或 `-`。

| 清单 | 消息 |
| --- | --- |
| `id = "K8s"`、`id = "1x"`、一个 33 字符的 id | `invalid id "K8s" (lowercase letters, digits and -, 1-32 long)` |
| 按名称顺序更早的另一个包具有相同 id | `duplicate id k8s`（为较晚的目录报告） |

目录名不必与 id 匹配；`tern plugin install`
按其 id 命名其副本。

### `name`

显示名称：插件命令的面板分组、其 toast 的第一
行（"Plugin *name*: *hook* failed"）、首选项和
`tern plugin list`。它以 Unicode 字符计数，而不是字节。

| 清单 | 消息 |
| --- | --- |
| `name = ""`，或长于 64 个字符 | `name must be 1-64 characters` |

### `version`、`description`

在 `tern plugin list`（仅版本）和首选项中显示的
自由格式字符串。Tern 从不比较版本。

### `icon`

Tern 图标集中的一个图标（[图标名称](../elements/data.md#icon-names)：`box`、
`sparkle`、`terminal`、`chev-r`、……），或 Tern 为 omp 接受的
别名之一（`success`、`git-branch`）。直到最后一个 `.` 之前的内容
被忽略，所以 `icon.folder` 是 `folder`。未知或缺失的名称变为
`puzzle`；这不是错误。目录携带解析后的名称。

### `host`、`window`

两个入口。至少一个必须存在。每个都是相对于
包目录的路径，仅由普通组件和 `.` 构成（没有 `..`、没有
根、没有驱动器），以 `.luau` 或 `.lua` 结尾。

| 清单 | 消息 |
| --- | --- |
| 两个键都没有 | `needs a host or window entry` |
| `host = "../h.luau"`、`host = "/abs/h.luau"`、`host = ""` | `host "../h.luau" must be a relative path inside the plugin` |
| `window = "w.js"` | `window "w.js" must be a .luau or .lua file` |
| 文件不存在 | `missing entry host.luau` |

`host` 在宿主上下文中运行：拥有区块、透镜、宿主
事件和 `spawn` 过滤器的 worker。`window` 在每个 Tern 窗口中运行。参见
[架构](../concepts/architecture.md#the-two-halves)。

### `styles`

CSS 文件，每个都是包内的相对路径（与
入口相同的规则，任意扩展名）。它们按顺序读取，文件之间用一个换行符
连接，并作为一个全局样式表 `plugin:local:<id>:styles`
安装到每个允许该插件的窗口中，在其窗口入口运行之前，
无论它是否有窗口入口。参见 [外观与样式](../guides/chrome.md)。

| 清单 | 消息 |
| --- | --- |
| `styles = ["../x.css"]` | `style "../x.css" must be a relative path inside the plugin` |
| 文件无法读取 | `cannot read style k8s.css: <io error>` |
| 连接后的文本超过 256 KiB | `styles are larger than 256 KiB` |

CSS 解析错误不是清单错误：样式表会安装，窗口
记录 `plugin style sheet has errors`。

## `[[blocks]]`

每个表声明一个区块类型，类型为 `<plugin>.<id>`。宿主入口
必须用
[`tern.block.define`](api-host.md#ternblockdefine) 定义它；该声明是
面板、"Open with"菜单和路由决策在每个副本上看到的内容。

| 键 | 类型 | 必需 | 默认值 | 规则和含义 |
| --- | --- | --- | --- | --- |
| `id` | string | 是 | | `^[a-z][a-z0-9-]{0,31}$`，在此插件的区块中唯一 |
| `title` | string | 是 | | 面板行 "New *title* block"、"Open with *title*"，以及窗格标题，直到区块的 `title` 处理程序返回一个 |
| `icon` | string | 否 | 插件的图标 | 图标名称，如顶层 `icon`；未知变为 `puzzle`（不是插件的图标） |
| `files` | 字符串数组 | 否 | `[]` | 文件名 glob；匹配的文件提供 "Open with *title*" |
| `palette` | boolean | 否 | `true` | 面板是否提供 "New *title* block" |

`files` glob 仅与文件名称匹配（不与其目录），
忽略 ASCII 大小写：`*.yaml` 匹配 `Deploy.YAML`。"Open with *title*"
在聚焦窗格旁、文件的文件夹中启动区块，以
文件路径作为其唯一参数。菜单仅列出当前会话运行所在宿主上
Ready 插件的区块类型。

| 清单 | 消息 |
| --- | --- |
| `[[blocks]]` 没有 `host` | `blocks need a host entry` |
| `id = "Pods"` | `invalid block id "Pods"` |
| 两个表具有相同 `id` | `duplicate block id "pods"` |
| 缺少 `title` | ``missing field `title` `` |
| 未知键 | ``unknown field `shape`, expected one of `id`, `title`, `icon`, `files`, `palette` `` |

插件的入口必须与声明一致；以下使插件失败
（状态 Failed）而不是包：

| 入口 | 错误 |
| --- | --- |
| 为未声明的 id 调用 `tern.block.define("x", …)` | `tern.block.define: block "x" is not declared in plugin.toml`（在入口中抛出） |
| 一个已声明的 id 从未定义 | `block x is declared in plugin.toml but not defined with tern.block.define` |

## `[[lenses]]`

每个表声明一个命令透镜，id 为 `plugin.<plugin>.<id>`，以及它
声明所依据的命令行 glob。宿主入口必须用
[`tern.lens.define`](api-host.md#ternlensdefine) 定义它。

| 键 | 类型 | 必需 | 默认值 | 规则和含义 |
| --- | --- | --- | --- | --- |
| `id` | string | 是 | | `^[a-z][a-z0-9-]{0,31}$`，在此插件的透镜中唯一 |
| `match` | 字符串数组 | 是 | | 至少一个对 `program args…` 的 glob |

### 匹配模式

shell 报告的命令（OSC 133）首先被读作一个简单命令：

- 开头的 `VAR=value` 赋值被跳过；
- 包装程序连同其选项被跳过：`sudo`、`doas`、`exec`、
  `time`、`nice`、`nohup`、`env`、`command`、`builtin`、`caffeinate`、`npx`、
  `bunx`、`pnpx`、`uvx`、`pipx`；
- 程序失去其目录（`/usr/bin/git` 是 `git`）；
- 引号和转义被移除，重定向被丢弃；
- 其输出不是某个程序的命令行永远不会被声明：管道、
  列表（`;`、`&&`、`||`）、stdout 重定向、子 shell、heredoc，以及
  程序字中的命令替换。

程序及其参数用单个空格连接，每个
模式必须匹配整个文本。`*` 匹配任意字符序列
（包括没有），`?` 恰好一个，其他每个字符匹配自身。
匹配区分大小写。

| 模式 | 命令行 | 是否声明 |
| --- | --- | --- |
| `kubectl get *` | `kubectl get pods` | 是 |
| `kubectl get *` | `FOO=1 sudo kubectl get pods -A` | 是 |
| `kubectl get *` | `kubectl get` | 否（空格必须在那里） |
| `kubectl get *` | `kubectl get pods \| grep x` | 否（管道） |
| `kubectl get *` | `Kubectl get pods` | 否（大小写） |
| `kubectl *` | `kubectl logs x` | 是 |

命名 shell 别名的模式不会看穿它：该行按 shell 报告的那样
匹配。把别名形式列为额外的模式
（`"k get *"`）。

### 声明顺序

当多个透镜匹配时，按 id 第一个 Ready 插件获胜，在其内部
是清单顺序中第一个模式匹配的透镜。禁用和 Failed
插件不声明任何内容。插件的声明优先于 Tern 的
内置透镜。按从最具体到最不具体排列透镜。

| 清单 | 消息 |
| --- | --- |
| `[[lenses]]` 没有 `host` | `lenses need a host entry` |
| `id = "Get"` | `invalid lens id "Get"` |
| 两个表具有相同 `id` | `duplicate lens id "get"` |
| `match = []` | `lens "get" needs at least one match pattern` |
| 缺少 `match` | ``missing field `match` `` |

| 入口 | 错误 |
| --- | --- |
| 为未声明的 id 调用 `tern.lens.define("x", …)` | `tern.lens.define: lens "x" is not declared in plugin.toml`（在入口中抛出） |
| 一个已声明的 id 从未定义 | `lens x is declared in plugin.toml but not defined with tern.lens.define` |

## TOML 和类型错误

语法和类型错误携带 TOML 解析器的消息，不带位置：

| 清单 | 消息 |
| --- | --- |
| `name =`（没有值） | `string values must be quoted, expected literal string` |
| 一行 `not toml =` | ``key with no value, expected `=` `` |
| `id = 5` | ``invalid type: integer `5`, expected a string`` |
| `palette = "no"` | `invalid type: string "no", expected a boolean` |
| `version` 缺失 | ``missing field `version` `` |
| `color = "red"` | ``unknown field `color`, expected one of `schema`, `id`, `name`, `version`, `description`, `icon`, `host`, `window`, `styles`, `blocks`, `lenses` `` |

## 文件和文件夹规则

| 规则 | 消息 |
| --- | --- |
| `plugin.toml` 大于 64 KiB | `plugin.toml is larger than 64 KiB` |
| 一个没有 `plugin.toml` 的目录 | `no plugin.toml` |
| `plugin.toml` 不可读（权限、不是 UTF-8） | `cannot read plugin.toml: <io error>` |
| 超过 64 个有效包 | 按 id 排序第 64 个之后的每个包得到 `too many plugins` |

plugins 文件夹中的 `<name>.path` 文件链接一个保存在别处的包；它们
自己的消息（`cannot read link: …`、`link target "x" is not an absolute
path`、`link target /x is not a directory`）列在
[错误](errors.md#plugins-folder-problems)中。

## 相关页面

- [包与清单](../concepts/packages.md)，关于布局、文件夹和
  设置。
- [限制](limits.md)，关于每个大小和数量。
- [命令行](cli.md)，关于安装和链接包。