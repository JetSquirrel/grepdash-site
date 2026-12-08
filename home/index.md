# GrepDash

> A free desktop app for GreptimeDB: dashboards written in HCL, metrics, logs and traces, and data tasks that preview before they write. For Windows, macOS and Linux. Unofficial: not made by or affiliated with Greptime.

Source: https://jetsquirrel.github.io/grepdash-site/

Download version {{VERSION}}: https://github.com/JetSquirrel/GrepDash/releases/latest
(Windows x86-64 ZIP, macOS Apple silicon ZIP, Linux x86-64 tarball, and `SHA256SUMS`.)

Documentation: https://jetsquirrel.github.io/grepdash-site/docs/

## Three signals in one place

GreptimeDB keeps metrics, logs and traces in one database. GrepDash reads them in one app, and links one to the next.

- **Metrics**: PromQL over a time range. The explorer lists metric-engine names and every table with numeric fields. The label browser adds matchers. Each series shows its last, min, max and mean.
- **Logs**: any table read as logs; time, level, message and trace columns are found by name. Search messages, add a SQL `WHERE`, follow live, and jump from a line to its trace.
- **Traces**: search `opentelemetry_traces` by service, operation, duration, status and attributes. Waterfall with critical path, service map, and the trace's logs.

## Dashboards you can read in a review

A GrepDash dashboard is a short HCL file. Drag its panels into place and the HCL follows, or edit the HCL itself; problems are listed by line before you save.

- Panel queries in PromQL, SQL, or a `builder` block that writes the SQL for you.
- Variables list values, databases, tables, columns or a column's values, with multi-select and All. SQL takes Grafana-style macros, including the GreptimeDB Grafana datasource's.
- Import a Grafana dashboard's JSON model; GrepDash writes the HCL and lists what it could not carry over.
- Drag, or type: in Graph view, drag a panel to move it, its corner to resize it, or remove it; each change is written into the HCL as a small edit that keeps your comments, and Undo steps back. Code view is the HCL.
- Nested folders.

Reference: https://jetsquirrel.github.io/grepdash-site/docs/dashboards

## Change data with a preview first

1. Pick a task template. Its steps appear as a connected sequence.
2. Edit the steps: each shows its settings and sample input and output. A move that would break a step is refused and names the missing field.
3. Preview: imports use GreptimeDB's pipeline dry run; the others run a bounded query. Previewing writes nothing.
4. Write, once: **Write these records**, **Create continuous aggregation**, or **Apply retention** after a confirmation.

Templates: Import JSON logs, Aggregate over time, Browse a table, Find anomalies, Search logs, Set data retention.

## Give your agent the same view

GrepDash's MCP server lets Claude Code, Claude Desktop and editors query GreptimeDB, validate dashboards and draft tasks. Install it from Settings → AI assistants (MCP), which writes the setup for your connection; each release also has it for download, and it runs from source with Bun. It is read-only by default, masks sensitive-looking columns, bounds results, and logs each tool call.

```sh
# Settings → AI assistants (MCP) → Install MCP server, then:
claude mcp add grepdash -- /path/to/grepdash-mcp --url http://localhost:4000 --database public
```

Setup: https://jetsquirrel.github.io/grepdash-site/docs/mcp

## No GreptimeDB yet?

If nothing answers on `localhost`, GrepDash downloads the latest official GreptimeDB release, checks its SHA-256, unpacks it into the app's data folder and starts it standalone. A `greptime` on `PATH`, or a server already on port 4000, is used instead.

## Questions

**Is GrepDash made by Greptime?** No. GrepDash is a community project. It is not made by, endorsed by or affiliated with Greptime. It talks to GreptimeDB over the same HTTP API as the official dashboard.

**What does it cost?** Nothing. The downloads are free and the source code is on GitHub.

**Which systems does it run on?** Windows on x86-64, macOS on Apple silicon, and Linux on x86-64. The app also runs in a browser when you build it from source, but only the desktop packages are published.

**Does it send my data anywhere?** GrepDash connects to the GreptimeDB addresses you enter. When you ask it to install GreptimeDB, it downloads the release from GitHub. It has no account, no telemetry and no analytics.

**macOS says the app can't be opened. What do I do?** The macOS build is signed ad hoc and not notarized. Control-click the app and choose Open, or open it from System Settings, Privacy & Security, Open Anyway. You only do this once.

**Does it replace the official GreptimeDB dashboard?** It covers what the official dashboard does for day-to-day work: SQL and PromQL queries, logs, traces, writing data, pipelines and flows. It adds dashboards as code, task templates and an MCP server.
