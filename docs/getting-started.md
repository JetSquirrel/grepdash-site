---
title: "Install GrepDash and connect it to GreptimeDB"
description: "Download GrepDash for Windows, macOS or Linux, open it the first time, connect to GreptimeDB, load demo data and tour the pages in five minutes."
---

# Install and connect

GrepDash is a desktop app for GreptimeDB. It reads and writes through GreptimeDB's HTTP API, the same API the official dashboard uses. This page takes you from the download to a dashboard with data in it.

## 1. Download {#download}

Download the archive for your system from the [latest release](https://github.com/JetSquirrel/GrepDash/releases/latest). These pages describe v0.4.0.

| System | File |
| --- | --- |
| macOS, Apple silicon | `GrepDash-0.4.0-macos-arm64.zip` |
| Windows, x64 | `GrepDash-0.4.0-windows-x86_64.zip` |
| Linux, x64 | `GrepDash-0.4.0-linux-x86_64.tar.gz` |

The release also has `SHA256SUMS`, with one SHA-256 per archive. To check a download, hash it and compare the result with its line in `SHA256SUMS`:

```sh
shasum -a 256 GrepDash-0.4.0-macos-arm64.zip          # macOS
sha256sum GrepDash-0.4.0-linux-x86_64.tar.gz          # Linux
certutil -hashfile GrepDash-0.4.0-windows-x86_64.zip SHA256   # Windows
```

There is no Intel macOS build and no ARM build for Windows or Linux.

## 2. Open it the first time {#first-open}

### macOS

1. Unzip the archive. It holds `GrepDash.app`.
2. Move `GrepDash.app` to **Applications**.
3. Open it. The first time, macOS refuses: the app is ad hoc signed and not notarized by Apple.
4. Allow it once. Right-click (or Control-click) `GrepDash.app` and choose **Open**, then **Open** again. If macOS still refuses, open **System Settings → Privacy & Security**, scroll to the message about GrepDash and click **Open Anyway**.

After that, GrepDash opens like any other app.

### Windows

Extract the zip and run `GrepDash\GrepDash.exe`. The app runs from the extracted folder; there is no installer.

### Linux

```sh
tar -xzf GrepDash-0.4.0-linux-x86_64.tar.gz
./GrepDash/GrepDash
```

The app runs from the extracted folder.

::: details Building from source, and the browser version
GrepDash is built with [NSH](https://nsh.dev). With NSH 0.10.0 or newer and Rust installed, `nsh run .` in a clone of the repository starts the desktop app. `nsh run . --target web` runs it in a browser instead; the browser version needs the extra WebAssembly tools listed in the repository's README. Only the three desktop builds are published.
:::

## 3. Connect to GreptimeDB {#connect}

GrepDash starts with one connection, **Local**:

| Setting | Default |
| --- | --- |
| HTTP endpoint | `http://localhost:4000` |
| Default database | `public` |
| Username and password | empty (no authentication) |
| Timezone | this computer's UTC offset, such as `+08:00` |

The dot in the top bar shows the connection. It reads **Connecting…** while GrepDash checks, **Disconnected** when the check fails, and turns green when GreptimeDB answers. Hover over it to see the version and address, or the error. Click it when it is red to open **Settings**.

To use another GreptimeDB, open **Settings**, edit the connection or click **Add**, then **Test connection** and **Save**. See [Settings](/settings#connections) for every field.

### Nothing answers on localhost {#no-greptimedb}

If the connection points at `localhost` and nothing answers, a banner appears above every page:

> Nothing answers at `http://localhost:4000`. GrepDash can install GreptimeDB on this computer and start it.

Click **Set up GreptimeDB** to open **Settings → GreptimeDB on this computer**. From there GrepDash can download the official GreptimeDB release, check it, start it and connect to it. See [GreptimeDB on this computer](/local-greptimedb). Click **×** to hide the banner.

You can also start GreptimeDB yourself, for example with Docker:

```sh
docker run -p 127.0.0.1:4000-4003:4000-4003 \
  -v greptimedb_data:/greptimedb_data --name greptime --rm \
  greptime/greptimedb:latest standalone start \
  --http-addr 0.0.0.0:4000 --rpc-bind-addr 0.0.0.0:4001 \
  --mysql-addr 0.0.0.0:4002 --postgres-addr 0.0.0.0:4003
```

## 4. Load demo data {#demo-data}

The repository has a script that writes demo telemetry. It is not part of the desktop download, so you need a clone of the repository and [Bun](https://bun.sh):

```sh
git clone https://github.com/JetSquirrel/GrepDash
cd GrepDash
bun scripts/datagen.ts --backfill-minutes 60
```

The script writes an hour of history into the `public` database, then keeps writing every 5 seconds until you stop it:

| Data | Table | Written as |
| --- | --- | --- |
| Host metrics: `cpu`, `mem_mb`, `disk_pct` by `host` and `region` | `host_stats` | InfluxDB line protocol |
| Request counters by `host`, `route` and `status` | `http_requests_total` | InfluxDB line protocol |
| Latency `p50`, `p95`, `p99` by `host` | `http_latency_ms` | InfluxDB line protocol |
| App logs with `level`, `service`, `host`, `message`, `trace_id` | `app_logs` | SQL |
| Request traces across five services | `opentelemetry_traces` | OTLP protobuf |

Options:

| Option | Default | What it does |
| --- | --- | --- |
| A URL, such as `http://localhost:4000` | `http://localhost:4000` | The GreptimeDB to write to |
| `--backfill-minutes <n>` | `60` | How much history to write first |
| `--once` | off | Write the history, then stop |

The script sends no username or password.

## 5. A five-minute tour {#tour}

The sidebar has two groups, **Observe** and **Data tools**, with **Settings** at the bottom.

1. **Dashboards** lists one example, **Service overview**. Open it. With demo data it shows requests, error rate, latency, CPU by host and recent errors. Click **Edit** to drag, resize and remove its panels in **Graph** view, or switch to **Code** to see the HCL behind it. See [Dashboards in HCL](/dashboards).
2. **Metrics** lists metric names and tables with numeric columns. Click `host_stats{__field__="cpu"}`, then click the `host` label chip and pick a value to narrow the query. See [Metrics](/metrics-logs-traces#metrics).
3. **Logs** opens `app_logs`. Type a word in **Search messages…**, or a SQL condition such as `"level" = 'error'` in the **WHERE** field, and press Enter. Click a line, then **View trace**. See [Logs](/metrics-logs-traces#logs).
4. **Traces** lists recent traces and opens one with errors first. Click **Service map** to see how the five services call each other. See [Traces](/metrics-logs-traces#traces).
5. **Start a task** offers six templates. Open **Aggregate over time**, choose `host_stats` as the source table, then click **Preview**. Nothing is created until you click **Create continuous aggregation**. See [Start a task](/tasks).
6. **Data** has five tabs: **Tables**, **SQL**, **Write**, **Pipelines** and **Flows**. In **Tables**, pick `app_logs` and click **Query table**. See [Data](/data).

## Where to go next

- [GreptimeDB on this computer](/local-greptimedb): install and start GreptimeDB from the app
- [Dashboards in HCL](/dashboards): the full dashboard format
- [Import from Grafana](/grafana-import): turn a Grafana dashboard into HCL
- [MCP server](/mcp): let an AI assistant query GreptimeDB through GrepDash
- [Troubleshooting](/troubleshooting): when something does not work
