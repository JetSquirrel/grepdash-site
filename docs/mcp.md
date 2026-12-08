---
title: "GrepDash MCP server for GreptimeDB"
description: "Install GrepDash's MCP server from Settings or a release, or run it with Bun; add it to Claude Code or a JSON config. Tools, safety, every flag, drafts."
---

# MCP server

GrepDash's MCP server gives MCP clients, such as Claude Code, Claude Desktop and editors, access to GreptimeDB. It talks to the same HTTP API as the app and reuses the app's code for dashboards and tasks: an assistant can query tables, check a dashboard's HCL, import a Grafana dashboard and prepare task drafts. It is modelled on [greptimedb-mcp-server](https://github.com/GreptimeTeam/greptimedb-mcp-server).

The server is **read-only unless you start it with `--allow-write true`**.

## Install {#install}

The server is one program, `grepdash-mcp`, with nothing else to install. There are three ways to get it.

::: info Releases after 0.1.0
The Settings card and the release downloads come with the first GrepDash release after 0.1.0. With 0.1.0, [run the server from source](#from-source).
:::

### From the app {#from-the-app}

Open **Settings → AI assistants (MCP)** and click **Install MCP server**. GrepDash downloads the server of its own version for this computer from the GitHub release, checks it against the release's `SHA256SUMS` and keeps it in the `mcp` folder of GrepDash's data folder. Nothing else on the computer changes.

The card then shows **Installed ·** and the version, and two setups for the connection in use, each with a copy button:

- **Claude Code: run in a terminal**: a `claude mcp add grepdash …` command.
- **Claude Desktop, Cursor, VS Code: add to the MCP settings file**: an `mcpServers` entry.

Both carry the connection's address, database and timezone. **Allow writes** adds `--allow-write true`; it is off by default (**Read-only: assistants can only read (recommended)**). When the connection has a username, the setup carries `GREPTIMEDB_USER` and the placeholder `<password>`: GrepDash never copies a password, so put it in by hand.

When GrepDash is updated, the card says the server is older and offers **Update to** the new version. Quit the assistants that run the server first: on Windows a running server can't be replaced.

### From a release {#from-a-release}

Each [GitHub release](https://github.com/JetSquirrel/GrepDash/releases) after 0.1.0 has the server for Windows (x86_64), Linux (x86_64) and macOS (Apple silicon), as `grepdash-mcp-<version>-<platform>-<arch>.tar.gz`, listed in `SHA256SUMS`. Each archive holds the one program:

```sh
tar -xzf grepdash-mcp-<version>-linux-x86_64.tar.gz
./grepdash-mcp --help
```

### From source {#from-source}

You need a clone and [Bun](https://bun.sh):

```sh
git clone https://github.com/JetSquirrel/GrepDash
cd GrepDash
bun mcp/server.ts --help
```

Wherever the examples below run `grepdash-mcp`, run `bun /path/to/GrepDash/mcp/server.ts` with the absolute path of your clone.

`--help` prints every option.

## Add it to a client {#clients}

The app's Settings card writes these for you. By hand, use the path of the program you installed.

### Claude Code

```sh
claude mcp add grepdash -- /path/to/grepdash-mcp --url http://localhost:4000 --database public
```

### A client with JSON configuration

```json
{
  "mcpServers": {
    "grepdash": {
      "command": "/path/to/grepdash-mcp",
      "args": ["--url", "http://localhost:4000", "--database", "public"]
    }
  }
}
```

From source, `command` is `bun` and `args` start with the path of `mcp/server.ts`. Every flag has an environment variable, which you can put in an `env` object instead; see [Options](#options).

### Over HTTP

By default the server speaks MCP over stdio. With `--transport http` it serves stateless Streamable HTTP at `http://127.0.0.1:8080/mcp`:

```sh
grepdash-mcp --transport http --listen-port 8080
```

## Tools {#tools}

| Group | Tools |
| --- | --- |
| Query | `execute_sql` (CSV, JSON or Markdown, with a row limit), `execute_tql` (PromQL over a time range, with times such as `now-1h`), `query_range` (`ALIGN … BY … FILL` range queries), `describe_table` (semantic types, DDL, latest rows), `explain_query` (SQL or TQL, optionally with analyze), `health_check` |
| Pipelines | `list_pipelines`, `dryrun_pipeline`, `create_pipeline`\*, `delete_pipeline`\* |
| Dashboards | `validate_dashboard` (GrepDash HCL, problems by line), `import_grafana_dashboard` (Grafana JSON to HCL) |
| Task drafts | `list_task_templates`, `create_draft`, `get_draft`, `list_drafts`, `update_draft` (set, insert, move or remove steps at a revision), `preview_draft` (writes nothing), `apply_draft`\* |

Tools marked \* change server state and are refused unless the server runs with `--allow-write true`. In read-only mode their descriptions say so.

Query tools return at most 1000 rows by default; `limit` takes 1 to 10,000.

## Resources and prompts {#resources}

| Resource | Content |
| --- | --- |
| `greptime://{table}/data` | Up to 100 latest rows of a table, as CSV |
| `greptime://{table}/schema` | A table's columns and semantic types |
| `grepdash://tasks` | Task templates and module definitions |
| `grepdash://drafts/{id}` | A task draft |

| Prompt | Use |
| --- | --- |
| `explore_database` | Survey what a GreptimeDB holds: metrics, logs, traces and how they connect |
| `investigate_logs` | Find what explains a symptom in a logs table, and follow it to traces |
| `build_dashboard` | Write a GrepDash dashboard for a goal from the tables that exist, and check it |
| `import_logs` | Turn a sample of JSON log records into a table through an import draft |
| `dashboard_format` | The [dashboard HCL format](/dashboards), for reference |

## Safety {#safety}

### The read-only gate {#read-only}

A read-only server runs only `SELECT`, `WITH`, `SHOW`, `DESC`, `EXPLAIN`, `TQL` and `VALUES` statements.

- It checks every statement of a multi-statement query.
- It refuses `INTO`, `INSERT`, `UPDATE`, `DELETE` and `MERGE` anywhere in a statement.
- It refuses GreptimeDB administration functions such as `flush_table(…)`, `compact_table(…)` and `migrate_region(…)`.
- It reads each query four ways: with and without backslash escapes, and with and without nested comments. The query must pass every reading, so a quote or comment that GreptimeDB reads differently can't hide a statement.

A refused query returns a message such as:

```text
Dangerous operation blocked: Forbidden `INSERT` operation. This server is read-only; start it with --allow-write true to change data.
```

### Masking {#masking}

Values in columns with sensitive-looking names show as `******`. The built-in patterns include `password`, `secret`, `token`, `api_key`, `access_key`, `private_key`, `credential`, `auth`, `credit_card`, `card_number`, `cvv`, `pin`, `iban`, `ssn` and `passport`.

Patterns of five or more letters match anywhere in a column name, ignoring separators, so `x-api-key` and `userApiKey` are masked. Shorter patterns must match a whole word, so `user_pin` is masked but `shipping` and `author` are not.

Add patterns with `--mask-patterns`, or turn masking off with `--mask-enabled false`.

### Limits {#limits}

Results are cut to the row limit and to `--max-result-bytes`, 1 MiB by default. The result says what was cut.

### Audit log {#audit}

Each tool call is logged to stderr, as one `[AUDIT]` line with the tool, its arguments (long values shortened), whether it succeeded and how long it took. Turn this off with `--audit-enabled false`.

### HTTP transport {#http}

The HTTP transport listens on `127.0.0.1` by default. Requests from a browser page are refused with `403 Origin not allowed` unless their `Origin` is in `--allowed-origins`. Requests without an `Origin` header, as command-line clients send them, are accepted.

## Options {#options}

Each flag can be written `--flag value` or `--flag=value`, and falls back to its environment variable. Booleans take `true`, `false`, `1`, `0`, `yes`, `no`, `on` or `off`.

| Flag | Environment variable | Default | Meaning |
| --- | --- | --- | --- |
| `--url` | `GREPTIMEDB_URL` | `http://localhost:4000` | GreptimeDB's HTTP API. Must start with `http://` or `https://` |
| `--database` | `GREPTIMEDB_DATABASE` | `public` | The database |
| `--user` | `GREPTIMEDB_USER` | none | Basic auth user |
| `--password` | `GREPTIMEDB_PASSWORD` | none | Basic auth password |
| `--timezone` | `GREPTIMEDB_TIMEZONE` | `+00:00` | Session time zone, such as `+08:00` or `Asia/Shanghai` |
| `--allow-write` | `GREPTIMEDB_ALLOW_WRITE` | `false` | Run writing SQL and the create, delete and apply tools |
| `--mask-enabled` | `GREPTIMEDB_MASK_ENABLED` | `true` | Mask sensitive columns |
| `--mask-patterns` | `GREPTIMEDB_MASK_PATTERNS` | none | Extra sensitive column patterns, comma-separated |
| `--max-result-bytes` | `GREPTIMEDB_MAX_RESULT_BYTES` | `1048576` | Largest tool result, at least 1024 |
| `--audit-enabled` | `GREPTIMEDB_AUDIT_ENABLED` | `true` | Log each tool call to stderr |
| `--transport` | `GREPTIMEDB_TRANSPORT` | `stdio` | `stdio` or `http` |
| `--listen-host` | `GREPTIMEDB_LISTEN_HOST` | `127.0.0.1` | HTTP transport address |
| `--listen-port` | `GREPTIMEDB_LISTEN_PORT` | `8080` | HTTP transport port |
| `--allowed-origins` | `GREPTIMEDB_ALLOWED_ORIGINS` | none | Browser origins allowed on the HTTP transport, comma-separated |
| `--drafts-dir` | `GREPDASH_DRAFTS_DIR` | `~/.grepdash/drafts` | Where task drafts are kept |
| `--help` | | | Print the options |

Without `--url` or `GREPTIMEDB_URL`, the URL can be built from parts: when `GREPTIMEDB_HOST` is set, the server uses `GREPTIMEDB_HTTP_PROTOCOL` (default `http`), `GREPTIMEDB_HOST` and `GREPTIMEDB_HTTP_PORT` (default `4000`).

## Drafts {#drafts}

The task tools work on drafts of the app's [task templates](/tasks): `import-logs`, `aggregate`, `browse`, `anomalies`, `search-logs` and `retention`. A draft uses the same JSON format and step rules as the **Start a task** page.

Drafts are files in `~/.grepdash/drafts`, one JSON file per draft; set another folder with `--drafts-dir`. The GrepDash app does not open these files yet.

The flow an assistant follows:

1. `create_draft` from a template. For `import-logs`, pass the records as `sample`; fields, types and the timestamp are inferred.
2. `update_draft` with the revision it read: set settings, insert, move or remove steps. A save from an older revision is refused, so an assistant never overwrites edits it hasn't seen. The step rules of the app apply: a step can't move before a field it needs.
3. `preview_draft` runs the draft without writing: the pipeline dry run for an import, the bounded preview for an aggregation, the query for browse, anomalies and search, and the current TTL and the `ALTER` statement for retention.
4. `apply_draft`, with the revision it previewed and `--allow-write true`, carries out an import (saves the pipeline when it changed and writes the records, once) or creates an aggregation's Flow.

Browse, anomalies and search-logs drafts have nothing to apply. A retention change deletes data, so `apply_draft` refuses it and returns the statement: retention is applied only in the app, where you confirm the deletion.

A malformed timestamp in an import's sample is reported with its record and field.

## Tests {#tests}

In the repository, `bun test ./mcp` runs the server's tests against a stubbed GreptimeDB.
