---
title: "安装 GrepDash 并连接 GreptimeDB"
description: "下载 Windows、macOS 或 Linux 版 GrepDash，完成首次打开，连接 GreptimeDB，写入演示数据，再用五分钟把各个页面走一遍。"
---

# 安装与连接

GrepDash 是一个面向 GreptimeDB 的桌面应用，通过 GreptimeDB 的 HTTP API 读写数据，和官方 Dashboard 用的是同一套 API。本页带你从下载走到一个有数据的看板。

## 1. 下载 {#download}

从[最新发布页](https://github.com/JetSquirrel/GrepDash/releases/latest)下载对应系统的压缩包。本文档对应 v0.4.0。

| 系统 | 文件 |
| --- | --- |
| macOS，Apple 芯片 | `GrepDash-0.4.0-macos-arm64.zip` |
| Windows，x64 | `GrepDash-0.4.0-windows-x86_64.zip` |
| Linux，x64 | `GrepDash-0.4.0-linux-x86_64.tar.gz` |

发布页还附带 `SHA256SUMS`，里面是每个压缩包的 SHA-256。想校验下载的文件，算一下哈希，再和 `SHA256SUMS` 里对应的那一行比对：

```sh
shasum -a 256 GrepDash-0.4.0-macos-arm64.zip          # macOS
sha256sum GrepDash-0.4.0-linux-x86_64.tar.gz          # Linux
certutil -hashfile GrepDash-0.4.0-windows-x86_64.zip SHA256   # Windows
```

目前没有 Intel Mac 版，也没有 ARM 架构的 Windows 或 Linux 版。

## 2. 首次打开 {#first-open}

### macOS

1. 解压，得到 `GrepDash.app`。
2. 把 `GrepDash.app` 拖进“应用程序”（**Applications**）。
3. 打开它。第一次打开时 macOS 会拒绝：这个应用只做了 ad hoc 签名，没有经过 Apple 公证。
4. 手动放行一次。右键（或按住 Control 点按）`GrepDash.app`，选 **打开**，再点一次 **打开**。如果 macOS 仍然拒绝，打开 **系统设置 → 隐私与安全性**，找到关于 GrepDash 的提示，点 **仍要打开**。

之后就和其他应用一样正常打开了。

### Windows

解压 zip，运行 `GrepDash\GrepDash.exe`。应用直接从解压出的文件夹运行，不需要安装。

### Linux

```sh
tar -xzf GrepDash-0.4.0-linux-x86_64.tar.gz
./GrepDash/GrepDash
```

应用直接从解压出的文件夹运行。

::: details 从源码构建，以及浏览器版
GrepDash 用 [NSH](https://nsh.dev) 构建。装好 NSH 0.10.0 或更新版本以及 Rust 之后，在仓库目录里执行 `nsh run .` 即可启动桌面版；`nsh run . --target web` 则在浏览器里运行，浏览器版还需要仓库 README 里列出的 WebAssembly 工具。正式发布的只有三个桌面版。
:::

## 3. 连接 GreptimeDB {#connect}

GrepDash 自带一个名为 **Local** 的连接：

| 设置 | 默认值 |
| --- | --- |
| HTTP endpoint（HTTP 地址） | `http://localhost:4000` |
| Default database（默认数据库） | `public` |
| 用户名和密码 | 空（不认证） |
| Timezone（时区） | 本机的 UTC 偏移，例如 `+08:00` |

顶栏里的圆点表示连接状态：检查中显示 **Connecting…**，检查失败显示 **Disconnected**，GreptimeDB 有响应时变绿。鼠标悬停可以看到版本和地址，或者错误信息。圆点变红时点它，会打开 **Settings**（设置）。

要连别的 GreptimeDB，打开 **Settings**，修改这个连接或点 **Add** 新建一个，然后点 **Test connection** 测试，再点 **Save** 保存。各字段的含义见[设置](/zh/settings#connections)。

### localhost 上没有响应 {#no-greptimedb}

如果连接指向 `localhost`，而那里没有任何服务响应，每个页面顶部都会出现一条横幅：

> Nothing answers at `http://localhost:4000`. GrepDash can install GreptimeDB on this computer and start it.

点 **Set up GreptimeDB**，会打开 **Settings → GreptimeDB on this computer**。在那里，GrepDash 可以下载官方 GreptimeDB 发布包、校验、启动并连上它，详见[在本机运行 GreptimeDB](/zh/local-greptimedb)。点 **×** 可以关掉横幅。

你也可以自己启动 GreptimeDB，比如用 Docker：

```sh
docker run -p 127.0.0.1:4000-4003:4000-4003 \
  -v greptimedb_data:/greptimedb_data --name greptime --rm \
  greptime/greptimedb:latest standalone start \
  --http-addr 0.0.0.0:4000 --rpc-bind-addr 0.0.0.0:4001 \
  --mysql-addr 0.0.0.0:4002 --postgres-addr 0.0.0.0:4003
```

## 4. 写入演示数据 {#demo-data}

仓库里有一个写演示数据的脚本。它不在桌面版下载包里，所以需要先克隆仓库，并安装 [Bun](https://bun.sh)：

```sh
git clone https://github.com/JetSquirrel/GrepDash
cd GrepDash
bun scripts/datagen.ts --backfill-minutes 60
```

脚本先往 `public` 数据库写入一小时的历史数据，之后每 5 秒写一次，直到你停止它：

| 数据 | 表 | 写入方式 |
| --- | --- | --- |
| 主机指标：按 `host`、`region` 区分的 `cpu`、`mem_mb`、`disk_pct` | `host_stats` | InfluxDB 行协议 |
| 按 `host`、`route`、`status` 区分的请求计数 | `http_requests_total` | InfluxDB 行协议 |
| 按 `host` 区分的延迟 `p50`、`p95`、`p99` | `http_latency_ms` | InfluxDB 行协议 |
| 应用日志，含 `level`、`service`、`host`、`message`、`trace_id` | `app_logs` | SQL |
| 横跨五个服务的请求链路 | `opentelemetry_traces` | OTLP protobuf |

参数：

| 参数 | 默认值 | 作用 |
| --- | --- | --- |
| 一个 URL，例如 `http://localhost:4000` | `http://localhost:4000` | 写入哪个 GreptimeDB |
| `--backfill-minutes <n>` | `60` | 先补写多少分钟的历史数据 |
| `--once` | 关 | 写完历史数据就退出 |

脚本不发送用户名和密码。

## 5. 五分钟导览 {#tour}

侧边栏分两组：**Observe**（观测）和 **Data tools**（数据工具），**Settings** 在最下面。

1. **Dashboards**（看板）里有一个示例 **Service overview**，打开它。有了演示数据，它会显示请求量、错误率、延迟、各主机 CPU 和最近的错误。点 **Edit** 后，可以在 **Graph** 视图里拖动、缩放和删除面板，切换到 **Code** 则能看到它背后的 HCL。详见[用 HCL 写看板](/zh/dashboards)。
2. **Metrics**（指标）列出指标名和带数值列的表。点 `host_stats{__field__="cpu"}`，再点 `host` 标签，选一个值来缩小查询范围。详见[指标](/zh/metrics-logs-traces#metrics)。
3. **Logs**（日志）会打开 `app_logs`。在 **Search messages…** 里输入一个词，或者在 **WHERE** 里写一个 SQL 条件，比如 `"level" = 'error'`，然后回车。点开一行日志，再点 **View trace**。详见[日志](/zh/metrics-logs-traces#logs)。
4. **Traces**（链路）列出最近的链路，并优先打开一条有错误的。点 **Service map** 看五个服务之间的调用关系。详见[链路](/zh/metrics-logs-traces#traces)。
5. **Start a task**（开始任务）有六个模板。打开 **Aggregate over time**，源表选 `host_stats`，点 **Preview**。在你点 **Create continuous aggregation** 之前，什么都不会创建。详见[开始任务](/zh/tasks)。
6. **Data**（数据）有五个标签页：**Tables**、**SQL**、**Write**、**Pipelines** 和 **Flows**。在 **Tables** 里选 `app_logs`，点 **Query table**。详见[数据](/zh/data)。

## 接下来

- [在本机运行 GreptimeDB](/zh/local-greptimedb)：在应用里安装并启动 GreptimeDB
- [用 HCL 写看板](/zh/dashboards)：完整的看板格式
- [从 Grafana 导入](/zh/grafana-import)：把 Grafana 看板转成 HCL
- [MCP 服务](/zh/mcp)：让 AI 助手通过 GrepDash 查询 GreptimeDB
- [常见问题](/zh/troubleshooting)：遇到问题时
