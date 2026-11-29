# 浏览器区块

浏览器命令在终端旁边打开网页，并让网页的地址栏获得焦点。把它们与 `webview` 报告一起使用，就可以在无头脚本里布置一个页面的标题、加载状态和导航控件，而无需真正抓取一个网站。

## 打开与寻址

| 命令 | 作用 |
| --- | --- |
| `browser open [<address or search>...]` | 在焦点窗格旁边打开一个浏览器区块。不带任何输入时，打开一个空白页面，并让地址栏获得焦点。 |
| `browser address` | 让焦点浏览器区块的地址栏获得焦点并选中其中的文本，就像 ⌘L 一样。 |

`open` 用空格把其余所有单词连接起来。为了清楚起见，请给含空格的地址或搜索词加上引号。首尾空白会被移除；空白输入打开一个空白页面。显式写出的 scheme 会被保留，带点的主机名会补上 `https://`，`localhost` 或 IP 地址会补上 `http://`。其他文本则变成一次网络搜索。

当焦点窗格不是浏览器区块时，`address` 什么也不做。它的解析器也会接受并忽略后面的单词；这些单词没有任何效果。两个命令都会等待 450 毫秒收敛。这不是真正的页面加载等待：这一组命令里没有浏览器就绪命令，也没有网络超时。它们不限于桌面构建，但不会在 Web 客户端中运行。

## 报告页面

无头运行显示的是页面卡片，而不是原生 Web 视图。`webview` 发送的是原生页面本来会报告的事件；它不会加载网站，也不会执行页面的 JavaScript。该命令在实时窗口中同样有效。

| 命令 | 作用 |
| --- | --- |
| `webview <selector> title <text>` | 报告页面标题。 |
| `webview <selector> url <text>` | 报告当前地址，例如重定向之后。 |
| `webview <selector> loading <progress>` | 报告从 `0` 到 `1` 的加载进度；`1` 表示加载完成。 |
| `webview <selector> failed <message>` | 报告加载失败，并结束加载。 |
| `webview <selector> history <true\|false> <true\|false>` | 依次设置「后退」和「前进」是否可用。 |
| `webview <selector> focus <on\|off>` | 报告页面是否拥有键盘焦点。 |
| `webview <selector> new-window <url>` | 报告一个打开另一页面的请求；通常会在这个页面旁边打开一个浏览器区块。 |
| `webview <selector> inspector-page <url>` | 报告页面的 Web Inspector 是位于该地址的一个页面（WPE WebKit 的 inspector 服务器）；在它上面、紧挨着本页面打开一个浏览器区块。 |
| `webview <selector> inspector-unavailable <message>` | 报告页面的 Web Inspector 无法在 Tern 中打开；以提示条形式显示该消息。 |
| `webview <selector> security-key` | 报告页面请求了安全密钥或通行密钥（WebAuthn），而引擎拒绝了它；在工具栏下方显示一条提示，提供 **在默认浏览器中打开**。 |
| `webview <selector> media-blocked <hint>` | 报告页面尝试播放引擎无法加载的音频或视频（Linux 上的 WebKitGTK）；在工具栏下方的提示中显示该线索，并附带 **在默认浏览器中打开**。 |

选择器指向第一个带有 Web 视图的匹配元素。对于焦点浏览器区块，请使用 `".tn-pane.on .kit-web-page"`；对于浮动浏览器，请使用 `".tn-pane.pip .kit-web-page"`。选择器格式错误，或没有匹配的 Web 视图，都会使命令失败。文本形式的参数要求恰好一个参数，所以含空格的标题、消息和 URL 要加引号。`0`–`1` 之外的进度、缺少参数以及无效标志也会失败。

报告会立即应用，不等真正的页面加载。空 URL 或 `about:blank` 报告会让已存储的地址保持不变。低于 `1` 的进度报告会开始或继续加载；在加载已结束后又开始加载，会清除先前的错误。标题、URL、进度、失败和历史报告会更新会话的页面，使该会话的其他窗口也能看到。对于由浏览器自动化驱动的浏览器，`new-window` 会被记录为一条报告，而不是打开一个区块。

## 安全密钥与通行密钥

在 macOS 上，WebKit 只向 Apple 授予了浏览器公钥凭据 entitlement 的浏览器提供安全密钥（YubiKey 及其他 FIDO 密钥）和通行密钥，而 Tern 没有该 entitlement。当页面的安全密钥或通行密钥请求被拒绝时，浏览器区块会在其工具栏下方显示一条提示，其中有一个 **在默认浏览器中打开** 按钮，它会在你的系统浏览器中打开该页面，你可以在那里用密钥登录。该提示可以用它的 ✕ 按钮关闭，并会在页面再次加载时消失。静默通行密钥自动填充请求（`mediation: "conditional"`）以及页面自行中止的请求不会显示它。Linux 和 Windows 的浏览器区块不显示该提示。

## 状态与示例

`tern ctl state` 通过 `focused.id`、`focused.label`、`panes` 以及标签页的窗格计数来反映新打开的区块。`focused_element` 显示地址栏焦点。`state` 中没有专门的浏览器页面条目；请使用 `tern ctl stats` 及其 `webviews` 条目来查看所报告的地址、标题和原生页面焦点。页面错误和导航控件在区块本身中可见。

下面这个工具栏场景对应 Tern 基准样例中的 `browser-toolbar.txt`：

```text
ready
browser open "example.com"
webview ".tn-pane.on .kit-web-page" url "https://example.com/"
webview ".tn-pane.on .kit-web-page" title "Example Domain"
webview ".tn-pane.on .kit-web-page" history true false
webview ".tn-pane.on .kit-web-page" loading 1
browser address
shot browser-toolbar
```

## 另请参阅

- [Harness 命令](harness.md)：页面报告、输入和截图。
- [控制命令](control.md)：用 `stats` 检查 Web 视图。
- [画中画](pip.md)：浮动浏览器区块。
- [调试](../guides/debugging.md)：从脚本驱动窗口。