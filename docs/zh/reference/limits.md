# 限制

插件运行时施加的每一个固定上限、超时和默认值，附带其取值以及触及边界时
会发生什么。它们都不可配置。概念页面解释每一条存在的原因；本页是查阅表。

## 包与清单

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| `plugin.toml` 大小 | 64 KiB | 问题 `plugin.toml is larger than 64 KiB` |
| 清单 schema | `1` | 问题 `unsupported schema N` |
| 插件、区块和透镜 id | `^[a-z][a-z0-9-]{0,31}$`（1–32 字节） | 问题 `invalid id …`、`invalid block id …`、`invalid lens id …` |
| 插件 `name` | 1–64 个 Unicode 字符 | 问题 `name must be 1-64 characters` |
| 透镜 `match` 模式 | 每个透镜至少 1 个 | 问题 `lens "x" needs at least one match pattern` |
| `styles` 总大小 | 256 KiB，在拼接之后 | 问题 `styles are larger than 256 KiB` |
| 每个宿主的插件数 | 64 个有效包，按 id 计 | 第 64 个之后的每一个都会产生问题 `too many plugins` |
| `tern.command` 的 id、`tern.css` 名称 | ASCII 字母、数字、`_`、`-`；非空；不是 `bind` / `styles` | 在调用处抛出 |
| 默认图标 | `puzzle` | 用于未知或缺失的图标 |

见[清单参考](manifest.md)。

## VM 与预算

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| 每个 VM 的内存 | 256 MiB | 进行分配的那个调用抛出 Luau 内存错误 |
| 宿主调用预算 | 每次调用 2 秒 Lua 时间，包括运行 `host.luau` | 抛出 `tern: <hook> exceeded 2000 ms`；该钩子在该 VM 中暂停 |
| 窗口调用预算 | 每次调用 50 毫秒 Lua 时间，包括运行 `window.luau` | 抛出 `tern: <hook> exceeded 50 ms`；钩子暂停 |
| Chrome 格式化器和 `available` | 每次调用 4 毫秒 Lua 时间 | 抛出 `tern: <hook> exceeded 4 ms`；钩子暂停 |
| 每次调用的实际耗时，含原生调用 | 10 倍预算（20 秒、500 毫秒、40 毫秒） | 抛出 `tern: <hook> exceeded <n> ms, native calls included`；钩子暂停 |
| 嵌套调用 | 更早的那个外层调用的截止时间 | |
| 暂停的钩子 | 首次越界后 5 秒；若在距上次暂停结束 10 分钟内再次越界则翻倍，最多 5 分钟；10 分钟没有越界后回到 5 秒。一次重载会结束它 | 调用被跳过：`tern: <hook> is paused for <n> s after exceeding its budget`，以 debug 级别记录；到期未执行的定时器、进程、fetch 和 await 回调会在它结束时运行 |

Lua 时间不含原生调用（Tern 的 API、`tern.fs`、`tern.kv`、启动进程、编译模块、
较长的内置函数）以及等待 CPU 的时间。预算在 Luau 的中断点检查（函数调用、
返回和循环迭代）：原生调用会在检查之前完成，而永不返回的调用（对 FIFO 的
无界 `tern.fs.read`）会挂住其线程。见
[运行时、预算与 JIT](../concepts/runtime.md#budgets)。

## 宿主工作线程

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| `spawn` 过滤器等待 | 每个插件 50 毫秒 | 该插件的回答被丢弃；记录 `plugin spawn filter took over 50 ms; skipped` |
| 重载时让工作线程退役 | 3 秒释放其区块 | 记录 `plugin worker didn't retire in time`；重载继续 |
| 一次调用之后 `cx` 请求轮次 | 8 | 仍排队的请求（调用 `cx:render` 的 `view`）被丢弃；记录 `plugin keeps re-rendering; requests dropped` |
| 每个插件的透镜捕获状态 | 256 | 已完成的捕获最先被丢弃，最近最少使用的先丢；被丢弃的捕获会在其下一个事件时由区块的输出重建 |
| 宿主记住其插件的透镜区块 | 4096 | 最旧的被遗忘；它们的事件通过重新声明区块的命令来路由 |
| `tern plugin reload` 等待 | 60 秒 | `the session daemon did not answer`，退出码 124 |

## 透镜

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| 命令运行期间的视图滴答 | 每个区块每 250 毫秒一次 `view`，且仅在有新行之后 | 行会累积到下一个滴答；`finish` 总会触发最后一次 `view` |
| 每条命令捕获的输出 | 16 MiB | 捕获被放弃；输出保持为普通终端文本 |
| 透镜视图等待其区块 | 5 秒 | 一个在窗口显示其透镜区块之前到达窗口的视图会被重试，直到该区块出现，然后在 5 秒后或窗格消失时被丢弃 |
| `tern.parse.json_tree` 节点数 | 5000 | 其余部分由一行溢出说明概括 |

Tern 的内置透镜也会在 5000 行处停止，并加上
`tern.ui.overflow(n)` 的那一行；`tern.ui.table` 等插件构建器不会截断，因此
请自行给长视图设上限。

## 区块

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| 帧消息大小 | 64 KiB | 更大的帧会被切分为若干块，由界面协议重新组装 |
| 来自窗格的待处理输入 | 16 MiB | 大于此值的不完整序列被丢弃 |
| CSI 或 SS3 按键序列 | 64 字节 | 更长的序列被丢弃 |

## 窗口端

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| Chrome 格式化器缓存 | 每个格式化器 256 个输入 | 缓存被清空并重新填充 |
| Lua 中的窗格与标签页 id | 低于 2^44 的宿主自身 id；高于它的远程宿主标记 | id 在 Lua number 中保持精确 |
| Carly 导出参数与回答 | 1 MiB 编码后 JSON | 更长的字符串回答会被截断并以 `[… N bytes cut]` 结尾；其他任何情况都会失败 |
| `call:fail` 消息 | 16 KiB | 其余部分被丢弃 |
| `tern.secrets` 值 | 64 KiB | 可等待对象失败 |
| `tern.secrets` 名称 | `[a-z0-9][a-z0-9._-]{0,63}` | 可等待对象失败 |

## 共享 API

| 限制 | 取值 | 触及限制时 |
| --- | --- | --- |
| `tern.process.run` 输出 | 每条流 16 MiB | 其余内容被读取并丢弃 |
| `tern.process.run` 超时 | 除非给出 `timeout_ms`，否则没有 | 进程被杀死，`timed_out = true`，`status = -1` |
| `tern.fetch` 响应体 | 16 MiB | 请求以 `error` 失败（不截断任何内容） |
| `tern.fetch` 超时 | 除非给出 `timeout_ms`，否则 30 秒 | 请求以 `timed_out = true` 失败 |
| `tern.fetch` 重定向 | 10 | 请求以 `error` 失败 |
| `tern.json.encode` 嵌套 | 128 层 | 抛出 `cannot encode tables nested this deep (or cyclic) as JSON` |
| JSON 中的整数 | 至 2^53 精确 | 更大的整数值编码为浮点数 |
| iOS 上的 `tern.process` | 不可用 | 抛出 `tern.process is not available on iOS` |

定时器、进程、进行中的请求、`tern.kv` 键和 `tern.fs` 读取本身没有数量或大小
上限；VM 的内存限制和调用预算约束着它们。

## 监视与重载

| 限制 | 取值 | 含义 |
| --- | --- | --- |
| 变化批处理 | 300 毫秒 | 此窗口内的变化导致一次重载 |
| 回退轮询间隔 | 2 秒 | 在没有生效的原生监视的地方（iOS、网络卷、inotify 用尽） |
| 轮询指纹深度 | 8 个目录层级 | 更深处的变化不会被轮询察觉 |
| 轮询指纹大小 | 10,000 个条目 | 超过此数的条目不会被轮询察觉 |

见[生命周期与重载](../concepts/lifecycle.md#watching)。

## 日志

| 限制 | 取值 | 含义 |
| --- | --- | --- |
| 默认过滤器 | `warn,stencil=info` | 除非 `STENCIL_LOG` 启用 `tern::plugin`，否则 `tern.log.info`、`debug` 和 `print` 会被丢弃 |
| 日志文件轮转 | 每个文件 16 MiB，保留两个旧文件 | 适用于插件写入的整个 Tern 日志 |

见[运行时、预算与 JIT](../concepts/runtime.md#logs)。

## 相关页面

- [运行时、预算与 JIT](../concepts/runtime.md)
- [错误](errors.md)，了解这些限制产生的消息。