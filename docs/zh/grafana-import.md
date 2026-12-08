---
title: "把 Grafana 看板导入 GrepDash"
description: "把 Grafana 看板的 JSON 模型转成 GrepDash HCL：哪些会保留（面板、查询、变量、构建器查询），哪些会被列为未导入。"
---

# 从 Grafana 导入

GrepDash 可以把 Grafana 看板的 JSON 模型转成[看板 HCL](/zh/dashboards)。PromQL 和 SQL 面板都能保留，用 [GreptimeDB Grafana 数据源](https://github.com/GreptimeTeam/greptimedb-grafana-datasource)做的看板也一样。转不过来的部分会逐条列出，方便你知道要改哪里。

## 导入看板 {#import}

1. 在 Grafana 里复制看板的 JSON：**Dashboard settings → JSON Model**，或者用导出的文件。把模型包在 `dashboard` 键里的导出文件也可以。
2. 在 GrepDash 里打开 **Dashboards**，点 **Import Grafana**。
3. 粘贴 JSON，或者点 **Load file…** 打开一个 `.json` 文件。
4. 点 **Import**。

GrepDash 会把新看板保存在当前文件夹，并在编辑器里打开。提示信息会说明导入了多少个面板、略过了多少个。HCL 上方有一个以 **Imported from Grafana. Not carried over:** 开头的列表，逐条列出没导进来的内容。

之后 HCL 就随你改了。[MCP 服务](/zh/mcp#tools)里的 `import_grafana_dashboard` 工具做的是同样的导入。

## 会保留的内容 {#carried-over}

### 看板

| Grafana | GrepDash |
| --- | --- |
| 标题、描述、标签 | `title`、`description`、`tags` |
| `uid`（或标题） | 看板 id |
| 时间范围，例如 `now-6h` | GrepDash 提供的最接近的 `time_range` |
| 刷新间隔 | `5s`、`10s`、`30s`、`1m` 中最接近的一个，或 `off` |
| 行，包括折叠的行 | `row` 块，带 `collapsed = true` 和其中的面板 |
| 面板位置 | 按阅读顺序排列面板：先从上到下，再从左到右 |
| 网格宽度和高度 | `width` 和 `height`，限制在 1–24 和 2–40 之间 |

Grafana 5 之前的看板把面板放在带 `span` 的 `rows` 里，也能读取。

### 面板

| Grafana 面板 | GrepDash `type` |
| --- | --- |
| `timeseries`、`graph` | `timeseries` |
| `stat`、`singlestat`、`gauge` | `stat` |
| `table`、`table-old` | `table` |
| `barchart`、`bargauge`、`piechart`、`grafana-piechart-panel` | `bar` |
| `logs` | `logs` |
| `text` | `text`，连同内容 |

每个面板保留标题、描述、小数位数、最小值和最大值。堆叠方式为 normal 的变成 `stacked = true`。`timeseries` 和 `stat` 面板的阈值会保留，Grafana 的命名颜色会换成十六进制颜色。

会保留的单位：`percent`、`percentunit`、`ms`、`s`、`ns`、`bytes`、`decbytes`、`bits`、`reqps`、`ops`、`short` 和 `none`。另外，`dtdurationms` 变成 `ms`，`dtdurations` 变成 `s`，`bps` 变成 `bits`，`Bps` 变成 `decbytes`，`rps` 变成 `reqps`，`opm` 变成 `ops`。

### 查询

面板里每个可见的查询都会变成 GrepDash 的一个查询：

- PromQL 的 `expr` 变成 `promql`；
- `rawSql`、`sql`，或含有 `SELECT` 的 `query` 变成 `sql`；
- 图例格式变成 `legend`，Grafana 的 `__auto` 除外。

隐藏的查询会被跳过。

### GreptimeDB 数据源的构建器查询

在 GreptimeDB 数据源构建器里做的查询，会变成一个 [`builder` 块](/zh/query-builder)：表（连同数据库）、模式、列、聚合、分组、过滤、排序和行数限制都会保留。标记为时间的列变成 `time`，**WITH IN DASHBOARD TIME RANGE** 过滤所用的列也变成 `time`。`@@` 运算符变成 `matches`。

以下两种情况会退回使用该查询的原始 SQL，并附一条说明：

- 用 OR 连接的过滤条件，GrepDash 的构建器不支持；
- GrepDash 没有对应运算符的过滤条件。

构建器查询里有 GrepDash 不认识的聚合，或者转出来不是合法的 GrepDash 构建器时，也会退回原始 SQL，但不附说明。

### 变量

| Grafana 变量 | GrepDash 变量 |
| --- | --- |
| Custom | `values`，按逗号拆分；`label : value` 形式的取 value |
| Constant、Text box | 只有一个值的 `values` |
| 使用 `label_values(…)` 的 Query | `promql` |
| 使用 `SELECT` 的 Query | `query` |
| GreptimeDB 数据源：数据库、表、列、列值 | `databases`、`tables`、`columns`、`table` 和 `column` |

每个变量保留它的标签、**Include All option**（变成 `all`）、多选设置（变成 `multi`）和当前选中的值（变成 `default`）。

## 列为未导入的内容 {#not-carried-over}

| 未导入 | 说明的大意 |
| --- | --- |
| 上表以外的面板类型，比如插件面板 | 不支持该面板类型，已略过 |
| Loki、Elasticsearch、InfluxDB、CloudWatch、Tempo 和 Jaeger 查询 | GreptimeDB 没有对应的查询，请改写成 SQL 或 PromQL |
| 没剩下 PromQL 或 SQL 查询的面板 | 没有可导入的查询 |
| 空查询 | 已略过 |
| 其他单位 | 按普通数字显示 |
| Interval 变量 | 请用 `$__interval`，GrepDash 会根据时间范围选步长 |
| Data source 和 Ad hoc filters 变量 | 不需要：GrepDash 查询的是自己的连接 |
| 其他变量类型 | 不支持 |
| GrepDash 读不懂的 Query 变量 | 保留为固定值 |
| 指定了数据库的表变量 | 改为列出看板所用数据库里的表 |
| 注释（Annotations） | 已略过 |
| 看板链接 | 已略过 |

`timeseries` 和 `stat` 以外的面板类型上的阈值会直接丢弃，不附说明。

## 导入失败时 {#errors}

| 提示 | 原因 |
| --- | --- |
| **Not JSON: …** | 粘贴的文本不是合法的 JSON |
| **No panels: this is not a Grafana dashboard's JSON** | JSON 里没有 `panels` 或 `rows` |
