---
title: "在 GrepDash 里运行本机 GreptimeDB"
description: "在 GrepDash 设置里安装、校验、启动和停止官方 GreptimeDB 发布包，复用 PATH 上已有的 greptime，并随 GrepDash 一起启动。"
---

# 在本机运行 GreptimeDB

还没有 GreptimeDB？桌面版可以替你跑一个。它会下载官方发布包，校验后放在 GrepDash 自己的数据目录里，然后以 standalone 模式在 `localhost:4000` 上启动。不会往系统里装任何东西。

打开 **Settings**，第一张卡片就是 **GreptimeDB on this computer**。卡片右上角的标签显示当前状态：**Not installed**（未安装）、**Installed · v…**（已安装）、**Installing**（安装中）、**Starting**（启动中）、**Running**（运行中）、**Running (started elsewhere)**（由别处启动）或 **Problem**（出错）。

localhost 上没有响应时出现的那条横幅，点 **Set up GreptimeDB** 也会来到这里。

## 安装最新版本 {#install}

卡片打开后，GrepDash 会向 GitHub 查询 GreptimeDB 的最新发布，挑出适合本机系统和 CPU 的压缩包，然后在卡片上说明找到的版本、下载大小和存放位置。

点 **Install GreptimeDB v…**，GrepDash 会：

1. 用系统自带的 `curl` 从 GitHub 下载压缩包（卡片显示 **Downloading … MB of … MB**）；
2. 用发布页给出的 SHA-256 校验下载的文件（**Checking the download's SHA-256…**），Windows 上用 `certutil`，macOS 上用 `shasum`，Linux 上用 `sha256sum`；
3. 用 `tar` 解压到 GrepDash 数据目录下的 `greptimedb/<version>`（**Unpacking…**），然后删掉压缩包；
4. 按下文的方式启动它。

如果文件和校验值对不上，GrepDash 会删掉它并报错，见[常见问题](/zh/troubleshooting#local-greptimedb)。

新装好的 GreptimeDB 默认打开 **Start when GrepDash opens**（随 GrepDash 启动）。

## 启动与停止 {#start}

装好之后，卡片上会出现 **Start GreptimeDB** 按钮和 **Start when GrepDash opens** 开关。

**Start GreptimeDB** 执行的是：

```sh
greptime standalone start --data-home <GrepDash 数据目录>/greptimedb/data
```

接着 GrepDash 最多等 60 秒，直到 `http://localhost:4000/health` 有响应（**Starting GreptimeDB and waiting for it to answer at localhost:4000…**）。GreptimeDB 输出的最后几行会显示在提示下面。

有响应后，卡片显示 **Running**，并说明数据存在哪里。同时 GrepDash 会把一个指向 `localhost:4000` 的连接设为当前连接：已有地址是 `localhost` 的连接就用它，没有就新建一个名为 **This computer** 的连接。之后如果你切到了别的连接，点 **Connect GrepDash to it** 可以切回来。

**Stop** 会结束由 GrepDash 启动的那个 GreptimeDB 进程。

如果 GreptimeDB 自己出错退出，状态标签会变成 **Problem**，卡片上会显示退出码和它最后输出的几行。

## 随 GrepDash 启动 {#autostart}

打开 **Start when GrepDash opens** 后，GrepDash 每次启动时会先启动自己的 GreptimeDB，再检查连接。前提是当前连接指向 `localhost`。

## 本机已有的 GreptimeDB {#existing}

在提供下载之前，GrepDash 会先看看本机已经有什么：

- **PATH 上已有 `greptime`。** 卡片会显示 **GreptimeDB v… is already installed on this computer (greptime on PATH)**，并提供 **Start it** 按钮。GrepDash 会运行这个 `greptime`，数据放在 GrepDash 的数据目录里。这种情况下 **Start when GrepDash opens** 默认关闭，需要时自己打开。
- **4000 端口上已经有 GreptimeDB 在跑。** 启动前，GrepDash 会先检查 `localhost:4000` 是否已有响应。如果有，就直接用它：状态显示 **Running (started elsewhere)**，并且没有 **Stop** 按钮，因为它不是 GrepDash 启动的。

## 其他运行方式 {#other-ways}

展开卡片底部的 **Other ways to run GreptimeDB**，可以复制以下命令：

**With Docker**（用 Docker）

```sh
docker run -p 127.0.0.1:4000-4003:4000-4003 -v greptimedb_data:/greptimedb_data --name greptime --rm greptime/greptimedb:latest standalone start --http-addr 0.0.0.0:4000 --rpc-bind-addr 0.0.0.0:4001 --mysql-addr 0.0.0.0:4002 --postgres-addr 0.0.0.0:4003
```

**With GreptimeDB's install script**（用 GreptimeDB 的安装脚本，仅 macOS 和 Linux）

```sh
curl -fsSL https://raw.githubusercontent.com/greptimeteam/greptimedb/main/scripts/install.sh | sh
./greptime standalone start
```

**Download page** 打开 GreptimeDB 在 GitHub 上的最新发布页，**Installation guide** 打开 GreptimeDB 的安装文档。

## 浏览器版 {#web}

不能运行程序的构建，比如浏览器版（`nsh run . --target web`），无法安装 GreptimeDB。它的卡片会直接说明这一点，并列出上面的命令，以及 **Download page** 和 **Installation guide** 两个链接。用其中一种方式启动 GreptimeDB，再在 **Connections** 里连上它即可。

## 需要的系统工具 {#requirements}

安装过程只用系统自带的工具：

| 系统 | 下载 | 校验 | 解压 | 启动 |
| --- | --- | --- | --- | --- |
| Windows | `C:\Windows\System32\curl.exe` | `C:\Windows\System32\certutil.exe` | `C:\Windows\System32\tar.exe` | `cmd.exe` |
| macOS | `/usr/bin/curl` | `/usr/bin/shasum` | `/usr/bin/tar` | `/bin/sh` |
| Linux | PATH 上的 `curl` | PATH 上的 `sha256sum` | PATH 上的 `tar` | `/bin/sh` |

在 Windows 和 macOS 上，GrepDash 按完整路径调用这些工具，所以 PATH 里排在前面的其他 `tar` 或 `curl` 不会被误用。GrepDash 装的那份 GreptimeDB 通过系统 shell 启动，工作目录是 GrepDash 的 `greptimedb` 文件夹，命令里只用相对路径。
