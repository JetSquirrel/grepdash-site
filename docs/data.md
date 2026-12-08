---
title: "The Data page: Tables, SQL, Write, Pipelines and Flows"
description: "GrepDash's Data page: browse tables and DDL, run SQL with tabs and history, write line protocol or logs, edit and dry-run pipelines, and manage Flows."
---

# Data

The **Data** page has five tabs: **Tables**, **SQL**, **Write**, **Pipelines** and **Flows**. They work on the connection and database chosen in the top bar. Other pages open these tabs for you: a query from Logs, Traces, a task or a Flow opens in **SQL**, and a task's result buttons open the matching tab.

## Tables {#tables}

The left panel lists the tables in the current database, with their engine and approximate row count. Type in **Filter tables** to narrow the list, or click the reload button to read it again.

Click a table to see it:

| Tab | Shows |
| --- | --- |
| **Columns** | Each column's name, type, semantic type (TIMESTAMP, TAG or FIELD), key, nullability and default. The time index and tags are colored |
| **Data** | The newest rows, ordered by the time index. The number of rows is the preview size in [Settings](/settings#preview-size), 100 by default. **Copy** copies them |
| **DDL** | The table's `CREATE TABLE` statement |

Buttons above the tabs:

- **Query table** opens the preview query in a new **SQL** tab and runs it.
- **Explore logs** opens the table on the [Logs page](/metrics-logs-traces#logs). It appears when the table has a text column named like `message`, `msg`, `body` or `log`.
- The copy button copies the table name.

## SQL {#sql}

A SQL editor with tabs, results, a schema browser and history.

### Running queries

| Action | Button | Shortcut |
| --- | --- | --- |
| Run the editor, or the selected text when there is a selection | **Run** | `Ctrl+Enter` / `Cmd+Enter` |
| Show the plan | **Explain** | `Ctrl+Shift+Enter` / `Cmd+Shift+Enter` |
| Run and show where the time went | the chart button (`EXPLAIN ANALYZE`) | |
| Stop a running query | **Cancel** | |
| New tab | **+** | `Ctrl+T` / `Cmd+T` |

A trailing `;` is removed before the query runs. Several statements separated by `;` run together, and each result gets its own tab: **Result 1**, **Result 2**, and so on, with its row count or `affected` count.

Tabs and their SQL are kept on this device, so they are still there the next time you open GrepDash.

### Results

- **Table** shows the rows. Large integers, such as nanosecond timestamps and ids, keep every digit.
- **Chart** appears when the result has a time column and a numeric column. Each numeric column becomes a series, split by the text columns.
- **Copy** copies the rows as CSV, TSV (for spreadsheets), JSON or a Markdown table.
- `EXPLAIN` results show the plan as text.

The status bar under the results shows the row count and how long GreptimeDB took.

### Schema and History

The side panel has two views:

- **Schema** lists the tables and their columns, with each column's type. Choose a table to open a new tab with a preview query and run it. Choose a column to insert its quoted name at the cursor.
- **History** lists your last 100 queries with when they ran, the database, the time they took and whether they failed. Click one to put it in the current tab. **Clear** empties the list.

## Write {#write}

Two ways to write data. Each takes pasted text, or a file of up to 16 MB with **Load file…**.

### InfluxDB line protocol

Paste lines such as:

```text
cpu,host=web-1 usage=42.5 1764230400000
```

Choose the timestamp **Precision**: `s`, `ms`, `us` or `ns`. Click **Write**. GrepDash says how many lines it wrote; **Query it** opens `SHOW TABLES;` in **SQL**. **Insert sample** fills in a few lines of `room_climate` data.

### Logs through a pipeline

| Field | Meaning |
| --- | --- |
| **Table** | The table to write to; `ingested_logs` by default |
| **Pipeline** | A built-in pipeline (`greptime_identity`, `greptime_trace_v1`) or one of yours |
| **Format** | **NDJSON**, **JSON array** or **Plain text** |

Click **Write**. GrepDash says how many rows it wrote; **Query it** opens the table in **SQL**. **Insert sample** fills in three log records and chooses `greptime_identity`, which keeps each JSON field as a column.

## Pipelines {#pipelines}

Pipelines are GreptimeDB's way to parse and transform logs as they are written.

The left panel lists your pipelines with **Filter** and **New**, and the built-in ones under **Built in**. Click a pipeline to open its YAML.

- **New** starts from a commented example pipeline. Name it, edit the YAML, and click **Create**.
- **Save version** saves your changes as a new version. The badge next to the name shows the version; **unsaved** shows when you have changes.
- The trash button deletes the pipeline's latest version, after a confirmation. Writes that name the pipeline fail until it exists again.
- The write button opens **Write** with this pipeline chosen.

**Try it on sample data** takes JSON, NDJSON or text lines. **Run** shows the rows the pipeline would write. Nothing is written.

## Flows {#flows}

A Flow keeps a sink table up to date from a query as data arrives. This tab lists the Flows in the current database.

For the selected Flow, GrepDash shows its sources, sink table, **Expire after**, when it was created and last ran, and its SQL definition.

- **Flush** runs `ADMIN FLUSH_FLOW` to compute what is pending now.
- **Drop** removes the Flow after a confirmation. The sink table and its rows stay.
- **Query sink** opens the sink table in **SQL**.

**New flow** opens a `CREATE FLOW` template in **SQL** without running it. Edit it and run it there. The [Aggregate over time](/tasks#aggregate-over-time) task writes a Flow for you.
