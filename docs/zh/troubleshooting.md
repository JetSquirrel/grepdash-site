---
title: "GrepDash 常见问题"
description: "GrepDash 常见问题的解决办法：macOS 拒绝打开应用、连接错误、本机 GreptimeDB 安装失败、链路页为空，以及 MCP 拒绝写入。"
---

# 常见问题

先找到现象，再看原因和解决办法。如果这里没有你的问题，请[提一个 issue](https://github.com/JetSquirrel/GrepDash/issues)，写明你做了什么、发生了什么。

## 打开应用 {#opening}

| 现象 | 原因和解决办法 |
| --- | --- |
| macOS 提示无法打开 GrepDash，或无法检查其是否包含恶意软件 | 应用只做了 ad hoc 签名，没有经过 Apple 公证。右键点 `GrepDash.app`，选 **打开**，再点一次 **打开**。如果 macOS 仍然拒绝，打开 **系统设置 → 隐私与安全性**，在关于 GrepDash 的提示旁点 **仍要打开**。只需操作一次。见[首次打开](/zh/getting-started#first-open) |
| 没有 Intel Mac 版，也没有 ARM 架构的 Windows 或 Linux 版 | 目前只发布 Apple 芯片的 macOS、x64 的 Windows 和 x64 的 Linux 版。GrepDash 用 [NSH](https://nsh.dev) 构建，想自己构建请看仓库的 README |

## 连接 {#connecting}

顶栏的状态圆点为红色，显示 **Disconnected**。鼠标悬停查看错误信息，再对照下表。

| 错误 | 原因和解决办法 |
| --- | --- |
| **Cannot reach `http://…`: …** | 该地址上没有服务响应。确认 GreptimeDB 正在运行，并且[设置](/zh/settings#connections)里的 **HTTP endpoint** 是它的 HTTP 地址（默认端口 4000），而不是 MySQL 或 PostgreSQL 端口 |
| **Unauthorized: check the username and password in Settings** | GreptimeDB 开启了认证，并拒绝了所给的凭据。改正 **Username** 和 **Password**，然后点 **Test connection** |
| GrepDash 重启后出现 **Unauthorized** | 只有打开 **Remember password on this device** 时才会保存密码。在设置里重新输入密码，或者打开这个选项 |
| 出现横幅 **Nothing answers at `http://localhost:4000`** | 连接指向本机，但本机没有运行 GreptimeDB。点 **Set up GreptimeDB**，或者自己启动 GreptimeDB。见[在本机运行 GreptimeDB](/zh/local-greptimedb) |
| 页面显示的是另一个数据库的表 | 各页面使用顶栏数据库切换器里选中的数据库。在那里换一个，或者在设置里修改 **Default database** |

## 在应用里安装 GreptimeDB {#local-greptimedb}

以下信息出现在 **Settings → GreptimeDB on this computer** 里。

| 信息 | 原因和解决办法 |
| --- | --- |
| **GreptimeDB publishes no build for … on …. Try Docker instead.** | GreptimeDB 没有为这个系统发布压缩包。用 **Other ways to run GreptimeDB** 里的 Docker 命令 |
| **Couldn't find the latest GreptimeDB release: …** | GrepDash 无法从 GitHub API 读取最新发布，信息后半部分说明了原因。点 **Try again**，或者用 **Other ways to run GreptimeDB** |
| **The latest GreptimeDB release has no … archive** 或 **… has no checksum for …** | 最新发布里缺少 GrepDash 需要的文件。换一种方式安装 GreptimeDB，或者等发布完整后再试 |
| **Downloading … failed: …** | `curl` 没能下载压缩包。检查网络后重试 |
| **The download of … does not match its published SHA-256 (… ≠ …); it was deleted** | 文件在传输中损坏或被改动，GrepDash 已将其删除。重试；如果一直失败，从 **Download page** 手动下载并自己比对校验值 |
| **Checking the download failed: …** 或 **Unpacking failed: …** | 系统的校验工具或 `tar` 出错。在 Linux 上，确认已安装 `sha256sum` 和 `tar`，并且它们在 PATH 上 |
| **GreptimeDB did not answer at `http://localhost:4000` within 60 s: …** | GreptimeDB 启动了，但没有及时响应，GrepDash 已将其停止。查看信息下方它输出的最后几行，然后点 **Start GreptimeDB** 重试 |
| **GreptimeDB stopped (exit …)** | GreptimeDB 退出了。信息下方显示它输出的最后几行 |
| 在 macOS 或 Linux 上，安装或启动 GreptimeDB、安装 MCP 服务时被拒绝 | GrepDash 0.3.0 在 macOS 和 Linux 上无法运行这些操作所需的程序。请升级到 GrepDash 0.4.0 或更新版本 |
| **This build of GrepDash can't install programs.** | 你用的构建不能运行程序，比如浏览器版。用页面上给出的某条命令启动 GreptimeDB，再连接它 |

## 看板 {#dashboards}

| 现象 | 原因和解决办法 |
| --- | --- |
| **Fix the errors before saving** | HCL 有错误。错误按行列在编辑器下方，点一条可以跳到对应行。见[用 HCL 写看板](/zh/dashboards) |
| 打开看板时显示 **This dashboard's HCL has errors** | 点 **Edit HCL**，修正列出的那些行 |
| 面板显示 **No data** | 查询在该时间范围内没有返回数据。试试更长的范围，或者在 **Data → SQL** 或 **Metrics** 里执行这个查询 |
| 面板显示红色错误 | GreptimeDB 拒绝了这个查询，信息来自 GreptimeDB。检查表名和列名，像 `"level"` 这样的标识符要用双引号括起来 |
| 出现 **Variable $name** 提示 | 该变量的查询失败了。修好之前，它的候选值为空 |
| HCL 里的注释不见了 | **Format** 会重写 HCL，并删掉注释 |
| Grafana 导入提示 **No panels: this is not a Grafana dashboard's JSON** | 粘贴看板的 JSON 模型（**Dashboard settings → JSON Model**），或者包含它的导出文件 |

## 日志与链路 {#logs-traces}

| 现象 | 原因和解决办法 |
| --- | --- |
| **Traces** 页显示 **No traces in this database** | 该页读取 `opentelemetry_traces` 表，GreptimeDB 收到 OTLP 链路时才会创建它。把链路发到 GreptimeDB 的 `/v1/otlp/v1/traces`，使用 protobuf 格式并带上请求头 `x-greptime-pipeline-name: greptime_trace_v1`；或者切换到有链路数据的数据库。[演示数据](/zh/getting-started#demo-data)会把链路写进 `public` |
| **Logs** 页显示 **No log tables** | 数据库里没有同时带时间戳列和文本列的表。用 **Data → Write** 写入日志，或者用[导入 JSON 日志](/zh/tasks#import-json-logs)任务 |
| **… has no timestamp and text columns to read as logs** | 选中的表不能当作日志读。换一张表 |
| 日志详情里没有 **View trace** | 这行日志没有 trace id 列（`trace_id`、`traceid` 或 `trace`），或者数据库里没有 `opentelemetry_traces` 表 |
| 链路的日志按钮打开了空的 **Logs** 页 | 它打开的是 `app_logs` 表，并按 `trace_id` 过滤。如果你的日志在别的表里，在 **Logs** 页的表菜单里选那张表，WHERE 条件会保留 |
| **Live tail stopped** | 实时追踪时有一次读取失败，信息里说明了原因。点 **Live tail** 重新开始 |

## 任务 {#tasks}

| 现象 | 原因和解决办法 |
| --- | --- |
| 移动步骤被拒绝：**Can't move … there: … needs the field …, which no step before it provides. The steps are as they were.** | 这一步会被排到提供它所需字段的步骤之前。把它往下移，或者先修改它的设置。见[编辑步骤](/zh/tasks#editing-steps) |
| **Wait until the table's columns are available. The steps are as they were.** | GrepDash 还在读取表的列。稍后再试 |
| **Write these records** 是灰色的 | 需要先对当前步骤做 **Preview**，并且没有问题。写入之后，同一个修订不能再写；改动某个步骤后才能再次写入 |
| **Fix the problems listed before previewing.** | 有步骤标了红色。选中它，看看缺什么 |

## MCP 服务 {#mcp}

| 信息 | 原因和解决办法 |
| --- | --- |
| **The GrepDash … release has no MCP server for …. Releases after 0.1.0 include one.** | **Install MCP server** 下载的是与应用同版本的服务，而 GrepDash 0.1.0 发布时没有附带它。升级 GrepDash，或者[从源码运行服务](/zh/mcp#from-source) |
| **GrepDash publishes no MCP server for … on ….** | 发布页提供 Windows x86_64、Linux x86_64 和 Apple 芯片 macOS 版的服务。其他平台请用 Bun [从源码运行](/zh/mcp#from-source) |
| **The MCP server is in use: quit the assistants that run it, then try again** | 有助手正在运行旧版本，而 Windows 不能替换正在运行的程序。退出它，再点一次 **Update to …**，然后重新启动助手 |
| **Dangerous operation blocked: Forbidden `…` operation. This server is read-only; start it with --allow-write true to change data.** | 服务默认只读，而这个查询会写入。需要写入时，用 `--allow-write true` 启动服务。见[安全](/zh/mcp#safety) |
| **… changes server state and is refused in read-only mode. Start the server with --allow-write true to allow it.** | `create_pipeline`、`delete_pipeline` 和 `apply_draft` 需要 `--allow-write true` |
| **Retention changes delete data, so they are applied in GrepDash, where the user confirms them.** | `apply_draft` 从不执行保留期修改。在应用里打开[设置数据保留期](/zh/tasks#set-data-retention) |
| **Draft … is at revision …, not …** | 草稿在读取之后被改过。用 `get_draft` 重新读取，或者重新预览，然后再试 |
| **Origin not allowed**（HTTP 403） | 有浏览器页面调用了 HTTP 传输。用 `--allowed-origins` 加上它的来源 |
| 值显示为 `******` | 列名看起来敏感。见[脱敏](/zh/mcp#masking) |
| 结果末尾注明被截断 | 结果超过了行数限制或 `--max-result-bytes`。加上 `LIMIT`、缩小查询范围，或者调高限制 |
