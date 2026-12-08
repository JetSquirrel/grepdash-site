---
title: "GrepDash 的 GreptimeDB MCP 服务"
description: "用 Bun 运行 GrepDash 的 MCP 服务：接入 Claude Code 或 JSON 配置，工具、资源和提示词，只读保护，全部参数，以及任务草稿。"
---

# MCP 服务

GrepDash 的 MCP 服务让 Claude Code、Claude Desktop、编辑器等 MCP 客户端可以访问 GreptimeDB。它和应用调用同一套 HTTP API，并复用应用里看板和任务的代码：AI 助手可以查询表、检查看板的 HCL、导入 Grafana 看板、准备任务草稿。它参照 [greptimedb-mcp-server](https://github.com/GreptimeTeam/greptimedb-mcp-server) 设计。

**除非用 `--allow-write true` 启动，否则服务是只读的。**

## 安装 {#install}

MCP 服务在源码仓库里，不在桌面版下载包里。你需要克隆仓库并安装 [Bun](https://bun.sh)，没有其他依赖。

```sh
git clone https://github.com/JetSquirrel/GrepDash
cd GrepDash
bun mcp/server.ts --help
```

`--help` 会列出所有选项。

## 接入客户端 {#clients}

### Claude Code

```sh
claude mcp add grepdash -- bun /path/to/GrepDash/mcp/server.ts --url http://localhost:4000 --database public
```

把路径换成你克隆的仓库的绝对路径。

### 使用 JSON 配置的客户端

```json
{
  "mcpServers": {
    "grepdash": {
      "command": "bun",
      "args": ["/path/to/GrepDash/mcp/server.ts"],
      "env": { "GREPTIMEDB_URL": "http://localhost:4000", "GREPTIMEDB_DATABASE": "public" }
    }
  }
}
```

每个参数都有对应的环境变量，见[选项](#options)。

### 通过 HTTP

服务默认通过 stdio 通信。加上 `--transport http` 后，它会在 `http://127.0.0.1:8080/mcp` 上提供无状态的 Streamable HTTP：

```sh
bun mcp/server.ts --transport http --listen-port 8080
```

## 工具 {#tools}

| 分组 | 工具 |
| --- | --- |
| 查询 | `execute_sql`（输出 CSV、JSON 或 Markdown，可限制行数）、`execute_tql`（在时间范围上执行 PromQL，时间可写成 `now-1h` 这样的形式）、`query_range`（`ALIGN … BY … FILL` 区间查询）、`describe_table`（语义类型、DDL、最新几行）、`explain_query`（SQL 或 TQL，可选 analyze）、`health_check` |
| Pipeline | `list_pipelines`、`dryrun_pipeline`、`create_pipeline`\*、`delete_pipeline`\* |
| 看板 | `validate_dashboard`（检查 GrepDash HCL，按行列出问题）、`import_grafana_dashboard`（把 Grafana JSON 转成 HCL） |
| 任务草稿 | `list_task_templates`、`create_draft`、`get_draft`、`list_drafts`、`update_draft`（在指定修订上设置、插入、移动或删除步骤）、`preview_draft`（不写入）、`apply_draft`\* |

标了 \* 的工具会改动服务器状态；除非服务以 `--allow-write true` 运行，否则会被拒绝。只读模式下，它们的描述里会注明这一点。

查询类工具默认最多返回 1000 行；`limit` 可设为 1 到 10,000。

## 资源与提示词 {#resources}

| 资源 | 内容 |
| --- | --- |
| `greptime://{table}/data` | 表的最新至多 100 行，CSV 格式 |
| `greptime://{table}/schema` | 表的列和语义类型 |
| `grepdash://tasks` | 任务模板和模块定义 |
| `grepdash://drafts/{id}` | 一份任务草稿 |

| 提示词 | 用途 |
| --- | --- |
| `explore_database` | 摸清一个 GreptimeDB 里有什么：指标、日志、链路，以及它们之间的关联 |
| `investigate_logs` | 在日志表里找出某个现象的原因，并顺着追到链路 |
| `build_dashboard` | 根据现有的表，为某个目标写一个 GrepDash 看板并检查 |
| `import_logs` | 通过导入草稿，把一批 JSON 日志样本变成一张表 |
| `dashboard_format` | [看板 HCL 格式](/zh/dashboards)，供参考 |

## 安全 {#safety}

### 只读保护 {#read-only}

只读服务只执行 `SELECT`、`WITH`、`SHOW`、`DESC`、`EXPLAIN`、`TQL` 和 `VALUES` 语句。

- 多语句查询中的每一条都会检查。
- 语句中任何位置出现 `INTO`、`INSERT`、`UPDATE`、`DELETE` 或 `MERGE` 都会被拒绝。
- 拒绝 GreptimeDB 的管理函数，比如 `flush_table(…)`、`compact_table(…)` 和 `migrate_region(…)`。
- 每条查询按四种方式解读：处理和不处理反斜杠转义，支持和不支持嵌套注释。四种解读都要通过，所以即使 GreptimeDB 对某个引号或注释的理解不同，也藏不住语句。

被拒绝的查询会返回这样的信息：

```text
Dangerous operation blocked: Forbidden `INSERT` operation. This server is read-only; start it with --allow-write true to change data.
```

### 脱敏 {#masking}

列名看起来敏感的列，值显示为 `******`。内置的模式包括 `password`、`secret`、`token`、`api_key`、`access_key`、`private_key`、`credential`、`auth`、`credit_card`、`card_number`、`cvv`、`pin`、`iban`、`ssn` 和 `passport`。

五个字母及以上的模式，忽略分隔符后出现在列名任意位置都算匹配，所以 `x-api-key` 和 `userApiKey` 都会被脱敏。更短的模式必须匹配整个词，所以 `user_pin` 会被脱敏，而 `shipping` 和 `author` 不会。

用 `--mask-patterns` 添加模式，用 `--mask-enabled false` 关闭脱敏。

### 结果限制 {#limits}

结果会按行数限制和 `--max-result-bytes`（默认 1 MiB）截断，并注明截掉了什么。

### 审计日志 {#audit}

每次工具调用都会在 stderr 上记一行 `[AUDIT]`，包括工具名、参数（过长的值会缩短）、是否成功和耗时。用 `--audit-enabled false` 关闭。

### HTTP 传输 {#http}

HTTP 传输默认监听 `127.0.0.1`。来自浏览器页面的请求，除非其 `Origin` 在 `--allowed-origins` 里，否则会以 `403 Origin not allowed` 拒绝。没有 `Origin` 请求头的请求（命令行客户端发出的就是这种）会被接受。

## 选项 {#options}

每个参数都可以写成 `--flag value` 或 `--flag=value`，不写时取对应的环境变量。布尔值可以写 `true`、`false`、`1`、`0`、`yes`、`no`、`on` 或 `off`。

| 参数 | 环境变量 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `--url` | `GREPTIMEDB_URL` | `http://localhost:4000` | GreptimeDB 的 HTTP API，必须以 `http://` 或 `https://` 开头 |
| `--database` | `GREPTIMEDB_DATABASE` | `public` | 数据库 |
| `--user` | `GREPTIMEDB_USER` | 无 | Basic 认证用户名 |
| `--password` | `GREPTIMEDB_PASSWORD` | 无 | Basic 认证密码 |
| `--timezone` | `GREPTIMEDB_TIMEZONE` | `+00:00` | 会话时区，例如 `+08:00` 或 `Asia/Shanghai` |
| `--allow-write` | `GREPTIMEDB_ALLOW_WRITE` | `false` | 允许执行写入类 SQL，以及创建、删除和应用类工具 |
| `--mask-enabled` | `GREPTIMEDB_MASK_ENABLED` | `true` | 对敏感列脱敏 |
| `--mask-patterns` | `GREPTIMEDB_MASK_PATTERNS` | 无 | 额外的敏感列模式，用逗号分隔 |
| `--max-result-bytes` | `GREPTIMEDB_MAX_RESULT_BYTES` | `1048576` | 工具结果的最大字节数，至少 1024 |
| `--audit-enabled` | `GREPTIMEDB_AUDIT_ENABLED` | `true` | 把每次工具调用记到 stderr |
| `--transport` | `GREPTIMEDB_TRANSPORT` | `stdio` | `stdio` 或 `http` |
| `--listen-host` | `GREPTIMEDB_LISTEN_HOST` | `127.0.0.1` | HTTP 传输的监听地址 |
| `--listen-port` | `GREPTIMEDB_LISTEN_PORT` | `8080` | HTTP 传输的端口 |
| `--allowed-origins` | `GREPTIMEDB_ALLOWED_ORIGINS` | 无 | HTTP 传输允许的浏览器来源，用逗号分隔 |
| `--drafts-dir` | `GREPDASH_DRAFTS_DIR` | `~/.grepdash/drafts` | 任务草稿的存放位置 |
| `--help` | | | 列出所有选项 |

没有 `--url` 也没有 `GREPTIMEDB_URL` 时，URL 可以由几部分拼出来：设置了 `GREPTIMEDB_HOST` 时，服务会用 `GREPTIMEDB_HTTP_PROTOCOL`（默认 `http`）、`GREPTIMEDB_HOST` 和 `GREPTIMEDB_HTTP_PORT`（默认 `4000`）。

## 草稿 {#drafts}

任务类工具操作的是应用里[任务模板](/zh/tasks)的草稿：`import-logs`、`aggregate`、`browse`、`anomalies`、`search-logs` 和 `retention`。草稿使用的 JSON 格式和步骤规则与 **Start a task** 页相同。

草稿是 `~/.grepdash/drafts` 里的文件，每份草稿一个 JSON 文件；用 `--drafts-dir` 可以换一个目录。GrepDash 应用目前还不会打开这些文件。

AI 助手的使用流程：

1. 用 `create_draft` 从模板创建草稿。对 `import-logs`，把记录作为 `sample` 传入，字段、类型和时间戳会自动推断。
2. 用 `update_draft` 在读到的修订上修改：设置参数，插入、移动或删除步骤。基于旧修订的保存会被拒绝，所以助手不会覆盖它没看到的改动。应用里的步骤规则同样适用：一个步骤不能移到它所需字段的来源之前。
3. 用 `preview_draft` 执行草稿但不写入：导入任务做 pipeline dry run，聚合任务做有边界的预览，浏览、找异常和搜日志任务执行查询，保留期任务显示当前 TTL 和 `ALTER` 语句。
4. 用 `apply_draft` 执行，需带上预览过的修订号并以 `--allow-write true` 运行：对导入任务，保存 pipeline（有变化时）并写入记录，只写一次；对聚合任务，创建 Flow。

浏览、找异常和搜日志的草稿没有可执行的操作。修改保留期会删除数据，所以 `apply_draft` 会拒绝它，只返回语句：保留期只能在应用里修改，并由你确认删除。

导入样本里格式不对的时间戳，会连同所在记录和字段一起报告。

## 测试 {#tests}

在仓库里执行 `bun test mcp`，会用一个模拟的 GreptimeDB 运行服务的测试。
