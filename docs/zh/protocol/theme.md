# 样式表与图标

程序可以自带 CSS（`s`）和图标字形。两者都是可选的：
没有它们时，Tern 用自己的主题绘制界面。

Tern 在 `hello` 回复中以 `dark` 报告它的外观，并在它变化时发送
`{"ev":"theme","dark":bool}`。`t` 动词（从前的程序调色板）会被接受并忽略。

## 样式表

```text
ESC _ tsp;s;{"sf":"s1","name":"main","css":".ask label{display:flex;gap:8px}"} ESC \
```

`s`（特性 `styles`）安装或替换界面 `sf` 的样式表 `name`（1–64 个
`A–Z a–z 0–9 _ -` 字符），缺失时指活动界面；为 null、
缺失或空的 `css` 会移除它。

- 一个界面的样式表按它们首次发送的顺序排在 Tern 自己的样式表之后；被替换的样式表保持
  原来的位置。
- 界面关闭后它们仍随界面保留，所以它的滚动记录保持外观，
  快照也会重放它们。
- 一个界面最多持有 256 KiB 的 CSS，以所有样式表计算，其中用
  新文本替换它所替换的那份。超过此限度的 `s`（无论名字无效、
  `css` 不是字符串，还是针对未知界面）
  都会被拒绝，并以 `error` 事件报告且不做任何更改。
- **限于界面之内。** 每个选择器都相对于界面：
  `.ask label` 只匹配它的 `main`、`dock` 和 `layer` 区域内部，
  不匹配别处。区域元素本身在外面，所以命名 `.sf-main` 的选择器
  什么都匹配不到。Tern 的 chrome、其他窗格和其他
  界面都在触及范围之外。这个作用域不增加特异性，所以你的规则
  能胜过同等特异性的 Tern 规则。
- **触及不到。** 含 `url()` 和 `position: fixed` 的声明会被
  丢弃并报告；`@font-face` 被忽略，`@import` 被报告
  为不支持。样式表的 `@keyframes` 是它自己的；一个动画命名了
  该样式表未定义的关键帧时，会得到 Tern 的。
- **错误。** 窗口会跳过它无法解析的内容，或丢弃并报告
  样式表的问题；每次它的 CSS 变化时报告一次，全部放在一个事件中：
  `{"ev":"error","sf","sheet":name,"msg":"<line>:<col>: …; <line>:<col>: …"}`。

一个样式表，为 `el` 节点组成的表单布局，并把 Tern 的卡片改成直角；
它能作用到这些卡片，是因为它们位于界面之内：

```css
.ask { display: flex; flex-direction: column; gap: 6px }
.ask label { display: flex; gap: 8px; align-items: center }
.ask .q { font-weight: 600; color: var(--sf-c-accent) }
.sf-card { border-radius: 4px }
```

```json
{"id":"n1","k":"card","p":{"tone":"pending","head":"Apply edits"},"c":[
 {"id":"n2","k":"el","p":{"tag":"form","class":"ask"},"c":[
  {"id":"n3","k":"el","p":{"tag":"div","class":"q","text":"Apply 3 edits to src/server.rs?"}},
  {"id":"n4","k":"el","p":{"tag":"label"},"c":[
   {"id":"n5","k":"el","p":{"tag":"input","type":"checkbox","checked":true}},
   {"id":"n6","k":"el","p":{"tag":"span","text":"Run tests after"}}]},
  {"id":"n7","k":"el","p":{"tag":"label"},"c":[
   {"id":"n8","k":"el","p":{"tag":"input","type":"checkbox"}},
   {"id":"n9","k":"el","p":{"tag":"span","text":"Commit when green"}}]}]}]}
```

<figure class="tn-figure">
<img class="tn-light" loading="lazy" decoding="async" src="/figures/protocol-theme-sheet.light.png" srcset="/figures/protocol-theme-sheet.light.png 2x" alt="一张直角卡片，装着一个 accent 色的问题和两行复选框，由程序的样式表布局">
<img class="tn-dark" loading="lazy" decoding="async" src="/figures/protocol-theme-sheet.dark.png" srcset="/figures/protocol-theme-sheet.dark.png 2x" alt="一张直角卡片，装着一个 accent 色的问题和两行复选框，由程序的样式表布局">
</figure>

可作用的钩子、层叠和配方见
[为视图添加样式](../styles/index.md)；CSS 引擎支持的内容见
[受支持的 CSS](../styles/css.md)。插件不发送 `s`：它们的样式表来自
清单和 `tern.css`。

## 图标与字形

- **命名图标。** 固定的图标槽位（`icon` 节点、`item` 或 `seg` 的
  `icon`、`role` 为卡片选定的图标）使用 Tern 图标集中的名称。
  名称列在 [数据](../elements/data.md#icon-names) 中。
- **文本中的字形。** 正文中的图标是带 `icon` token 的 span
  中的 Nerd Font 码位（私用区），并保留任何颜色 token
  （`"statusLineModel icon"`）。Tern 用它的等宽 Nerd
  Font 字体、按图标度量绘制 `icon` span，当后面跟着文本时使用它自己的间隙，所以在终端中你会放在字形后面的填充空格要去掉。Tern 会把
  任何其他私用区码位串自己移进一个图标 span，保留
  其 span 的样式：没有 `icon` token 的 span 中，以及不是
  span 的文本中（编辑器的缓冲区、`md` 散文）。不要用 emoji 或 Unicode
  替代品来表示图标。