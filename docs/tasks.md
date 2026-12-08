---
title: "Start a task: step-by-step data tools in GrepDash"
description: "GrepDash task templates: import JSON logs, aggregate over time, browse a table, find anomalies, search logs, set retention. Edit steps, preview, then write."
---

# Start a task

**Start a task** turns common GreptimeDB jobs into a short sequence of steps. Each task opens a working example. You adjust its steps, preview the result, then decide whether to write anything.

| Task | What it does | The one action that changes the database |
| --- | --- | --- |
| [Import JSON logs](#import-json-logs) | Maps JSON records to a table through a generated pipeline | **Write these records** |
| [Aggregate over time](#aggregate-over-time) | Buckets a metric by time window, and can keep the result up to date with a Flow | **Create continuous aggregation** |
| [Browse a table](#browse-a-table) | Chooses columns and filters rows, then hands the query to SQL | none |
| [Find anomalies](#find-anomalies) | Scores each value against its series' history and lists the outliers | none |
| [Search logs](#search-logs) | Finds log lines by words and tags in a bounded time range | none |
| [Set data retention](#set-data-retention) | Reads and changes a table's or database's TTL | **Apply retention**, after a confirmation |

**Preview**, **Show rows** and the other reading actions never write. The last three tasks follow posts on the GreptimeDB blog; each card links to its post.

## How a task works {#how-it-works}

Click a task's card to open it. The card lists the task's steps, and shows **draft** when you have one in progress.

The task view has three parts:

- **Steps**, on the left: the sequence, connected top to bottom. Each step shows its title and a summary of its settings. A step with problems shows a red mark and their count. Above the steps is the connection, database and revision the draft works on.
- **Settings**, top right: the selected step's settings, with its sample input and output below them. For an import these are the first records; for the other tasks, the columns that reach the step and leave it.
- **Run**, bottom right: the query or preview, its results, and the task's actions.

Your draft of each task is kept on this device, one per task, and reopens where you left it. It follows the connection and database selected in the top bar. To start over, click the refresh button at the top of the steps: **Start again from the example**.

### Editing the steps {#editing-steps}

- **Insert**: between two steps, **Insert** offers the modules this task can use that are not in the sequence yet. A new step's settings are fitted to the fields that reach it.
- **Reorder**: drag a step by its handle, or select it and use its up and down buttons, or press `Alt+↑` and `Alt+↓`.
- **Remove**: select an optional step and click its trash button.

Some steps are fixed. The first step (the records, table or scope) always comes first, and the last (the target, result table, row limit or retention) always comes last. Required steps have no trash button.

A move, insert or remove that would put a step before a field it needs is refused. GrepDash names the field and keeps the previous order, for example:

> Can't move Parse timestamp there: Parse timestamp needs the field time, which no step before it provides. The steps are as they were.

While a table's columns are still loading, edits wait: **Wait until the table's columns are available. The steps are as they were.**

## Import JSON logs {#import-json-logs}

Steps: **File or pasted records** → **Map fields** → **Parse timestamp** → **Target table**. **Map fields** and **Parse timestamp** are optional.

| Step | Settings |
| --- | --- |
| **File or pasted records** | NDJSON (one object per line) or a JSON array. Paste it, click **Open file…**, or click **Example** for sample logs |
| **Map fields** | For each field: keep or drop it, its column name, its type (`string`, `int64`, `float64`, `boolean`, `json`) and whether it is a tag or a field. Fields named like `service`, `host`, `level`, `env` or `region` start as tags |
| **Parse timestamp** | The field that becomes the time index, and its format: RFC 3339, or epoch seconds, milliseconds, microseconds or nanoseconds |
| **Target table** | The table to write to (`imported_logs` by default) and **Save the pipeline as**, which defaults to `import_<table>`. Names starting `greptime_` are reserved |

GrepDash maps the records as you edit and shows the rows on the right. A value that doesn't fit is listed with its record number, field and reason, for example `latency_ms: "fast" is not a number`. Type a correction next to it and click **Apply**: the change goes into the records themselves.

Without a **Parse timestamp** step, GreptimeDB adds a `greptime_timestamp` column.

**Preview** sends the generated pipeline and the records to GreptimeDB's pipeline dry run and shows the rows it would write. Nothing is written.

**Write these records** is available after a preview of the current steps, when there are no problems. It saves the generated pipeline (only if it changed), then writes the records as one batch through it. Each revision is written once; change a step to write again.

After a write, **Open target table** opens the table in **Data → Tables**, and **Write more with this pipeline** opens **Data → Write** with the pipeline chosen.

## Aggregate over time {#aggregate-over-time}

Steps: **Source table** → **Time column** → **Window** → **Group by** → **Aggregate** → **Result table**. **Group by** is optional.

| Step | Settings |
| --- | --- |
| **Source table** | The table to aggregate |
| **Time column** | The column that places a row in a window |
| **Window** | The bucket length (10 seconds to 1 day), and **Preview the last** (15 minutes to 7 days) |
| **Group by** | Columns that split the result into series. The table's tags are used until you change them |
| **Aggregate** | `avg`, `min`, `max`, `sum` or `count` of a column. All but `count` need a numeric column |
| **Result table** | The table the Flow writes to, and the Flow's name. Both are filled in from the source, such as `host_stats_avg_5m` and `host_stats_avg_5m_flow` |

**Preview** runs a bounded query: the last **Preview the last** period, at most 200 rows. Nothing is created. **Show Flow SQL** shows the statement the next button runs.

**Create continuous aggregation** is the only action that creates a Flow. It runs `CREATE FLOW IF NOT EXISTS … SINK TO …`, and the Flow then keeps the result table up to date as data arrives. **Open flow** and **Open result table** take you to **Data**.

## Browse a table {#browse-a-table}

Steps: **Table** → **Columns** → **Filter** → **Row limit**. **Columns** and **Filter** are optional.

| Step | Settings |
| --- | --- |
| **Table** | The table to read |
| **Columns** | The columns to show; none chosen shows all |
| **Filter** | Conditions joined with AND. Click **Add condition**, then choose a column, an operator (`=`, `!=`, `>`, `>=`, `<`, `<=`, `contains`, `is null`, `is not null`) and a value |
| **Row limit** | 1 to 100,000 rows, 100 by default |

The query is shown above the results, newest rows first when the table has a time index. **Show rows** runs it. **Continue in SQL** opens it in **Data → SQL** and runs it there.

## Find anomalies {#find-anomalies}

Follows [Anomaly detection in SQL: GreptimeDB's three scoring functions](https://greptime.com/blogs/2026-06-03-greptimedb-anomaly-detection-functions.html).

Steps: **Source table** → **Time column** → **Group by** → **Anomaly score** → **Time range** → **Row limit**. **Group by** is optional.

**Anomaly score** settings:

| Setting | Choices |
| --- | --- |
| **Column** | A numeric column |
| Method | **MAD score** (`anomaly_score_mad`, the default), **Z-score** (`anomaly_score_zscore`) or **IQR fences** (`anomaly_score_iqr`) |
| **Keep scores above** | 1.5, 2, 2.5, 3 (the default), 4, 5 or 10 |
| **k** (IQR only) | 1.5 for Tukey's fences, 3 for far-out values |
| **Compare with** | **Every earlier row in range**, or the 10, 30, 60, 100 or 500 rows before |

Each series (one per group) is scored on its own, in time order. The first rows of a series have too little history and get no score. **Time range** limits how far back the query reads.

**Show rows** lists the values above the threshold, highest score first. Nothing is written. The app notes that these scoring functions are experimental in GreptimeDB 1.x.

## Search logs {#search-logs}

Follows [From Loki to GreptimeDB: a practical dual-write migration](https://greptime.com/blogs/2026-07-23-from-loki-to-greptimedb-dual-write-migration.html).

Steps: **Table** → **Time column** → **Text search** → **Filter** → **Time range** → **Row limit**. **Filter** is optional.

**Text search** settings:

- **Log text column**: the text column to search.
- **Words**: every word must match. Put a phrase in double quotes to keep its words together, as in `timeout "connection reset"`.
- **Whole words** uses `matches_term`, which a full-text index makes fast. The step shows the statement that adds one, such as `ALTER TABLE "app_logs" MODIFY COLUMN "message" SET FULLTEXT INDEX;`.
- **Anywhere** uses `LIKE`, matching inside longer words too. It reads every row in the range.
- **Ignore case** or **Match case**.

Use **Filter** for tags such as `level` or `service`. **Show rows** lists matching lines, newest first. Nothing is written.

## Set data retention {#set-data-retention}

Follows [3+ billion rows per experiment: moving from InfluxDB to GreptimeDB](https://greptime.com/blogs/2026-10-19-satellite-rd-influxdb-to-greptimedb.html).

Steps: **Table or database** → **Keep data for**.

- **Table or database**: **One table** or **Whole database**. A table's own retention overrides its database's. A table without one follows the database; with neither, data is kept forever.
- **Keep data for**: `1d`, `7d`, `30d`, `90d`, `365d`, `forever`, or **follow database** (for a table) / **unset** (for a database). **Or a duration** takes your own, such as `12h`, `2w` or `1h 30m`. GrepDash does not set `instant`.

When you choose a target, GrepDash reads its current retention with `SHOW CREATE TABLE` or `SHOW CREATE DATABASE` and says what it is. **Check again** reads it again. The statement GrepDash will run is shown under **The change**: `ALTER TABLE … SET 'ttl' = '…'`, or `UNSET 'ttl'`.

GreptimeDB 1.3 can't alter a database by a quoted name. GrepDash writes a database name such as `public` or `app_logs` bare. For a name that needs quotes, such as one with capitals or a dash, it warns that the change may fail.

Nothing changes until you click **Apply retention**. GrepDash then asks first, saying what will happen, for example **Delete data older than 30d in app_logs?** Deleted rows can't be restored. GreptimeDB removes expired rows in the background, so a deletion may not show at once.

Only the app applies retention changes. The [MCP server](/mcp#drafts) can prepare a retention draft and show the statement, but refuses to run it.
