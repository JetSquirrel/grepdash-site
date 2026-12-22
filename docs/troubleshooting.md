---
title: "Troubleshooting GrepDash"
description: "Fixes for common GrepDash problems: macOS refusing to open the app, connection errors, local GreptimeDB install failures, empty Traces and MCP write refusals."
---

# Troubleshooting

Find the symptom, then the cause and fix. If your problem is not here, [open an issue](https://github.com/JetSquirrel/GrepDash/issues) with what you did and what happened.

## Opening the app {#opening}

| Symptom | Cause and fix |
| --- | --- |
| macOS says GrepDash can't be opened, or can't check it for malicious software | The app is ad hoc signed and not notarized by Apple. Right-click `GrepDash.app`, choose **Open**, then **Open** again. If macOS still refuses, open **System Settings → Privacy & Security** and click **Open Anyway** next to the message about GrepDash. You only do this once. See [Open it the first time](/getting-started#first-open) |
| There is no download for an Intel Mac, or for ARM Windows or Linux | Only macOS on Apple silicon, Windows x64 and Linux x64 are published. GrepDash is built with [NSH](https://nsh.dev); see the repository's README to build it yourself |

## Connecting {#connecting}

The status dot in the top bar is red and reads **Disconnected**. Hover over it to see the error, then match it here.

| Error | Cause and fix |
| --- | --- |
| **Cannot reach `http://…`: …** | Nothing answers at that address. Check that GreptimeDB is running and that **HTTP endpoint** in [Settings](/settings#connections) is its HTTP address (port 4000 by default), not the MySQL or PostgreSQL port |
| **Unauthorized: check the username and password in Settings** | GreptimeDB has authentication on and refused the credentials. Fix **Username** and **Password**, then click **Test connection** |
| **Unauthorized** after GrepDash restarts | The password is saved only with **Remember password on this device** on. Enter it again in Settings, or turn that on |
| A banner says **Nothing answers at `http://localhost:4000`** | The connection points at this computer and no GreptimeDB runs there. Click **Set up GreptimeDB**, or start GreptimeDB yourself. See [GreptimeDB on this computer](/local-greptimedb) |
| A page shows tables from the wrong database | Pages use the database in the top bar's database switcher. Choose another there, or change **Default database** in Settings |

## Installing GreptimeDB from the app {#local-greptimedb}

These messages appear in **Settings → GreptimeDB on this computer**.

| Message | Cause and fix |
| --- | --- |
| **GreptimeDB publishes no build for … on …. Try Docker instead.** | GreptimeDB has no release archive for this system. Use the Docker command under **Other ways to run GreptimeDB** |
| **Couldn't find the latest GreptimeDB release: …** | GrepDash could not read the latest release from GitHub's API; the rest of the message says why. Click **Try again**, or use **Other ways to run GreptimeDB** |
| **The latest GreptimeDB release has no … archive** or **… has no checksum for …** | The latest release lacks the file GrepDash needs. Install GreptimeDB another way, or try again after the release is complete |
| **Downloading … failed: …** | `curl` could not download the archive. Check the network and try again |
| **The download of … does not match its published SHA-256 (… ≠ …); it was deleted** | The file was damaged or changed on the way. GrepDash deleted it. Try again; if it keeps failing, download from **Download page** and compare the checksum yourself |
| **Checking the download failed: …** or **Unpacking failed: …** | The system's checksum tool or `tar` failed. On Linux, make sure `sha256sum` and `tar` are installed and on PATH |
| **GreptimeDB did not answer at `http://localhost:4000` within 60 s: …** | GreptimeDB started but didn't answer in time, and GrepDash stopped it. Read its last lines under the message, then click **Start GreptimeDB** to try again |
| **GreptimeDB stopped (exit …)** | GreptimeDB exited. Its last lines are shown under the message |
| On macOS or Linux, installing or starting GreptimeDB, or installing the MCP server, is denied | GrepDash 0.3.0 can't run the programs these need on macOS and Linux. Update to GrepDash 0.4.0 or newer |
| **This build of GrepDash can't install programs.** | You are using a build that can't run programs, such as the browser version. Start GreptimeDB with one of the commands shown, then connect to it |

## Dashboards {#dashboards}

| Symptom | Cause and fix |
| --- | --- |
| **Fix the errors before saving** | The HCL has errors. They are listed by line under the editor; click one to jump to it. See [Dashboards in HCL](/dashboards) |
| **This dashboard's HCL has errors** when you open a dashboard | Click **Edit HCL** and fix the lines listed |
| A panel shows **No data** | The query returned nothing in the time range. Try a longer range, or run the query in **Data → SQL** or on **Metrics** |
| A panel shows a red error | GreptimeDB refused the query. The message is GreptimeDB's. Check table and column names, and quote identifiers such as `"level"` with double quotes |
| A message **Variable $name** appears | The variable's query failed. Its choices are empty until you fix it |
| The comments in the HCL disappeared | **Format** rewrites the HCL and drops comments |
| The Grafana import says **No panels: this is not a Grafana dashboard's JSON** | Paste the dashboard's JSON model (**Dashboard settings → JSON Model**), or an export that contains it |

## Logs and traces {#logs-traces}

| Symptom | Cause and fix |
| --- | --- |
| Traces says **No traces in this database** | The page reads the `opentelemetry_traces` table, which GreptimeDB creates when it receives OTLP traces. Send traces to `/v1/otlp/v1/traces` on your GreptimeDB, as protobuf with the header `x-greptime-pipeline-name: greptime_trace_v1`, or switch to the database that has them. The [demo data](/getting-started#demo-data) writes traces into `public` |
| Logs says **No log tables** | No table in the database has a timestamp and a text column. Write logs with **Data → Write**, or use [Import JSON logs](/tasks#import-json-logs) |
| **… has no timestamp and text columns to read as logs** | The chosen table can't be read as logs. Choose another table |
| **View trace** is missing in a log line's details | The line has no trace id column (`trace_id`, `traceid` or `trace`), or the database has no `opentelemetry_traces` table |
| The trace's logs button opens an empty Logs page | It opens the `app_logs` table, filtered on `trace_id`. If your logs are in another table, choose it in the Logs page's table menu; the WHERE condition stays |
| **Live tail stopped** | A read failed while tailing. The message says why. Click **Live tail** to start again |

## Tasks {#tasks}

| Symptom | Cause and fix |
| --- | --- |
| A step move is refused: **Can't move … there: … needs the field …, which no step before it provides. The steps are as they were.** | The step would come before the step that provides a field it needs. Move it further down, or change its settings first. See [Editing the steps](/tasks#editing-steps) |
| **Wait until the table's columns are available. The steps are as they were.** | GrepDash is still reading the table's columns. Try again in a moment |
| **Write these records** is greyed out | It needs a **Preview** of the current steps and no problems. After a write, the same revision can't be written again; change a step to write again |
| **Fix the problems listed before previewing.** | A step is marked red. Select it to see what it needs |

## MCP server {#mcp}

| Message | Cause and fix |
| --- | --- |
| **The GrepDash … release has no MCP server for …. Releases after 0.1.0 include one.** | **Install MCP server** downloads the server of the app's own version, and GrepDash 0.1.0 was released without one. Update GrepDash, or [run the server from source](/mcp#from-source) |
| **GrepDash publishes no MCP server for … on ….** | Releases have the server for Windows x86_64, Linux x86_64 and macOS on Apple silicon. Elsewhere, [run it from source](/mcp#from-source) with Bun |
| **The MCP server is in use: quit the assistants that run it, then try again** | An assistant is running the old copy, and Windows won't replace a running program. Quit it, click **Update to …** again, then restart it |
| **Dangerous operation blocked: Forbidden `…` operation. This server is read-only; start it with --allow-write true to change data.** | The server is read-only by default, and the query writes. Start it with `--allow-write true` if you want writes. See [Safety](/mcp#safety) |
| **… changes server state and is refused in read-only mode. Start the server with --allow-write true to allow it.** | `create_pipeline`, `delete_pipeline` and `apply_draft` need `--allow-write true` |
| **Retention changes delete data, so they are applied in GrepDash, where the user confirms them.** | `apply_draft` never applies retention. Open [Set data retention](/tasks#set-data-retention) in the app |
| **Draft … is at revision …, not …** | The draft changed since it was read. Read it again with `get_draft`, or preview it again, then retry |
| **Origin not allowed** (HTTP 403) | A browser page called the HTTP transport. Add its origin with `--allowed-origins` |
| Values show as `******` | The column's name looks sensitive. See [Masking](/mcp#masking) |
| Results end with a note that they were truncated | The result passed the row limit or `--max-result-bytes`. Add a `LIMIT`, narrow the query, or raise the limit |
