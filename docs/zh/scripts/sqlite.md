# SQLite 区块

`sqlite` 打开数据库并驱动其 Structure、Browse、Execute 和 Pragmas 区域、单元格和绘图表单，以及数据库对话框和工具。用它来重现数据库工作流、检查查询结果，或在无需点击窗口的情况下捕获 SQLite 区块。

## 数据库与视图

| 命令 | 作用 |
| --- | --- |
| `sqlite fixture <name> [ro]` | 从已提交的 SQL fixture 构建全新数据库，并在聚焦窗格旁打开它。 |
| `sqlite open <path> [ro]` | 打开数据库或项目文件。 |
| `sqlite new <path>` | 在聚焦窗格旁创建数据库，替换该路径下已存在的文件。 |
| `sqlite memory` | 打开内存数据库。 |
| `sqlite area structure\|browse\|execute\|pragmas` | 显示指定区域。 |
| `sqlite sheet cell\|plot\|schema\|off` | 显示侧边表单，或关闭它。 |
| `sqlite log on\|off` | 显示或隐藏 SQL Log。 |
| `sqlite write` | 写入待处理的数据库更改。 |
| `sqlite revert` | 在还原待处理更改前询问。 |
| `sqlite undo` | 撤销上一次可撤销的数据库操作。 |
| `sqlite exec <sql>` | 在可撤销的 savepoint 中运行 SQL 语句。 |
| `sqlite close` | 通过关闭守卫关闭聚焦的 SQLite 区块。 |

除四个打开命令外，这些命令都需要一个聚焦的 SQLite 区块；否则会以 `no SQLite block has focus` 失败。`exec` 需要可写数据库。数据库错误可能出现在区块中，而不是作为失败的命令回复：在打开或运行 SQL 后检查其状态。

`ro` 以只读方式打开。Fixture 来自 `crates/tern/goldens/fixtures/sqlite/<name>.sql`；每次调用都会用全新副本替换其临时数据库。`new` 也会替换已存在的文件：请使用一次性路径。Revert 和脏关闭可能会请求确认；用 harness 的 `dialog button <n>` 命令回答。

SQLite 命令会实时等待，直到窗口中的**每个 SQLite 区块**都已完成打开且没有待处理任务，然后推进应用时间 300 ms 用于绘制。共享的 20 秒超时会在工作始终无法稳定时让命令失败。确认对话框不是未完成的数据库任务，因此下一行脚本可以回答它。这些命令不仅限于无头；脚本运行器在原生构建上可用，而不在浏览器构建上。打开默认应用或系统文件选择器需要相应的系统集成；无头运行会改为记录这些请求。

`tern ctl state` 把 SQLite 状态存储在 `sqlite_blocks` 中：其 `blocks[]` 包含 `id`、`name`、`path`、`memory`、`project`、`phase`、`dirty`、`can_undo`、`read_only`、`busy`、`area`、`sheet`、`log`、`schema_seq` 和 `data_seq`。`sqlite_blocks.recent` 列出最近的路径及其只读标志；`sqlite_blocks.asking` 统计待处理的数据库问题。下文中的 `block` 指 `sqlite_blocks.blocks[]` 中的一个条目。

## Structure

| 命令 | 作用 |
| --- | --- |
| `sqlite structure [sheet] open <name>` | 在 Structure 区域展开一个 schema 或对象。 |
| `sqlite structure [sheet] fold <name>` | 在 Structure 区域折叠一个 schema 或对象。 |
| `sqlite structure [sheet] select <name>[/<field>]` | 选择一行列表项。 |
| `sqlite structure [sheet] pick <name>[/<field>]` | 切换选择中的一行。 |
| `sqlite structure [sheet] menu` | 打开当前行的上下文菜单。 |
| `sqlite structure [sheet] browse` | 浏览所选表或视图。 |
| `sqlite structure [sheet] modify` | 打开所选对象的编辑器。 |
| `sqlite structure [sheet] delete` | 通过其确认流程删除所选对象。 |
| `sqlite structure [sheet] copy-create` | 复制所选对象的 CREATE SQL。 |
| `sqlite structure [sheet] copy-name` | 复制所选名称。 |
| `sqlite structure [sheet] copy-drop` | 使用当前 drop 选项复制文本。 |
| `sqlite structure [sheet] refresh` | 重新加载 schema。 |
| `sqlite structure [sheet] counts` | 切换行数显示。 |
| `sqlite structure [sheet] unfold-all` | 展开列表。 |
| `sqlite structure [sheet] fold-all` | 折叠列表。 |
| `sqlite structure [sheet] menu-key` | 运行列表的键盘菜单动作。 |
| `sqlite structure [sheet] drop-sql <sql>` | 运行拖放到 Structure 区域的 SQL 文本。 |

把 `sheet` 放在动作**之前**可针对 Schema 表单。解析器也接受它出现在 `open`、`fold` 和 `drop-sql` 之前，但这三个仍作用于 Structure 区域。接受裸对象名或带 schema 限定的名称。字段行必须已经可见：先展开其对象。缺失的行、`menu` 的空选择或不可用的动作会让命令失败。`pick` 是切换成员资格，而不是总是添加。

检查 `block.structure.area` 和 `.sheet` 中的 `open`、`shut`、`selected`、`picked` 和 `rows`。`.objects` 列出 schema 对象，`.counts` 包含计数状态和行数，`.tools` 保存工具状态。

## Browse

| 命令 | 作用 |
| --- | --- |
| `sqlite browse table <name>` | 显示表或视图。 |
| `sqlite browse select <row>:<column> [<row>:<column>]` | 选择一个单元格或矩形范围。 |
| `sqlite browse rows <first> <last>` | 选择包含首尾的整条记录范围。 |
| `sqlite browse edit <row>:<column> [<text>]` | 打开内联编辑器，可选地带上替换文本。 |
| `sqlite browse commit` | 提交打开的内联编辑器。 |
| `sqlite browse set <row>:<column> [<text>]` | 直接写入单元格；省略文本则为空。 |
| `sqlite browse key <id>` | 运行一个 Browse 键盘动作。 |
| `sqlite browse copy [headers\|sql]` | 复制选择内容，默认纯文本。 |
| `sqlite browse paste [<text>]` | 把制表符/换行分隔的文本粘贴到网格中。 |
| `sqlite browse find <text> [case] [whole] [regex]` | 打开 Find 并搜索。 |
| `sqlite browse replace <replacement> [all]` | 替换当前匹配，或当前 Find 搜索的所有匹配。 |
| `sqlite browse menu <row>:<column>` | 选择单元格并打开其上下文菜单。 |
| `sqlite browse menu row <n>` | 选择记录并打开其表头菜单。 |
| `sqlite browse tab new\|close\|<n>` | 创建、关闭或选择 Data Browser 标签页。 |
| `sqlite browse goto <n>` | 滚动到某条记录。 |
| `sqlite browse jump <row>:<column>` | 跟随单元格的外键链接。 |

行、数字列和 Browse 标签页均从 1 开始；作为行或标签页的 `0` 会被当作 `1`。列可以是其名称、从 1 开始的数据列编号，或用于首列的 `rowid`。表名可以带 schema 限定。`edit`、`set` 和 `paste` 中的文本接受 `\t` 和 `\n`。含空格的 Find 文本要加引号；其标志可以任意顺序出现。`replace` 只接受替换文本，不接受另一个搜索词。缺失的表、缺失的列、未知动作 ID 以及复制空选择都会让命令失败。

以下每个动作 ID 都可以在 `sqlite browse key` 之后使用：

| 命令 | 作用 |
| --- | --- |
| `refresh` | 再次读取行。 |
| `previous_table`, `next_table` | 浏览上一个或下一个表，循环。 |
| `new_tab`, `rename_tab`, `close_tab` | 创建、请求重命名或关闭 Data Browser 标签页。 |
| `new_record` | 使用默认值插入记录。 |
| `insert_values` | 打开 Add Record。 |
| `delete_records`, `duplicate_record` | 删除或复制所选记录。 |
| `copy_above` | 用上方单元格的值开始编辑。 |
| `set_null`, `clear_cells` | 把所选单元格设为 NULL 或空。 |
| `delete` | 删除整个所选记录，否则清空所选单元格。 |
| `cut`, `copy_headers`, `copy_sql` | 剪切或复制选择内容。 |
| `select_all` | 加载并选择每个单元格。 |
| `edit_cell` | 在单元格表单中打开当前单元格。 |
| `find`, `replace` | 打开 Find 或 Find and Replace。 |
| `find_next`, `find_previous` | 在匹配之间移动。 |
| `replace_next`, `replace_all` | 使用 Find 栏替换一个或所有匹配。 |
| `adjust_rows` | 切换更高、换行的行。 |
| `first_page`, `previous_page`, `next_page`, `last_page` | 导航页面。 |
| `goto_row` | 询问记录编号。 |

下一张表中的列 ID 也可以在 `key` 之后使用。列设置、过滤器和格式属于 Browse，而不是单独的命令前缀：

| 命令 | 作用 |
| --- | --- |
| `sqlite browse filter <column> [<text>]` | 设置或清除列过滤器。 |
| `sqlite browse global [<text>]` | 设置或清除全局过滤器。 |
| `sqlite browse sort <column> [add]` | 循环该列的排序；`add` 保留其他排序列。 |
| `sqlite browse hide <column>` | 隐藏列。 |
| `sqlite browse show-all` | 显示每个隐藏列。 |
| `sqlite browse rowid [on\|off]` | 显示 rowid 列，或用 `off` 隐藏它。 |
| `sqlite browse freeze <column>\|off` | 冻结到某列为止，或取消冻结。 |
| `sqlite browse width <column> <px>` | 以像素设置列宽。 |
| `sqlite browse format <column> [<preset-or-expression>]` | 设置显示预设，或打开自定义表达式编辑器并检查该表达式。 |
| `sqlite browse format-dialog <column>` | 打开显示格式对话框。 |
| `sqlite browse condformat <column> [<filter>]` | 从过滤器添加条件格式。 |
| `sqlite browse condformats <column>` | 打开条件格式管理器。 |
| `sqlite browse condformats-add` | 在管理器中按下 Add。 |
| `sqlite browse condformats-save` | 保存管理器的更改。 |
| `sqlite browse fmt bold\|italic\|underline\|left\|center\|right\|justify\|clear` | 更改选择的格式。 |
| `sqlite browse fmt fg\|bg [<hex>]` | 设置前景或背景颜色。 |
| `sqlite browse fmt font [<name>]` | 设置格式字体。 |
| `sqlite browse fmt size <n>` | 设置格式字体大小。 |
| `sqlite browse select-col <column>` | 选择整列。 |
| `sqlite browse findcol [<text>]` | 打开列搜索并查找名称。 |
| `sqlite browse findcol-next`, `sqlite browse findcol-prev` | 在匹配的列之间移动。 |
| `sqlite browse unlock [<column>[,<column>...]]` | 检查用于编辑视图的伪主键；空列表会锁定它。 |
| `sqlite browse lock` | 锁定视图编辑。 |
| `sqlite browse encoding [all] [<name>]` | 为此表或所有表设置文本编码。 |
| `sqlite browse saveview [<name>]` | 创建过滤、排序后查询的视图。 |
| `sqlite browse header-menu <column>` | 打开列表头菜单。 |
| `sqlite browse filter-menu <column>` | 打开过滤器字段的菜单。 |
| `sqlite browse filter-help` | 打开过滤器语法帮助。 |

`width` 接受从 0 到 65535 的无符号整数。`rowid` 默认为开；只有 `off` 会隐藏它。`format ... default` 会移除已存储的显示格式。预设键区分大小写：`decimal`、`exponent`、`hexblob`、`hex`、`octal`、`round`、`appleDate`、`javaEpoch`、`dotNetTicks`、`julian`、`epoch`、`epochLocalTime`、`webkitEpoch`、`webkitEpochLocalTime`、`winDate`、`ddmmyyyyDate`、`lower`、`upper`、`guid`、`geomToSVG` 和 `json`。其他文本会作为自定义表达式处理。显示格式需要数据列，而不是 `rowid`。

这些列动作 ID 也可以直接以 `sqlite browse <id>`（不带参数）运行，或通过 `sqlite browse key <id>` 运行：

| 命令 | 作用 |
| --- | --- |
| `clear_filters`, `clear_sorting` | 清除过滤器或排序顺序。 |
| `focus_filter`, `global_filter` | 聚焦当前列的过滤器或全局过滤器。 |
| `find_column` | 打开列搜索。 |
| `show_rowid`, `freeze_columns` | 切换 rowid 可见性，或冻结到当前列。 |
| `hide_columns`, `show_all_columns` | 隐藏所选列或显示所有列。 |
| `select_column` | 选择当前列。 |
| `unlock_view` | 打开伪键提示，或锁定已解锁的视图。 |
| `display_format`, `cond_formats` | 打开当前列的格式对话框。 |
| `encoding_all` | 为所有表询问编码。 |
| `copy_column_name` | 复制当前列的名称。 |
| `format_toolbar` | 切换格式工具栏。 |
| `bold`, `italic`, `underline` | 切换选择的文本样式。 |
| `align_left`, `align_center`, `align_right`, `align_justify` | 设置选择的对齐方式。 |
| `clear_format` | 清除选择的格式。 |
| `save_as_view` | 询问视图名称。 |
| `export_csv`, `export_json` | 为过滤、排序后的行打开导出。 |
| `sqlite browse key encoding` | 询问此表的编码；直接 `encoding` 是上面的设置命令。 |

不可用的直接列动作会以 `can't run now` 失败；编辑仍遵循网格的只读和选择规则。检查 `block.browse` 中的 `tabs`、`current`、`table`、`sql`、`count`、`loaded`、`selection`、`cell`、`editing`、`find` 和 `error`。`.columns` 包含 `filters`、`global`、`where`、`sort`、`hidden`、`frozen`、`show_rowid`、`widths`、`display_formats`、`cond_formats`、`row_id_formats`、`encoding`、`pseudo_pk`、`editable`、`toolbar`、`find_column`、`dialog` 和 `cond_editor`。

```text
ready
sqlite fixture sample
sqlite area browse
sqlite browse table tracks
sqlite browse filter milliseconds 200000~400000
sqlite browse filter name e
sqlite browse global o
sqlite browse sort price
sqlite browse sort name add
sqlite browse freeze name
sqlite browse condformat price >1
sqlite browse select 2:5
shot sqlite-browse-filters
```

## Execute

| 命令 | 作用 |
| --- | --- |
| `sqlite execute new [<title>]` | 创建一个 SQL 标签页。 |
| `sqlite execute text [<text>]` | 替换当前标签页的 SQL，把光标留在末尾。 |
| `sqlite execute type <text>` | 在光标处输入，触发输入时的补全。 |
| `sqlite execute caret <n>` | 把光标放到某个字节偏移处。 |
| `sqlite execute select <from> <to>` | 选择一个字节范围。 |
| `sqlite execute run` | 执行所有 SQL 或选择内容。 |
| `sqlite execute line` | 执行光标所在行的语句。 |
| `sqlite execute stop` | 停止执行。 |
| `sqlite execute tab <n>` | 选择 SQL 标签页。 |
| `sqlite execute close` | 关闭当前标签页，需要时询问。 |
| `sqlite execute rename <title>` | 重命名当前标签页。 |
| `sqlite execute duplicate` | 复制当前标签页。 |
| `sqlite execute move <from> <to>` | 重新排列 SQL 标签页。 |
| `sqlite execute complete` | 在光标处打开补全。 |
| `sqlite execute accept` | 插入所选的补全项。 |
| `sqlite execute pick <n>` | 选择补全行。 |
| `sqlite execute open <path>` | 把 SQL 文件打开到标签页中。 |
| `sqlite execute save <path>` | 把当前标签页的 SQL 保存到文件。 |
| `sqlite execute view <name>` | 把结果的查询保存为视图。 |
| `sqlite execute cell <row> <column>` | 选择结果单元格。 |
| `sqlite execute copy [plain\|headers\|sql]` | 复制所选结果，默认纯文本。 |
| `sqlite execute tiling on\|off` | 把结果放在编辑器旁边或下方。 |
| `sqlite execute zoom in\|out\|reset` | 更改编辑器缩放。 |
| `sqlite execute focus editor\|results` | 移动键盘焦点。 |
| `sqlite execute chord <id>` | 运行一个 Execute 键盘动作。 |
| `sqlite execute log-source user\|app\|error` | 选择 SQL Log 的来源。 |
| `sqlite execute log-find <query>` | 搜索打开的 SQL Log。 |

标签页、补全行、结果行和结果列从 **0** 开始，与 Browse 不同。光标和选择偏移按字节计数。`text` 和 `type` 接受 `\n` 和 `\t`。所有 Execute 命令都需要已打开的数据库；需要当前 SQL 标签页的命令在没有时会失败。未知标签页、在没有所选结果时复制，或搜索已关闭的 SQL Log 也会失败。查询失败会显示在标签页的消息和诊断中。与其他 SQLite 命令一样，执行会等待任务完成；顺序的 `stop` 行无法中断仍在等待的前一个 `run`。

| 命令 | 作用 |
| --- | --- |
| `execute`, `execute_line`, `stop` | 运行所有/所选 SQL、运行当前行或停止。 |
| `new_tab`, `open_file` | 创建标签页或询问 SQL 文件。 |
| `save_file`, `save_file_as` | 保存 SQL，需要时询问路径。 |
| `close_tab`, `rename_tab`, `duplicate_tab` | 关闭、请求重命名或复制标签页。 |
| `next_tab`, `previous_tab` | 更改当前 SQL 标签页。 |
| `focus_editor`, `focus_results` | 移动焦点。 |
| `complete` | 打开补全。 |
| `zoom_in`, `zoom_out`, `zoom_reset` | 更改编辑器缩放。 |
| `copy_with_headers`, `copy_as_sql` | 复制所选结果。 |
| `export_csv`, `export_json` | 打开结果导出。 |
| `save_as_view` | 询问视图名称。 |
| `toggle_tiling` | 切换结果是否在编辑器旁。 |

检查 `block.execute.tabs[]` 的 SQL 文本、文件、修改状态、光标、消息、错误、结果和诊断；`.current`、`.running`、`.zoom`、`.completion` 和 `.log` 描述该区域的其余部分。`block.log` 报告日志是否打开。Tiling 是保存的偏好设置，而不是专门的状态字段。

```text
ready
sqlite fixture sample
sqlite area execute
sqlite execute text SELECT a.title, ar.name AS artist, a.released\nFROM albums a\nJOIN artists ar ON ar.id = a.artist_id\nORDER BY a.released;
sqlite execute run
sqlite execute cell 0 0
sqlite execute tiling on
sqlite log on
shot sqlite-execute-tiled
sqlite execute log-find albums
shot sqlite-execute-log-find
```

## Pragmas

| 命令 | 作用 |
| --- | --- |
| `sqlite pragmas set <name> <value>` | 在表单中编辑 pragma。 |
| `sqlite pragmas save` | 应用已编辑的 pragma 值。 |
| `sqlite pragmas reset` | 放弃表单的编辑。 |
| `sqlite pragmas refresh` | 再次读取 pragma 值。 |

`set` 需要可写数据库以及表单中提供的名称：`page_size`、`auto_vacuum`、`max_page_count`、`temp_store`、`secure_delete`、`journal_mode`、`journal_size_limit`、`wal_autocheckpoint`、`synchronous`、`locking_mode`、`fullfsync`、`checkpoint_fullfsync`、`foreign_keys`、`recursive_triggers`、`ignore_check_constraints`、`case_sensitive_like`、`automatic_index` 或 `user_version`。

选择值接受其存储值或显示标签，不区分大小写：

- `auto_vacuum`：`0`/`None`、`1`/`Full`、`2`/`Incremental`。
- `journal_mode`：`Delete`、`Truncate`、`Persist`、`Memory`、`WAL`、`Off`。
- `locking_mode`：`Normal`、`Exclusive`。
- `page_size`：`512`、`1024`、`2048`、`4096`、`8192`、`16384`、`32768`、`65536`，或其标签（`512 bytes`、`1 KiB`，一直到 `64 KiB`）。
- `synchronous`：`0`/`Off`、`1`/`Normal`、`2`/`Full`、`3`/`Extra`。
- `temp_store`：`0`/`Default`、`1`/`File`、`2`/`Memory`。

复选框值仅在确切为 `1`、`on` 或 `true` 时开启；其他任何内容都表示关闭。数字表单值会传给表单进行验证。`fullfsync` 和 `checkpoint_fullfsync` 影响 macOS 同步。检查 `block.pragmas.values`、`.edits`、`.read`、`.reading` 和 `.error`。

## Cell

| 命令 | 作用 |
| --- | --- |
| `sqlite cell load <table> <rowid> <column>` | 从 `main` 中的表加载单元格并打开 Edit Cell 表单。 |
| `sqlite cell mode text\|rtl\|binary\|image\|json\|xml\|svg\|evaluation` | 更改编辑器模式。 |
| `sqlite cell type [<text>]` | 替换文本编辑器的内容。 |
| `sqlite cell hex-goto <offset>` | 移动十六进制光标；接受十进制和 `0x` 十六进制。 |
| `sqlite cell hex-type <digits>` | 把十六进制数字输入二进制编辑器。 |
| `sqlite cell apply` | 应用缓冲的值。 |
| `sqlite cell null` | 把缓冲区设为 NULL。 |
| `sqlite cell discard` | 放弃缓冲的编辑。 |
| `sqlite cell import <path>` | 把文件内容导入缓冲区。 |
| `sqlite cell import-ref <path>` | 导入文件引用。 |
| `sqlite cell export <path>` | 导出单元格内容。 |
| `sqlite cell export-dump <path>` | 导出十六进制/ASCII 转储。 |
| `sqlite cell external` | 写临时文件、打开其默认应用并监视更改。 |
| `sqlite cell external-apply` | 读回外部文件，应用它并删除它。 |
| `sqlite cell external-cancel` | 停止监视并删除临时文件。 |
| `sqlite cell open-default` | 在默认应用中打开该值的 URL 或现有文件。 |
| `sqlite cell copy-hex` | 复制十六进制/ASCII 表示。 |
| `sqlite cell auto-switch on\|off` | 设置自动模式选择。 |
| `sqlite cell wrap on\|off` | 设置编辑器自动换行。 |
| `sqlite cell format on\|off` | 设置结构化文本格式化。 |
| `sqlite cell sort-keys on\|off` | 设置 JSON 键排序。 |
| `sqlite cell overwrite on\|off` | 设置二进制覆盖模式。 |

除 `load` 外，每条命令都需要已加载的单元格。rowid 是实际的带符号数据库 rowid，而不是显示的 Browse 行号。`type` 需要可编辑的文本模式；`hex-type` 需要可编辑的二进制模式。Apply 可能会询问无效的结构化文本或待处理编辑；用 `dialog button <n>` 回答由此产生的系统对话框。外部文件更改每 1 秒应用时间检查一次；`external` 不会等待另一个应用完成编辑。没有监视文件时，external apply/cancel 什么都不做。

检查 `block.cell.cell` 的来源、表、行、列、键和值类别；`.mode`、`.read_only`、`.why`、`.modified`、`.null`、`.text`、`.invalid`、`.diagnostics`、`.hex`、`.overwrite`、`.evaluating`、`.external` 和 `.asking` 描述编辑器。状态文本限制为 4000 个字符。四个编辑器偏好设置没有专门的状态字段。

## Plot

| 命令 | 作用 |
| --- | --- |
| `sqlite plot x <column>` | 设置 X 列；`Row #` 使用行号。 |
| `sqlite plot y1\|y2 <column>` | 切换左或右 Y 轴上的列。 |
| `sqlite plot color y1\|y2 <hex> <column>` | 设置某个系列的颜色。 |
| `sqlite plot line <style>` | 设置线样式。 |
| `sqlite plot point <shape>` | 设置点形状。 |
| `sqlite plot legend on\|off` | 设置图例可见性。 |
| `sqlite plot stacked on\|off` | 设置堆叠条形。 |
| `sqlite plot fixed on\|off` | 设置固定数字格式。 |
| `sqlite plot log-x on\|off` | 设置 X 轴对数缩放。 |
| `sqlite plot log-y on\|off` | 设置 Y 轴对数缩放。 |
| `sqlite plot load-all` | 为绘图加载每个源行。 |
| `sqlite plot hover <row>` | 显示某个源行中第一个有限点的读数。 |
| `sqlite plot pick <row>` | 在网格中选择该点的源行。 |
| `sqlite plot zoom <percent>` | 缩放当前范围；低于 100 为放大。 |
| `sqlite plot reset` | 重置绘图缩放。 |
| `sqlite plot save <path>` | 写出图像，按扩展名选择格式。 |
| `sqlite plot copy` | 复制绘图图像。 |

在选择 Browse 表或 Execute 结果后，用 `sqlite sheet plot` 打开绘图。列名必须存在于绘图中。`hover` 和 `pick` 的源行号从 **0** 开始；没有可绘制的有限点的行会失败。`zoom` 需要正整数百分比。无效的颜色、样式和形状会在解析期间失败。

样式（不区分大小写）：`None`、`Line`、`StepLeft`、`StepRight`、`StepCenter`、`Impulse`。形状（不区分大小写）：`None`、`Cross`、`Plus`、`Circle`、`Disc`、`Square`、`Diamond`、`Star`、`Triangle`、`TriangleInverted`、`CrossSquare`、`PlusSquare`、`CrossCircle`、`PlusCircle`、`Peace`。`Dot` 不是可选的脚本形状。除非偏好设置覆盖，默认样式为 Line 配 Disc 标记。Save 支持 PNG、BMP、JPG/JPEG、SVG 和 PDF；未知或缺失的扩展名会追加 `.png`。

检查 `block.plot.source`、`.columns`、`.x`、`.y1`、`.y2`、`.options`、`.rows`、`.loaded`、`.total`、`.bars`、`.sorted`、`.x_type`、`.drawn`、`.x_ticks`、`.zoomed`、`.selected`、`.line`、`.point` 和 `.hover`。

## 对话框

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs create-table` | 打开 Create Table。 |
| `sqlite dialogs edit-table <name>` | 打开 Edit Table。 |
| `sqlite dialogs create-index [<table>]` | 打开 Create Index，可选地针对某个表。 |
| `sqlite dialogs edit-index <name>` | 打开 Edit Index。 |
| `sqlite dialogs add-record <table>` | 打开 Add Record。 |
| `sqlite dialogs import-csv <path>...` | 为一个或多个文件打开 CSV 导入。 |
| `sqlite dialogs import-csv-text <text>` | 为剪贴板式文本打开 CSV 导入。 |
| `sqlite dialogs import-sql <path> [new <database-path>]` | 把 SQL 文件导入此数据库或一个新数据库。 |
| `sqlite dialogs export-csv [<table>...]` | 打开 CSV 导出。 |
| `sqlite dialogs export-json [<table>...]` | 打开 JSON 导出。 |
| `sqlite dialogs export-query csv\|json <sql>` | 为 SQL 查询打开导出。 |
| `sqlite dialogs export-sql [<table>...]` | 打开 SQL 导出。 |
| `sqlite dialogs accept [<path>]` | 按下打开对话框的主操作；导出使用所提供的目标而不是询问。 |
| `sqlite dialogs cancel` | 关闭打开的对话框。 |

`sqlite dialogs` 之后的其他词会传给当前打开的对话框。以下各表都使用同一前缀；它们并不嵌套在 `edit-table`、`import-csv` 等之下。错误对话框的命令、缺失的对象、超出范围的行号和缺失的对话框都会失败。对话框行号从 1 开始，且必须存在。此区域的布尔参数接受 `on|yes|true` 或 `off|no|false`。

含空格的路径、名称、CSV 文本和 SQL 要加引号；打开命令把每一项作为一个参数。省略导出表列表会打开选择器，而不是要求在脚本中给出列表。Accept 可能因验证或数据库错误而让对话框保持打开；导入可能询问已存在的表。继续之前先检查对话框。

### Create and Edit Table

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs name [<name>]` | 设置表名。 |
| `sqlite dialogs schema <name>` | 选择可用的 schema。 |
| `sqlite dialogs without-rowid on\|off` | 设置 WITHOUT ROWID。 |
| `sqlite dialogs strict on\|off` | 设置 STRICT 模式。 |
| `sqlite dialogs conflict none\|rollback\|abort\|fail\|ignore\|replace` | 设置主键冲突动作。 |
| `sqlite dialogs tab fields\|constraints` | 显示字段或表约束。 |
| `sqlite dialogs add-field` | 添加字段。 |
| `sqlite dialogs remove-field <n>` | 移除字段。 |
| `sqlite dialogs move-field <n> up\|down\|top\|bottom` | 重新排列字段。 |
| `sqlite dialogs select <n>` | 选择字段行。 |
| `sqlite dialogs field <n> name\|type\|default\|check\|collation [<text>]` | 编辑字段属性。 |
| `sqlite dialogs field <n> nn\|pk\|ai\|unique on\|off` | 设置非空、主键、自增或唯一。 |
| `sqlite dialogs field <n> fk [none\|<table> [<column> [<clauses>...]]]` | 清除或设置内联外键目标。 |
| `sqlite dialogs add-pk` | 添加主键约束。 |
| `sqlite dialogs add-unique` | 添加唯一约束。 |
| `sqlite dialogs add-fk` | 添加外键约束。 |
| `sqlite dialogs add-check` | 添加 CHECK 约束。 |
| `sqlite dialogs key <n> columns <column>[,<column>...]` | 设置键的列。 |
| `sqlite dialogs key <n> kind pk\|unique` | 更改键的种类；除 `pk` 外的任何词都选择唯一。 |
| `sqlite dialogs key\|fk\|check <n> name [<text>]` | 命名约束。 |
| `sqlite dialogs fk <n> columns <column>[,<column>...]` | 设置外键源列。 |
| `sqlite dialogs fk <n> references [none\|<table> [<column> [<clauses>...]]]` | 清除或设置外键目标。 |
| `sqlite dialogs check <n> expr [<expression>]` | 设置 CHECK 表达式。 |
| `sqlite dialogs remove-key\|remove-fk\|remove-check <n>` | 移除该种类的约束。 |
| `sqlite dialogs popover key\|fk-columns\|fk\|field-fk <n>` | 在显示的行上打开列或外键选择器。 |
| `sqlite dialogs columns <column>[,<column>...]` | 在打开的列选择器中应用列。 |

键、外键和检查的约束编号是分开的。空的列列表参数会清空列表。省略外键目标会清除它。在目标列之后使用 `ON DELETE CASCADE` 等子句。选择器行必须显示在当前标签页上。只有 `constraints` 会选择约束标签页；其他词选择字段。重复字段、无效的主键安排以及禁止的引用列更改可能立即失败；无效的表定义也会在 accept 时报告。

### Create and Edit Index

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs name [<name>]` | 设置索引名。 |
| `sqlite dialogs table [<name>]` | 选择提供的表。 |
| `sqlite dialogs unique on\|off` | 设置唯一性。 |
| `sqlite dialogs where [<expression>]` | 设置或清除部分索引条件。 |
| `sqlite dialogs add <column>` | 添加可用的表列。 |
| `sqlite dialogs add-expr [<expression>]` | 添加表达式行。 |
| `sqlite dialogs remove <n>` | 移除索引行。 |
| `sqlite dialogs order <n> asc\|desc\|none` | 设置或清除行的排序顺序；空字符串也会清除它。 |
| `sqlite dialogs expr <n> [<expression>]` | 编辑表达式行。 |
| `sqlite dialogs up\|down <n>` | 重新排列行。 |

表和列的匹配不区分大小写地接受名称。`expr` 对普通列行会失败。接受需要有效的名称、表和索引内容。

### Add Record

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs value <n> [<text>]` | 设置列值；空文本恢复其默认值。 |
| `sqlite dialogs null <n>` | 把列设为 NULL。 |
| `sqlite dialogs empty <n>` | 设置为显式空字符串。 |
| `sqlite dialogs default <n>` | 恢复列的默认值。 |
| `sqlite dialogs restore` | 恢复所有默认值。 |

生成列无法赋值。约束失败会让对话框保持打开，以便修正其值并再次接受。

### CSV Import

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs header\|trim\|separate\|no-types\|local\|fail-missing\|ignore-defaults\|sanitize on\|off` | 设置相应的导入选项。 |
| `sqlite dialogs advanced on\|off` | 显示或隐藏高级选项。 |
| `sqlite dialogs separator comma\|semicolon\|tab\|pipe\|<character>` | 设置字段分隔符。 |
| `sqlite dialogs separator other <character>` | 使用自定义分隔符。 |
| `sqlite dialogs separator code <n>` | 使用字符编码；0 表示无分隔符。 |
| `sqlite dialogs quote double\|single\|none\|<character>` | 设置引号字符。 |
| `sqlite dialogs quote other <character>` | 使用自定义引号字符。 |
| `sqlite dialogs quote code <n>` | 使用字符编码；0 表示无。 |
| `sqlite dialogs encoding <name>` | 选择 UTF-8、UTF-16、ISO-8859-1 或其他命名编码。 |
| `sqlite dialogs conflict abort\|ignore\|replace` | 设置冲突记录的处理方式。 |
| `sqlite dialogs table <name>` | 设置目标名称，或分表模式下当前文件的名称。 |
| `sqlite dialogs file <n>` | 选择用于预览的文件。 |
| `sqlite dialogs file <n> table <name>` | 设置某个文件的目标表。 |
| `sqlite dialogs file <n> on\|off` | 包括或排除某个文件。 |
| `sqlite dialogs all on\|off` | 包括或排除每个文件。 |
| `sqlite dialogs match-similar` | 选择结构相似的文件。 |
| `sqlite dialogs answer yes\|no\|all\|cancel` | 回答当前的已存在表问题。 |

字面分隔符和引号必须是一个字符。字符编码是无符号十进制数。自定义 `other` 值可以为空以表示无。错误的编码名称会在预览中显现。除非有待处理的问题，否则 `answer` 会失败；`all` 对所有剩余问题回答 Yes。

### CSV and JSON Export

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs select <name> on\|off` | 包括或排除列出的表。 |
| `sqlite dialogs all`, `sqlite dialogs none` | 选择所有表或不选。 |
| `sqlite dialogs header on\|off` | 设置 CSV 列标题。 |
| `sqlite dialogs separator ,\|;\|tab` | 设置 CSV 分隔符。 |
| `sqlite dialogs separator "\|"` | 使用字面竖线作为 CSV 分隔符。 |
| `sqlite dialogs separator other [<character>]` | 设置自定义 CSV 分隔符。 |
| `sqlite dialogs quote "\|'\|none` | 设置 CSV 引号字符；字面双引号要作为脚本字符串加引号。 |
| `sqlite dialogs quote other [<character>]` | 设置自定义 CSV 引号。 |
| `sqlite dialogs newline crlf\|lf` | 设置 CSV 行尾。 |
| `sqlite dialogs newline other [<text>]` | 设置自定义 CSV 行尾。 |
| `sqlite dialogs pretty on\|off` | 设置 JSON 美化打印。 |

CSV 控件在 JSON 导出中会失败，`pretty` 在 CSV 中会失败。查询导出没有表选择器，因此 `select`、`all` 和 `none` 在那里会失败。

### SQL Export

| 命令 | 作用 |
| --- | --- |
| `sqlite dialogs select <name> on\|off` | 包括或排除列出的表。 |
| `sqlite dialogs all`, `sqlite dialogs none` | 选择所有表或不选。 |
| `sqlite dialogs what everything\|schema\|data` | 选择转储内容。 |
| `sqlite dialogs column-names on\|off` | 在 INSERT 语句中包含列名。 |
| `sqlite dialogs multi-row on\|off` | 在多行 INSERT 语句中合并记录。 |
| `sqlite dialogs keep-original on\|off` | 保留原始 CREATE SQL。 |
| `sqlite dialogs keep-schema on\|off` | 保留原始 schema 名称。 |

`block.dialogs.open` 标识对话框；`.dialog` 包含其字段、选项、预览、选择和验证状态。`.job` 报告进度，`.popover` 描述打开的选取器。对于导入，在发送回答之前检查对话框的问题和剩余文件。

## 工具

| 命令 | 作用 |
| --- | --- |
| `sqlite tools compact` | 打开 Compact 对话框。 |
| `sqlite tools integrity` | 运行完整完整性检查。 |
| `sqlite tools quick-check` | 运行快速完整性检查。 |
| `sqlite tools fk-check` | 检查外键。 |
| `sqlite tools optimize` | 运行 SQLite 优化。 |
| `sqlite tools row-counts` | 在新的 Execute 标签页中运行查询，统计表和视图的行数。 |
| `sqlite tools save-project` | 保存项目，需要时询问路径。 |
| `sqlite tools save-all` | 保存数据库和项目。 |
| `sqlite tools close-project` | 关闭关联的项目。 |
| `sqlite tools detach-menu` | 分离唯一附着的数据库，或有多个时打开菜单。 |
| `sqlite tools save-project-as-dialog` | 询问新的项目目标。 |
| `sqlite tools save-database-as-dialog` | 询问数据库副本目标。 |
| `sqlite tools pick <schema> on\|off` | 在 Compact 中设置某个 schema 复选框。 |
| `sqlite tools alias <name>` | 设置 Attach 对话框的别名。 |
| `sqlite tools ok` | 运行打开的 Compact 或 Attach 对话框。 |
| `sqlite tools cancel` | 关闭工具对话框。 |
| `sqlite tools load-extension <path>` | 加载 SQLite 扩展。 |
| `sqlite tools attach <path>` | 为该数据库文件打开 Attach；`:memory:` 附加内存数据库。 |
| `sqlite tools detach <name>` | 分离数据库别名。 |
| `sqlite tools open-project <path>` | 打开项目文件。 |
| `sqlite tools save-project-as <path>` | 把项目保存到路径，需要时添加项目扩展名。 |
| `sqlite tools save-database-as <path>` | 把数据库复制到新文件。 |
| `sqlite tools drop select\|insert\|names` | 选择删除 schema 对象时生成的文本。 |
| `sqlite tools drop qualified\|quoted` | 在生成的 drop 文本中切换 schema 限定或带引号名称。 |

Compact 需要可写数据库。检查、优化和行数需要已打开的数据库。项目保存需要已打开、以文件为后端的数据库；关闭项目需要关联的项目文件。存在未写入的更改时 Save Database As 不可用。不可用的动作会以 `can't run now` 失败。`pick`、`alias` 和 `ok` 在没有对应对话框时会失败。与数据库对话框的布尔别名不同，工具 `pick` 只接受 `on` 或 `off`。没有工具对话框时 `cancel` 无副作用。

检查 `block.structure.tools.tasks`、`.compact` 和 `.attach` 以了解工作和对话框；`.compact` 列出 Compact 提供的 schema，而不仅仅是已勾选的。`block.project`、`.path`、`.dirty` 和 `.structure.objects` 反映项目、文件和附着操作。检查、优化和 `row-counts` 会打开 Execute 标签页；检查 `block.execute.tabs[].results` 以获取其输出。Drop 文本偏好设置没有专门的状态字段。

## 另见

- [Scripts](index.md)：运行、时序、fixture 和共享语法。
- [Harness Commands](harness.md)：确认对话框、输入和捕获。
- [Control Commands](control.md)：检查状态、树和布局。
- [Files Pane](files.md)：从列表打开数据库文件。
- [Debugging](../guides/debugging.md)：从脚本驱动窗口。
