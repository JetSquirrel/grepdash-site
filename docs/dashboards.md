---
title: "GrepDash dashboards in HCL: format reference"
description: "Write GrepDash dashboards as HCL: dashboard, variable, row and panel blocks, panel types and attributes, macros, variables, folders and the live editor."
---

# Dashboards in HCL

A GrepDash dashboard is a block of HCL text: a `dashboard` block with variables and rows of panels, each panel with PromQL or SQL. The HCL is the dashboard. You edit it next to a live preview, and you can copy it, keep it in a repository, or have an AI assistant write it and [check it](/mcp#tools).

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
      width      = 6             # of 24 columns
      height     = 4             # rows of 30 points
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

## Syntax {#syntax}

GrepDash reads the part of HCL that dashboards need:

- blocks with labels: `panel "cpu" { … }`
- attributes: `title = "CPU"`
- strings in double quotes, with `\n`, `\t`, `\"`, `\\` and `\uXXXX` escapes
- heredocs for long text: `<<SQL … SQL`, or `<<-SQL … SQL` to remove the common indentation
- numbers, `true`, `false`, `null`, lists `[…]` and objects `{ key = value }`
- comments: `#`, `//` and `/* … */`

Strings are taken as written. `${host}` inside a string is a [GrepDash variable](#variables), not HCL interpolation; GrepDash replaces it when the query runs. HCL functions and operators are not supported.

## The dashboard block {#dashboard}

Each dashboard has exactly one `dashboard` block. Its label is the dashboard's id.

| Attribute | Default | Meaning |
| --- | --- | --- |
| `title` | the label | Shown in the list and above the panels |
| `description` | none | Shown in the list |
| `tags` | none | A list of strings, shown in the list |
| `time_range` | `"1h"` | One of `5m`, `15m`, `30m`, `1h`, `3h`, `6h`, `12h`, `24h`, `2d`, `7d`, `30d` |
| `refresh` | `"off"` | One of `off`, `5s`, `10s`, `30s`, `1m` |

Inside it go `variable`, `row` and `panel` blocks. Panels outside a row are shown first, in a row without a title.

## Rows {#rows}

```hcl
row "Hosts" {
  collapsed = true
  panel "cpu" { … }
}
```

A row's label is its title. With `collapsed = true` the row starts folded. Click a row's title to fold or unfold it.

Panels fill a row from left to right on a 24-column grid and wrap to the next line when a row is full. They appear in the order you write them.

## Panels {#panels}

A panel's label is its id. Ids must be unique in the dashboard.

| Attribute | Default | Meaning |
| --- | --- | --- |
| `title` | the id, with `_` and `-` read as spaces | Shown at the top of the panel |
| `type` | `"timeseries"` | `timeseries`, `stat`, `table`, `logs`, `bar` or `text` |
| `width` | 12 (stat: 6) | Columns of 24, from 1 to 24 |
| `height` | 8 (stat: 4) | Rows of 30 points, from 2 to 40 |
| `description` | none | Shown as a tooltip on an info icon |
| `unit` | none | How values are formatted, for example `percent`, `ms`, `s`, `bytes`, `reqps`, `ops` or `short` |
| `decimals` | none | Digits after the point, 0 to 10 |
| `min`, `max` | none | The y-axis range of a time series |
| `stacked` | `false` | `true` fills the area under each series |
| `thresholds` | none | A list of `{ value = 90, color = "#e34948" }` |
| `content` | none | The text of a `text` panel |
| `histogram` | `false` | On a `logs` panel, the log volume by level above the lines |
| `promql`, `sql` | none | The panel's one query; see [Queries](#queries) |
| `legend` | none | The series name for `promql` or `sql`; see [Legends](#legends) |

### Panel types {#panel-types}

| Type | What it shows |
| --- | --- |
| `timeseries` | Lines over time. Thresholds draw as horizontal lines. A legend appears with more than one series |
| `stat` | One number: the newest value of the first series, or the first number in the first row of a SQL result. A sparkline shows behind it when there is more than one point. The number takes the color of the highest threshold it reaches |
| `table` | The rows of a SQL result. For PromQL, one row per series with its newest value |
| `logs` | The rows of a SQL result as log lines. Time, level, message, service and trace columns are found by name, as on the [Logs page](/metrics-logs-traces#logs) |
| `bar` | Horizontal bars. From PromQL, the newest value of each series. From SQL, the first text column labels the bars and the first numeric column sets their length (first 50 rows). Bars take threshold colors |
| `text` | The `content` attribute. Needs no query |

A panel draws at most 30 series.

### Queries {#queries}

Every panel except `text` needs a query. Write one as an attribute:

```hcl
promql = "sum(rate(http_requests_total[$__rate_interval]))"
# or
sql = "SELECT count(*) FROM app_logs WHERE $__timeFilter(ts)"
```

For several queries in one panel, repeat `query` blocks. Each has either `promql` or `sql`, and an optional `legend`:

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

A `builder` block describes a SQL query without writing SQL. See [Query builder](/query-builder).

PromQL runs as a range query over the dashboard's time range. A table with several numeric fields is read in PromQL as `table{__field__="column"}`.

For SQL time series, GrepDash finds the time column and draws each numeric column as a series, split by the text columns.

### Legends {#legends}

`legend` names a query's series. <code v-pre>{{label}}</code> takes the value of a PromQL label, or of a SQL column that splits the series:

```hcl
query {
  promql = "sum by (route) (rate(http_requests_total[$__rate_interval]))"
  legend = "{{route}}"
}
```

## Variables {#variables}

A `variable` block adds a menu above the panels. Its label is the name that queries use.

```hcl
variable "host" {
  label   = "Host"
  query   = "SELECT DISTINCT host FROM host_stats ORDER BY host"
  multi   = true
  all     = true
  default = ["web-1", "web-2"]
}
```

A variable takes its choices from exactly one source:

| Source | Choices |
| --- | --- |
| `values = ["a", "b"]` | The values listed |
| `query = "SELECT …"` | The first column of a SQL result |
| `promql = "label_values(up, host)"` | A label's values, as `label_values(metric, label)` or `label_values(label)` |
| `databases = true` | The connection's databases, without system schemas |
| `tables = true` | The tables of the current database |
| `columns = "host_stats"` | A table's column names; `"db.table"` names another database |
| `table = "host_stats"` and `column = "host"` | The distinct values of a column, up to 1000 |

Other attributes:

| Attribute | Meaning |
| --- | --- |
| `label` | The menu's label. Without it, the menu shows `$name` |
| `all` | Adds an **All** choice |
| `multi` | Lets you choose several values |
| `default` | The starting choice; a list when `multi = true`. Without it, the first choice is used, or **All** when `all = true` |

Variable names use letters, digits and `_`.

### Using variables {#variable-references}

Write `$host`, `${host}` or `[[host]]` in a query.

- **In SQL**, a value is inserted as written, with single quotes doubled, so put it inside a literal: `host = '$host'`.
- **In PromQL**, a value is inserted inside the label matcher: `host=~"$host"`.

When **All** is chosen:

- in SQL, a comparison with the variable (`host = '$host'`) becomes `TRUE`, so it drops out of the filter, and a bare `$host` becomes empty;
- in PromQL, the variable reads `.*`, and a `=` matcher becomes `=~`.

With `multi = true` and several values chosen:

- in SQL, `host = '$host'` becomes `host IN ('web-1', 'web-2')`, and `!=` becomes `NOT IN`;
- in PromQL, `host="$host"` becomes `host=~"(web-1|web-2)"`, with each value escaped for the regex.

To control the format yourself, add it after a colon: `${host:csv}`.

| Format | `web-1` and `web-2` become |
| --- | --- |
| `csv` | `web-1,web-2` |
| `pipe` | `web-1\|web-2` |
| `regex` | `(web-1\|web-2)`, values escaped |
| `sqlstring`, `singlequote` | `'web-1','web-2'` |
| `doublequote` | `"web-1","web-2"` |
| `json` | `["web-1","web-2"]` |
| `text` | `web-1 + web-2` |
| `raw` | `web-1,web-2` |

## Macros {#macros}

Macros put the dashboard's time range and step into a query. The step is the time range divided into about 240 points, at least 1 second.

### SQL {#sql-macros}

| Macro | Becomes |
| --- | --- |
| `$__timeFilter(col)` | `col >= <start> AND col <= <end>` |
| `$__timeFrom()`, `$__timeTo()` | The start and end, as `to_timestamp_millis(…)` |
| `$__timeGroup(col, $__interval)` | `date_bin('<step> seconds'::INTERVAL, col)` |
| `$__interval` | The step, as `<n> seconds` |
| `$__interval_ms` | The step in milliseconds |
| `$__unixEpochFrom()`, `$__unixEpochTo()` | The start and end in Unix seconds |

GrepDash also reads the macros of the [GreptimeDB Grafana datasource](https://github.com/GreptimeTeam/greptimedb-grafana-datasource), so its queries work without changes:

| Macro | Becomes |
| --- | --- |
| `$__timeFilter_ms(col)` | Same as `$__timeFilter(col)` |
| `$__dateFilter(col)` | `col` between the start and end dates (UTC) |
| `$__dateTimeFilter(date, time)`, or `$__dt(date, time)` | The date filter on `date` and the time filter on `time` |
| `$__fromTime`, `$__toTime` | The start and end, as `to_timestamp_millis(…)` |
| `$__timeInterval(col)` | `date_bin('<step> seconds'::INTERVAL, col)` |
| `$__interval_s` | The step in seconds |
| `$__conditionalAll(condition, $var)` | The condition, or `1=1` when the variable is **All** or has no value |

### PromQL {#promql-macros}

| Macro | Becomes |
| --- | --- |
| `$__interval` | The step, such as `15s` or `1m` |
| `$__interval_ms` | The step in milliseconds |
| `$__rate_interval` | Four steps, at least `1m` |
| `$__range` | The whole time range, such as `1h` |
| `$__range_s` | The time range in seconds |

## Working with dashboards {#working}

### The list and folders {#folders}

**Dashboards** lists your dashboards with their description, panel count, tags and when they changed. The first time you open GrepDash, the list holds one example, **Service overview**.

- **New** opens the editor with a small dashboard to start from.
- **Import Grafana** turns a Grafana dashboard's JSON into HCL. See [Import from Grafana](/grafana-import).
- **New folder** creates a folder inside the current one. Folders can nest. New and imported dashboards are saved in the folder you are in.
- The folder button at the end of a dashboard's row moves it to another folder.

Dashboards are kept on this device. They are not stored in GreptimeDB. Each dashboard queries the connection and database selected in the top bar.

### Viewing {#viewing}

Above the panels are the variable menus, the time range, auto refresh (**Auto refresh off**, or every 5s, 10s, 30s or 1m) and **Refresh now**. The time range and refresh start from the dashboard's `time_range` and `refresh`.

**Edit** opens the editor. The **⋯** menu has **Copy HCL**, **Duplicate** and **Delete…**. Deleting removes the dashboard from this device; copy its HCL first if you want to keep it.

### Editing {#editing}

The editor shows the HCL on the left and the dashboard on the right. The preview follows your typing after a short pause.

Below the HCL, problems are listed by line: errors such as a missing query or a value out of range, and warnings such as an unknown attribute. Click a problem to put the cursor on its line. With no problems, the list says **No problems**.

**Save** refuses while there are errors and shows the first one. Warnings don't stop a save.

The toolbar above the HCL has:

- **Add panel**: appends a panel from a template at the end of the dashboard, named after its type (`timeseries_1`, `stat_1`, …). Templates: **Timeseries panel**, **Stat panel**, **Table panel**, **Logs panel**, **Bar panel**, **Text panel** and **Builder panel (no SQL)**.
- **Format**: rewrites the HCL in a standard layout. Comments are dropped.
- **Copy HCL**.
- **Cancel** and **Save**.

When the HCL has errors, the preview says **The preview shows once the HCL reads** and names the first error.
