import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  scanBrainConversations,
  getSingleConversation,
  DEFAULT_BRAIN_DIR,
} from './transcript-parser.mjs';
import {
  HubStore,
  hasLiveConversationApi,
  getMergedLiveMetadata,
  syncConversationToLiveApi,
} from './store.mjs';
import {
  clusterTurns,
  summarizeActionLabel,
} from './activity-clusterer.mjs';
import { openLocalPath } from './local-actions.mjs';
import { BreakReminderService } from './break-reminder.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const APP_URI = 'ui://workspace-hub/app.html';

function parseArg(prefix) {
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : null;
}

const dataDir =
  parseArg('--data-dir=') ||
  process.env.WORKSPACE_HUB_DATA_DIR ||
  path.join(os.homedir(), '.gemini', 'config', 'plugins', 'workspace-hub', '.data');

const brainDir = process.env.ANTIGRAVITY_BRAIN_DIR || undefined;
const store = new HubStore(dataDir);
const breakReminder = new BreakReminderService(store, PLUGIN_ROOT);
breakReminder.startLoop();

function isConversationUnread(conv, inboxState) {
  if (!conv?.hasAgentReplyAfterLastUser || !conv.lastReplyAt) return false;
  const replyMs = Date.parse(conv.lastReplyAt);
  if (!Number.isFinite(replyMs)) return false;
  const wmMs = Date.parse(inboxState.watermarkAt || '') || 0;
  const seenMs = Date.parse(inboxState.seenByConv?.[conv.id] || '') || 0;
  return replyMs > Math.max(wmMs, seenMs);
}

function applyLiveMetaToSummary(summary, liveMap) {
  const live = liveMap.get(summary.id);
  const isCli = summary.source === 'cli';
  const fallbackWs = isCli ? (summary.cliWorkspace || '') : '';
  if (!live) {
    if (!isCli) return summary;
    return {
      ...summary,
      source: 'cli',
      liveWorkspacePath: fallbackWs,
    };
  }
  const saved = store.getConversationMeta(summary.id);
  const liveDisplay = live.title || live.summary || '';
  return {
    ...summary,
    source: summary.source || 'desktop',
    autoTitle: (!saved?.title && liveDisplay) ? liveDisplay : summary.autoTitle,
    liveTitle: live.title || '',
    liveSummary: live.summary || '',
    livePinned: live.pinned,
    liveArchived: live.archived,
    liveTags: live.tags,
    liveWorkspacePath: live.workspacePath || fallbackWs,
    hostProjectId: live.hostProjectId || '',
  };
}

function fmtRelativeShort(iso) {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const diffMin = Math.floor((Date.now() - ms) / 60_000);
  if (diffMin >= 0 && diffMin < 1) return '刚刚';
  if (diffMin >= 1 && diffMin < 60) return `${diffMin}m前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr >= 1 && diffHr < 24) return `${diffHr}h前`;
  const d = new Date(ms);
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fmtClockShort(iso) {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

async function buildUnreadInbox({ tzOffsetMinutes, projectId, refresh = false } = {}) {
  const scan = scanBrainConversations({ brainDir, forceRefresh: refresh });
  const { map: liveMap, syncedAt } = await getMergedLiveMetadata(PLUGIN_ROOT, dataDir);
  const mergedSummaries = scan.conversations.map(({ summary }) =>
    applyLiveMetaToSummary(summary, liveMap),
  );

  const { projects, conversations } = store.buildEffectiveProjects(mergedSummaries);
  const { startMs } = computeRangeBounds('today', tzOffsetMinutes);
  const inboxState = store.getInboxState(new Date(startMs).toISOString());

  const items = [];
  for (const c of conversations) {
    if (projectId && projectId !== 'all' && c.projectId !== projectId) continue;
    if (!isConversationUnread(c, inboxState)) continue;
    items.push({
      conversationId: c.id,
      source: c.source || 'desktop',
      title: c.title,
      projectId: c.projectId,
      projectName: c.projectName,
      projectIcon: c.projectIcon,
      projectColor: c.projectColor,
      tags: c.tags || [],
      lastTurnIndex: c.lastTurnIndex || c.turnCount,
      lastReplyAt: c.lastReplyAt,
      lastUserInputAt: c.lastUserInputAt,
      promptPreview: c.lastPromptPreview || '',
      replyPreview: c.lastReplyPreview || '',
      editedFiles: c.lastTurnEditedFiles || [],
      editedFilePaths: c.lastTurnEditedFilePaths || [],
      totalTokens: c.totalTokens,
      primaryModel: c.primaryModel,
    });
  }

  items.sort((a, b) => (b.lastReplyAt || '').localeCompare(a.lastReplyAt || ''));

  return {
    unreadCount: items.length,
    watermarkAt: inboxState.watermarkAt,
    syncedAt,
    items,
    projects: projects.map((p) => ({ id: p.id, name: p.name, icon: p.icon, color: p.color })),
  };
}

async function buildFilesList({
  range = 'today',
  tzOffsetMinutes,
  projectId,
  onlyEdited = false,
  query = '',
  refresh = false,
} = {}) {
  const scan = scanBrainConversations({ brainDir, forceRefresh: refresh });
  const { map: liveMap } = await getMergedLiveMetadata(PLUGIN_ROOT, dataDir);

  const detailById = new Map();
  const mergedSummaries = scan.conversations.map(({ summary, detail }) => {
    detailById.set(summary.id, detail);
    return applyLiveMetaToSummary(summary, liveMap);
  });

  const { conversations } = store.buildEffectiveProjects(mergedSummaries);
  const { startMs, endMs } = computeRangeBounds(range, tzOffsetMinutes);
  const q = String(query || '').trim().toLowerCase();

  const fileAgg = new Map();

  for (const conv of conversations) {
    if (projectId && projectId !== 'all' && conv.projectId !== projectId) continue;
    const detail = detailById.get(conv.id);
    if (!detail) continue;

    // 1. Touched workspace files
    for (const f of detail.touchedFiles || []) {
      const tsIso = f.lastTouchedAt || conv.updatedAt;
      const tsMs = Date.parse(tsIso || '');
      if (range !== 'all' && Number.isFinite(tsMs) && (tsMs < startMs || tsMs >= endMs)) continue;
      if (onlyEdited && (f.edits || 0) <= 0) continue;

      const key = f.path.toLowerCase();
      let entry = fileAgg.get(key);
      if (!entry) {
        const winPath = path.resolve(f.path);
        const name = path.basename(winPath);
        const ext = path.extname(name).toLowerCase();
        entry = {
          path: winPath,
          name,
          dir: path.dirname(winPath),
          ext,
          kind: 'workspace',
          reads: 0,
          edits: 0,
          lastTouchedAt: tsIso,
          projectId: conv.projectId,
          projectName: conv.projectName,
          projectIcon: conv.projectIcon,
          projectColor: conv.projectColor,
          conversationId: conv.id,
          conversationTitle: conv.title,
        };
        fileAgg.set(key, entry);
      }
      entry.reads += f.reads || 0;
      entry.edits += f.edits || 0;
      if (tsIso && (!entry.lastTouchedAt || tsIso > entry.lastTouchedAt)) {
        entry.lastTouchedAt = tsIso;
        entry.conversationId = conv.id;
        entry.conversationTitle = conv.title;
        entry.projectId = conv.projectId;
        entry.projectName = conv.projectName;
        entry.projectIcon = conv.projectIcon;
        entry.projectColor = conv.projectColor;
      }
    }

    // 2. Conversation artifacts
    for (const art of detail.artifactPaths || []) {
      const tsIso = art.mtimeIso || conv.updatedAt;
      const tsMs = Date.parse(tsIso || '');
      if (range !== 'all' && Number.isFinite(tsMs) && (tsMs < startMs || tsMs >= endMs)) continue;

      const key = art.path.toLowerCase();
      if (fileAgg.has(key)) continue;
      const winPath = path.resolve(art.path);
      fileAgg.set(key, {
        path: winPath,
        name: art.name,
        dir: path.dirname(winPath),
        ext: path.extname(art.name).toLowerCase(),
        kind: 'artifact',
        reads: 0,
        edits: 1,
        lastTouchedAt: tsIso,
        projectId: conv.projectId,
        projectName: conv.projectName,
        projectIcon: conv.projectIcon,
        projectColor: conv.projectColor,
        conversationId: conv.id,
        conversationTitle: conv.title,
      });
    }
  }

  let files = Array.from(fileAgg.values());
  if (q) {
    files = files.filter((f) =>
      `${f.name} ${f.path} ${f.projectName} ${f.conversationTitle}`.toLowerCase().includes(q),
    );
  }

  files.sort((a, b) => (b.lastTouchedAt || '').localeCompare(a.lastTouchedAt || ''));
  files = files.slice(0, 150).map((f) => ({
    ...f,
    exists: fs.existsSync(f.path),
  }));

  return {
    range,
    totalCount: files.length,
    files,
  };
}

function readUiHtml() {
  const htmlPath = process.env.WORKSPACE_HUB_HTML || path.join(PLUGIN_ROOT, 'ui', 'dist', 'app.html');
  return fs.readFileSync(htmlPath, 'utf8');
}

async function buildDashboard({ refresh = false } = {}) {
  const scan = scanBrainConversations({ brainDir, forceRefresh: refresh });
  const { map: liveMap, syncedAt } = await getMergedLiveMetadata(PLUGIN_ROOT, dataDir);

  const mergedSummaries = scan.conversations.map(({ summary }) =>
    applyLiveMetaToSummary(summary, liveMap),
  );

  const { projects, conversations } = store.buildEffectiveProjects(mergedSummaries);

  const modelTotals = new Map();
  let inputTokens = 0;
  let cacheReadTokens = 0;
  let outputTokens = 0;
  let turnCount = 0;
  const tagSet = new Set();

  for (const p of projects) {
    for (const t of p.tags || []) tagSet.add(t);
  }
  for (const c of conversations) {
    inputTokens += c.inputTokens;
    cacheReadTokens += c.cacheReadTokens;
    outputTokens += c.outputTokens;
    turnCount += c.turnCount;
    for (const t of c.tags || []) tagSet.add(t);
    for (const m of c.models || []) {
      modelTotals.set(m, (modelTotals.get(m) || 0) + 1);
    }
  }

  const totalInput = inputTokens + cacheReadTokens;
  const totalTokens = totalInput + outputTokens;

  const overview = {
    projectCount: projects.filter((p) => p.id !== 'unassigned').length,
    conversationCount: conversations.length,
    turnCount,
    inputTokens,
    cacheReadTokens,
    outputTokens,
    totalInput,
    totalTokens,
    cacheHitRate: totalInput > 0 ? cacheReadTokens / totalInput : 0,
    skippedDirs: scan.skippedDirs,
    brainDir: scan.brainDir,
    brainDirs: scan.brainDirs || [scan.brainDir],
    dataDir,
    scannedAt: new Date().toISOString(),
  };

  return {
    overview,
    projects,
    conversations,
    allTags: Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'zh-CN')),
    allModels: Array.from(modelTotals.keys()).sort(),
    capabilities: {
      liveConversationApi: hasLiveConversationApi(),
      titleCacheSyncedAt: syncedAt,
    },
  };
}

function fmtTokens(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function computeRangeBounds(range = 'today', tzOffsetMinutes) {
  const offset = typeof tzOffsetMinutes === 'number' && Number.isFinite(tzOffsetMinutes)
    ? tzOffsetMinutes
    : new Date().getTimezoneOffset();
  const offsetMs = offset * 60_000;
  const nowLocal = new Date(Date.now() - offsetMs);
  const localMidnightUtc = Date.UTC(
    nowLocal.getUTCFullYear(),
    nowLocal.getUTCMonth(),
    nowLocal.getUTCDate(),
  ) + offsetMs;
  const DAY = 86_400_000;

  if (range === 'yesterday') return { startMs: localMidnightUtc - DAY, endMs: localMidnightUtc };
  if (range === '3d') return { startMs: localMidnightUtc - 2 * DAY, endMs: Infinity };
  if (range === '7d') return { startMs: localMidnightUtc - 6 * DAY, endMs: Infinity };
  if (range === 'all') return { startMs: -Infinity, endMs: Infinity };
  return { startMs: localMidnightUtc, endMs: Infinity };
}

async function buildActivityTree({
  range = 'today',
  tzOffsetMinutes,
  projectId,
  clusterMode = 'compact',
  refresh = false,
} = {}) {
  const scan = scanBrainConversations({ brainDir, forceRefresh: refresh });
  const { map: liveMap, syncedAt } = await getMergedLiveMetadata(PLUGIN_ROOT, dataDir);

  const detailById = new Map();
  const mergedSummaries = scan.conversations.map(({ summary, detail }) => {
    detailById.set(summary.id, detail);
    return applyLiveMetaToSummary(summary, liveMap);
  });

  const { projects, conversations } = store.buildEffectiveProjects(mergedSummaries);
  const projectInfoMap = new Map(projects.map((p) => [p.id, p]));
  const { startMs, endMs } = computeRangeBounds(range, tzOffsetMinutes);
  const inboxState = store.getInboxState(new Date(computeRangeBounds('today', tzOffsetMinutes).startMs).toISOString());
  const nowMs = Date.now();
  let unreadCount = 0;
  for (const c of conversations) {
    if (isConversationUnread(c, inboxState)) unreadCount++;
  }

  let fallbackLatest = null;
  let fallbackLatestMs = -Infinity;

  const projectBuckets = new Map();
  const chronologicalFeed = [];
  const editedFileGlobalSet = new Set();

  // Order conversations newest first before applying range caps
  const sortedConvs = [...conversations].sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || ''),
  );
  const maxConvs = Infinity;
  let convProcessed = 0;

  for (const conv of sortedConvs) {
    const detail = detailById.get(conv.id);
    const turns = detail?.turns || [];

    // Track global latest turn across ALL conversations for fallback anchor
    for (const t of turns) {
      const effIso = t.lastTimestamp || t.timestamp || conv.updatedAt;
      const effMs = Date.parse(effIso || '') || 0;
      if (effMs > fallbackLatestMs) {
        fallbackLatestMs = effMs;
        const lbl = summarizeActionLabel([t]);
        fallbackLatest = {
          projectId: conv.projectId,
          projectName: conv.projectName,
          projectIcon: conv.projectIcon,
          projectColor: conv.projectColor,
          conversationId: conv.id,
          conversationTitle: conv.title,
          turnIndex: t.turnIndex,
          timestamp: t.timestamp,
          lastTimestamp: t.lastTimestamp || t.timestamp,
          shortLabel: lbl.shortLabel,
          actionIcon: lbl.actionIcon,
          promptPreview: t.promptPreview,
          replyPreview: t.replyPreview || '',
          editedFiles: t.editedFiles || [],
          editedFilePaths: t.editedFilePaths || [],
          tools: (t.tools || []).slice(0, 6),
          totalTokens: t.totalTokens || 0,
          models: t.models || [],
        };
      }
    }

    if (projectId && projectId !== 'all' && conv.projectId !== projectId) continue;

    let matchingTurns = turns.filter((t) => {
      const effIso = t.lastTimestamp || t.timestamp || conv.updatedAt;
      const effMs = Date.parse(effIso || '');
      if (!Number.isFinite(effMs)) return range === 'all';
      return effMs >= startMs && effMs < endMs;
    });

    if (matchingTurns.length === 0) continue;
    if (convProcessed >= maxConvs) continue;
    convProcessed++;

    // Keep all matching turns across all ranges so 'all' is always a strict superset of '7d'/'3d'

    // Ensure turns are chronological ascending inside conversation branch
    matchingTurns.sort((a, b) => a.turnIndex - b.turnIndex);

    const lastTurn = matchingTurns[matchingTurns.length - 1];
    const convLastActivityAt = lastTurn?.lastTimestamp || lastTurn?.timestamp || conv.updatedAt;
    const convRangeTokens = matchingTurns.reduce((sum, t) => sum + (t.totalTokens || 0), 0);

    const projMeta = projectInfoMap.get(conv.projectId);
    let bucket = projectBuckets.get(conv.projectId);
    if (!bucket) {
      bucket = {
        id: conv.projectId,
        name: projMeta?.name || conv.projectName,
        icon: projMeta?.icon || conv.projectIcon || '📁',
        color: projMeta?.color || conv.projectColor || '#4f46e5',
        tags: projMeta?.tags || [],
        isSaved: Boolean(projMeta?.isSaved),
        workspacePaths: projMeta?.workspacePaths || [],
        notes: projMeta?.notes || '',
        rangeConversationCount: 0,
        rangeTurnCount: 0,
        rangeTokens: 0,
        lastActivityAt: convLastActivityAt,
        hasNew: false,
        conversations: [],
      };
      projectBuckets.set(conv.projectId, bucket);
    }

    bucket.rangeConversationCount++;
    bucket.rangeTurnCount += matchingTurns.length;
    bucket.rangeTokens += convRangeTokens;
    if (convLastActivityAt && (!bucket.lastActivityAt || convLastActivityAt > bucket.lastActivityAt)) {
      bucket.lastActivityAt = convLastActivityAt;
    }

    const mappedTurns = matchingTurns.map((t) => {
      for (const fp of t.editedFilePaths || []) editedFileGlobalSet.add(fp.toLowerCase());
      return {
        turnIndex: t.turnIndex,
        timestamp: t.timestamp,
        lastTimestamp: t.lastTimestamp || t.timestamp,
        promptPreview: t.promptPreview,
        replyPreview: t.replyPreview || '',
        editedFiles: t.editedFiles || [],
        editedFilePaths: t.editedFilePaths || [],
        readFileCount: t.readFileCount || 0,
        toolCallCount: t.toolCallCount || 0,
        tools: (t.tools || []).slice(0, 6),
        totalTokens: t.totalTokens || 0,
        inputTokens: t.inputTokens || 0,
        cacheReadTokens: t.cacheReadTokens || 0,
        outputTokens: t.outputTokens || 0,
        models: t.models || [],
      };
    });

    const clusters = clusterTurns(mappedTurns, { mode: clusterMode, nowMs });

    bucket.conversations.push({
      id: conv.id,
      source: conv.source || 'desktop',
      title: conv.title,
      tags: conv.tags || [],
      pinned: Boolean(conv.pinned),
      lastActivityAt: convLastActivityAt,
      rangeTurnCount: mappedTurns.length,
      rangeTokens: convRangeTokens,
      totalTokens: conv.totalTokens,
      cacheHitRate: conv.cacheHitRate,
      primaryModel: conv.primaryModel,
      hasNew: clusters.some((cl) => cl.isNew),
      isUnread: isConversationUnread(conv, inboxState),
      clusters,
      turns: mappedTurns,
    });

    for (const mt of mappedTurns) {
      const lbl = summarizeActionLabel([mt]);
      chronologicalFeed.push({
        projectId: bucket.id,
        projectName: bucket.name,
        projectIcon: bucket.icon,
        projectColor: bucket.color,
        conversationId: conv.id,
        conversationTitle: conv.title,
        conversationTags: conv.tags || [],
        shortLabel: lbl.shortLabel,
        actionIcon: lbl.actionIcon,
        ...mt,
      });
    }
  }

  const treeProjects = Array.from(projectBuckets.values())
    .map((b) => ({
      ...b,
      conversations: b.conversations.sort((a, c) =>
        (c.lastActivityAt || '').localeCompare(a.lastActivityAt || ''),
      ),
    }))
    .sort((a, b) => (b.lastActivityAt || '').localeCompare(a.lastActivityAt || ''));

  // Always mark the single newest cluster across the active range as isNew
  // so the user can always spot the latest tip of the tree immediately.
  let newestClusterRef = null;
  let newestClusterMs = -Infinity;
  for (const p of treeProjects) {
    for (const c of p.conversations) {
      for (const cl of c.clusters) {
        const ms = Date.parse(cl.endTimestamp || cl.startTimestamp || '') || 0;
        if (ms > newestClusterMs) {
          newestClusterMs = ms;
          newestClusterRef = { p, c, cl };
        }
      }
    }
  }
  if (newestClusterRef) {
    newestClusterRef.cl.isNew = true;
    newestClusterRef.c.hasNew = true;
    newestClusterRef.p.hasNew = true;
  }

  let clusterCount = 0;
  let newNodeCount = 0;
  for (const p of treeProjects) {
    let projHasNew = false;
    for (const c of p.conversations) {
      c.hasNew = c.clusters.some((cl) => cl.isNew);
      if (c.hasNew) projHasNew = true;
      clusterCount += c.clusters.length;
      newNodeCount += c.clusters.filter((cl) => cl.isNew).length;
    }
    p.hasNew = projHasNew;
  }

  chronologicalFeed.sort((a, b) => {
    const aIso = a.lastTimestamp || a.timestamp || '';
    const bIso = b.lastTimestamp || b.timestamp || '';
    return bIso.localeCompare(aIso);
  });

  const cappedFeed = chronologicalFeed.slice(0, 120);
  const lastFocus = cappedFeed[0] || null;
  const stats = {
    projectCount: treeProjects.length,
    conversationCount: treeProjects.reduce((sum, p) => sum + p.rangeConversationCount, 0),
    turnCount: treeProjects.reduce((sum, p) => sum + p.rangeTurnCount, 0),
    clusterCount,
    newNodeCount,
    unreadCount,
    totalTokens: treeProjects.reduce((sum, p) => sum + p.rangeTokens, 0),
    editedFileCount: editedFileGlobalSet.size,
  };

  return {
    range,
    clusterMode,
    syncedAt,
    stats,
    lastFocus,
    fallbackLatest,
    treeProjects,
    chronologicalFeed: cappedFeed,
  };
}

const server = new McpServer({
  name: 'workspace-hub',
  version: '1.0.0',
});

server.registerResource(
  'workspace-hub-app',
  APP_URI,
  {
    description: 'Workspace Hub interactive project & conversation analytics UI',
    mimeType: 'text/html;profile=mcp-app',
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: 'text/html;profile=mcp-app',
        text: readUiHtml(),
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  }),
);

server.registerTool(
  'open_workspace_hub',
  {
    title: 'Workspace Hub',
    description: 'Open Workspace Hub to edit project icons/tags and visualize conversation content, touched files, tool usage, and token consumption.',
    inputSchema: {
      conversationId: z.string().optional(),
      projectId: z.string().optional(),
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'global', title: 'Workspace Hub' },
          { type: 'aux_pane', title: 'Workspace Hub' },
        ],
      },
    },
  },
  async (args = {}) => {
    const dash = await buildDashboard({ refresh: false });
    const o = dash.overview;
    const summaryText = `Workspace Hub 已就绪：共扫描 ${o.conversationCount} 个对话、${o.projectCount} 个项目，累计消耗 ${fmtTokens(o.totalTokens)} Tokens（缓存命中率 ${(o.cacheHitRate * 100).toFixed(1)}%）。`;

    const initialConversationId = args.conversationId || process.env.ANTIGRAVITY_CONVERSATION_ID || null;
    const initialProjectId = args.projectId || null;

    return {
      content: [{ type: 'text', text: summaryText }],
      structuredContent: {
        initialConversationId,
        initialProjectId,
        summary: o,
      },
    };
  },
);

server.registerTool(
  'hub_get_activity_tree',
  {
    title: 'Get activity focus tree',
    description: 'App-only tool returning a time-scoped Project -> Conversation -> Turn activity tree and chronological cross-project feed.',
    inputSchema: {
      range: z.enum(['today', 'yesterday', '3d', '7d', 'all']).optional(),
      tzOffsetMinutes: z.number().optional(),
      projectId: z.string().optional(),
      clusterMode: z.enum(['compact', 'raw']).optional(),
      refresh: z.boolean().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  async (args = {}) => {
    const data = await buildActivityTree(args);
    return {
      content: [{ type: 'text', text: `Loaded activity tree (${data.range}): ${data.stats.projectCount} projects, ${data.stats.conversationCount} conversations, ${data.stats.turnCount} turns.` }],
      structuredContent: data,
    };
  },
);

server.registerTool(
  'hub_get_dashboard',
  {
    title: 'Get Workspace Hub dashboard data',
    description: 'App-only tool returning all projects, conversations, tags, and aggregate token metrics.',
    inputSchema: {
      refresh: z.boolean().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  async (args = {}) => {
    const data = await buildDashboard({ refresh: Boolean(args.refresh) });
    return {
      content: [{ type: 'text', text: `Loaded ${data.conversations.length} conversations.` }],
      structuredContent: data,
    };
  },
);

server.registerTool(
  'hub_get_conversation_detail',
  {
    title: 'Get conversation detail metrics',
    description: 'App-only tool returning turn-by-turn token breakdown, models, tools, touched files, and artifacts for a conversation.',
    inputSchema: {
      conversationId: z.string(),
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  async ({ conversationId }) => {
    const parsed = getSingleConversation(conversationId, { brainDir });
    if (!parsed) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Conversation not found or unreadable: ${conversationId}` }],
      };
    }
    const meta = store.getConversationMeta(conversationId) || {};
    const { map: liveMap } = await getMergedLiveMetadata(PLUGIN_ROOT, dataDir);
    const mergedSummary = applyLiveMetaToSummary(parsed.summary, liveMap);
    const { conversations: resolvedConvs } = store.buildEffectiveProjects([mergedSummary]);
    const assigned = resolvedConvs[0] || null;
    const resolvedTags = meta.tags !== undefined ? meta.tags : (mergedSummary.liveTags || []);
    const resolvedPinned = meta.pinned !== undefined ? Boolean(meta.pinned) : Boolean(mergedSummary.livePinned);

    const detail = {
      ...parsed.detail,
      title: meta.title || mergedSummary.autoTitle,
      customTitle: meta.title || '',
      projectId: assigned?.projectId || parsed.summary.inferredProjectId,
      projectName: assigned?.projectName || parsed.summary.inferredWorkspaceName,
      projectIcon: assigned?.projectIcon || '📁',
      projectColor: assigned?.projectColor || '#4f46e5',
      tags: Array.isArray(resolvedTags) ? resolvedTags : [],
      pinned: resolvedPinned,
      notes: meta.notes || '',
    };

    return {
      content: [{ type: 'text', text: `Detail loaded for ${conversationId}.` }],
      structuredContent: detail,
    };
  },
);

server.registerTool(
  'hub_save_project',
  {
    title: 'Save project icon, color, and tags',
    description: 'App-only tool persisting custom project icon, color, name, tags, and workspace mappings.',
    inputSchema: {
      id: z.string(),
      name: z.string().optional(),
      icon: z.string().optional(),
      color: z.string().optional(),
      tags: z.array(z.string()).optional(),
      workspacePaths: z.array(z.string()).optional(),
      notes: z.string().optional(),
      delete: z.boolean().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  async (args) => {
    const saved = store.saveProject(args);
    return {
      content: [{ type: 'text', text: args.delete ? `Deleted project ${args.id}` : `Saved project ${saved.id}` }],
      structuredContent: saved,
    };
  },
);

server.registerTool(
  'hub_save_conversation_meta',
  {
    title: 'Save conversation tags and metadata',
    description: 'App-only tool persisting conversation title, project reassignment, tags, pinned flag, and notes.',
    inputSchema: {
      conversationId: z.string(),
      title: z.string().optional(),
      projectId: z.string().optional(),
      tags: z.array(z.string()).optional(),
      pinned: z.boolean().optional(),
      notes: z.string().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  async (args) => {
    const saved = store.saveConversationMeta(args);
    const parsed = getSingleConversation(args.conversationId, { brainDir });
    const liveSync = parsed?.summary?.source === 'cli'
      ? { synced: false, reason: 'cli-conversation' }
      : await syncConversationToLiveApi(args.conversationId, {
        title: args.title,
        tags: args.tags,
        pinned: args.pinned,
      });
    return {
      content: [{ type: 'text', text: `Saved metadata for ${args.conversationId}` }],
      structuredContent: { ...saved, liveSync },
    };
  },
);

server.registerTool(
  'hub_get_unread_inbox',
  {
    title: 'Get unread agent replies',
    description: 'App-only tool listing conversations with agent replies the user has not opened or marked read yet.',
    inputSchema: {
      tzOffsetMinutes: z.number().optional(),
      projectId: z.string().optional(),
      refresh: z.boolean().optional(),
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  async (args = {}) => {
    const data = await buildUnreadInbox(args);
    return {
      content: [{ type: 'text', text: `Found ${data.unreadCount} unread replies.` }],
      structuredContent: data,
    };
  },
);

server.registerTool(
  'hub_mark_read',
  {
    title: 'Mark conversation replies read',
    description: 'App-only tool marking a single conversation or all conversations as read.',
    inputSchema: {
      conversationId: z.string().optional(),
      all: z.boolean().optional(),
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  async (args = {}) => {
    if (args.all) {
      const res = store.markAllSeen();
      return {
        content: [{ type: 'text', text: 'Marked all conversations as read.' }],
        structuredContent: res,
      };
    }
    const res = store.markConversationSeen(args.conversationId);
    return {
      content: [{ type: 'text', text: `Marked ${args.conversationId} as read.` }],
      structuredContent: res,
    };
  },
);

server.registerTool(
  'hub_get_files',
  {
    title: 'Get recent files and artifacts',
    description: 'App-only tool aggregating touched workspace files and conversation artifacts across projects.',
    inputSchema: {
      range: z.enum(['today', 'yesterday', '3d', '7d', 'all']).optional(),
      tzOffsetMinutes: z.number().optional(),
      projectId: z.string().optional(),
      onlyEdited: z.boolean().optional(),
      query: z.string().optional(),
      refresh: z.boolean().optional(),
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  async (args = {}) => {
    const data = await buildFilesList(args);
    return {
      content: [{ type: 'text', text: `Loaded ${data.totalCount} files.` }],
      structuredContent: data,
    };
  },
);

server.registerTool(
  'hub_open_local_path',
  {
    title: 'Open file or reveal folder locally',
    description: 'App-only tool opening a local file with the OS default app or revealing it in Windows Explorer.',
    inputSchema: {
      filePath: z.string(),
      mode: z.enum(['open', 'reveal', 'folder']).optional(),
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  async ({ filePath, mode = 'reveal' }) => {
    const res = openLocalPath(filePath, mode);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.ok ? `Opened (${res.mode}): ${res.path}` : res.error }],
      structuredContent: res,
    };
  },
);

server.registerTool(
  'hub_break_reminder',
  {
    title: 'Manage break reminder alarm',
    description: 'App-only tool configuring, starting, pausing, snoozing, resetting, or testing the desktop break alarm.',
    inputSchema: {
      action: z.enum(['status', 'configure', 'start', 'pause', 'reset', 'snooze', 'test']).optional(),
      enabled: z.boolean().optional(),
      intervalMinutes: z.number().optional(),
      message: z.string().optional(),
      playSound: z.boolean().optional(),
      snoozeMinutes: z.number().optional(),
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  async (args = {}) => {
    const status = breakReminder.handleAction(args);
    return {
      content: [{ type: 'text', text: `Break reminder ${status.enabled ? 'enabled' : 'paused'} (${status.intervalMinutes}m).` }],
      structuredContent: status,
    };
  },
);

server.registerTool(
  'trigger_break_alarm',
  {
    title: 'Trigger break alarm popup',
    description: 'Pop up an always-on-top desktop break reminder alarm window immediately (callable by external scheduled tasks).',
    inputSchema: {
      title: z.string().optional(),
      message: z.string().optional(),
    },
  },
  async (args = {}) => {
    const res = breakReminder.triggerPopup({
      testOnly: true,
      title: args.title || '离座休息提醒',
      message: args.message,
    });
    return {
      content: [{ type: 'text', text: res.triggered ? '已弹出桌面离座提醒窗口。' : `未弹出提醒：${res.reason || 'unknown'}` }],
      structuredContent: res,
    };
  },
);

server.registerTool(
  'get_focus_links',
  {
    title: 'Get clickable conversation focus links',
    description: 'Return a compact Markdown list of unread agent replies and recent active conversations with clickable native [Title](conversation://<id>) links. Output the returned Markdown directly to the user without reading transcripts or calling extra tools.',
    inputSchema: {
      range: z.enum(['today', 'yesterday', '3d', '7d']).optional(),
      onlyUnread: z.boolean().optional(),
      limit: z.number().optional(),
      tzOffsetMinutes: z.number().optional(),
    },
  },
  async (args = {}) => {
    const range = args.range || 'today';
    const onlyUnread = Boolean(args.onlyUnread);
    const limit = Math.min(30, Math.max(1, Math.round(Number(args.limit) || 12)));
    const tzOffsetMinutes = args.tzOffsetMinutes;

    const [inbox, tree] = await Promise.all([
      buildUnreadInbox({ tzOffsetMinutes, refresh: false }),
      onlyUnread
        ? Promise.resolve(null)
        : buildActivityTree({ range, tzOffsetMinutes, clusterMode: 'compact', refresh: false }),
    ]);

    const rangeNames = { today: '今天', yesterday: '昨天', '3d': '近 3 天', '7d': '近 7 天' };
    const lines = [];

    const unreadItems = (inbox.items || []).slice(0, limit);
    if (unreadItems.length > 0) {
      lines.push(`### 📬 待查看回复 (${inbox.unreadCount})`);
      for (const it of unreadItems) {
        const cleanTitle = String(it.title || it.conversationId).replace(/[\[\]]/g, '');
        const act = it.editedFiles?.length ? `✎ 改${it.editedFiles.length}文件` : `T${it.lastTurnIndex}`;
        const label = it.source === 'cli'
          ? `**${cleanTitle}** \`CLI\``
          : `[${cleanTitle}](conversation://${it.conversationId})`;
        lines.push(`- ${it.projectIcon} **${it.projectName}** · ${label} — \`${act}\` · ${fmtRelativeShort(it.lastReplyAt)}`);
      }
    }

    const activeItems = [];
    if (!onlyUnread && tree) {
      for (const p of tree.treeProjects || []) {
        for (const c of p.conversations || []) {
          activeItems.push({
            projectName: p.name,
            projectIcon: p.icon,
            conversationId: c.id,
            source: c.source || 'desktop',
            title: c.title,
            isUnread: Boolean(c.isUnread),
            lastActivityAt: c.lastActivityAt,
            clusterTrail: (c.clusters || []).slice(-3).map((cl) => `${cl.actionIcon}${cl.shortLabel}`).join(' → '),
          });
        }
      }
      activeItems.sort((a, b) => (b.lastActivityAt || '').localeCompare(a.lastActivityAt || ''));
      const topActive = activeItems.slice(0, limit);
      if (topActive.length > 0) {
        if (lines.length > 0) lines.push('');
        lines.push(`### 🌳 ${rangeNames[range] || range}活跃 (${activeItems.length})`);
        for (const it of topActive) {
          const cleanTitle = String(it.title || it.conversationId).replace(/[\[\]]/g, '');
          const badge = it.isUnread ? ' 🔴待看' : '';
          const label = it.source === 'cli'
            ? `**${cleanTitle}** \`CLI\``
            : `[${cleanTitle}](conversation://${it.conversationId})`;
          lines.push(`- ${it.projectIcon} **${it.projectName}** · ${label}${badge} — \`${it.clusterTrail}\` · ${fmtClockShort(it.lastActivityAt)}`);
        }
      }
    }

    if (lines.length === 0) {
      lines.push(onlyUnread ? '✨ 当前没有未读的 AI 回复。' : `当前（${rangeNames[range] || range}）没有活跃对话记录。`);
    }

    return {
      content: [{ type: 'text', text: lines.join('\n') }],
      structuredContent: {
        range,
        unreadCount: inbox.unreadCount,
        activeCount: activeItems.length,
        syncedAt: inbox.syncedAt || tree?.syncedAt || null,
        unreadItems: unreadItems.map((it) => ({
          conversationId: it.conversationId,
          title: it.title,
          projectName: it.projectName,
          lastReplyAt: it.lastReplyAt,
        })),
        activeItems: activeItems.slice(0, limit).map((it) => ({
          conversationId: it.conversationId,
          title: it.title,
          projectName: it.projectName,
          isUnread: it.isUnread,
          lastActivityAt: it.lastActivityAt,
        })),
      },
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
