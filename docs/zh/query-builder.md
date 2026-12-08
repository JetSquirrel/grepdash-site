---
title: "查询构建器：不写 SQL 也能做看板面板"
description: "用 builder 块描述 GrepDash 面板的查询：list、aggregate、trend 三种模式，聚合函数，过滤运算符，时间分桶和示例。"
---

# 查询构建器

`builder` 块用表、列、聚合、分组和过滤条件来描述面板的查询。SQL 由 GrepDash 生成，看板的时间过滤和[变量](/zh/dashboards#variables)也会一起带上。它参照 GreptimeDB Grafana 数据源的构建器设计，所以[从 Grafana 导入](/zh/grafana-import)的看板能保留原来的构建器查询。

```hcl
panel "cpu" {
  type = "timeseries"
  builder {
    table      = "host_stats"
    time       = "greptime_timestamp"   # 按看板的时间范围过滤
    mode       = "trend"                # list、aggregate 或 trend
    bucket     = "auto"                 # auto、一个时长（5m），或 minute hour day week month quarter year
    aggregates = ["avg(cpu)", "p99(latency_ms) as p99", { fn = "count" }]
    group_by   = ["host"]
    filters    = [{ column = "host", op = "=", value = "$host" }, { column = "dc", op = "in", value = ["us", "eu"] }]
    order_by   = ["p99 desc"]
    limit      = 0                      # 不限
    legend     = "{{host}}"
  }
}
```

`builder` 块可以代替 `promql`、`sql` 或 `query` 块。一个面板里可以同时放多个 `builder` 块和 `query` 块。在编辑器里点 **Add panel → Builder panel (no SQL)** 会插入一个示例。

## 属性 {#attributes}

| 属性 | 含义 |
| --- | --- |
| `table` | 必填。表名，或 `database.table` |
| `time` | 时间列。按它把行过滤到看板的时间范围内，`trend` 模式也按它分桶 |
| `mode` | `list`、`aggregate` 或 `trend`，见[模式](#modes) |
| `bucket` | 仅用于 `trend`。`auto`（默认）、一个时长或一个日历单位，见[分桶](#buckets) |
| `columns` | 仅用于 `list`。要显示的列，为空时显示全部 |
| `aggregates` | 聚合函数，见[聚合](#aggregates) |
| `group_by` | 用来把结果分组的列 |
| `filters` | 每一行都要满足的条件，见[过滤](#filters) |
| `order_by` | 由 `"column"` 或 `"column desc"` 组成的列表，也可以写 `{ column = "x", desc = true }` |
| `limit` | 最多返回多少行；`0`（默认）表示不限 |
| `legend` | 序列名，和普通[查询](/zh/dashboards#legends)一样 |

## 模式 {#modes}

| 模式 | 返回 | 要求 |
| --- | --- | --- |
| `list` | 原样返回行；设了 `time` 时最新的在前 | 没有聚合，也没有 `group_by` |
| `aggregate` | 每组一行 | 至少一个聚合 |
| `trend` | 每组每个时间桶一行，最早的在前 | 至少一个聚合，并且设了 `time` |

不写 `mode` 时，GrepDash 这样选：

- 没有聚合：`list`；
- 有聚合，面板是 `timeseries` 或 `stat`，并且设了 `time`：`trend`；
- 其他情况：`aggregate`。

`trend` 查询默认不加 `LIMIT`，除非你自己设，因为行数限制会把所有序列一起截断。

## 聚合 {#aggregates}

聚合可以写成文本，`"avg(cpu)"` 或 `"avg(cpu) as cpu"`；也可以写成对象，`{ fn = "avg", column = "cpu", alias = "cpu" }`。`"count(*)"` 和 `{ fn = "count" }` 都是数行数。

| 函数 | SQL |
| --- | --- |
| `avg`、`min`、`max`、`sum`、`stddev` | 同名函数 |
| `count` | `count(column)`；不写列时为 `count(*)` |
| `count_distinct` | `count(DISTINCT column)` |
| `p50`、`p90`、`p95`、`p99` | `approx_percentile_cont(column, 0.50)`，依此类推 |

不写别名时，结果列名为 `函数_列名`，比如 `avg_cpu`；`count(*)` 的结果列名为 `count`。

## 过滤 {#filters}

过滤条件写作 `{ column = "host", op = "=", value = "web-1" }`。不写 `op` 时为 `=`。数字和布尔值原样写入，文本会加引号。值里可以引用变量，比如 `"$host"`。

| 运算符 | SQL |
| --- | --- |
| `=` `!=` `<` `<=` `>` `>=` | 对应的比较 |
| `in`、`not in` | `IN (…)`、`NOT IN (…)`。值是列表或变量 |
| `like`、`not like` | `LIKE`、`NOT LIKE`，模式由你来写 |
| `contains` | `LIKE '%value%'`，值里的 `%` 和 `_` 按字面匹配 |
| `matches` | `matches_term(column, 'value')`，即 GreptimeDB 的全文词项匹配 |
| `is null`、`is not null` | `IS NULL`、`IS NOT NULL`。不需要值 |
| `is empty`、`is not empty` | `= ''`、`!= ''`。不需要值 |

空列表配 `in` 时什么都不匹配，配 `not in` 时匹配全部。变量是多选时，`{ column = "host", op = "in", value = "$host" }` 会展开成选中的那些值。

## 分桶 {#buckets}

| `bucket` | 时间分组方式 |
| --- | --- |
| `auto` | 看板的步长：`$__timeGroup(time, $__interval)` |
| 一个时长：`30s`、`5m`、`1h`、`1d`、`1w` | `date_bin('5 minutes'::INTERVAL, time)` |
| `minute`、`hour`、`day`、`week`、`month`、`quarter`、`year` | `date_trunc('day', time)` |

日历单位的桶从该单位的起点开始，和 [GreptimeDB Metabase 驱动](https://github.com/GreptimeTeam/greptimedb-metabase-driver)的分组方式一致。每周从周一开始。

## 编辑器报告的问题 {#problems}

编辑器会按行列出构建器的错误，例如：

- `table is required`
- `trend mode needs time, the column to bucket`
- `aggregate mode needs at least one aggregate`
- `aggregates need mode = "aggregate" or "trend"`
- `p99 needs a column`
- `filter on host (in) takes a list, or a variable`

## 示例 {#examples}

### 各主机 CPU 随时间变化

```hcl
panel "cpu" {
  title = "CPU by host"
  type  = "timeseries"
  unit  = "percent"
  builder {
    table      = "host_stats"
    time       = "greptime_timestamp"
    aggregates = ["avg(cpu)"]
    group_by   = ["host"]
    legend     = "{{host}}"
  }
}
```

这里没写 `mode`：有聚合、有 `time`，面板又是 `timeseries`，所以是 `trend`。GrepDash 执行的是：

```sql
SELECT $__timeGroup("greptime_timestamp", $__interval) AS "time", "host", avg("cpu") AS "avg_cpu"
FROM "host_stats"
WHERE $__timeFilter("greptime_timestamp")
GROUP BY 1, 2
ORDER BY "time"
```

### 各服务的日志行数

```hcl
panel "lines" {
  type = "bar"
  builder {
    table      = "app_logs"
    time       = "ts"
    aggregates = ["count(*) as lines"]
    group_by   = ["service"]
    order_by   = ["lines desc"]
  }
}
```

`bar` 面板的默认模式是 `aggregate`：每个服务一行，`service` 作为条形的标签，`lines` 决定条形长度。

### 最近的错误和警告

```hcl
panel "errors" {
  type = "logs"
  builder {
    table   = "app_logs"
    time    = "ts"
    columns = ["ts", "level", "service", "message"]
    filters = [{ column = "level", op = "in", value = ["error", "warn"] }]
    limit   = 200
  }
}
```

没有聚合，所以是 `list`。执行的是：

```sql
SELECT "ts", "level", "service", "message"
FROM "app_logs"
WHERE $__timeFilter("ts")
  AND "level" IN ('error', 'warn')
ORDER BY "ts" DESC
LIMIT 200
```

### 每天的峰值

```hcl
builder {
  table      = "http_latency_ms"
  time       = "greptime_timestamp"
  mode       = "trend"
  bucket     = "day"
  aggregates = ["max(p99)"]
  group_by   = ["host"]
}
```

分桶为 `date_trunc('day', "greptime_timestamp")`：每台主机每天一行。
