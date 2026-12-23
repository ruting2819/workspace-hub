# Workspace Hub — Antigravity Multi-Project Focus & Analytics MCP App

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-MCP%20App-6366f1.svg)](#quick-start)
[![Version](https://img.shields.io/badge/Version-v1.2.1-10b981.svg)](#features)

**English** | [简体中文](./README.zh-CN.md)

> **A local-first Antigravity MCP App plugin** for developers juggling multiple concurrent projects and long AI conversations — solving focus drift, lost thread context, untracked unread replies, and hard-to-open touched files.

---

## ✨ Why Workspace Hub?

When you work across 3–5 projects and dozens of AI conversations simultaneously, the default sidebar struggles to answer four everyday questions:
1. **Which AI replies haven't I read yet?**
2. **Which conversations happened in each project, and how many turns and tokens did they use?**
3. **When returning to a 50+ turn thread, what is the mainline vs. side-quests?**
4. **How do I jump straight to a file touched in a conversation or reveal it in my file manager?**

**Workspace Hub** packages all of these into a lightweight, zero-CDN, single-file UI MCP App panel with a built-in `EN / 中文` bilingual toggle.

---

## 🚀 Features

### 1. 🌊 Weighted Funnel Flow Tree
- **Organic flow view**: `Overview → Unread / Active → Projects → Conversations`, with edge thickness and node size scaled by conversation count or token usage.
- **Fixed single-page viewport**: Smooth mouse-wheel zoom (`50%`–`350%`), drag-to-pan, and automatic filtering of empty system noise.
- **Flexible filters**: Switch between `All / Unread / Latest`, and toggle weight metric between `Count` and `Tokens`.

![Focus Flow Tree](./docs/screenshots/01-focus-flow-light.jpg)

### 2. 🪐 Timeline Orbit (Project Swimlanes & Compact Gantt)
- **Three timeline layouts**: Toggle between `A Project Swimlanes`, `B Turn Depth`, and `C Compact Gantt`, plus `Dense Uniform` vs. `Linear` time scaling.
- **Clear visual encoding**: Circle origin shows start time and turn count, bar length shows duration, and dashed rings/red dot badges highlight unread items without colliding with project colors.

![Timeline Orbit - Project Swimlanes](./docs/screenshots/02-timeline-swimlanes-light.jpg)

### 3. ⚡ Conversation Catch-up & 3-Track Subway Map
- **Automatic 3-track clustering**: Splits long conversations into `🧭 Mainline`, `🛠️ Maintenance` (confirmations/execution/doc updates), and `🌿 Side-quests`.
- **Horizontal subway map**: Renders each turn as a fixed-size hoverable square with instant preview below, plus one-click `📋 Mermaid` diagram copy.
- **Focused drawer**: Keeps catch-up context on top while collapsing token/model/tool breakdowns and full timelines by default.

![Catch-up Subway Map](./docs/screenshots/03-catchup-subway-light.png)

### 4. 📊 Grouped Token Treemap
- **Chip-wafer treemap**: Allocates area proportionally by project and conversation token usage, visualizing the `In / Cache / Out` split at a glance.
- **High-density filtering**: Switch between Treemap and List views, search by keyword, filter by model or tag, and inspect top-level KPIs (Total Tokens, Cache Hit Rate, Conversations, Total Turns).

![Grouped Token Treemap](./docs/screenshots/04-token-treemap-light.png)

### 5. 📁 Cross-Project File Box, Custom Icons & Progressive Break Alarm
- **Cross-Project File Box**: Lists files touched across conversations with type and time-range filters, plus one-click **Reveal in Explorer** or **Open with default app**.
- **Custom Project Identity**: 30 monochrome linear SVG icons (searchable in English & Chinese), 8-color palette, tags, and smart multi-level workspace grouping (outermost `.git` monorepo root detection + host `projectId` consensus).
- **5-Stage Progressive Break Alarm** (Windows native always-on-top WPF popup): Each snooze escalates popup size and warning color (`448px` indigo → `750px` crimson + `SNOOZE xN`), resetting when marked done.

![Cross-Project File Box](./docs/screenshots/05-filebox-light.png)

![Break Reminder Settings](./docs/screenshots/06-break-reminder-light.png)

---

## 📦 Quick Start

### Prerequisites
- [Antigravity](https://antigravity.google) Desktop and `agy` CLI
- Node.js `>= 18`

### Option 1: Install via `agy` CLI (Recommended)
```bash
agy plugin install https://github.com/ruting2819/workspace-hub
```
Then install the runtime dependencies (`@modelcontextprotocol/sdk`, `zod`) inside the plugin directory:
```bash
cd ~/.gemini/config/plugins/workspace-hub && npm install --omit=dev
```
*(Windows PowerShell: `cd "$env:USERPROFILE\.gemini\config\plugins\workspace-hub"; npm install --omit=dev`)*

### Option 2: Clone from Source
```bash
git clone https://github.com/ruting2819/workspace-hub.git ~/.gemini/config/plugins/workspace-hub
cd ~/.gemini/config/plugins/workspace-hub
npm install
npm run build:ui
```

---

## 💬 Usage Examples

After enabling **Workspace Hub**, try any of these prompts in Antigravity:
- `Open the Workspace Hub dashboard and show token usage across all projects and conversations`
- `Which recent conversations consumed the most tokens, and which files and models were involved?`
- `Open Workspace Hub to analyze the current conversation's timeline and cache hit rate`

---

## ⚙️ Configuration & Components

- **MCP Server (`mcp_config.json`)**: Registers a local stdio MCP Server named `hub`. No external API keys or network permissions required; custom project icons, tags, and grouping metadata are stored locally as offline JSON under `${PLUGIN_DATA}`.
- **SessionStart Hook (`hooks.json`)**: Ships with `auto-title-opt` enabled by default to organize new conversation titles with `O / P / T` category prefixes. Set `"enabled": false` in `hooks.json` to turn it off.

---

## 🛠️ Architecture

```text
workspace-hub/
├── plugin.json              # Antigravity plugin manifest & suggested prompts
├── mcp_config.json          # Local stdio MCP Server config
├── hooks.json               # SessionStart auto-title hook
├── server/
│   ├── index.mjs            # MCP Server (JSON-RPC over stdio) & tool registration
│   ├── store.mjs            # Workspace grouping engine & metadata store
│   ├── break-reminder.mjs   # Break reminder state machine
│   └── alarm-popup.ps1      # Windows WPF 5-stage progressive alarm popup
├── scripts/
│   ├── build-ui.mjs         # esbuild self-contained single-file UI bundler
│   └── sync-titles.mjs      # Host conversation title & workspace sync helper
└── ui/
    ├── src/                 # Vanilla ES modules + CSS (zero framework deps)
    └── dist/app.html        # Built single-file inline HTML bundle
```

---

## 💻 Platform Compatibility

| Capability | Windows | macOS / Linux |
| :--- | :---: | :---: |
| Focus Flow Tree, Timeline Orbit, Grouped Token Treemap, Catch-up Subway Map, Token Analytics | ✅ Full support | ✅ Full support |
| File Box reveal in folder / open with default app | ✅ Native | ⚠️ Needs `open` / `xdg-open` adapter |
| 5-stage always-on-top break alarm popup | ✅ Native WPF | ⏳ Not yet supported |

---

## 🔒 Privacy

- **100% local execution**: All transcript parsing, token analytics, and project metadata stay on your machine — nothing is uploaded to any third-party server.
- Runtime caches live under `.data/` and are excluded via `.gitignore`.

---

## 📄 License

[MIT](./LICENSE)
