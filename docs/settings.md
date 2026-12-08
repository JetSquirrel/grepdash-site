---
title: "GrepDash settings, connections and keyboard shortcuts"
description: "GrepDash settings: connection profiles, Basic auth and timezone, the MCP server for AI assistants, theme, preview size, keyboard shortcuts and switchers."
---

# Settings and shortcuts

Open **Settings** at the bottom of the sidebar. It has five cards besides [GreptimeDB on this computer](/local-greptimedb): **Connections**, **AI assistants (MCP)**, **Appearance**, **Queries** and **About**.

## Connections {#connections}

GrepDash keeps several connection profiles and uses one at a time. The list on the left marks the one in use as **active**. Click a profile to edit it; **Add** creates a new one named **Connection 2**, **Connection 3** and so on.

| Field | Meaning |
| --- | --- |
| **Name** | The profile's name, shown in the top bar |
| **Default database** | The database GrepDash opens; `public` when left empty |
| **HTTP endpoint** | GreptimeDB's HTTP address, such as `http://localhost:4000` |
| **Username**, **Password** | Optional. When either is set, every request sends HTTP Basic auth |
| **Timezone** | Sent with every request as `x-greptime-timezone`, such as `+08:00` or `Asia/Shanghai`. New profiles start with this computer's UTC offset |
| **Remember password on this device** | Off by default |

The password is kept only when **Remember password on this device** is on. With it off, GrepDash uses the password while it runs and saves the profile without it, so you enter it again after a restart.

Buttons:

- **Test connection** checks the address and credentials without saving, and shows **Connected · GreptimeDB v…** or the error.
- **Save** saves the profile. If it is the active one, GrepDash reconnects.
- **Save & use** saves a profile that isn't active and switches to it.
- **Remove** deletes the profile after a confirmation. Nothing changes in the database. The last profile can't be removed.

## Top bar {#top-bar}

The top bar shows the page title and, on the right:

- **The connection status.** A dot that is green when GreptimeDB answers, with **Connecting…** or **Disconnected** beside it otherwise. Hover over it for the version and address, or the error. Click it to check again, or, when it is red, to open **Settings**.
- **The database switcher.** Lists the connection's databases. Choosing one makes it the profile's database, and the pages reload their tables.
- **The connection switcher.** Lists the profiles as `name · URL`. Choose one to switch to it, or **Manage connections…** to open **Settings**.
- **The theme button.** Switches between the light and dark theme.

## AI assistants (MCP) {#mcp}

Installs GrepDash's [MCP server](/mcp), so assistants such as Claude Code, Claude Desktop and Cursor can query GreptimeDB, and gives the setup to paste into them for the connection in use. **Install MCP server** downloads and checks it; **Allow writes** decides whether the setup starts it with `--allow-write true`. See [Install from the app](/mcp#from-the-app).

This card comes with the first release after 0.1.0.

## Appearance {#appearance}

Choose **System**, **Light** or **Dark**. **System** follows your operating system's setting.

## Preview size {#preview-size}

**Queries → Rows in table previews** sets how many rows the generated preview queries ask for: the **Data** tab of [Tables](/data#tables), **Query table**, and choosing a table in the SQL schema browser. It takes 1 to 100,000; the default is 100.

## About {#about}

Shows the GrepDash version, with links to the **Source** on GitHub and the **GreptimeDB docs**.

## Sidebar {#sidebar}

The button at the bottom of the sidebar collapses it to icons, and expands it again. Hover over an icon to see the page's name. When the window is narrower than 1024 points, the sidebar is always collapsed.

## Keyboard shortcuts {#shortcuts}

On macOS, use `Cmd` where this table says `Ctrl`.

| Shortcut | Where | Action |
| --- | --- | --- |
| `Ctrl+Enter` | Data → SQL | Run the editor, or its selection |
| `Ctrl+Shift+Enter` | Data → SQL | Explain the query |
| `Ctrl+T` | Data → SQL | New query tab |
| `Ctrl+Enter` | Metrics | Run the PromQL query |
| `Alt+↑`, `Alt+↓` | Start a task, on a selected step | Move the step up or down |
| `Alt+←`, `Alt+→` | Dashboard editor, Graph view, on a focused panel header | Move the panel one place earlier or later |
| `Enter` | Search and filter fields | Run the search or query |

## What GrepDash keeps on this device {#stored}

GrepDash keeps these in its own storage on this device: connection profiles (passwords only when asked), the theme, the sidebar state and preview size, dashboards and folders, SQL tabs and history, task drafts, which GreptimeDB it installed and whether to start it with GrepDash, and which MCP server it installed. None of it is stored in GreptimeDB. A GreptimeDB that GrepDash installs, and its data, are files in GrepDash's data folder; see [GreptimeDB on this computer](/local-greptimedb). So is the MCP server, in its `mcp` folder.
