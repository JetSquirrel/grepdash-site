---
title: "Metrics, logs and traces in GrepDash"
description: "Use GrepDash's Metrics page for PromQL, the Logs page to read any table as logs with live tail, and the Traces page for waterfalls and a service map."
---

# Metrics, logs and traces

The **Observe** group of the sidebar has four pages: **Dashboards** ([Dashboards in HCL](/dashboards)), **Metrics**, **Logs** and **Traces**. Each page queries the connection and database chosen in the top bar. The query, time range and filters you set on a page are kept while you visit other pages.

## Metrics {#metrics}

The Metrics page runs PromQL range queries and draws the result.

### The metric list

The left panel lists every metric in the current database:

- metric names that GreptimeDB's Prometheus API reports, such as tables written by Prometheus remote write;
- every table with numeric fields. A table with one numeric field is listed by its name. A table with several is listed once per field, as `table{__field__="field"}`, which is how GreptimeDB's PromQL reads a field of a multi-field table.

Type in **Search metrics** to filter the list. Click a name to query it.

### Running a query

Type PromQL in the **PromQL** field and press Enter, click **Run**, or press `Ctrl+Enter` (`Cmd+Enter` on macOS). Set the range with the time range menu (**Last 5 minutes** to **Last 30 days**) and auto refresh with the menu next to it.

The step field shows the step GrepDash picks, about 300 points over the range. Type a number of seconds to use your own step.

Above the chart, GrepDash shows the number of series and the step. After you zoom into the chart, **Reset zoom** shows the whole range again. Below the chart, a table lists the first 50 series with their **Last**, **Min**, **Max** and **Mean** values.

### Label browser

When the query is a plain selector, such as `host_stats{__field__="cpu"}`, its label names appear as chips under the query. Click a chip to see the label's values in the current range, and pick one to add `label="value"` to the selector, replacing any matcher on the same label. The query runs again.

Matchers can only be added to a plain selector. For an expression such as `rate(…)`, edit the query by hand.

## Logs {#logs}

The Logs page reads any table with a timestamp and a text column as logs.

### Choosing a table

The table menu lists the database's tables, without metric-engine tables and trace tables. GrepDash opens the first table with `log` in its name.

GrepDash finds the columns by name:

| Role | Column |
| --- | --- |
| Time | The table's time index |
| Message | `message`, `msg`, `body`, `log`, `line`, `content` or `text`; otherwise the first text column that isn't a tag |
| Level | `level`, `severity`, `severity_text`, `log_level`, `loglevel` or `lvl` |
| Service | `service`, `service_name`, `app`, `application` or `source` |
| Trace | `trace_id`, `traceid` or `trace` |
| Span | `span_id` or `spanid` |

Hover over the info icon next to the line count to see which columns it chose. Level names such as `warning`, `err` or `critical` are read as the usual levels, and so are OpenTelemetry severity numbers.

### Searching

- **Search messages…** finds lines whose message contains the text, ignoring case.
- **WHERE** takes any SQL condition, such as `"level" = 'error' AND "service" = 'payments'`.
- **Limit** sets the most lines to read, 2000 by default.
- The time range menu sets how far back to read.

Press Enter in any field, or click **Search**.

The log view shows the volume of lines by level above the lines, and lets you show or hide levels.

**Live tail** reads new lines every 3 seconds and adds them to the view. Click **Live** to stop.

The SQL button at the end of the WHERE row opens the query the page ran in **Data → SQL**.

### Line details

Click a line to open its details: level, time, message, and every other column. The copy button copies the line as JSON.

If the line has a trace id and the database has an `opentelemetry_traces` table, **View trace** opens the trace on the Traces page. Clicking a trace id in the log view does the same.

## Traces {#traces}

The Traces page reads the `opentelemetry_traces` table that GreptimeDB's OTLP endpoint writes. If the current database has no such table, the page says **No traces in this database** and tells you where to send traces: `<your GreptimeDB URL>/v1/otlp/v1/traces`, as protobuf, with the header `x-greptime-pipeline-name: greptime_trace_v1`.

### Searching

| Filter | Finds traces with a span that… |
| --- | --- |
| **All services** | belongs to the service |
| **All operations** (after choosing a service) | has the operation name |
| **min ms** | lasts at least this many milliseconds |
| **All** / **Errors** | has any status, or an error status |
| **WHERE** | matches a SQL condition over the span columns, such as `"span_attributes.http.route" = '/api/cart'` |
| Time range | started in the range |

Click **Search**. The list shows up to 100 traces with their root span, duration, span count, error count and start. Traces with errors are shown in red. After a search, GrepDash opens the first trace with errors, or the first trace.

To open a trace by id, paste it into **Go to trace ID…** and press Enter.

The SQL button at the end of the filter row opens the search query in **Data → SQL**.

### The trace view

The trace view shows the root span, the duration, the number of spans, services and errors, and a waterfall of the spans with the critical path marked. GrepDash selects the deepest failed span when there is one.

Click a span to see its service, kind, ids, start, attributes and events below the waterfall.

The buttons next to the trace's title copy the trace id, and open the trace's logs: the Logs page with the `app_logs` table and the condition `"trace_id" = '<id>'`.

### Service map

**Service map** draws how services call each other, from up to 20,000 recent spans in the time range. Click a service to make it the service filter. **Back to trace** returns to the waterfall.
