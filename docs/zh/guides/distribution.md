# 分发

插件以一个目录的形式分发，其根部有 `plugin.toml`，通常是一个 git 仓库。用户用
`tern plugin install` 安装它，该命令把它复制到用户的插件文件夹；在开发期间，
`tern plugin link` 从它所在的位置加载它。本页涵盖如何布局仓库、每个会改动该文件夹的
`tern plugin` 动词、启用与停用插件、版本管理、为 iOS 和远程主机安装到哪里，以及如何
查找与分享插件。

```sh
tern plugin install github.com/you/tern-k8s
```

## 打包仓库

`install` 从源的根目录取得包：仓库根目录（或所给的目录）必须含有 `plugin.toml`。git
URL 总是从其根目录安装；要从一个 GitHub 仓库分发多个插件，给每个插件各自的目录，并以
`github.com/OWNER/REPO/PATH` 的形式安装它（见[安装](#installing)）。

```text
tern-k8s/
  plugin.toml
  host.luau
  window.luau
  lib/
    pods.luau
  k8s.css
  README.md
  LICENSE
```

源中的一切都会被复制，除了 `.git` 目录，所以安装后的包也带有你的 README、测试和
截图。加载器只读取 `plugin.toml`、各入口、它们 `require` 的模块、`styles` 文件，以及
处理函数用 `tern.fs` 读取的任何内容；其余内容只占空间。把大型资源和构建输出留在仓库
之外：包目录会被监视变化，而在 Linux 和 iOS 上，大型目录树会耗费 watch 和轮询
（见[生命周期与重载](../concepts/lifecycle.md#监视)）。

插件在运行时写入的文件属于 `tern.plugin.data`，绝不要放在包中：安装会替换包目录，
而其中的任何变化都会重载插件。

如果你提交 `tern plugin types` 写出的 `tern.d.luau`，它会随其余内容一起被复制；运行时
没有任何东西读取它。许多作者忽略它，让每位贡献者按自己的 Tern 版本生成它。

## 安装

```sh
tern plugin install SRC [--force]
```

`SRC` 是一个 git URL 或一个本地目录：

| SRC | 视为 |
| --- | --- |
| 以 `https://`、`http://`、`git@` 或 `ssh://` 开头 | 一个 git URL，按原样克隆。 |
| 以 `github.com/` 开头 | `github.com/OWNER/REPO`，从 `https://github.com/OWNER/REPO` 克隆；`REPO` 之后的任何内容都是其中包的目录（`github.com/stencil-hq/tern-sdk/plugins/examples/jsonx`）。 |
| 其他任何内容 | 一个目录，相对于当前目录。 |

git 源会从默认分支浅克隆（`--depth 1`）到临时目录，之后该目录会被删除。安装需要
`PATH` 上的 `git`（否则报 `installing from git needs git`）。git 运行时关闭终端提示，
所以需要密码的仓库会失败而不是询问；对私有仓库，请使用带有已加载密钥的 SSH URL 或
凭据助手。克隆失败会报告 `git clone URL failed:` 以及 git 的消息。要安装默认分支之外
的标签或分支，请自行克隆并安装该目录。

在复制之前，`install` 在不运行任何 Lua 的情况下检查包：`plugin.toml` 必须在 schema 1
下解析成功，且 `host`、`window` 入口和每个 `styles` 文件都必须存在。失败的包会报告
`DIR is not a plugin: WHY`。Lua 错误只在插件加载后才显示，所以要阅读命令在复制之后
打印的内容。

包被安装为 `<plugins>/<id>`，按其清单 `id` 命名，无论源目录叫什么名字：

1. 复制源（跟随符号链接，略去 `.git`）到目标旁边一个以点开头的暂存目录（加载器会跳过
   点开头的名称，因此半途而废的副本永远不会被加载）。
2. 现有副本被移到另一个以点开头的目录，新副本被重命名到位，旧副本被删除。如果重命名
   失败，旧副本会被移回。

安装一个已安装的 id 会失败，报 `ID is already installed (DIR); --force replaces it`。
使用 `--force` 时，新副本替换旧的；如果旧的位于另一个名称的目录中，该目录会被删除。
链接的包永远不会被替换：无论有无 `--force`，`install` 都会失败并报
`ID is linked (DIR); use unlink first`。

```text
$ tern plugin install ~/src/tern-k8s
installed k8s 0.3.0 → /Users/me/Library/Application Support/Tern/plugins/k8s
```

改动之后，命令会让会话守护进程重载其插件，并打印任何失败的插件以及文件夹中的任何
问题。没有守护进程运行时，它打印 `no daemon running; changes apply at next start`。
机器上的窗口会从自己对文件夹的监视中重载其窗口端。参见
[生命周期与重载](../concepts/lifecycle.md#重载)。

“偏好设置”›“插件”有相同的安装功能，名为 **Install…**：一个目录或 git URL，被复制到
插件文件夹。它从不替换已安装的副本（没有 `--force`）。目录开头的 `~` 表示主目录，
在那里和在命令行上都是如此。

## 为开发而链接

```sh
tern plugin link ~/src/tern-k8s
```

`link DIR` 像 `install` 一样验证包，然后写入 `<plugins>/<id>.path`，其中保存该目录的
绝对路径。Tern 从那里加载包并监视该目录，所以保存文件会重载插件。用另一个目录再次
链接会移动该链接。当已安装了另一个具有该 id 的包时，链接失败（`ID is already installed
(DIR)`）。

`tern plugin unlink ID` 删除 `.path` 文件，并不动你的目录。对已安装的副本它会失败
（`ID is installed, not linked; use remove`）。

## 移除

`tern plugin remove ID` 删除已安装的副本并重载，如同 `install` 那样。它拒绝链接的包
（`ID is linked; use unlink`）。插件的数据文件夹 `<state>/plugin-data/<id>/` 及其
`kv.json` 会被保留，因此重新安装能再次找到它的状态；要重新开始，请手动删除它。

被移除插件的类型的区块会在宿主重载时结束，并给出 `no block type KIND on this host`。

## 文件夹在哪里

`tern plugin dir` 打印插件文件夹（`<config>/plugins`；见
[包与清单](../concepts/packages.md#目录)）。每个 `tern plugin` 动词都接受 `--json` 和
`--window KEY`。

| 动词 | 打印 |
| --- | --- |
| `dir` | 该文件夹。 |
| `install SRC [--force]` | `installed ID VERSION → DIR` |
| `link DIR` | `linked ID VERSION → DIR` |
| `unlink ID` | `unlinked ID (FILE)` |
| `remove ID` | `removed ID (DIR)` |

关于每个动词及其输出，见[命令行](../reference/cli.md)。

## 启用与停用插件

有两个设置决定一台机器上加载什么：

```json
{
	"plugins": true,
	"plugins_disabled": ["k8s"]
}
```

`plugins = false` 不加载任何插件。`plugins_disabled` 中的 id 保持已安装但未加载：在
`tern plugin list` 中状态为 `disabled`，在偏好设置中为 Off。被停用的插件不运行 Lua，
不安装样式，其区块类型也从该宿主上消失。

“偏好设置”›“插件”为总设置提供一个开关，并为每个插件提供一个开关；翻转任一个都会保存
设置并重载该窗口及其守护进程的插件。手动编辑 `settings.json` 后，请从命令面板运行
**Reload settings**，然后运行 **Reload plugins**：守护进程在每次重载时都会读取该文件，
但窗口在被告知再次读取之前，使用的是它持有的设置。

设置是按机器保存的。在你的笔记本电脑上停用一个插件，并不会在远程主机上停用它。

## 版本管理

清单中的 `version` 是自由格式文本。Tern 在 `tern plugin list`、偏好设置和安装输出中
显示它，并且从不比较它：没有更新命令，也没有依赖解析。用户通过再次带 `--force` 安装
来更新，或者在链接的检出中执行 `git pull`。

实用规则：

- 每次发布都提升 `version`，这样用户和 bug 报告都能说明他们运行的版本。
- 保持默认分支可安装：`install` 克隆其顶端。为想要固定某一版本的用户打标签发布。
- `schema = 1` 是清单格式，不是你的版本号；不要动它。
- 插件 API 没有版本号。某个 Tern 版本新增的成员在较旧版本中不存在，所以当你依赖新
  东西时，用 `if tern.chrome then … end` 这类检查来测试。
- 让已保存的状态在各版本之间可读。安装会重载宿主，正在运行的区块会以旧代码 `save`
  返回的状态在新代码下重启。`tern.kv` 和数据文件夹中的数据也会延续；当其形状可能
  变化时，在旁边存一个格式号。

## iOS

iPhone 和 iPad 上的 Tern 没有命令行，也没有 `git`。其插件文件夹是应用的
`Documents/Plugins`，Files 应用将其显示为“在我的 iPhone（或 iPad）上”› Tern › Plugins；
“偏好设置”›“插件”会说明位置。用 Files（从 iCloud Drive、共享或 AirDrop）把一个包
文件夹复制到那里，然后使用页面上的重载按钮或命令面板的 **Reload plugins**；该文件夹
也会每两秒被轮询变化。

iOS 只运行窗口端，并以解释方式运行它们（没有 JIT）。宿主入口被跳过：区块和透镜来自
应用所连接的宿主，只要那些宿主安装了该插件就会出现。`tern.process.run` 在 iOS 上会
抛出异常，所以面向两端的窗口端要先检查：

```lua
if tern.runtime.os ~= "ios" then
	tern.process.run({ "git", "status", "--short" }, nil, function(result, _cx)
		tern.log.warn("git status", result.status)
	end)
end
```

参见[支持矩阵](../concepts/support-matrix.md)。

## 远程主机

每一半都在其上下文所在的地方运行，所以要把每一半安装在运行它的机器上：

| 半边 | 安装于 |
| --- | --- |
| 宿主端（区块、透镜、钩子、`spawn` 过滤器） | 其服务的窗格所在的机器。对于远程主机，就是该主机。 |
| 窗口端（命令、按键、路由、chrome、布局） | 显示窗口的机器。它作用于其中的每个窗格，包括远程窗格。 |
| 清单 `styles` | 任一侧。远程主机的 Ready 插件会在你的窗口中安装其清单样式。 |

要在远程主机上安装，请在该主机的窗格中运行 `tern plugin install`：那里的 `tern` 会
安装到那台机器的插件文件夹，并重载该宿主的守护进程。一个两端都有、你又想用于远程窗格
的插件，需要在两台机器上都安装。远程主机的插件会以只读方式显示在其名称下的
“偏好设置”›“插件”中，而命令面板的 **Reload plugins** 会重载每个已连接的宿主。

远程主机的窗口端不会在你的窗口中运行，其 `tern.css` 样式表也不会到达你的窗口；只有
它的清单样式会。参见[架构](../concepts/architecture.md#每一半在哪里运行)和
[Chrome 与样式](chrome.md#全局-css)。

## 查找与分享插件

Tern 没有官方插件注册表，应用中也没有画廊：“偏好设置”›“插件”只安装你给它的源。别人
编写的插件列在 [Awesome Tern](https://github.com/theblazehen/awesome-tern) 中，那是
Tern 插件、Surface Protocol 应用和工具的社区目录；类型为 `plugin` 的条目是 Luau 插件。
Stencil 不运行也不审查该目录。许多作者还会给他们的仓库打上
[`tern-plugin`](https://github.com/topics/tern-plugin) GitHub 主题标签。

从 GitHub 仓库按路径安装插件，当包不在仓库根目录时再补上文件夹：

```sh
tern plugin install github.com/OWNER/REPO
tern plugin install github.com/OWNER/REPO/PATH
```

文件夹必须包含 `plugin.toml`；一个在子文件夹中存放多个插件的仓库需要指定子文件夹。
GitHub 网页视图中的子文件夹链接 `https://github.com/OWNER/REPO/tree/BRANCH/PATH`，安装时
写为 `github.com/OWNER/REPO/PATH`：略去 `https://` 和 `tree/BRANCH`，因为安装总是取默认
分支（见[安装](#installing)）。同样的源也可用在“偏好设置”›“插件”› **Install…** 中。对于其他
git 主机，请给出完整的 git URL；那会从仓库根目录安装。

要分享一个插件：

1. 将它发布为一个公共 git 仓库，能通过 `tern plugin install` 安装，`plugin.toml` 位于
   其根目录或它自己的文件夹中（[打包仓库](#packaging-a-repository)）。
2. 在 README 中写入确切的安装命令，以及它在 `PATH` 上需要的任何东西和它具有的各半
   （[远程主机](#remote-hosts)）。
3. 给仓库添加 `tern-plugin` 主题。
4. 通过一个向目录的 `list.yml` 添加条目的拉取请求，将其推荐给目录，按其
   [贡献指南](https://github.com/theblazehen/awesome-tern/blob/main/CONTRIBUTING.md)
   所述。

## 信任

安装插件会用你账户的访问权限运行其代码：`tern.fs` 和 `tern.process` 能触及你能触及的
一切。安装前请先阅读插件，并优先选择你能在所安装的提交处审查的源。参见
[信任与安全](../concepts/security.md)。

## 另见

- [包与清单](../concepts/packages.md)：包的布局与清单。
- [命令行](../reference/cli.md)：完整的 `tern plugin`。
- [调试](debugging.md)：阅读安装所打印的内容。
- [Awesome Tern](https://github.com/theblazehen/awesome-tern)：插件的社区目录。
