---
title: "GrepDash 设置、连接与快捷键"
description: "GrepDash 设置：连接配置、Basic 认证和时区，供 AI 助手使用的 MCP 服务，主题，预览行数，键盘快捷键，以及数据库和连接的切换。"
---

# 设置与快捷键

**Settings**（设置）在侧边栏最下面。除了[在本机运行 GreptimeDB](/zh/local-greptimedb) 那张卡片，还有五张卡片：**Connections**、**AI assistants (MCP)**、**Appearance**、**Queries** 和 **About**。

## 连接 {#connections}

GrepDash 可以保存多个连接配置，一次使用其中一个。左侧列表把正在使用的那个标为 **active**。点一个配置进行编辑；**Add** 会新建一个，依次命名为 **Connection 2**、**Connection 3** 等。

| 字段 | 含义 |
| --- | --- |
| **Name**（名称） | 配置名，显示在顶栏里 |
| **Default database**（默认数据库） | GrepDash 打开的数据库；留空时为 `public` |
| **HTTP endpoint**（HTTP 地址） | GreptimeDB 的 HTTP 地址，例如 `http://localhost:4000` |
| **Username**、**Password**（用户名、密码） | 可选。只要填了其中一个，每个请求都会带上 HTTP Basic 认证 |
| **Timezone**（时区） | 以 `x-greptime-timezone` 请求头随每个请求发送，例如 `+08:00` 或 `Asia/Shanghai`。新配置默认使用本机的 UTC 偏移 |
| **Remember password on this device**（在本机记住密码） | 默认关闭 |

只有打开 **Remember password on this device** 时才会保存密码。关闭时，GrepDash 在运行期间使用密码，但保存配置时不带密码，所以重启后需要重新输入。

按钮：

- **Test connection**：不保存，只检查地址和凭据，显示 **Connected · GreptimeDB v…** 或错误信息。
- **Save**：保存配置。如果它正在使用，GrepDash 会重新连接。
- **Save & use**：保存一个未在使用的配置，并切换到它。
- **Remove**：确认后删除配置。数据库里的内容不受影响。最后一个配置不能删除。

## 顶栏 {#top-bar}

顶栏左边显示页面标题，右边依次是：

- **连接状态。** GreptimeDB 有响应时圆点为绿色，否则旁边显示 **Connecting…** 或 **Disconnected**。鼠标悬停可以看到版本和地址，或者错误信息。点它会重新检查；圆点为红色时，点它会打开 **Settings**。
- **数据库切换器。** 列出当前连接的数据库。选一个，它就成为该配置的数据库，各页面会重新加载表。
- **连接切换器。** 以 `名称 · URL` 的形式列出各个配置。选一个即可切换过去；选 **Manage connections…** 会打开 **Settings**。
- **主题按钮。** 在浅色和深色主题之间切换。

## AI 助手（MCP） {#mcp}

安装 GrepDash 的 [MCP 服务](/zh/mcp)，让 Claude Code、Claude Desktop、Cursor 等助手可以查询 GreptimeDB，并针对当前连接给出可以直接粘贴的配置。**Install MCP server** 负责下载和校验；**Allow writes** 决定配置里是否以 `--allow-write true` 启动。见[在应用里安装](/zh/mcp#from-the-app)。

这张卡片需要 GrepDash 0.2.0 或更新版本。

## 外观 {#appearance}

可选 **System**（跟随系统）、**Light**（浅色）或 **Dark**（深色）。**System** 跟随操作系统的设置。

## 预览行数 {#preview-size}

**Queries → Rows in table previews** 设置自动生成的预览查询读取多少行，用于[表](/zh/data#tables)的 **Data** 标签页、**Query table**，以及在 SQL 的表结构浏览里选一张表。取值范围 1 到 100,000，默认 100。

## 关于 {#about}

显示 GrepDash 的版本，以及指向 GitHub 上 **Source**（源码）和 **GreptimeDB docs**（GreptimeDB 文档）的链接。

## 侧边栏 {#sidebar}

侧边栏底部的按钮可以把侧边栏收起为只显示图标，再点一次展开。鼠标悬停在图标上可以看到页面名称。窗口宽度小于 1024 点时，侧边栏始终收起。

## 键盘快捷键 {#shortcuts}

在 macOS 上，把表中的 `Ctrl` 换成 `Cmd`。

| 快捷键 | 位置 | 作用 |
| --- | --- | --- |
| `Ctrl+Enter` | Data → SQL | 执行编辑器里的 SQL，或选中的部分 |
| `Ctrl+Shift+Enter` | Data → SQL | 显示查询的执行计划 |
| `Ctrl+T` | Data → SQL | 新建查询标签页 |
| `Ctrl+Enter` | Metrics | 执行 PromQL 查询 |
| `Alt+↑`、`Alt+↓` | Start a task，选中某个步骤时 | 上移或下移该步骤 |
| `Alt+←`、`Alt+→` | 看板编辑器的 Graph 视图，聚焦面板标题栏时 | 把面板向前或向后移动一格 |
| `Enter` | 搜索框和过滤框 | 执行搜索或查询 |

## GrepDash 在本机保存的内容 {#stored}

GrepDash 在本机自己的存储里保存这些内容：连接配置（仅在你要求时保存密码）、主题、侧边栏状态和预览行数、看板和文件夹、SQL 标签页和历史、任务草稿，它安装了哪个 GreptimeDB、是否随 GrepDash 启动，以及它安装了哪个版本的 MCP 服务。这些都不会存进 GreptimeDB。GrepDash 安装的 GreptimeDB 及其数据，是 GrepDash 数据目录里的文件，见[在本机运行 GreptimeDB](/zh/local-greptimedb)。MCP 服务也一样，在其中的 `mcp` 文件夹里。
