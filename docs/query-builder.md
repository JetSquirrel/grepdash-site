---
title: "Query builder: dashboard panels without SQL"
description: "Describe a GrepDash panel's query with a builder block: list, aggregate and trend modes, aggregates, filter operators, time buckets and examples."
---

# Query builder

A `builder` block describes a panel's query by table, columns, aggregates, grouping and filters. GrepDash writes the SQL, including the dashboard's time filter and [variables](/dashboards#variables). It follows the builder of the GreptimeDB Grafana datasource, so dashboards [imported from Grafana](/grafana-import) keep their builder queries.

```hcl
panel "cpu" {
  type = "timeseries"
  builder {
    table      = "host_stats"
    time       = "greptime_timestamp"   # filtered to the dashboard's range
    mode       = "trend"                # list, aggregate or trend
    bucket     = "auto"                 # auto, a duration (5m), or minute hour day week month quarter year
    aggregates = ["avg(cpu)", "p99(latency_ms) as p99", { fn = "count" }]
    group_by   = ["host"]
    filters    = [{ column = "host", op = "=", value = "$host" }, { column = "dc", op = "in", value = ["us", "eu"] }]
    order_by   = ["p99 desc"]
    limit      = 0                      # none
    legend     = "{{host}}"
  }
}
```

A `builder` block takes the place of `promql`, `sql` or a `query` block. A panel can hold several `builder` and `query` blocks. In the editor, **Add panel → Builder panel (no SQL)** inserts an example.

## Attributes {#attributes}

| Attribute | Meaning |
| --- | --- |
| `table` | Required. A table name, or `database.table` |
| `time` | The time column. Rows are filtered to the dashboard's time range on it, and `trend` buckets by it |
| `mode` | `list`, `aggregate` or `trend`; see [Modes](#modes) |
| `bucket` | `trend` only. `auto` (the default), a duration, or a calendar unit; see [Buckets](#buckets) |
| `columns` | `list` only. The columns to show; all when empty |
| `aggregates` | The aggregate functions; see [Aggregates](#aggregates) |
| `group_by` | Columns that split the result into groups |
| `filters` | Conditions that every row must meet; see [Filters](#filters) |
| `order_by` | A list of `"column"` or `"column desc"`, or `{ column = "x", desc = true }` |
| `limit` | The most rows; `0` (the default) means no limit |
| `legend` | The series names, as for any [query](/dashboards#legends) |

## Modes {#modes}

| Mode | Returns | Needs |
| --- | --- | --- |
| `list` | Rows as they are, newest first when `time` is set | No aggregates and no `group_by` |
| `aggregate` | One row per group | At least one aggregate |
| `trend` | One row per group and time bucket, oldest first | At least one aggregate, and `time` |

Without `mode`, GrepDash picks one:

- no aggregates: `list`;
- aggregates on a `timeseries` or `stat` panel with `time` set: `trend`;
- otherwise: `aggregate`.

A `trend` query has no `LIMIT` unless you set one, because a limit would cut across all its series.

## Aggregates {#aggregates}

Write an aggregate as text, `"avg(cpu)"` or `"avg(cpu) as cpu"`, or as an object, `{ fn = "avg", column = "cpu", alias = "cpu" }`. `"count(*)"` and `{ fn = "count" }` count rows.

| Function | SQL |
| --- | --- |
| `avg`, `min`, `max`, `sum`, `stddev` | The function of the same name |
| `count` | `count(column)`, or `count(*)` without a column |
| `count_distinct` | `count(DISTINCT column)` |
| `p50`, `p90`, `p95`, `p99` | `approx_percentile_cont(column, 0.50)` and so on |

Without an alias, the result column is named `function_column`, such as `avg_cpu`, or `count` for `count(*)`.

## Filters {#filters}

A filter is `{ column = "host", op = "=", value = "web-1" }`. Without `op`, it is `=`. Numbers and booleans are written as they are; text is quoted. A value can name a variable, such as `"$host"`.

| Operator | SQL |
| --- | --- |
| `=` `!=` `<` `<=` `>` `>=` | The comparison |
| `in`, `not in` | `IN (…)`, `NOT IN (…)`. The value is a list, or a variable |
| `like`, `not like` | `LIKE`, `NOT LIKE` with your pattern |
| `contains` | `LIKE '%value%'`, with `%` and `_` in the value matched literally |
| `matches` | `matches_term(column, 'value')`, GreptimeDB's full-text term match |
| `is null`, `is not null` | `IS NULL`, `IS NOT NULL`. No value |
| `is empty`, `is not empty` | `= ''`, `!= ''`. No value |

An empty list matches nothing with `in` and everything with `not in`. With a multi-value variable, `{ column = "host", op = "in", value = "$host" }` expands to the chosen values.

## Buckets {#buckets}

| `bucket` | Groups time with |
| --- | --- |
| `auto` | The dashboard's step: `$__timeGroup(time, $__interval)` |
| A duration: `30s`, `5m`, `1h`, `1d`, `1w` | `date_bin('5 minutes'::INTERVAL, time)` |
| `minute`, `hour`, `day`, `week`, `month`, `quarter`, `year` | `date_trunc('day', time)` |

Calendar buckets start at the beginning of the unit, as the [GreptimeDB Metabase driver](https://github.com/GreptimeTeam/greptimedb-metabase-driver) groups time. Weeks start on Monday.

## Problems the editor reports {#problems}

The editor lists builder mistakes by line, for example:

- `table is required`
- `trend mode needs time, the column to bucket`
- `aggregate mode needs at least one aggregate`
- `aggregates need mode = "aggregate" or "trend"`
- `p99 needs a column`
- `filter on host (in) takes a list, or a variable`

## Examples {#examples}

### CPU by host, over time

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

There is no `mode`: with an aggregate, `time` and a `timeseries` panel, it is `trend`. GrepDash runs:

```sql
SELECT $__timeGroup("greptime_timestamp", $__interval) AS "time", "host", avg("cpu") AS "avg_cpu"
FROM "host_stats"
WHERE $__timeFilter("greptime_timestamp")
GROUP BY 1, 2
ORDER BY "time"
```

### Log lines per service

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

On a `bar` panel the default mode is `aggregate`: one row per service, `service` labels the bars and `lines` sets their length.

### Recent errors and warnings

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

With no aggregates this is `list`. It runs:

```sql
SELECT "ts", "level", "service", "message"
FROM "app_logs"
WHERE $__timeFilter("ts")
  AND "level" IN ('error', 'warn')
ORDER BY "ts" DESC
LIMIT 200
```

### Daily peaks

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

The bucket is `date_trunc('day', "greptime_timestamp")`: one row per host and day.
