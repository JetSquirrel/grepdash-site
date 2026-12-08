---
title: "GrepDash HCL 看板格式参考"
description: "用 HCL 编写 GrepDash 看板：dashboard、variable、row、panel 块，面板类型与属性，宏，变量与多选格式，文件夹，以及可拖动面板的编辑器。"
---

# 用 HCL 写看板

GrepDash 的看板就是一段 HCL 文本：一个 `dashboard` 块，里面是变量和一行行面板，每个面板用 PromQL 或 SQL 查询。HCL 本身就是看板。你可以直接改文本，也可以拖动面板，让 GrepDash 把改动写回 HCL。你可以复制它、放进代码仓库，也可以让 AI 助手来写，再[校验一遍](/zh/mcp#tools)。

```hcl
dashboard "service-overview" {
  title      = "Service overview"
  time_range = "1h"            # 5m 15m 30m 1h 3h 6h 12h 24h 2d 7d 30d
  refresh    = "30s"           # off 5s 10s 30s 1m

  variable "host" {
    query = "SELECT DISTINCT host FROM host_stats ORDER BY host"
    multi = true
    all   = true
  }

  row "Golden signals" {
    panel "p99" {
      title      = "p99 latency"
      type       = "stat"
      width      = 6             # 共 24 列
      height     = 4             # 每行 30 点
      unit       = "ms"
      thresholds = [{ value = 250, color = "#e34948" }]
      promql     = "max(http_latency_ms{__field__=\"p99\", host=~\"$host\"})"
    }

    panel "cpu" {
      type = "timeseries"
      sql  = <<-SQL
        SELECT date_bin('$__interval'::INTERVAL, greptime_timestamp) AS t, host, avg(cpu) AS cpu
        FROM host_stats
        WHERE $__timeFilter(greptime_timestamp) AND host = '$host'
        GROUP BY 1, 2 ORDER BY 1
      SQL
    }
  }
}
```

## 语法 {#syntax}

GrepDash 支持看板用得到的那部分 HCL：

- 带标签的块：`panel "cpu" { … }`
- 属性：`title = "CPU"`
- 双引号字符串，支持 `\n`、`\t`、`\"`、`\\` 和 `\uXXXX` 转义
- 长文本用 heredoc：`<<SQL … SQL`，或用 `<<-SQL … SQL` 去掉公共缩进
- 数字、`true`、`false`、`null`、列表 `[…]` 和对象 `{ key = value }`
- 注释：`#`、`//` 和 `/* … */`

字符串按原样读取。字符串里的 `${host}` 是 GrepDash 的[变量](#variables)，不是 HCL 插值，查询执行时由 GrepDash 替换。不支持 HCL 的函数和运算符。

## dashboard 块 {#dashboard}

每个看板有且只有一个 `dashboard` 块，块的标签就是看板的 id。

| 属性 | 默认值 | 含义 |
| --- | --- | --- |
| `title` | 标签 | 显示在列表里和面板上方 |
| `description` | 无 | 显示在列表里 |
| `tags` | 无 | 字符串列表，显示在列表里 |
| `time_range` | `"1h"` | `5m`、`15m`、`30m`、`1h`、`3h`、`6h`、`12h`、`24h`、`2d`、`7d`、`30d` 之一 |
| `refresh` | `"off"` | `off`、`5s`、`10s`、`30s`、`1m` 之一 |

块里可以放 `variable`、`row` 和 `panel`。不在任何 row 里的面板排在最前面，归入一个没有标题的行。

## 行 {#rows}

```hcl
row "Hosts" {
  collapsed = true
  panel "cpu" { … }
}
```

行的标签就是行标题。`collapsed = true` 表示默认折叠。点行标题可以折叠或展开。

面板在 24 列的网格里从左到右排，一行排满就换行，顺序和书写顺序一致。

## 面板 {#panels}

面板的标签就是它的 id，同一个看板里 id 不能重复。

| 属性 | 默认值 | 含义 |
| --- | --- | --- |
| `title` | id，其中 `_` 和 `-` 换成空格 | 显示在面板顶部 |
| `type` | `"timeseries"` | `timeseries`、`stat`、`table`、`logs`、`bar` 或 `text` |
| `width` | 12（stat 为 6） | 占 24 列中的几列，1 到 24 |
| `height` | 8（stat 为 4） | 高度，以 30 点为一行，2 到 40 |
| `description` | 无 | 显示为信息图标上的提示 |
| `unit` | 无 | 数值的显示单位，例如 `percent`、`ms`、`s`、`bytes`、`reqps`、`ops`、`short` |
| `decimals` | 无 | 小数位数，0 到 10 |
| `min`、`max` | 无 | 时序图的 y 轴范围 |
| `stacked` | `false` | 为 `true` 时填充每条序列下方的面积 |
| `thresholds` | 无 | 阈值列表，形如 `{ value = 90, color = "#e34948" }` |
| `content` | 无 | `text` 面板的文字 |
| `histogram` | `false` | 用于 `logs` 面板：在日志上方显示按级别统计的日志量 |
| `promql`、`sql` | 无 | 面板的单个查询，见[查询](#queries) |
| `legend` | 无 | `promql` 或 `sql` 的序列名，见[图例](#legends) |

### 面板类型 {#panel-types}

| 类型 | 显示内容 |
| --- | --- |
| `timeseries` | 随时间变化的折线。阈值画成水平线。有多条序列时显示图例 |
| `stat` | 一个数字：第一条序列的最新值，或者 SQL 结果第一行里的第一个数值。数据点多于一个时，背后会画一条迷你趋势线。数字的颜色取它达到的最高阈值的颜色 |
| `table` | SQL 结果的各行。PromQL 结果则每条序列一行，显示最新值 |
| `logs` | 把 SQL 结果当作日志显示。时间、级别、消息、服务和 trace 列按列名识别，规则和[日志页](/zh/metrics-logs-traces#logs)一样 |
| `bar` | 横向条形图。PromQL 取每条序列的最新值；SQL 用第一个文本列作标签、第一个数值列作长度（取前 50 行）。条形使用阈值颜色 |
| `text` | 显示 `content` 属性，不需要查询 |

一个面板最多画 30 条序列。

### 查询 {#queries}

除了 `text`，每个面板都需要查询。单个查询直接写成属性：

```hcl
promql = "sum(rate(http_requests_total[$__rate_interval]))"
# 或
sql = "SELECT count(*) FROM app_logs WHERE $__timeFilter(ts)"
```

一个面板要放多个查询时，重复写 `query` 块。每个块里写 `promql` 或 `sql` 之一，`legend` 可选：

```hcl
panel "latency" {
  type = "timeseries"
  unit = "ms"
  query {
    promql = "avg(http_latency_ms{__field__=\"p50\", host=~\"$host\"})"
    legend = "p50"
  }
  query {
    promql = "avg(http_latency_ms{__field__=\"p99\", host=~\"$host\"})"
    legend = "p99"
  }
}
```

不想写 SQL，可以用 `builder` 块描述查询，见[查询构建器](/zh/query-builder)。

PromQL 按看板的时间范围做区间查询。有多个数值字段的表，在 PromQL 里写成 `table{__field__="column"}`。

SQL 画时序图时，GrepDash 会找出时间列，把每个数值列画成一条序列，并按文本列拆分。

### 图例 {#legends}

`legend` 用来给查询的序列命名。<code v-pre>{{label}}</code> 取 PromQL 标签的值，或者取用来拆分序列的 SQL 列的值：

```hcl
query {
  promql = "sum by (route) (rate(http_requests_total[$__rate_interval]))"
  legend = "{{route}}"
}
```

## 变量 {#variables}

`variable` 块会在面板上方加一个下拉菜单。块的标签就是查询里引用的变量名。

```hcl
variable "host" {
  label   = "Host"
  query   = "SELECT DISTINCT host FROM host_stats ORDER BY host"
  multi   = true
  all     = true
  default = ["web-1", "web-2"]
}
```

变量的候选值只能来自下面的某一种来源：

| 来源 | 候选值 |
| --- | --- |
| `values = ["a", "b"]` | 列出的这些值 |
| `query = "SELECT …"` | SQL 结果的第一列 |
| `promql = "label_values(up, host)"` | 某个标签的取值，写作 `label_values(metric, label)` 或 `label_values(label)` |
| `databases = true` | 当前连接的所有数据库，不含系统库 |
| `tables = true` | 当前数据库的所有表 |
| `columns = "host_stats"` | 某张表的列名；写成 `"db.table"` 可以指定其他数据库 |
| `table = "host_stats"` 加 `column = "host"` | 某一列的去重值，最多 1000 个 |

其他属性：

| 属性 | 含义 |
| --- | --- |
| `label` | 菜单的标签。不写则显示 `$name` |
| `all` | 增加一个 **All** 选项 |
| `multi` | 允许多选 |
| `default` | 初始选中的值；`multi = true` 时写成列表。不写则选第一个候选值，`all = true` 时选 **All** |

变量名只能用字母、数字和 `_`。

### 引用变量 {#variable-references}

在查询里写 `$host`、`${host}` 或 `[[host]]`。

- **SQL 里**，值按原样插入，单引号会被双写转义，所以要放在字面量里：`host = '$host'`。
- **PromQL 里**，值插在标签匹配器里：`host=~"$host"`。

选中 **All** 时：

- SQL 里，和变量比较的条件（`host = '$host'`）变成 `TRUE`，相当于从过滤条件中去掉；单独的 `$host` 变成空；
- PromQL 里，变量变成 `.*`，`=` 匹配器变成 `=~`。

`multi = true` 且选了多个值时：

- SQL 里，`host = '$host'` 变成 `host IN ('web-1', 'web-2')`，`!=` 变成 `NOT IN`；
- PromQL 里，`host="$host"` 变成 `host=~"(web-1|web-2)"`，每个值都会按正则转义。

想自己控制格式，在冒号后面写格式名：`${host:csv}`。

| 格式 | `web-1` 和 `web-2` 变成 |
| --- | --- |
| `csv` | `web-1,web-2` |
| `pipe` | `web-1\|web-2` |
| `regex` | `(web-1\|web-2)`，值已转义 |
| `sqlstring`、`singlequote` | `'web-1','web-2'` |
| `doublequote` | `"web-1","web-2"` |
| `json` | `["web-1","web-2"]` |
| `text` | `web-1 + web-2` |
| `raw` | `web-1,web-2` |

## 宏 {#macros}

宏把看板的时间范围和步长代入查询。步长等于时间范围分成约 240 个点，最少 1 秒。

### SQL {#sql-macros}

| 宏 | 展开为 |
| --- | --- |
| `$__timeFilter(col)` | `col >= <起点> AND col <= <终点>` |
| `$__timeFrom()`、`$__timeTo()` | 起点和终点，写作 `to_timestamp_millis(…)` |
| `$__timeGroup(col, $__interval)` | `date_bin('<步长> seconds'::INTERVAL, col)` |
| `$__interval` | 步长，写作 `<n> seconds` |
| `$__interval_ms` | 步长的毫秒数 |
| `$__unixEpochFrom()`、`$__unixEpochTo()` | 起点和终点的 Unix 秒数 |

GrepDash 也认识 [GreptimeDB Grafana 数据源](https://github.com/GreptimeTeam/greptimedb-grafana-datasource)的宏，所以那边的查询拿过来不用改：

| 宏 | 展开为 |
| --- | --- |
| `$__timeFilter_ms(col)` | 同 `$__timeFilter(col)` |
| `$__dateFilter(col)` | `col` 介于起止日期（UTC）之间 |
| `$__dateTimeFilter(date, time)`，或 `$__dt(date, time)` | 对 `date` 加日期过滤，对 `time` 加时间过滤 |
| `$__fromTime`、`$__toTime` | 起点和终点，写作 `to_timestamp_millis(…)` |
| `$__timeInterval(col)` | `date_bin('<步长> seconds'::INTERVAL, col)` |
| `$__interval_s` | 步长的秒数 |
| `$__conditionalAll(condition, $var)` | 变量为 **All** 或没有值时展开为 `1=1`，否则为该条件 |

### PromQL {#promql-macros}

| 宏 | 展开为 |
| --- | --- |
| `$__interval` | 步长，例如 `15s` 或 `1m` |
| `$__interval_ms` | 步长的毫秒数 |
| `$__rate_interval` | 四倍步长，最少 `1m` |
| `$__range` | 整个时间范围，例如 `1h` |
| `$__range_s` | 时间范围的秒数 |

## 使用看板 {#working}

### 列表与文件夹 {#folders}

**Dashboards** 页列出所有看板，显示描述、面板数、标签和最后修改时间。第一次打开 GrepDash 时，列表里有一个示例 **Service overview**。

- **New** 打开编辑器，带一个小看板作为起点。
- **Import Grafana** 把 Grafana 看板的 JSON 转成 HCL，见[从 Grafana 导入](/zh/grafana-import)。
- **New folder** 在当前文件夹里新建子文件夹，可以多层嵌套。新建和导入的看板会保存在当前所在的文件夹。
- 看板那一行末尾的文件夹按钮可以把它移到别的文件夹。

看板保存在本机，不存进 GreptimeDB。每个看板查询的是顶栏里当前选中的连接和数据库。

### 查看 {#viewing}

面板上方依次是变量菜单、时间范围、自动刷新（**Auto refresh off**，或每 5s、10s、30s、1m 刷新一次）和 **Refresh now**。时间范围和刷新间隔的初始值来自看板的 `time_range` 和 `refresh`。

**Edit** 打开编辑器。**⋯** 菜单里有 **Copy HCL**、**Duplicate** 和 **Delete…**。删除会把看板从本机移除，想留着的话先复制 HCL。

### 编辑 {#editing}

编辑器一次显示一个视图，用工具栏里的 **Graph** 和 **Code** 切换：

- **Graph**（编辑器打开时的视图）用实时数据画出看板，你可以用鼠标摆放面板。
- **Code** 显示 HCL。

两者是同一个看板：在一边做的改动，切到另一边时就在那里。

#### 在 Graph 视图里摆放面板 {#graph-view}

- **移动**：按住面板的标题栏拖动。放在另一个面板的左半边，就落在它前面；放在右半边，就落在它后面。放在某一行的标题上，就放到那一行的末尾。用键盘时，聚焦标题栏，按 `Alt+←` 或 `Alt+→` 向前或向后移动一格，可以跨行。
- **调整大小**：拖动面板右下角。宽度按 24 列对齐，高度按 30 点一行对齐，范围同 [`width` 和 `height`](#panels)。手机大小的窗口里不显示这个把手。
- **删除**：点面板标题栏里的 **×**。
- **撤销**：**Undo** 一步一步撤回这些改动。

每个改动都会立刻以一次小的文本编辑写进 HCL：移动会搬动面板的块（连同它上方紧挨着的注释），调整大小会设置 `width` 和 `height`，删除会去掉这个块。文件的其他部分保持你写的样子，注释也不会丢。每次改动都有提示，比如 **Moved p99 latency** 或 **cpu: 12 of 24 columns wide, 8 high**。

HCL 有错误时，Graph 视图显示 **The dashboard shows once its HCL reads**，给出第一个错误，并提供 **Show the code**，在出错的行打开 Code 视图。

#### 问题与保存 {#problems}

两个视图下方都会按行列出问题：错误，比如缺少查询或数值越界；警告，比如未知属性。点一个问题，会打开 Code 视图并把光标放到对应行。没有问题时显示 **No problems**。

有错误时 **Save** 不会保存，并提示第一个错误。警告不影响保存。

#### 工具栏 {#toolbar}

- **Add panel**：在看板末尾追加一个模板面板，按类型命名（`timeseries_1`、`stat_1` 等）。模板有 **Timeseries panel**、**Stat panel**、**Table panel**、**Logs panel**、**Bar panel**、**Text panel** 和 **Builder panel (no SQL)**。
- **Graph** 和 **Code**。
- **Undo**，在 Graph 视图里。
- **Format**，在 Code 视图里：把 HCL 重新排成标准格式，注释会被删掉。
- **Copy HCL**。
- **Cancel** 和 **Save**。

GrepDash 0.1.0 的编辑器是 HCL 和看板左右并排；Graph 和 Code 视图从之后的版本开始提供。
