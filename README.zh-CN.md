# Workspace Hub — Antigravity Multi-Project Focus & Analytics MCP App

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-MCP%20App-6366f1.svg)](#快速安装quick-start)
[![Version](https://img.shields.io/badge/Version-v1.2.1-10b981.svg)](#核心功能)

[English](./README.md) | **简体中文**

> **一站式 Antigravity 宿主侧栏插件（MCP App）**：面向多项目并发使用 Antigravity 的开发者，解决「多对话失焦、长对话忘前情、未读回复难追踪、对话文件难一键打开」四大痛点。

---

## ✨ 核心定位

当你同时在 3–5 个项目、十几个 AI 对话之间切换时，原生侧栏很难回答四个高频问题：
1. **我现在还有哪些 AI 回复没看？**
2. **某个项目最近发生了哪些对话、分别花了多少轮次和 Token？**
3. **点进一个 50+ 轮的长对话，主线和中途插进来的副线分别是什么？**
4. **对话里改过的文件，怎么一键用本地软件打开或定位到文件夹？**

**Workspace Hub** 作为一个纯本地、零外部依赖、单文件 UI 打包的 Antigravity MCP App，把这些能力收口进一个轻量交互面板，并内置 `EN / 中文` 双语界面切换。

---

## 🚀 核心功能

### 1. 🌊 聚焦流图（Weighted Funnel Flow Tree）
- **有机流向树**：`总览 → 待我看 / 已读活跃 → 项目 → 对话`，连线粗细与圆点大小按对话数或 Token 消耗动态缩放。
- **一页固定视口**：支持鼠标滚轮无级缩放（`50%`–`350%`）与拖拽平移，自动过滤空系统对话噪点。
- **多视图切换**：支持 `全部 / 仅待我看 / 最新消息` 过滤，以及 `按数量 / 按 Token` 权重切换。

![聚焦流图](./docs/screenshots/01-focus-flow-light.jpg)

### 2. 🪐 时间轨道（项目泳道 / 紧凑甘特）
- **多视角时间轴**：支持 `A 项目泳道`、`B 深度(轮次)`、`C 紧凑甘特` 三种视图切换，以及「密集均匀化 / 纯线性」时间轴压缩模式。
- **直观编码**：圆点起点反映对话发生时间与轮次，横条表示持续时长，虚线光环与红点角标区分「待看」状态而不冲突项目归属色。

![时间轨道-项目泳道](./docs/screenshots/02-timeline-swimlanes-light.jpg)

### 3. ⚡ 前情回溯与三轨横向地铁图（主线 / 维护 / 副线）
- **三轨自动分流**：内置启发式语义聚类，将长对话自动拆分为 `🧭 主线`、`🛠️ 维护`（确认/执行/文档维护）、`🌿 副线`（中途新想法）。
- **横向固定方块地铁图**：每个轮次渲染为固定大小的可悬浮方块，悬浮下方即时预览该轮内容；支持一键复制 `📋 Mermaid` 流程图源码。
- **精简抽屉**：前情回溯置顶，Token / 模型 / 工具消耗统计与完整时间线默认折叠，不干扰快速 Catch-up。

![前情回溯与横向地铁图](./docs/screenshots/03-catchup-subway-light.png)

### 4. 📊 Token 消耗芯片体积图（Grouped Token Treemap）
- **项目分组矩形树图**：按项目与对话实际 Token 消耗比例切分面积，直观识别高消耗对话与 `In / Cache / Out` 构成比例。
- **高密度过滤**：支持芯片体积图 / 明细列表切换、关键词搜索、按模型与标签筛选，以及顶部 KPI 汇总（总消耗、缓存命中率、对话数、累计轮次）。

![Token 消耗芯片体积图](./docs/screenshots/04-token-treemap-light.png)

### 5. 📁 跨项目文件盒、项目自定义图标与渐进式离座闹钟
- **📁 跨项目文件盒（FileBox）**：集中展示对话涉及的所有文件，支持按文件类型与时间范围过滤，以及一键「在资源管理器中定位」或「用系统默认软件打开」。
- **项目自定义**：30 套单色线性 SVG 图标（支持中英文搜索）+ 8 色统一色板，标签与工作区路径白名单四级智能归类（支持单仓 `.git` 根目录识别与宿主 `projectId` 共识归类）。
- **⏰ 5 级渐进式离座提醒闹钟**（Windows 原生 WPF 置顶弹窗）：点击「延后 5 分钟」次数越多，弹窗体积越大、颜色越红（`448px` 靛蓝 → `750px` 深绯红 + `SNOOZE xN`），点「已完成」自动重置。

![跨项目文件盒](./docs/screenshots/05-filebox-light.png)

![离座提醒设置](./docs/screenshots/06-break-reminder-light.png)

---

## 📦 快速安装（Quick Start）

### 前置依赖
- [Antigravity](https://antigravity.google) 桌面端与 `agy` CLI
- Node.js `>= 18`

### 方式一：通过 `agy` CLI 一键安装（推荐）
```bash
agy plugin install https://github.com/ruting2819/workspace-hub
```
安装完成后，进入插件目录安装运行时依赖（`@modelcontextprotocol/sdk`、`zod`）：
```bash
cd ~/.gemini/config/plugins/workspace-hub && npm install --omit=dev
```
*(Windows PowerShell 路径：`cd "$env:USERPROFILE\.gemini\config\plugins\workspace-hub"; npm install --omit=dev`)*

### 方式二：源码克隆与本地开发
```bash
git clone https://github.com/ruting2819/workspace-hub.git ~/.gemini/config/plugins/workspace-hub
cd ~/.gemini/config/plugins/workspace-hub
npm install
npm run build:ui
```

---

## 💬 使用示例

启用 **Workspace Hub** 插件后，在任意 Antigravity 对话中直接输入：
- `打开 Workspace Hub 看板，查看所有项目与对话的 Token 消耗分布`
- `帮我查看最近消耗 Token 最高的对话涉及了哪些文件和模型`
- `打开 Workspace Hub 面板分析当前对话的内容轨迹与缓存命中率`

---

## ⚙️ 配置与组件说明

- **MCP Server（`mcp_config.json`）**：注册名为 `hub` 的本地 stdio MCP Server，无需外部 API Key 或网络权限；项目图标、标签与分组元数据保存在宿主分配的 `${PLUGIN_DATA}` 目录（本地 JSON，纯离线）。
- **SessionStart 钩子（`hooks.json`）**：默认启用 `auto-title-opt`，在新对话开始时自动按 `O / P / T` 分类规范重命名对话标题；如不需要，可在 `hooks.json` 中将 `enabled` 设为 `false`。

---

## 🛠️ 架构概览

```text
workspace-hub/
├── plugin.json              # Antigravity 插件元数据与推荐提示词
├── mcp_config.json          # MCP Server 启动配置
├── hooks.json               # SessionStart 标题自动同步钩子
├── server/
│   ├── index.mjs            # MCP Server (JSON-RPC over stdio) & 工具注册
│   ├── store.mjs            # 4 级工作区归类引擎与项目元数据存储
│   ├── break-reminder.mjs   # 离座提醒状态机
│   └── alarm-popup.ps1      # Windows WPF 5 级渐进式置顶闹钟弹窗
├── scripts/
│   ├── build-ui.mjs         # esbuild 单文件零外链打包脚本
│   └── sync-titles.mjs      # 宿主原生对话标题与工作区路径同步
└── ui/
    ├── src/                 # 原生 ES Module + CSS（零前端框架依赖）
    └── dist/app.html        # 构建产物（单文件内联 HTML）
```

---

## 💻 平台兼容性

| 能力 | Windows | macOS / Linux |
| :--- | :---: | :---: |
| 聚焦流图、时间轨道、Token 芯片体积图、前情回溯地铁图、Token 统计 | ✅ 完整支持 | ✅ 完整支持 |
| 文件盒一键定位文件夹 / 系统默认应用打开 | ✅ 原生支持 | ⚠️ 需适配 `open` / `xdg-open` |
| 5 级渐进式桌面置顶离座闹钟 | ✅ 原生 WPF | ⏳ 暂未适配 |

---

## 🔒 隐私说明

- **100% 本地运行**：所有对话解析、Token 统计与项目配置均在本地完成，不向任何第三方服务器上传数据。
- 运行时缓存位于 `.data/` 目录，已被 `.gitignore` 严格排除。

---

## 📄 License

[MIT](./LICENSE)
