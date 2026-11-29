# 术语表

这些页面使用的术语，按字母顺序排列。每条说明该术语在插件 SDK 中的含义，并链接到深入讲解它的地方。

| Term | Meaning | See |
| --- | --- | --- |
| Action | 快捷键映射可以运行的一个名称：内置命令 id（`new_tab`）、仅用于快捷键映射的动作（`palette`、`goto_tab:3`）、视图组合键（`editor.toggle_comment`），或插件动作（`plugin.<plugin>.<id>`）。`tern.bind` 把组合键绑定到动作；状态段在点击时运行其中一个 | [Built-in Actions](actions.md) |
| `available` | 窗口命令的可选判定函数，每次命令面板列出各行时调用；结果为假值则隐藏该行。预算 4 ms | [Window API](api-window.md#terncommand) |
| Block | 程序由 Lua 运行的窗格：由插件的宿主端定义区块类型，并由命令面板、“Open with”、路由决策、`cx:new_block` 或工作区启动。它和 shell 一样存在于守护进程的窗格表中，并通过界面协议绘制 | [Blocks](../guides/blocks.md), [Host API](api-host.md#ternblockdefine) |
| Block cx | 每个区块处理函数收到的 `cx`：效果，加上 `pane`、`cwd`、`cols`、`rows`、`render`、`save`、`exit`、`frame`、`blob` | [Host API](api-host.md#block-cx) |
| Block type | 一条 `[[blocks]]` 声明及其 `tern.block.define` 实现 | [Manifest Reference](manifest.md#blocks) |
| Budget | 一次进入 Lua 的调用的时间上限：宿主上 2 秒，窗口中 50 ms，界面格式器和 `available` 为 4 ms。超过此上限的调用会失败，其钩子会暂停 | [Runtime, Budgets, and JIT](../concepts/runtime.md#budgets) |
| Catalog | 宿主插件所提供的全部内容，以数据形式表示：每个插件的 id、名称、版本、状态、区块类型、透镜规则和拼接后的样式，以及文件夹中的问题。宿主把它发送给每个窗口、iOS 和 Web 标签页，使它们无需运行 Lua 就能列出区块类型并做出透镜认领 | [Architecture](../concepts/architecture.md#the-catalog) |
| Chord | 以 `tern.bind` 和 `keys` 拼写方式表示的组合键（`cmd+shift+h`），或它们组成的序列（`ctrl+a>c`） | [Built-in Actions](actions.md#chords) |
| Chrome | 窗格之外的窗口部分：标签页标题、窗口标题、状态栏。插件用格式器和 CSS 塑造它 | [Chrome and Styling](../guides/chrome.md) |
| Claim | 透镜接管一条命令行的决定，仅由清单的 `match` glob 做出：按 id 排序的第一个 Ready 插件，然后是其清单顺序中第一个 glob 匹配 `program args…` 的透镜。认领是声明式的，因此每个副本都能得到相同的决定 | [Manifest Reference](manifest.md#match-patterns) |
| Command | 命令面板中的一行。内置命令有 id（`split_right`）；插件用 `tern.command` 注册自己的命令，命名为 `plugin.<plugin>.<id>` | [Window API](api-window.md#terncommand), [Built-in Actions](actions.md#commands) |
| Context | 虚拟机运行在哪一端：`tern.context` 为 `"host"` 或 `"window"`。每个上下文有各自的成员 | [API Reference](api.md#contexts) |
| cx | 传给处理函数的处理上下文对象：效果 cx、区块 cx 或窗口 cx，取决于调用方。窗口 `cx` 仅在接收它的那次调用期间有效 | [API Reference](api.md#contexts) |
| Daemon | 会话守护进程：拥有窗格并为本机运行宿主端的每用户进程。窗口会附着到它 | [Architecture](../concepts/architecture.md#where-each-half-runs) |
| Data folder | `<state>/plugin-data/<id>/`，由插件的两端共享：`tern.plugin.data`、`TERN_PLUGIN_DATA`，以及 `kv.json` 所在之处 | [Packages and Manifests](../concepts/packages.md#the-data-folder) |
| Decision | `tern.route.open` 或 `tern.route.link` 处理函数为接管一次打开或链接而返回的内容：`{block = kind, args?}`、`{url = …}`、`{path = …, how?}` 或 `{handled = true}`；`nil` 表示拒绝 | [Window API](api-window.md#route-decisions) |
| Disabled | 一种插件状态：被 `plugins` 或 `plugins_disabled` 设置关闭。它不加载任何内容，也不认领任何内容 | [Packages and Manifests](../concepts/packages.md#problems-and-statuses) |
| Dock, layer, main | 区块视图的三个区域：`main` 是区块的区域，`dock` 是其下方的条带，`layer` 在它上方 | [Host API](api-host.md#view-model) |
| Effect | 宿主 Lua 对显示某窗格的各个窗口发出的请求：一次提示、一次打开或一次剪贴板复制。效果以数据形式从宿主传到窗口 | [Host API](api-host.md#effect-cx) |
| Effect cx | 透镜 `open` 和 `event` 以及宿主事件处理函数的 `cx`；它只包含 `toast`、`open` 和 `copy` | [Host API](api-host.md#effect-cx) |
| Entry | 上下文在加载时运行的 Luau 文件：清单中的 `host` 或 `window` | [Manifest Reference](manifest.md#host-window) |
| Event | `tern.on` 订阅的通知。宿主事件（`command_finished`、`pane_exited`、…）和窗口事件（`focus`、`tab_created`、…）是两组独立的集合 | [Events](events.md) |
| Failed | 一种插件状态：其入口在加载时抛出错误或超出预算，或留下了未定义的已声明区块或透镜 | [Errors](errors.md#load-failures) |
| Formatter | 计算界面文本的纯窗口函数：`tern.chrome.tab_title`、`window_title` 或 `status`。它接收一个小的输入表，没有 `cx`，预算 4 ms，结果按输入缓存，直到 `tern.chrome.refresh()` 或重新加载 | [Window API](api-window.md#chrome-formatters) |
| Frame | 区块发送的一批界面协议操作：两个视图之间的差异，或来自 `cx:frame` 的原始操作。超过 64 KiB 的帧会被分块 | [Host API](api-host.md#view-model) |
| Glob | 含 `*`（任意一段）和 `?`（一个字符）的模式。透镜的 `match` glob 对命令区分大小写；区块的 `files` glob 对文件名忽略 ASCII 大小写 | [Manifest Reference](manifest.md#match-patterns) |
| Half | 插件的两部分之一：宿主端（`host.luau`）和窗口端（`window.luau`）。它们通常运行在不同进程中，往往在不同机器上；在同一台机器上它们只共享数据文件夹 | [Architecture](../concepts/architecture.md#the-two-halves) |
| Hook | 一次进入 Lua 的调用所运行的名字（`pods.view`、`command <id>`、`focus`、`timer`）。它出现在失败提示中，并且是预算超限时所禁用的单位 | [Runtime, Budgets, and JIT](../concepts/runtime.md#a-tripped-budget) |
| Host | Tern 在其上运行窗格的机器：本机，或窗口附着的远程主机。每个主机为自己的窗格运行其已安装插件的宿主端 | [Architecture](../concepts/architecture.md#where-each-half-runs) |
| Host half | 插件位于 `host.luau` 中的部分：区块类型、透镜、宿主事件、spawn 过滤器、`tern.pane`。它运行在运行窗格的主机上的工作线程中 | [Host API](api-host.md) |
| How | 文件或区块打开的方式：`default`、`beside`（或 `split`）、`below`、`tab`、`replace`、`over` 或 `preview` | [Window API](api-window.md#route-decisions) |
| Kind | 区块类型的完整名称，`<plugin>.<block>`（`k8s.pods`）。路由决策、`cx:new_block` 和 `launch.block` 使用它 | [Packages and Manifests](../concepts/packages.md#ids-and-names) |
| Launch | 描述新窗格运行内容的表：`cwd`、`command`，或带 `args` 的 `block` | [Window API](api-window.md#launch) |
| Lens | 插件对命令输出的原生视图。清单的 glob 认领该命令；宿主端的 `open`、`line`、`finish` 和 `view` 把捕获的行转换成显示在透镜区块中的视图 | [Command Lenses](../guides/lenses.md), [Host API](api-host.md#ternlensdefine) |
| Lens block | shell 窗格中承载已被认领命令的原始输出并显示其透镜视图的区块；Raw 显示输出本身 | [Architecture](../concepts/architecture.md#lenses-declarative-claims-views-out-of-band) |
| Lens id | `plugin.<plugin>.<lens>`；透镜区块的 role 是 `lens.` 后接它 | [Packages and Manifests](../concepts/packages.md#ids-and-names) |
| Lens state | 透镜 `open` 返回的值，由工作线程为每个插件保留最近 256 次捕获，并通过重建来恢复 | [Host API](api-host.md#lens-state-and-rehydration) |
| Link | 插件文件夹中一个指向别处包目录的 `<name>.path` 文件；`tern plugin link` 会写入它。也指：在窗格中点击的超链接，`tern.route.link` 可以接管它 | [Command Line](cli.md#tern-plugin-link) |
| Manifest | `plugin.toml`，schema 1 | [Manifest Reference](manifest.md) |
| Node | 视图中的一个元素：`{k = kind, p = props, c = children}`，用 `tern.ui` 构建 | [UI Builders](ui.md#nodes-and-spans) |
| Override | 在内置命令之前运行的窗口处理函数（`tern.override`）；返回真值则跳过内置命令 | [Window API](api-window.md#ternoverride) |
| Package | 含 `plugin.toml`、其入口、样式和模块的目录 | [Packages and Manifests](../concepts/packages.md) |
| Paused hook | 调用超出预算的钩子：该虚拟机中后续对它的调用会被跳过 5 秒，反复超限则更久（最多 5 分钟），直到重新加载 | [Runtime, Budgets, and JIT](../concepts/runtime.md#a-tripped-budget) |
| Plugin order | 插件 id 的顺序，同一插件内则为注册顺序。插件轮流处理的所有事情（覆盖、路由、格式器、spawn 过滤器、认领、窗口事件）都按此顺序运行 | [Lifecycle and Reload](../concepts/lifecycle.md#loading) |
| Plugins folder | `<config>/plugins/`（`tern plugin dir`），或 iOS 上 Files 应用的 Tern › Plugins | [Packages and Manifests](../concepts/packages.md#the-plugins-folder) |
| Problem | 插件文件夹中不能作为可用插件的条目，连同其原因 | [Errors](errors.md#plugins-folder-problems) |
| Ready | 一种插件状态：已加载并正在运行 | [Packages and Manifests](../concepts/packages.md#problems-and-statuses) |
| Region | 参见 Dock、layer、main | |
| Rehydration | 在工作线程丢失状态后（重新加载、守护进程重启、淘汰）重建透镜区块的状态：宿主在处理该区块的事件之前，先通过 `open`、`line` 和 `finish` 重放该区块保存的命令和原始输出 | [Lifecycle and Reload](../concepts/lifecycle.md#lens-rehydration) |
| Reload | 丢弃上下文的虚拟机并再次加载每个插件，发生在插件文件夹变更、`tern plugin reload` 或偏好设置之后。运行中的区块从其最后一次 `save` 重新开始 | [Lifecycle and Reload](../concepts/lifecycle.md#reloading) |
| Replica | 窗格屏幕的一份副本：守护进程的、每个附着窗口的、iOS 的、Web 标签页的。只有宿主运行 Lua；副本从目录获知认领，从宿主获知视图 | [Architecture](../concepts/architecture.md#lenses-declarative-claims-views-out-of-band) |
| Role | 节点或区块为 CSS 暴露的字符串：节点的 `role` prop 成为 `data-role`；透镜区块的 role 是 `lens.plugin.<plugin>.<lens>`；插件区块的界面带有 `data-surface="plugin.<plugin>.<block>"` | [Chrome and Styling](../guides/chrome.md) |
| Route | 在 Tern 打开文件（`tern.route.open`）或点击链接（`tern.route.link`）之前被咨询的窗口处理函数；第一个决策胜出 | [Routing Opens and Links](../guides/routing.md) |
| Segment | `tern.chrome.status` 格式器添加到状态栏的一项：文本、可选图标、色调和点击动作 | [Window API](api-window.md#ternchromestatus) |
| Session | 窗口中一组命名的标签页，`cx.session` 读取它；一个窗口可以容纳多个 | [Layout and Workspaces](../guides/layout.md) |
| Sheet | 窗口层叠中的一个全局样式表：插件的清单样式（`plugin:local:<id>:styles`）、一个 `tern.css` 表（`plugin:local:<id>:<name>`），或远程主机的插件样式（`plugin:<host>:<id>:styles`） | [Chrome and Styling](../guides/chrome.md) |
| Span | 节点中一段带样式的文本：`{t = text, s = style?}` | [UI Builders](ui.md#spans) |
| Spawn filter | 宿主 `spawn` 事件：一个同步处理函数，可在每个进程窗格启动之前改写其程序、参数、目录和环境，每个插件最多被等待 50 ms | [Events](events.md#the-spawn-filter) |
| State | 区块由 `init` 返回、传给每个处理函数并通过 `save` 持久化的值；或透镜捕获中由 `open` 返回的值 | [Host API](api-host.md#blockdef) |
| Status | Ready、Disabled 或 Failed；每一端各自保留自己的状态 | [Lifecycle and Reload](../concepts/lifecycle.md#the-catalog-and-statuses) |
| Surface | 窗格屏幕中区块和透镜区块所绘制的结构化视图层，位于界面协议之上 | [Building Views](../guides/views.md) |
| Tone | span、徽章、行和段使用的语义颜色名称：`accent`、`success`、`warning`、`error`、`info`、`muted`、… | [UI Builders](ui.md#nodes-and-spans) |
| View | 区块的 `view` 或透镜的 `view` 返回的内容：区块为各区域的节点，透镜为一个节点 | [Building Views](../guides/views.md) |
| VM | 一个 Luau 虚拟机：每个主机上每个插件一个（在其工作线程中），每个窗口中每个插件一个。沙箱化、256 MiB、有预算。除数据文件夹外，虚拟机之间不共享任何内容 | [Runtime, Budgets, and JIT](../concepts/runtime.md#the-vm) |
| Window cx | 命令、快捷键、覆盖、路由、窗口事件、窗口定时器、进程和 fetch 回调的 `cx`：`session`、`layout`、`run`、`open`、`new_block`、`command`、`toast`、`copy` | [Window API](api-window.md#window-cx) |
| Window half | 插件位于 `window.luau` 中的部分，在每个 Tern 窗口的 UI 线程上运行：命令、快捷键、覆盖、路由、格式器、CSS、窗口事件、布局 | [Window API](api-window.md) |
| Window key | 在守护进程中命名窗口会话的键：第一个窗口为 `""`，其余为 `"2"`、`"3"`、…。窗格和窗口端的进程以 `$TERN_WINDOW_KEY` 看到它，窗口处理函数用 `cx:window_key()` 读取它，`tern inspect` 在每个客户端的 `conn` 旁列出它，`tern` 命令用 `--window` 选择一个（第一个用 `--window ""`）。宿主效果会发往具有该窗格 window key 的每个窗口 | [Command Line](cli.md#common-behavior) |
| Worker | 宿主运行某个插件宿主端所用的线程，拥有自己的虚拟机。工作线程并行运行；每个线程一次处理其插件的请求、事件和回调 | [Architecture](../concepts/architecture.md#host-workers) |
| Workspace | 窗口端用 `cx.layout` 构建的标签页布局，通常来自 `window_start` | [Layout and Workspaces](../guides/layout.md#workspaces) |