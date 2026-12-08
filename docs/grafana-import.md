---
title: "Import a Grafana dashboard into GrepDash"
description: "Turn a Grafana dashboard's JSON model into GrepDash HCL: what carries over (panels, queries, variables, builder queries) and what the import lists as left out."
---

# Import from Grafana

GrepDash turns a Grafana dashboard's JSON model into [dashboard HCL](/dashboards). PromQL and SQL panels carry over, and so do dashboards built with the [GreptimeDB Grafana datasource](https://github.com/GreptimeTeam/greptimedb-grafana-datasource). What can't be carried over is listed, so you know what to fix.

## Import a dashboard {#import}

1. In Grafana, copy the dashboard's JSON: **Dashboard settings → JSON Model**, or an exported file. An export that wraps the model in a `dashboard` key works too.
2. In GrepDash, open **Dashboards** and click **Import Grafana**.
3. Paste the JSON, or click **Load file…** to open a `.json` file.
4. Click **Import**.

GrepDash saves the new dashboard in the current folder and opens it in the editor. A message reports how many panels were imported and how many were left out. Above the HCL, a list headed **Imported from Grafana. Not carried over:** names each thing that didn't make it.

The HCL is yours to edit from there. The [MCP server](/mcp#tools) has the same import as the `import_grafana_dashboard` tool.

## What carries over {#carried-over}

### The dashboard

| Grafana | GrepDash |
| --- | --- |
| Title, description, tags | `title`, `description`, `tags` |
| `uid` (or the title) | The dashboard's id |
| Time range, such as `now-6h` | The nearest `time_range` GrepDash offers |
| Refresh | The nearest of `5s`, `10s`, `30s` and `1m`, or `off` |
| Rows, collapsed rows included | `row` blocks, with `collapsed = true` and their panels |
| Panel positions | Panels in reading order: top to bottom, then left to right |
| Grid width and height | `width` and `height`, kept within 1–24 and 2–40 |

Dashboards from before Grafana 5, which keep panels in `rows` with a `span`, are read too.

### Panels

| Grafana panel | GrepDash `type` |
| --- | --- |
| `timeseries`, `graph` | `timeseries` |
| `stat`, `singlestat`, `gauge` | `stat` |
| `table`, `table-old` | `table` |
| `barchart`, `bargauge`, `piechart`, `grafana-piechart-panel` | `bar` |
| `logs` | `logs` |
| `text` | `text`, with its content |

Each panel keeps its title, description, decimals, min and max. Stacking set to normal becomes `stacked = true`. Thresholds carry over on `timeseries` and `stat` panels, with Grafana's named colors turned into hex colors.

These units carry over: `percent`, `percentunit`, `ms`, `s`, `ns`, `bytes`, `decbytes`, `bits`, `reqps`, `ops`, `short` and `none`. `dtdurationms` becomes `ms`, `dtdurations` becomes `s`, `bps` becomes `bits`, `Bps` becomes `decbytes`, `rps` becomes `reqps` and `opm` becomes `ops`.

### Queries

Each visible query of a panel becomes a query in GrepDash:

- a PromQL `expr` becomes `promql`;
- `rawSql`, `sql`, or a `query` that contains `SELECT` becomes `sql`;
- the legend format becomes `legend`, unless it is Grafana's `__auto`.

Hidden queries are skipped.

### GreptimeDB datasource builder queries

A query made in the GreptimeDB datasource's builder becomes a [`builder` block](/query-builder): its table (with its database), mode, columns, aggregates, grouping, filters, order and limit. The column marked as time becomes `time`, and so does the column of a **WITH IN DASHBOARD TIME RANGE** filter. The `@@` operator becomes `matches`.

Two cases fall back to the query's raw SQL, with a note:

- filters joined with OR, which GrepDash's builder doesn't do;
- a filter operator GrepDash has no equivalent for.

A builder query with an aggregate GrepDash doesn't know, or one that isn't a valid GrepDash builder, also falls back to its raw SQL, without a note.

### Variables

| Grafana variable | GrepDash variable |
| --- | --- |
| Custom | `values`, split at commas; for `label : value` pairs, the value |
| Constant, text box | `values` with the one value |
| Query with `label_values(…)` | `promql` |
| Query with `SELECT` | `query` |
| GreptimeDB datasource: databases, tables, columns, column values | `databases`, `tables`, `columns`, `table` and `column` |

Each variable keeps its label, **Include All option** (as `all`), multi-value setting (as `multi`) and its current selection (as `default`).

## What is listed as not carried over {#not-carried-over}

| Left out | What the note says, in short |
| --- | --- |
| Panel types not in the table above, such as plugin panels | The panel type is not supported and was left out |
| Loki, Elasticsearch, InfluxDB, CloudWatch, Tempo and Jaeger queries | The query has no GreptimeDB equivalent; rewrite it as SQL or PromQL |
| A panel with no PromQL or SQL query left | No query to carry over |
| An empty query | Left out |
| Other units | The unit shows as a plain number |
| Interval variables | Use `$__interval`; GrepDash picks the step from the time range |
| Data source and ad hoc filter variables | Not needed: GrepDash queries its own connection |
| Other variable types | Not supported |
| Query variables GrepDash can't read | Kept as a fixed value |
| A tables variable that names a database | Lists the dashboard's database's tables instead |
| Annotations | Left out |
| Dashboard links | Left out |

Thresholds on panel types other than `timeseries` and `stat` are dropped without a note.

## When the import fails {#errors}

| Message | Cause |
| --- | --- |
| **Not JSON: …** | The pasted text is not valid JSON |
| **No panels: this is not a Grafana dashboard's JSON** | The JSON has no `panels` or `rows` |
