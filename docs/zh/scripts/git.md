# Git 区块

`git` 命令驱动仓库的图、变更、差异界面和 Git 表单。用它们来暂存 Git UI 截图，或从控制端点检查仓库。它们仅在桌面版上运行，包括无头桌面运行；不支持的平台会跳过它们并给出警告。

## 打开与等待

| 命令 | 作用 |
| --- | --- |
| `git open [fixture\|media\|\"<dir>\"]` | 打开包含某目录的仓库，或一个生成的 fixture 仓库。当前标签中该仓库的现有区块会获得焦点。 |
| `git wait` | 等待仓库、选中详情和打开的文件完成加载。 |
| `git loading` | 清空仓库快照、清除其选中状态并将其标记为未读取，用于加载状态截图。 |

`git open` 的默认值是 `fixture`。相对目录使用与其他 fixture 路径相同的路径解析；目录必须属于某个 Git 仓库。若找不到仓库或无法构建 fixture，打开可能会失败。

生成的仓库需要 Git 和一个可写的临时目录，不需要 `crates/tern/goldens/fixtures` 中的文件。它们具有固定的身份和日期，并忽略用户的 Git 配置：

- `fixture` 构建 **orbit**，一个小型 Rust 库，包含已合并的 `feature/lanes`、未合并的 `fix/long-subjects`、标签 `v0.1.0` 和 `v0.2.0`、一个 `origin` 远程、领先 `origin/main` 两个提交的 `main`，以及一个 stash。`src/lib.rs` 已暂存，`src/graph.rs` 有未暂存的变更，包括一个仅格式化的差异块，而 `src/palette.rs` 未被跟踪。
- `media` 构建 **brand-kit**，其中 `assets/badge.png` 和 `icons/mark.svg` 已变更，用于图像比较。

每个 fixture 在每个进程中于临时存储内构建一次。同一进程中的脚本共享它；另一个进程会得到自己的副本。

除 `open` 外的每条命令都作用于获得焦点的 Git 区块，或当前标签中最新的可见 Git 区块。若没有，则会以 `no git block (git open first)` 失败。

`open`、`wait`、选中、搜索、diff、context、preferences 以及提交 AI 面板会等待真实的仓库工作，然后安定 450 ms。它们会在 20 秒后超时。加载包括选中详情、语法高亮和图像显示。仓库打开或文件加载失败也会结束等待：仅完成并不能证明加载成功。其他命令只安定 450 ms，不等待仓库工作。

`tern ctl state` 把这一族暴露为 `git_blocks` 对象，而不是数组：`git_blocks.blocks[]` 包含每个区块的 `id`、`focused`、`repo`、`editor` 和 `media`。检查 `repo.path`、`repo.name`、`repo.ready`、`repo.head` 和仓库计数以判断打开/加载情况；`repo.open.error` 报告打开文件的错误。仓库打开前 `repo` 可以为 null。

## 图与选中

| 命令 | 作用 |
| --- | --- |
| `git select wip` | 选中工作树并显示 Files 窗格的 Changes 标签。 |
| `git select none` | 清除选中。 |
| `git select <n>` | 选中图行 `n`（从零开始）并滚动到它。 |
| `git select <a>..<b>` | 选中两个图行之间的范围。 |
| `git select "<rev>"` | 选中 `HEAD`、一个分支、一个标签、`stash@{n}` 或十六进制提交 ID/前缀。 |
| `git search ["<query>"]` | 关闭已打开的文件，打开并聚焦图搜索，并设置其查询。省略查询则打开空搜索。 |

行必须存在于已加载的图中。修订使用已加载仓库的分支、标签和 stash，而不是任意 Git 修订表达式。数字词即使带引号也是行号；十六进制 ID/前缀必须至少含一个字母才被当作修订。缺失的行或无法解析的修订会失败。stash 是被检出查看，而不是在图里定位。

状态在 `git_blocks.blocks[].repo.selection` 中反映这些命令（`kind`：`none`、`wip` 或 `commits`，带提交 `ids`）以及 `repo.search`。选中工作树还会把 `git_blocks.files_tab` 改为 `changes`。

## 差异与文件

| 命令 | 作用 |
| --- | --- |
| `git diff ["<path>"] [file\|history]` | 以差异（默认）、其完整文件（`file`）或其历史（`history`）打开一个变更文件。 |
| `git find ["<query>"]` | 在当前差异或整文件编辑器中打开查找并设置其查询；省略则使用空查询。 |
| `git pick <n>` | 选中前 `n` 个变更差异行。 |
| `git context more` | 显示当前差异块周围未变更的行。 |
| `git context all` | 显示所有未变更的行，或再次折叠它们。 |

没有路径时，`diff` 先选择第一个变更的工作树文件，然后选择选中提交或范围内的第一个文件。有路径时，它对该精确的仓库相对路径使用相同的优先级。工作树文件会选中工作树；未暂存的变更优先于已暂存的变更。`file` 和 `history` 是尾随的模式词，不是单独的命令。

若没有匹配的变更或选中提交的文件，`diff` 会失败。`find` 需要已打开的文件；`pick` 需要已加载的差异；`context` 需要已打开的差异界面。`n` 是非负整数：零不选中任何内容，大于变更行数的数字会选中所有可用的变更行。

检查 `git_blocks.blocks[].repo.open`：`path`、`scope`（`staged`、`unstaged`、`commit:<id>` 或 `range`）、`mode`、`loaded`、`error` 和 `picked`。整文件编辑器和图像比较状态位于区块的 `editor` 和 `media` 中。差异查找和展开的上下文没有专门的状态字段。

```text
ready
git open fixture
zoom
git diff "src/graph.rs"
git context more
shot git-context
```

## 差异偏好

| 命令 | 作用 |
| --- | --- |
| `git set split on\|off` | 切换并排差异。 |
| `git set hunk on\|off` | 切换差异块视图。 |
| `git set wrap on\|off` | 切换行换行。 |
| `git set tree on\|off` | 在树和列表之间切换文件列表。 |
| `git whitespace exact\|ignore-space\|ignore-formatting` | 设置空白比较方式。 |

这些改变窗口的 Git 偏好，而不仅是选中的文件，并在普通窗口中保存设置。无头模式下设置不会被保存。它们仍然需要一个 Git 区块。`git_blocks` 没有专门的偏好字段；用 `tree` 或截图检查结果界面。

## 文件与引用

| 命令 | 作用 |
| --- | --- |
| `git tab files\|changes\|refs` | 显示该 Files 窗格标签。 |
| `git refs fold branches\|remotes\|tags\|stashes\|worktrees\|submodules` | 折叠一个 Refs 分区。 |
| `git refs unfold branches\|remotes\|tags\|stashes\|worktrees\|submodules` | 展开一个 Refs 分区。 |
| `git refs filter ["<text>"]` | 设置 Refs 过滤器；省略则清除它。 |

未知的标签或分区是错误。状态把当前标签暴露为 `git_blocks.files_tab`，把 Refs 视图暴露为 `git_blocks.refs`。

## 示例 AI 面板

| 命令 | 作用 |
| --- | --- |
| `git ai explain` | 选中 `HEAD` 并显示一个预设的提交说明。 |
| `git ai message` | 选中 `HEAD` 并显示一个预设的提交信息建议。 |
| `git ai staging` | 选中工作树并显示一个运行中的 AI 暂存横幅。 |
| `git ai staged` | 选中工作树并显示一个已完成的 AI 暂存横幅。 |

这些只是暂存示例 UI，不是真正的 AI 请求或暂存操作。若 `HEAD` 没有提交，`explain` 和 `message` 会失败。`staging` 和 `staged` 还会显示 Changes 标签。状态反映选中和 `git_blocks.files_tab`，但不暴露示例 AI 回答或横幅。

## 对话框、菜单与速览

| 命令 | 作用 |
| --- | --- |
| `git dialog branch\|rename\|tag\|message\|remote\|remote-url\|init\|clone\|patch\|stash\|confirm\|discard\|ai-stage` | 打开一个部分填好的示例 Git 表单。 |
| `git menu commit\|branch\|tag\|stash\|file\|rows` | 为选中提交（否则 `HEAD`）、当前分支、第一个标签、最新 stash、第一个变更文件或已选中的差异行打开上下文菜单。 |
| `git peek` | 打开选中提交的速览，回退到 `HEAD`。 |

对话框表单不会提交操作。`branch` 故意包含一个无效名称以展示校验；`remote` 选择 GitHub，而 `remote-url` 使用 URL。未知表单会失败，包括 `git dialog open`。

菜单在其目标缺失时会失败：没有提交、`HEAD` 分离、没有标签、没有 stash、没有变更文件或没有选中的行。在 `git menu rows` 前先用 `git pick`。速览要求提交的图行已绘制且其内容已加载；否则会失败。

状态以布尔值报告 `git_blocks.dialog` 和 `git_blocks.peek`。菜单可通过 `tern ctl menus` 获得，而不是专门的 `git_blocks` 字段。

```text
ready
git open media
zoom
git diff "assets/badge.png"
shot git-image
```

## 参见

- [脚本](index.md)：语法、运行脚本和计时。
- [Files 窗格](files.md)：Files 窗格控件。
- [偏好](prefs.md)：窗口设置。
- [控制命令](control.md)：状态、菜单和检查。
- [调试](../guides/debugging.md)：从脚本驱动窗口。