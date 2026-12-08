---
layout: home
title: "GrepDash 文档：使用指南与参考"
titleTemplate: false
description: "GrepDash 使用指南与参考：一个非官方的 GreptimeDB 工作台。涵盖安装、HCL 看板、指标、日志、链路、数据任务和 MCP 服务。"
hero:
  name: GrepDash 文档
  text: 使用指南与参考。
  tagline: 安装 GrepDash，连上 GreptimeDB，然后用它看板、查指标、翻日志、追链路、管表。
  image:
    src: /assets/logo.png
    alt: GrepDash
  actions:
    - theme: brand
      text: 快速上手
      link: /zh/getting-started
    - theme: alt
      text: 了解 GrepDash
      link: https://jetsquirrel.github.io/grepdash-site/zh/
features:
  - title: 安装与连接
    details: 下载 Windows、macOS 或 Linux 桌面版，连接 GreptimeDB，写入演示数据。
    link: /zh/getting-started
    linkText: 快速上手
  - title: 在本机运行 GreptimeDB
    details: 让桌面版替你下载、校验并启动官方发布的 GreptimeDB。
    link: /zh/local-greptimedb
    linkText: 本机 GreptimeDB
  - title: 用 HCL 写看板
    details: 一行行面板，查询用 PromQL 或 SQL，支持变量和 Grafana 风格的宏，边写边预览。
    link: /zh/dashboards
    linkText: 看板参考
  - title: 指标、日志与链路
    details: 跑 PromQL，把任意表当日志看，从链路瀑布图一路跳到对应日志。
    link: /zh/metrics-logs-traces
    linkText: 观测页面
  - title: 开始任务
    details: 导入 JSON 日志、按时间聚合、找异常、搜日志、设置数据保留期，一步一步来。
    link: /zh/tasks
    linkText: 任务模板
  - title: MCP 服务
    details: 让 Claude Code 等 MCP 客户端以只读方式访问 GreptimeDB、看板和任务草稿。
    link: /zh/mcp
    linkText: MCP 参考
---

本文档对应 [GrepDash v0.1.0](https://github.com/JetSquirrel/GrepDash/releases/latest)。GrepDash 是社区项目，与 Greptime 无关联。

第一次用，先看[安装与连接](/zh/getting-started)。查阅参考，可以看 [HCL 看板格式](/zh/dashboards)、[设置与快捷键](/zh/settings)和[常见问题](/zh/troubleshooting)。
