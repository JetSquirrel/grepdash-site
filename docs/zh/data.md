---
title: "数据：表、SQL、写入、Pipeline 与 Flow"
description: "GrepDash 的 Data 页：浏览表和 DDL，在多标签页里执行 SQL 并查看历史，写入行协议或日志，编辑和试运行 pipeline，管理 Flow。"
---

# 数据

**Data**（数据）页有五个标签页：**Tables**、**SQL**、**Write**、**Pipelines** 和 **Flows**。它们操作的都是顶栏里选中的连接和数据库。其他页面也会替你打开这些标签页：来自 Logs、Traces、任务或 Flow 的查询会在 **SQL** 里打开，任务结果上的按钮会打开对应的标签页。

## 表 {#tables}

左侧面板列出当前数据库里的表，以及每张表的引擎和大致行数。在 **Filter tables** 里输入文字可以缩小列表，点刷新按钮可以重新读取。

点一张表查看详情：

| 标签页 | 显示内容 |
| --- | --- |
| **Columns**（列） | 每一列的名称、类型、语义类型（TIMESTAMP、TAG 或 FIELD）、键、是否可空和默认值。时间索引列和 tag 列带颜色标记 |
| **Data**（数据） | 最新的若干行，按时间索引排序。行数取[设置](/zh/settings#preview-size)里的预览行数，默认 100。**Copy** 复制这些行 |
| **DDL** | 表的 `CREATE TABLE` 语句 |

标签页上方的按钮：

- **Query table**：在新的 **SQL** 标签页里打开预览查询并执行。
- **Explore logs**：在[日志页](/zh/metrics-logs-traces#logs)打开这张表。表里有名为 `message`、`msg`、`body`、`log` 之类的文本列时才会出现。
- 复制按钮：复制表名。

## SQL {#sql}

一个带多标签页、结果区、表结构浏览和历史记录的 SQL 编辑器。

### 执行查询

| 操作 | 按钮 | 快捷键 |
| --- | --- | --- |
| 执行编辑器里的 SQL；有选中文本时只执行选中部分 | **Run** | `Ctrl+Enter` / `Cmd+Enter` |
| 显示执行计划 | **Explain** | `Ctrl+Shift+Enter` / `Cmd+Shift+Enter` |
| 执行并显示时间花在哪里 | 图表按钮（`EXPLAIN ANALYZE`） | |
| 停止正在执行的查询 | **Cancel** | |
| 新建标签页 | **+** | `Ctrl+T` / `Cmd+T` |

执行前会去掉末尾的 `;`。用 `;` 分隔的多条语句会一起执行，每条的结果各占一个标签页：**Result 1**、**Result 2** 等，并显示行数或 `affected`（受影响行数）。

标签页和其中的 SQL 保存在本机，下次打开 GrepDash 时还在。

### 结果

- **Table**：显示结果行。大整数（比如纳秒时间戳和 id）保留全部位数。
- **Chart**：结果里有时间列和数值列时出现。每个数值列画成一条序列，并按文本列拆分。
- **Copy**：把结果复制为 CSV、TSV（适合粘贴到电子表格）、JSON 或 Markdown 表格。
- `EXPLAIN` 的结果以文本形式显示执行计划。

结果下方的状态栏显示行数和 GreptimeDB 的耗时。

### Schema 与 History

侧边面板有两个视图：

- **Schema**（表结构）：列出各张表及其列和列类型。选一张表，会新开一个标签页，填入预览查询并执行。选一列，会在光标处插入带引号的列名。
- **History**（历史）：列出最近 100 条查询，包括执行时间、数据库、耗时和是否失败。点一条会把它放进当前标签页。**Clear** 清空列表。

## 写入 {#write}

有两种写入方式。都可以粘贴文本，也可以用 **Load file…** 载入最大 16 MB 的文件。

### InfluxDB 行协议

粘贴这样的行：

```text
cpu,host=web-1 usage=42.5 1764230400000
```

选择时间戳的 **Precision**（精度）：`s`、`ms`、`us` 或 `ns`。点 **Write**。GrepDash 会告诉你写入了多少行；**Query it** 会在 **SQL** 里打开 `SHOW TABLES;`。**Insert sample** 会填入几行 `room_climate` 示例数据。

### 通过 pipeline 写日志

| 字段 | 含义 |
| --- | --- |
| **Table** | 写入哪张表，默认 `ingested_logs` |
| **Pipeline** | 内置 pipeline（`greptime_identity`、`greptime_trace_v1`）或你自己的 pipeline |
| **Format** | **NDJSON**、**JSON array** 或 **Plain text** |

点 **Write**。GrepDash 会告诉你写入了多少行；**Query it** 会在 **SQL** 里打开这张表。**Insert sample** 会填入三条日志记录，并选中 `greptime_identity`，它会把每个 JSON 字段保留为一列。

## Pipeline {#pipelines}

Pipeline 是 GreptimeDB 在写入日志时对其解析和转换的机制。

左侧面板列出你的 pipeline，上方有 **Filter** 和 **New**；内置的 pipeline 列在 **Built in** 下面。点一个 pipeline 打开它的 YAML。

- **New**：从一个带注释的示例 pipeline 开始。起个名字，编辑 YAML，然后点 **Create**。
- **Save version**：把改动保存为一个新版本。名字旁边的标记显示版本号；有未保存的改动时显示 **unsaved**。
- 垃圾桶按钮：确认后删除该 pipeline 的最新版本。在它重新存在之前，指定这个 pipeline 的写入都会失败。
- 写入按钮：打开 **Write** 并选好这个 pipeline。

**Try it on sample data**（用示例数据试一试）接受 JSON、NDJSON 或文本行。**Run** 显示 pipeline 将会写入的行。不会写入任何数据。

## Flow {#flows}

Flow 根据一个查询，随着新数据到达持续更新一张 sink 表。这个标签页列出当前数据库里的 Flow。

选中一个 Flow 后，GrepDash 显示它的源表、sink 表、**Expire after**（过期时间）、创建时间、上次运行时间和 SQL 定义。

- **Flush**：执行 `ADMIN FLUSH_FLOW`，立即计算待处理的数据。
- **Drop**：确认后删除这个 Flow。sink 表和其中的数据会保留。
- **Query sink**：在 **SQL** 里打开 sink 表。

**New flow** 会在 **SQL** 里打开一个 `CREATE FLOW` 模板，但不执行。在那里修改后再执行。[按时间聚合](/zh/tasks#aggregate-over-time)任务会替你写好一个 Flow。
