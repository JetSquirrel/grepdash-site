# GrepDash

> GrepDash 是免费的 GreptimeDB 桌面客户端：用 HCL 写看板，查看指标、日志和链路，改数据之前先预览。支持 Windows、macOS 和 Linux。社区项目，非官方，与 Greptime 没有任何关联。

Source: https://jetsquirrel.github.io/grepdash-site/zh/

下载 {{VERSION}} 版：https://github.com/JetSquirrel/GrepDash/releases/latest
（Windows x86-64 ZIP、Apple 芯片 macOS ZIP、Linux x86-64 压缩包，以及 `SHA256SUMS`。）

文档：https://jetsquirrel.github.io/grepdash-site/docs/zh/

## 三类信号，放在一处

GreptimeDB 把指标、日志和链路存在同一个数据库里。GrepDash 在同一个应用里读它们，还能从一类跳到另一类。

- **指标**：按时间范围跑 PromQL。指标浏览器会列出 metric engine 里的指标名，以及所有带数值字段的表；在标签浏览器里点一下就能加上匹配条件。每条序列都显示最新值、最小值、最大值和平均值。
- **日志**：任何一张表都能当日志看，时间、级别、消息和 trace 列按列名识别。可以搜索消息、加 SQL `WHERE`、实时跟随，还能从一行日志跳到它的链路。
- **链路**：在 `opentelemetry_traces` 里按服务、操作、耗时、状态和属性搜索。带关键路径的瀑布图、服务拓扑，以及这条链路的日志。

## 看板是能放进代码评审的文本

GrepDash 的看板就是一个简短的 HCL 文件。拖动面板摆好位置，HCL 会跟着改；也可以直接改 HCL。保存之前按行列出问题。

- 面板查询可以用 PromQL、SQL，或者用 `builder` 块描述，由 GrepDash 生成 SQL。
- 变量可以列出固定值、数据库、表、列，或者某一列的取值，支持多选和 All。SQL 支持 Grafana 风格的宏，GreptimeDB Grafana 数据源的宏也能用。
- 粘贴 Grafana 看板的 JSON 模型，GrepDash 生成 HCL，并列出没能迁过来的部分。
- 拖一拖，或者直接写：在 Graph 视图里拖动面板来移动，拖动右下角来调整大小，也可以删除面板；每个改动都以一次小的文本编辑写进 HCL，注释不会丢，Undo 可以撤回。Code 视图就是 HCL。
- 支持多层文件夹。

参考文档：https://jetsquirrel.github.io/grepdash-site/docs/zh/dashboards

## 改数据之前，先预览

1. 选任务：选一个模板，它的步骤会排成一条连起来的流程。
2. 改步骤：每个步骤都显示自己的设置，以及示例输入和输出。如果某次移动会让后面的步骤拿不到需要的字段，就会被拒绝，并指出缺的是哪个字段。
3. 预览：导入任务用 GreptimeDB 的 pipeline dry run，其他任务跑一条有上限的查询。预览不写任何数据。
4. 写入一次：**Write these records**、**Create continuous aggregation**，或者确认后 **Apply retention**。

模板：Import JSON logs、Aggregate over time、Browse a table、Find anomalies、Search logs、Set data retention。

## 让 agent 也看到同样的东西

Claude Code、Claude Desktop 和各种编辑器可以通过 GrepDash 的 MCP 服务查询 GreptimeDB、校验看板、起草任务。在 Settings → AI assistants (MCP) 里安装，卡片会针对当前连接生成配置；每个发布版也附带它的下载，也可以用 Bun 从源码运行。默认只读，会给敏感列脱敏，结果有上限，每次工具调用都有记录。

```sh
# Settings → AI assistants (MCP) → Install MCP server，然后：
claude mcp add grepdash -- /path/to/grepdash-mcp --url http://localhost:4000 --database public
```

配置说明：https://jetsquirrel.github.io/grepdash-site/docs/zh/mcp

## 还没有 GreptimeDB？

如果 `localhost` 上没有服务响应，GrepDash 会下载最新的官方 GreptimeDB 版本，校验 SHA-256，解压到应用的数据目录，再以 standalone 模式启动。如果 `PATH` 里有 `greptime`，或者 4000 端口上已经有服务在跑，就直接用它。

## 常见问题

**GrepDash 是 Greptime 官方做的吗？** 不是。GrepDash 是社区项目，不是 Greptime 出品，也未获其认可，与其没有任何关联。它和官方 dashboard 一样，通过 HTTP API 访问 GreptimeDB。

**要花钱吗？** 不要钱。安装包免费下载，源代码在 GitHub 上。

**支持哪些系统？** x86-64 的 Windows、Apple 芯片的 macOS 和 x86-64 的 Linux。从源码构建也能在浏览器里运行，但发布的只有桌面安装包。

**它会把我的数据发到别处吗？** GrepDash 只连接你填写的 GreptimeDB 地址。你让它安装 GreptimeDB 时，它会从 GitHub 下载安装包。没有账号，没有遥测，也没有统计分析。

**macOS 提示无法打开应用，怎么办？** macOS 版只做了 ad hoc 签名，没有经过公证。按住 Control 点击应用，选择“打开”；或者到“系统设置 → 隐私与安全性”里点“仍要打开”。只需要操作一次。

**能替代官方的 GreptimeDB dashboard 吗？** 日常要用的功能都有：SQL 和 PromQL 查询、日志、链路、写入数据、pipeline 和 flow。此外还有代码化的看板、任务模板和 MCP 服务。
