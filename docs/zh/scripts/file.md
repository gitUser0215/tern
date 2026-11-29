# 文件区块

`file` 打开文件并驱动其文本、图像、3D 模型（OBJ、PLY、VRML）和十六进制视图。用它们来截取加载、编辑、磁盘冲突和 Git 变更，而无需通过文件选择器导航。命令作用于获得焦点的文件区块，或当前标签中最近获得焦点的文件区块；需要区块的命令在没有区块时以 `no file block` 失败。

## 打开文件

| 命令 | 作用 |
| --- | --- |
| `file open <path> [split\|beside\|tab\|preview] [<line>[:<col>]] [nowait]` | 打开一个路径，可选地在某个文本位置打开。 |
| `file scratch <name> [split\|beside\|tab\|preview] [nowait]` | 将一个已提交的 fixture 复制到全新的临时目录并打开该副本。 |
| `file fixture large\|longline\|mdlong\|huge\|bin4g\|git\|gitmd\|editorconfig\|readonly [split\|beside\|tab\|preview] [nowait]` | 生成一个临时 fixture 并打开它。 |

不带放置方式时，打开会遵循 Tern 的常规放置策略。`split` 和 `beside` 是同义词；`tab` 在标签页中打开，`preview` 请求一个预览区块。放置方式、位置和 `nowait` 可以在路径之后重新排序。若给出多个放置方式，最后一个生效。

打开通常会等待当前标签的文件区块完成加载、高亮并更新完它们的 Git 变更，然后安定 350 ms。`nowait` 跳过该等待。不成功的打开会使命令失败。行和列从 1 开始；省略列意味着行的开头。

相对路径首先指向 `crates/tern/goldens/fixtures/files` 下存在的 fixture，否则使用 [Scripts](index.md#fixtures) 中所述的常规 fixture/路径解析。绝对路径直接使用。`scratch` 接受一个文件名，而不是包含 `/` 的路径；在编辑、保存、覆盖或删除已提交的 fixture 之前使用它。

已提交的 fixture 名称位于该目录中：`anim.gif`、`blob.bin`、`crlf.txt`、`icon.svg`、`latin1.txt`、`links.txt`、`mixed-eol.txt`、`notes.md`、`photo.jpg`、`report.pdf`、`sample.rs` 和 `wide.png`。

生成的 fixture：

| 名称 | 内容 |
| --- | --- |
| `large` | 一百万行类 Rust 代码，约 42 MB。 |
| `longline` | 一行 5 MB 的压缩 JavaScript。 |
| `mdlong` | 一个包含散文、列表、代码和表格的长 Markdown 文档。 |
| `huge` | 一个 600 MiB 的日志，超出可编辑大小限制后为只读。 |
| `bin4g` | 一个稀疏的 4 GiB 二进制文件，以十六进制分页，每 256 MiB 及末尾处有标记记录。 |
| `git` | 位于一个带有新增、更改和删除行的仓库中的 `sample.rs`。 |
| `gitmd` | 位于一个带有更改的散文和表格行、删除的列表项和新增任务的仓库中的 `notes.md`。 |
| `editorconfig` | 一个位于要求两空格缩进的 `.editorconfig` 下的文件。 |
| `readonly` | 一个没有写入权限的文件。 |

大型生成的 fixture 会缓存在系统临时目录中。fixture 创建或复制错误会使命令失败。打开情况反映在 `state.file_blocks[]` 中：`path`、`host`、`kind`、`mode`、`preview` 和 `load`。`load` 为 `opening`、进度 `{done,total}`、`ready` 或 `failed`。

## 视图、位置与搜索

| 命令 | 作用 |
| --- | --- |
| `file mode rendered\|source\|hex\|image\|model\|text` | 更改文件的显示模式。 |
| `file goto <line>[:<col>]` | 移动到基于 1 的文本位置；列默认为 1。 |
| `file offset <byte>` | 将十六进制视图移动到十进制或 `0x` 十六进制字节偏移处。 |
| `file select <a> <b> [<a> <b> …]` | 按十进制字节偏移设置文本选择；最后一对为主选择。端点相等则形成光标。 |
| `file zoom fit\|100\|actual\|<pct>[%] [<x> <y>]` | 设置图像缩放，可选地锚定在某个视口点。 |
| `file find "<query>" [regex] [case]` | 在文本或十六进制视图中打开搜索。 |
| `file peek <line>:<col>` | 查看基于 1 的文本位置处的链接或路径，如同强制点击那样。 |

`select` 要求至少一个完整的对，并将偏移限制在文本长度内。`offset` 需要十六进制视图；`select` 和文本搜索需要代码视图；`zoom` 需要图像视图。不支持的视图会使这些命令失败。数字缩放百分比必须为正；若提供任一锚点坐标，则两个都必需。搜索默认为字面量、不区分大小写的匹配。`regex` 和 `case` 可以以任意顺序出现；十六进制搜索使用 `case` 但忽略 `regex`。使用 `file wait` 等待十六进制搜索计数。

若那里没有链接或路径，或无法查看任何内容，`peek` 会失败。它实时等待查看的文本加载并高亮。该组中的其他命令安定 350 ms。

状态报告 `mode`、文本 `caret` 和 `selections`、图像 `zoom`，以及十六进制 `hex.selection`、`hex.matches`、`hex.counted` 和 `hex.current`。查看或文本搜索查询没有对应的文件区块状态字段。

## 保存与磁盘更改

| 命令 | 作用 |
| --- | --- |
| `file save` | 请求保存目标区块。 |
| `file disk "<text>"` | 覆盖磁盘上的目标文件，允许其监视器重新加载它或显示冲突。 |
| `file delete-on-disk` | 删除磁盘上的目标文件。 |
| `file autosave off\|focus\|<ms>` | 禁用自动保存、在焦点变化时保存，或设置其延迟（毫秒）。 |

`save` 安定 350 ms，不一定会等到保存完成；当结果重要时，在其后跟上 `file wait saved`。`disk` 和 `delete-on-disk` 在文件系统错误时失败，并实时等待 1.5 秒让监视器响应。这是固定延迟，而不是检查一次重载或冲突已经到达。自动保存会更改已保存的文件偏好设置，而不只是目标区块，并且不需要打开的文件区块。

检查 `state.file_blocks[].dirty` 和 `bar` 以了解未保存的更改，以及冲突、文件被删除或其他通知。这些行中没有自动保存设置。

## 菜单与 Git 变更

| 命令 | 作用 |
| --- | --- |
| `file menu more` | 打开文件区块的更多菜单。 |
| `file choose <action>` | 运行一个文件菜单动作，而无需先打开菜单。 |
| `file change <n> hover\|toggle\|revert\|stage` | 显示某个 Git 变更的悬停控件，内联切换其旧行，将其还原为一次可撤销的编辑，或暂存它。 |

动作名称为 `compare`、`keep-mine`、`use-disk`、`recreate`、`close`、`discard`、`reveal`、`open-outside`、`retry`、`save-as`、`view-hex`、`view-text`、`save`、`revert`、`wrap`、`copy-path`、`copy-relative-path`、`create-folders` 和 `copy-markdown`。也接受这些参数形式：

| 命令 | 作用 |
| --- | --- |
| `file choose mode:rendered\|mode:source\|mode:hex\|mode:image\|mode:model\|mode:text` | 选择一种显示模式。 |
| `file choose eol:lf\|eol:crlf\|eol:cr` | 转换文档的换行符。 |
| `file choose reopen:<encoding>` | 使用某个编码标签重新打开。 |

编码标签为 `utf-8`、`utf-16le`、`utf-16be`、`windows-1252`、`iso-8859-1`、`iso-8859-15`、`macintosh`、`windows-1250`、`windows-1251`、`koi8-r`、`windows-1253`、`windows-1254`、`windows-1255`、`windows-1256`、`shift_jis`、`euc-jp`、`euc-kr`、`gbk`、`gb18030` 和 `big5`。

菜单动作取决于文件的状态和视图。未知的动作名称会使脚本失败，并列出有效的名称。`menu more` 在没有文件视图时失败。动作请求的原生对话框或外部应用程序取决于平台；`file` 这一族本身没有仅限桌面或仅限无头的限制。

Git 变更索引从零开始。变更需要代码视图和有效的变更索引；当变更无法暂存时，暂存也会失败。还原和暂存会等待加载、高亮和当前 Git 变更；悬停和切换安定 350 ms。状态暴露结果 `dirty`、`bar` 和 `mode`，但不暴露菜单可见性、换行设置或 Git hunk 详情。

## 等待

| 命令 | 作用 |
| --- | --- |
| `file wait` | 等待当前标签中的每个文件区块完成加载、高亮、完成十六进制搜索计数并更新 Git 变更。 |
| `file wait loaded` | 等待当前标签中的每个文件区块完成加载或失败，然后运行一帧而不等待高亮。 |
| `file wait saved` | 等待直到没有正在运行的保存且没有待处理的自动保存延迟。 |

当前标签没有文件区块时，`wait` 和 `wait loaded` 会失败。`wait saved` 不要求有文件区块。这些等待使用实时时间和脚本的 20 秒超时；`wait` 和 `wait saved` 还会安定 350 ms。加载失败也算作完成，因此请检查 `state.file_blocks[].load`，而不是把完成的等待当作文件已正确加载的证明。`wait loaded` 之后的截图可能仍会等待视口高亮。

## 示例

编辑一个临时副本并截取外部写入冲突，如同 file-conflict 场景：

```text
ready
file scratch sample.rs split
file select 0 0
type "// mine\n"
file disk "// theirs\n"
shot file-conflict
```

截取一次正则搜索，如同 file-code-find 场景：

```text
ready
file open sample.rs split
file find "Task::\\w+" regex
shot file-code-find
```

## 另见

- [脚本](index.md)：运行命令、计时和 fixture 根目录。
- [文件窗格](files.md)：在打开文件之前导航目录。
- [Git 区块](git.md)：处理仓库变更。
- [Harness 命令](harness.md)：键入、按键、对话框和截图。
- [调试](../guides/debugging.md)：从脚本驱动窗口。