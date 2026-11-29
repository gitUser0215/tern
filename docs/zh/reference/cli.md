# 命令行

`tern plugin` 管理本机插件文件夹中的包，并请求会话守护进程重新加载它们。它只操作文件和正在运行的守护进程；它本身从不运行插件的 Lua。iOS 没有命令行：改为将包复制到“文件”应用的 Tern › Plugins 文件夹中。

## 概要

```sh
tern plugin list [--json]
tern plugin reload [ID] [--json]
tern plugin dir [--json]
tern plugin install SRC [--force] [--json]
tern plugin remove ID [--json]
tern plugin link DIR [--json]
tern plugin unlink ID [--json]
tern plugin types DIR [--json]
tern plugin --help
```

## 通用行为

| 标志 | 含义 |
| --- | --- |
| `--json` | 以美化打印的 JSON 而不是文本形式输出结果 |
| `--window KEY` | 与每个 `tern` 命令一样被接受（使用其守护进程连接的窗口：`--window`，否则是命令所在窗格所属的窗口，再否则是第一个窗口）。每个用户只有一个守护进程，所以它不会改变某个动词看到的插件 |
| `--help`, `-h` | 打印下方的用法并以 0 退出 |

标志可以出现在词之前或之后，`--window` 支持 `--name=value`。任何其他标志都是用法错误。插件文件夹属于机器而非某个窗口，这就是 `tern plugin --help` 没有窗口说明的原因。

“守护进程”是本机套接字上的会话守护进程
（`$TERN_DAEMON_SOCKET`，否则是运行时目录或设置目录中的 `daemon.sock`）。`tern plugin` 从不启动它。

### 退出码

| 代码 | 时机 |
| --- | --- |
| `0` | 成功，包括其后续重载报告了问题的变更类动词 |
| `1` | 动词失败（消息输出到标准错误）；当新目录有 Failed 插件或问题时，`reload` 也会以 1 退出 |
| `2` | 用法错误：未知标志、缺少或多余的词。消息之后跟着用法文本 |
| `124` | 守护进程在 60 秒内没有响应 `reload` |

错误以 `tern plugin: <message>` 形式打印到标准错误。

### 变更后重载

`install`、`remove`、`link` 和 `unlink` 会更改插件文件夹，然后请求守护进程重新加载所有插件，最多等待 60 秒以获得新目录。它们在自己那行之后打印的内容：

| 结果 | 文本模式（标准输出） | `--json`（标准错误） |
| --- | --- | --- |
| 没有守护进程在运行 | `no daemon running; changes apply at next start` | 相同 |
| 重载成功且所有插件都已加载 | 无 | 无 |
| 插件失败或文件夹有问题 | 每个 Failed 插件一行 `list`，然后 `problem …` 行 | 相同 |
| 重载请求失败 | `the daemon did not reload its plugins: <error>` | 相同 |

这些都不改变退出码。窗口在看到文件夹变化时会重新加载自己的窗口端；参见
[生命周期与重载](../concepts/lifecycle.md#watching)。

## `tern plugin list`

打印运行中守护进程的目录，即命令连接时的状态：
每个已安装插件及其状态，然后是文件夹的问题。没有守护进程时，它直接读取插件文件夹和设置，不运行任何 Lua：设置允许的每个有效包都是 `ready`。加载失败的窗口条目在这里从不显示为 failed，因为宿主端的目录并不知道它。

文本输出，每个插件一行，然后每个问题一行：

```text
hello 0.1.0 Hello — 1 blocks, 1 lenses, window  ready
k8s 0.3.0 Kubernetes — 2 blocks, 1 lenses  disabled
jsonx 1.0.0 JSON Explorer — 0 blocks, 1 lenses  failed: lens tree is declared in plugin.toml but not defined with tern.lens.define
problem /Users/me/Library/Application Support/Tern/plugins/broken: no plugin.toml
```

| 部分 | 含义 |
| --- | --- |
| `ID VERSION NAME` | 来自清单 |
| `— N blocks, M lenses` | `[[blocks]]` 和 `[[lenses]]` 的数量 |
| `, window` | 当清单有 `window` 条目时出现 |
| 状态（两个空格之后） | `ready`、`disabled`，或 `failed: ` 加错误的第一行；一个 ready 插件若其宿主端钩子因超出预算而暂停，会附加 `, paused over budget: ` 及其名称（`ready, paused over budget: timer`） |
| `problem DIR: ERROR` | 一个不是可用插件的文件夹条目 |

空文件夹打印 `no plugins`。退出码 0。

`--json` 打印目录：

```json
{
  "plugins": [
    {
      "id": "hello",
      "name": "Hello",
      "version": "0.1.0",
      "description": "The plugin fixture: a greeting lens, a counter block and a few hooks.",
      "icon": "sparkle",
      "css": "…",
      "blocks": [
        { "id": "counter", "title": "Counter", "icon": "sparkle", "files": ["*.json"], "palette": true }
      ],
      "lenses": [{ "id": "greet", "patterns": ["tern-hello *"] }],
      "host": true,
      "window": true,
      "status": "ready"
    }
  ],
  "problems": [{ "dir": "/…/plugins/broken", "error": "no plugin.toml" }],
  "jit": false
}
```

| 字段 | 含义 |
| --- | --- |
| `plugins[]` | 已安装插件，按 id 排序 |
| `.icon`, `.blocks[].icon` | 解析后的图标名（未知为 `puzzle`） |
| `.css` | 清单 `styles`，拼接后的内容 |
| `.lenses[].patterns` | 清单 `match` glob |
| `.host`, `.window` | 每个条目是否存在 |
| `.status` | `"ready"`、`"disabled"`，或 `{"failed": "<full error>"}` |
| `.paused` | 当前因超出预算而暂停的宿主端钩子；没有时省略 |
| `problems[]` | 每个不可用文件夹条目的 `{dir, error}` |
| `jit` | 守护进程是否以原生代码生成运行 Luau；没有守护进程时始终为 `false` |

## `tern plugin reload`

让守护进程重新读取 `settings.json` 和插件文件夹，并重新加载所有插件，或在给定时只重新加载插件 `ID`，然后像 `list` 那样打印新目录。本机的窗口也以同样方式重载：它们的所有窗口端，或只重载 `ID` 的。被重载插件的运行中区块从最后保存的状态重新启动；其他插件继续不受影响地运行。比这更旧的守护进程即使给了 `ID` 也会重新加载所有插件。参见
[生命周期与重载](../concepts/lifecycle.md#reloading)。

当插件为 Failed 或文件夹有问题时，在打印目录之后以 1 退出，因此脚本和 CI 可以检查某个包：

```sh
tern plugin link . && tern plugin reload
tern plugin reload hello   # only the plugin you're working on
```

| 错误 | 退出 |
| --- | --- |
| `no daemon running` | 1 |
| `the session daemon did not answer`（已过 60 秒） | 124 |

## `tern plugin dir`

打印插件文件夹：`<config>/plugins`，当设置了该变量时即
`$TERN_CONFIG_DIR/plugins`。`--json` 打印
`{"dir": "<path>"}`。该文件夹可能尚不存在；`install` 和 `link`
会创建它。当机器没有配置目录时，以 `no config directory for plugins` 失败。

## `tern plugin install`

```sh
tern plugin install ./my-plugin
tern plugin install github.com/me/tern-k8s
tern plugin install github.com/stencil-hq/tern-sdk/plugins/examples/jsonx
tern plugin install https://example.com/me/tern-k8s.git --force
```

将一个包复制到插件文件夹中，名为 `<plugins>/<id>`，以清单 id 命名，然后重载。

`SRC` 在以下情况是 git 源：以 `https://`、`http://`、`git@` 或
`ssh://` 开头，或是 `github.com/OWNER/REPO[/PATH]`（会克隆 `https://github.com/OWNER/REPO`，
包是其 `PATH` 目录）。
Git 源用 `git clone --depth 1 --quiet` 克隆到临时
目录，并设置 `GIT_TERMINAL_PROMPT=0`，使私有仓库失败而不是要求输入密码。其他任何内容都是本地目录，相对于
当前目录；开头的 `~` 或 `~/` 表示主目录（因此带引号的 `~/src/plugin`，或在偏好设置中输入的，也可用）。包必须
位于源的根目录，或 `PATH` 的根目录。

在复制任何内容之前会先检查源，使用的是加载器自己的检查：
清单通过每条
[文本规则](manifest.md#how-the-manifest-is-read)，它命名的条目
存在，它命名的样式表可读且符合大小限制。
复制会跟随符号链接，略过
`.git`，暂存在加载器会跳过的点名前缀兄弟目录中，然后重命名
到位；替换现有副本时会先把旧副本移到一旁，若重命名失败则
放回。

| 标志 | 含义 |
| --- | --- |
| `--force` | 用相同 id 替换已安装的包。若该包位于插件文件夹内名称不同的文件夹中，新副本就位后会删除旧文件夹 |

输出：`installed ID VERSION → DIR`。`--json` 打印
`{"id", "version", "dir"}`。

| 错误 | 原因 |
| --- | --- |
| `ID is already installed (DIR); --force replaces it` | 具有此 id 的包，或名为 `<id>` 的文件或文件夹，已存在 |
| `ID is linked (DIR); use unlink first` | 该 id 是链接的包；`--force` 从不替换链接 |
| `no directory SRC: <io error>` | 本地源不存在 |
| `SRC is not a directory` | 本地源是文件 |
| `DIR is not a plugin: no plugin.toml` | 源的根目录没有清单 |
| `DIR is not a plugin: <manifest message>` | 某条[清单规则](manifest.md)失败，或 `plugin.toml is larger than 64 KiB` |
| `DIR is not a plugin: missing entry FILE` | 清单中命名的条目缺失 |
| `DIR is not a plugin: cannot read style FILE: <io error>` | 清单中命名的样式表缺失或不可读 |
| `DIR is not a plugin: styles are larger than 256 KiB` | 样式表合计过大 |
| `installing from git needs git` | `PATH` 上没有 `git` |
| `git clone URL failed: <git's stderr>` | 克隆失败 |
| `no directory PATH in URL` | 克隆中没有 `PATH` |
| `PATH is not a directory in URL` | `PATH` 是文件，或指向克隆之外（通过 `..` 或符号链接） |

## `tern plugin remove`

删除清单 id 为 `ID` 的已安装包（其在插件文件夹内的文件夹，无论文件夹叫什么；符号链接删除的是链接本身，而不是其目标），
然后重载。当没有有效包具有该 id 时，会改为删除插件文件夹中名称恰好为 `ID` 的文件或文件夹，
从而清除损坏的包。

输出：`removed ID (DIR)`。`--json` 打印 `{"removed": "<path>"}`。

| 错误 | 原因 |
| --- | --- |
| `ID is linked; use unlink` | 该 id 属于链接的包 |
| `no plugin ID in DIR` | 没有该 id 或名称的东西 |
| `no plugin id ID` | `ID` 为空、以 `.` 开头，或包含 `/` 或 `\` |

## `tern plugin link`

```sh
tern plugin link ~/src/tern-k8s
```

就地使用一个包：写入 `<plugins>/<id>.path`，其内容是包的绝对规范路径加一个换行，然后重载。Tern
从该目录加载包并监视它，因此编辑无需复制即可重载。这是开发设置；参见
[入门指南](../guides/getting-started.md)。

目录的检查与 `install` 相同。链接一个已经链接的 id 会重新指向该链接。

输出：`linked ID VERSION → DIR`。`--json` 打印 `{"id", "version", "dir"}`。

| 错误 | 原因 |
| --- | --- |
| `ID is already installed (DIR)` | 已安装的副本（非链接）具有此 id；先 `remove` 它 |
| `DIR is not UTF-8` | 包路径无法写入 `.path` 文件 |
| `no directory …`, `… is not a directory`, `… is not a plugin: …` | 与 `install` 相同 |

## `tern plugin unlink`

删除链接 `ID` 的 `.path` 文件（通常是 `<id>.path`，或任何命名该包目录的
`.path` 文件），然后重载。包目录本身不受影响。

输出：`unlinked ID (FILE)`。`--json` 打印 `{"removed": "<path>"}`。

| 错误 | 原因 |
| --- | --- |
| `ID is installed, not linked; use remove` | 该 id 属于插件文件夹中的副本 |
| `no plugin ID in DIR` | 没有该 id 的东西 |
| `no plugin id ID` | `ID` 为空、以 `.` 开头，或包含 `/` 或 `\` |

## `tern plugin types`

```sh
tern plugin types .
```

写入 `DIR/tern.d.luau`，即此 Tern 附带的 `tern` 模块的 Luau 定义文件，必要时创建 `DIR`（相对于当前
目录）。它会覆盖现有文件。输出：`wrote FILE`；`--json`
打印 `{"file": "<path>"}`。它不触碰插件文件夹或
守护进程。luau-lsp 设置参见 [API 参考](api.md#types-for-luau-lsp)。

## 错误

用法错误以 2 退出，打印消息，然后打印用法：

| 消息 | 原因 |
| --- | --- |
| `tern plugin: plugin takes other arguments` | 没有动词、未知动词，或词的数目不对（不带 `SRC` 的 `tern plugin install`） |
| `tern plugin: unknown flag --NAME` | 动词不接受的标志（`--force` 是 `install` 唯一的标志） |
| `tern plugin: --window takes a value` | `--window` 位于行尾 |

其他所有失败都以 1 退出（超时为 124），消息为
`tern plugin: <message>`；消息在上文各动词的表中，以及
[错误](errors.md#command-line)中。

## 相关页面

- [分发](../guides/distribution.md) 发布包。
- [包与清单](../concepts/packages.md#the-plugins-folder) 了解
  文件夹布局和 `.path` 链接。
- [清单参考](manifest.md) 了解 `install` 和 `link` 检查的规则。