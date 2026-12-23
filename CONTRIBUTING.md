# Workspace Hub — Contributing & Engineering Guide

## 1. Repository Scope
- This repository is a **standalone, open-source Antigravity MCP App plugin** (`workspace-hub`).
- Do **not** hardcode personal usernames, drive letters, or private project paths in `server/`, `scripts/`, or `ui/`.

## 2. Hard Technical Constraints
- **Single-file UI bundle**: `ui/dist/app.html` must remain a self-contained HTML file with zero external scripts, fonts, or CDN links. Always rebuild via `npm run build:ui` after editing `ui/src/`.
- **Clean JSON-RPC stdio**: `server/*.mjs` communicates over stdio; never print logs to `stdout` (use `console.error` for diagnostics).
- **Privacy boundary**: Runtime caches and user metadata live strictly in `.data/` (excluded by `.gitignore`) and must never be committed.
- **Reload reminder**: UI bundle changes require closing and reopening the Workspace Hub tab; backend `server/*.mjs` changes require reloading the Antigravity window or restarting the plugin.

## 3. UI Design Principles (Mandatory for All Future Views)
- **高信息密度与显示空间压缩（High Information Density & Space Compression）**：
  - 优先采用紧凑单行列表、多列自适应卡片网格（如文件箱）或按体量比例切分的图形布局（如芯片式矩形树图 Treemap），避免低密度的全宽单行长条浪费水平空间。
  - 工具栏与筛选控件统一收进视图卡片顶部（最多 1–2 排），不重复堆叠多行外层栏位；次级筛选（如标签）优先采用下拉选择器而非独占整行。
  - 颜色通道优先服务于「项目归属」，状态标识（如未读/待看）改用角标、外环或徽标，避免与项目色冲突。
