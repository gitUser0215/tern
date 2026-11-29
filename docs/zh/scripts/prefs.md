# 偏好设置

`prefs` 驱动设置面板：打开某个页面、搜索其设置、预览窗口主题，或提供固定的主机密钥。用它们来截取设置界面，并借助 harness 的点击和键盘命令到达各个控件。

## 打开与关闭

| 命令 | 作用 |
| --- | --- |
| `prefs [<page>]` | 打开指定页面并聚焦搜索字段。不带页面时，使用上次选中的页面；若从未选中过任何页面，则使用 General。 |
| `prefs close` | 关闭面板，保存待处理的编辑，并将焦点返回到终端。若已关闭则什么也不做。 |

页面名称小写且区分大小写：

| 页面 | 设置 |
| --- | --- |
| `general` | Shell、agent 命令、标签页和选择。 |
| `appearance` | 主题、外观和界面样式。 |
| `terminal` | 程序界面和内置配置。 |
| `lenses` | 每个内置命令透镜的开关。 |
| `databases` | SQLite 区块。 |
| `notebooks` | Notebook 内核、编辑、运行、输出和保存。仅桌面版。 |
| `carly` | 模型、记忆、语音和心跳。仅桌面版。 |
| `keyboard` | 快捷键。 |
| `git` | Git 区块和获得焦点的仓库。仅桌面版。 |
| `plugins` | 插件加载、重载和安装。 |
| `sessions` | 会话守护进程和启动。 |
| `hosts` | 远程主机和固定密钥。 |
| `advanced` | 文件和一次性优惠。 |

未知页面或子命令会失败，并列出可用的页面名称。在 iOS 和 Web 构建上，`notebooks`、`carly` 和 `git` 不是有效的页面名称。有效页面或 `close` 之后的尾随参数会被忽略。

`tern ctl state` 在 `prefs.page` 中报告选中的页面。关闭时，`prefs` 为 `null`。关闭还会结束临时主题和提示预览。

## 搜索与预览

| 命令 | 作用 |
| --- | --- |
| `prefs search [<query>]` | 设置搜索查询，必要时打开面板。省略查询或传入 `""` 会清除搜索。 |
| `prefs preview <theme>` | 在整个窗口上预览一个目录主题，如同悬停在其画廊磁贴上。 |

搜索会在各页面中查找设置，而不只是选中的页面。搜索和预览会将所有剩余的词用空格连接；为多词文本加引号以明确其边界。预览要求主题名非空，当主题不在目录中时以 `no theme called …` 失败。它不会打开面板或保存主题；先打开 `prefs appearance` 以显示其画廊磁贴。关闭面板会恢复已保存的主题。

`tern ctl state` 暴露 `prefs.query` 和 `prefs.preview`（预览的主题名，或 `null`）。`prefs.prompt_preview` 描述通过 Terminal 页面的控件控制的提示预览；它没有单独的 `prefs` 子命令。

这个示例对应 Appearance golden：

```text
ready
prefs appearance
prefs preview "dark-nord"
shot prefs-appearance
prefs close
```

Keyboard golden 搜索提及 split 的快捷键行和设置：

```text
ready
prefs keyboard
shot prefs-keyboard-table
prefs search "split"
shot prefs-keyboard
prefs search
prefs close
```

## 固定主机密钥

| 命令 | 作用 |
| --- | --- |
| `prefs known-hosts <file>` | 使 Hosts 页面从此文件读取固定密钥，而不是 Tern 常规的 `known_hosts` 文件，并刷新面板。 |

文件参数是必需的；所有剩余的词会连接作为其路径。绝对路径按原样使用。在当前目录中存在的相对路径会直接在那里使用；否则会相对于 fixture 根目录解析（见 [Fixtures](index.md#fixtures)）。解析该根目录可能会失败。该命令不要求解析出的文件存在，也不打开 Hosts 页面。

Hosts golden 使用 `prefs known-hosts "goldens/fixtures/known_hosts"`，随后是 `prefs hosts`。无头运行除此之外没有默认的固定密钥文件；普通窗口使用 Tern 的常规文件。提供的路径不会包含在 `tern ctl state` 中，单独更改它不会选中页面或改变 `prefs.page`。

## 计时

每条成功的 `prefs` 命令安定 450 ms 的动画时间。它们都不等待 shell、连接或其他实时操作，也没有命令特定的实时超时。这些命令在无头运行和普通窗口中都能工作；上面的页面可用性限制仍然适用。

## 另见

- [脚本](index.md)：语法、运行脚本和 fixture。
- [Harness 命令](harness.md)：点击设置和截取截图。
- [终端与窗格](terminal.md)：直接设置字体和主题。
- [远程主机](remote.md)：为 Hosts 页面准备主机。
- [调试](../guides/debugging.md)：偏好设置中的插件状态。