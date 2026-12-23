# Changelog

All notable changes to **Workspace Hub** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.1] - 2026-12-23

### Fixed
- Fixed monorepo root detection and host project grouping across `server/store.mjs`, `server/transcript-parser.mjs`, `server/index.mjs`, `scripts/sync-titles.mjs`, and `scripts/rename-conv.mjs`.

### Documentation
- Made English `README.md` primary and added Simplified Chinese `README.zh-CN.md`.
- Added 6 redacted light-mode English UI screenshots showcasing Focus Flow Tree, Timeline Swimlanes, Catch-up Subway Map, Grouped Token Treemap, File Box, and Break Reminder.

## [1.2.0] - 2026-12-22

### Added
- Built-in bilingual **EN / 中文** UI toggle (`ui/src/i18n.js`).
- Grouped Token Treemap view breaking down token usage proportionally by project and conversation.

### Changed
- Prepared plugin for standalone open-source distribution: separated private local guide utilities, renamed `AGENTS.md` to `CONTRIBUTING.md`, and updated `plugin.json` / `package.json` / `README.md` metadata.

## [1.1.0] - 2026-12-22

### Added
- Compact high-density UI layout across dashboard views.
- Timeline anti-overlap layout, unread status badge, File Box grid layout, and Token Treemap visualization.
