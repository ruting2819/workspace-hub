import fs from 'node:fs';
import path from 'node:path';
import { slugifyProjectId, workspaceNameFromPath } from './transcript-parser.mjs';

export const OBSIDIAN_PALETTE = [
  '#4f46e5', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#a855f7', // Violet
  '#f97316', // Coral Orange
  '#ec4899', // Rose Pink
  '#3b82f6', // Blue
];

const DEFAULT_BREAK_REMINDER = {
  enabled: false,
  intervalMinutes: 45,
  message: '该起身活动、喝水、远眺 2 分钟啦！',
  playSound: true,
  nextTriggerAt: null,
  lastTriggeredAt: null,
  snoozeCount: 0,
};

const DEFAULT_STORE = {
  version: 1,
  projects: {},
  conversations: {},
  inbox: {
    watermarkAt: null,
    seenByConv: {},
  },
  breakReminder: { ...DEFAULT_BREAK_REMINDER },
};

function sanitizeTagList(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of tags) {
    const t = String(raw ?? '').trim().slice(0, 32);
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function normalizeWsPath(p) {
  let s = String(p ?? '').trim().replace(/\\/g, '/').replace(/\/+/g, '/');
  if (s.length > 3 && s.endsWith('/')) s = s.slice(0, -1);
  if (/^[A-Z]:\//.test(s)) s = s[0].toLowerCase() + s.slice(1);
  return s;
}

export class HubStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.storePath = path.join(dataDir, 'hub-store.json');
    this.data = this._load();
  }

  _load() {
    try {
      const raw = fs.readFileSync(this.storePath, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        version: 1,
        projects: parsed && typeof parsed.projects === 'object' && parsed.projects ? parsed.projects : {},
        conversations: parsed && typeof parsed.conversations === 'object' && parsed.conversations ? parsed.conversations : {},
        inbox: {
          watermarkAt: parsed?.inbox?.watermarkAt || null,
          seenByConv: parsed?.inbox?.seenByConv && typeof parsed.inbox.seenByConv === 'object'
            ? parsed.inbox.seenByConv
            : {},
        },
        breakReminder: {
          ...DEFAULT_BREAK_REMINDER,
          ...(parsed?.breakReminder && typeof parsed.breakReminder === 'object' ? parsed.breakReminder : {}),
        },
      };
    } catch {
      return {
        version: 1,
        projects: {},
        conversations: {},
        inbox: { watermarkAt: null, seenByConv: {} },
        breakReminder: { ...DEFAULT_BREAK_REMINDER },
      };
    }
  }

  _save() {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const tmpPath = `${this.storePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.storePath);
  }

  getProject(id) {
    return this.data.projects[id] || null;
  }

  saveProject(input) {
    const id = String(input.id || '').trim();
    if (!id) throw new Error('Project id is required');

    if (input.delete) {
      delete this.data.projects[id];
      // Clear references from conversation overrides pointing at deleted project
      for (const meta of Object.values(this.data.conversations)) {
        if (meta && meta.projectId === id) {
          delete meta.projectId;
        }
      }
      this._save();
      return { deleted: true, id };
    }

    const existing = this.data.projects[id] || {
      id,
      name: id,
      icon: '📁',
      color: OBSIDIAN_PALETTE[Object.keys(this.data.projects).length % OBSIDIAN_PALETTE.length],
      tags: [],
      workspacePaths: [],
      notes: '',
    };

    const next = {
      id,
      name: input.name !== undefined ? String(input.name).trim() || existing.name : existing.name,
      icon: input.icon !== undefined ? String(input.icon).trim().slice(0, 32) || '📁' : existing.icon,
      color: input.color !== undefined ? String(input.color).trim() || existing.color : existing.color,
      tags: input.tags !== undefined ? sanitizeTagList(input.tags) : sanitizeTagList(existing.tags),
      workspacePaths: input.workspacePaths !== undefined
        ? Array.from(new Set(input.workspacePaths.map(normalizeWsPath).filter(Boolean)))
        : (existing.workspacePaths || []),
      notes: input.notes !== undefined ? String(input.notes).slice(0, 500) : (existing.notes || ''),
      updatedAt: new Date().toISOString(),
    };

    this.data.projects[id] = next;
    this._save();
    return next;
  }

  getConversationMeta(convId) {
    return this.data.conversations[convId] || null;
  }

  getInboxState(defaultWatermarkIso) {
    if (!this.data.inbox) this.data.inbox = { watermarkAt: null, seenByConv: {} };
    return {
      watermarkAt: this.data.inbox.watermarkAt || defaultWatermarkIso,
      seenByConv: this.data.inbox.seenByConv || {},
    };
  }

  markConversationSeen(convId, seenAtIso = new Date().toISOString()) {
    const id = String(convId || '').trim();
    if (!id) throw new Error('conversationId is required');
    if (!this.data.inbox) this.data.inbox = { watermarkAt: null, seenByConv: {} };
    if (!this.data.inbox.seenByConv) this.data.inbox.seenByConv = {};
    this.data.inbox.seenByConv[id] = seenAtIso;
    this._save();
    return { conversationId: id, seenAt: seenAtIso };
  }

  markAllSeen(atIso = new Date().toISOString()) {
    if (!this.data.inbox) this.data.inbox = { watermarkAt: null, seenByConv: {} };
    this.data.inbox.watermarkAt = atIso;
    this.data.inbox.seenByConv = {};
    this._save();
    return { watermarkAt: atIso };
  }

  getBreakReminder() {
    return {
      ...DEFAULT_BREAK_REMINDER,
      ...(this.data.breakReminder || {}),
    };
  }

  saveBreakReminder(patch) {
    this.data.breakReminder = {
      ...this.getBreakReminder(),
      ...patch,
    };
    this._save();
    return this.data.breakReminder;
  }

  saveConversationMeta(input) {
    const convId = String(input.conversationId || '').trim();
    if (!convId) throw new Error('conversationId is required');

    const existing = this.data.conversations[convId] || {};
    const next = { ...existing };

    if (input.title !== undefined) {
      const t = String(input.title).trim();
      if (t) next.title = t.slice(0, 140);
      else delete next.title;
    }
    if (input.projectId !== undefined) {
      const p = String(input.projectId).trim();
      if (p) next.projectId = p;
      else delete next.projectId;
    }
    if (input.tags !== undefined) {
      next.tags = sanitizeTagList(input.tags);
    }
    if (input.pinned !== undefined) {
      next.pinned = Boolean(input.pinned);
    }
    if (input.notes !== undefined) {
      next.notes = String(input.notes).slice(0, 800);
    }
    next.updatedAt = new Date().toISOString();

    this.data.conversations[convId] = next;
    this._save();
    return { conversationId: convId, ...next };
  }

  buildEffectiveProjects(summaries) {
    const projectMap = new Map();

    // 1. Seed with saved projects
    for (const [id, proj] of Object.entries(this.data.projects)) {
      projectMap.set(id, {
        ...proj,
        tags: sanitizeTagList(proj.tags),
        workspacePaths: (proj.workspacePaths || []).map(normalizeWsPath).filter(Boolean),
        isSaved: true,
        conversationCount: 0,
        turnCount: 0,
        inputTokens: 0,
        cacheReadTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        cacheHitRate: 0,
        lastUpdatedAt: null,
      });
    }

    // Helper: match workspace path or file path to a saved project
    const findSavedByWorkspace = (wsPath) => {
      if (!wsPath) return null;
      const norm = normalizeWsPath(wsPath).toLowerCase();
      let bestId = null;
      let bestLen = -1;
      for (const proj of projectMap.values()) {
        if (!proj.isSaved) continue;
        for (const candidate of proj.workspacePaths) {
          const cNorm = candidate.toLowerCase();
          if ((norm === cNorm || norm.startsWith(cNorm + '/')) && cNorm.length > bestLen) {
            bestId = proj.id;
            bestLen = cNorm.length;
          }
        }
      }
      return bestId;
    };

    // Helper: match any touched file against registered projects (immune to external ~/.gemini/ or tmp noise)
    const findSavedByTouchedFiles = (filePaths) => {
      if (!Array.isArray(filePaths) || filePaths.length === 0) return null;
      const hits = new Map();
      for (const fp of filePaths) {
        const pid = findSavedByWorkspace(fp);
        if (pid) hits.set(pid, (hits.get(pid) || 0) + 1);
      }
      let bestId = null;
      let bestCount = 0;
      for (const [pid, cnt] of hits.entries()) {
        if (cnt > bestCount) {
          bestId = pid;
          bestCount = cnt;
        }
      }
      return bestId;
    };

    let autoColorIdx = Object.keys(this.data.projects).length;

    const ensureAutoProject = (wsPath) => {
      const normWs = normalizeWsPath(wsPath);
      if (!normWs) return 'unassigned';
      const pid = slugifyProjectId(normWs);
      if (!projectMap.has(pid)) {
        projectMap.set(pid, {
          id: pid,
          name: workspaceNameFromPath(normWs),
          icon: '📁',
          color: OBSIDIAN_PALETTE[autoColorIdx++ % OBSIDIAN_PALETTE.length],
          tags: [],
          workspacePaths: [normWs],
          notes: '',
          isSaved: false,
          conversationCount: 0,
          turnCount: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          cacheHitRate: 0,
          lastUpdatedAt: null,
        });
      }
      return pid;
    };

    const ensureUnassignedProject = () => {
      if (!projectMap.has('unassigned')) {
        projectMap.set('unassigned', {
          id: 'unassigned',
          name: '未分组',
          icon: '🗂️',
          color: '#64748b',
          tags: [],
          workspacePaths: [],
          notes: '',
          isSaved: false,
          conversationCount: 0,
          turnCount: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          cacheHitRate: 0,
          lastUpdatedAt: null,
        });
      }
      return 'unassigned';
    };

    // Pre-pass: compute consensus workspace / saved project per Antigravity hostProjectId
    const hostGroupVotes = new Map();
    for (const s of summaries) {
      const hp = String(s.hostProjectId || '').trim();
      if (!hp) continue;
      let tally = hostGroupVotes.get(hp);
      if (!tally) {
        tally = { saved: new Map(), ws: new Map() };
        hostGroupVotes.set(hp, tally);
      }
      const addWsVote = (wsRaw, weight) => {
        const normWs = normalizeWsPath(wsRaw);
        if (!normWs) return;
        const key = normWs.toLowerCase();
        const prev = tally.ws.get(key) || { path: normWs, score: 0 };
        prev.score += weight;
        tally.ws.set(key, prev);
        const matchedSaved = findSavedByWorkspace(normWs);
        if (matchedSaved) {
          tally.saved.set(matchedSaved, (tally.saved.get(matchedSaved) || 0) + weight);
        }
      };
      if (s.liveWorkspacePath) {
        addWsVote(s.liveWorkspacePath, 5);
      } else if (s.inferredWorkspace) {
        addWsVote(s.inferredWorkspace, 2);
      }
      const byFiles = findSavedByTouchedFiles(s.topFiles);
      if (byFiles) {
        tally.saved.set(byFiles, (tally.saved.get(byFiles) || 0) + 1);
      }
    }

    const hostProjectConsensus = new Map();
    for (const [hp, tally] of hostGroupVotes.entries()) {
      let bestSaved = null;
      let bestSavedScore = 0;
      for (const [sid, sc] of tally.saved.entries()) {
        if (sc > bestSavedScore) {
          bestSaved = sid;
          bestSavedScore = sc;
        }
      }
      let bestWs = null;
      let bestWsScore = 0;
      for (const entry of tally.ws.values()) {
        if (entry.score > bestWsScore) {
          bestWs = entry.path;
          bestWsScore = entry.score;
        }
      }
      if (bestSaved || bestWs) {
        hostProjectConsensus.set(hp, { savedProjectId: bestSaved, wsPath: bestWs });
      }
    }

    const assignedConversations = summaries.map((s) => {
      const meta = this.data.conversations[s.id] || {};
      // Priority 1: Explicit user override in Detail Drawer
      let projectId = meta.projectId && projectMap.has(meta.projectId) ? meta.projectId : null;

      // Priority 2: Authoritative live host workspace synced from Antigravity
      if (!projectId && s.liveWorkspacePath) {
        projectId = findSavedByWorkspace(s.liveWorkspacePath) || ensureAutoProject(s.liveWorkspacePath);
      }
      // Priority 3: Antigravity hostProjectId consensus
      if (!projectId && s.hostProjectId) {
        const consensus = hostProjectConsensus.get(String(s.hostProjectId).trim());
        if (consensus) {
          if (consensus.savedProjectId && projectMap.has(consensus.savedProjectId)) {
            projectId = consensus.savedProjectId;
          } else if (consensus.wsPath) {
            projectId = findSavedByWorkspace(consensus.wsPath) || ensureAutoProject(consensus.wsPath);
          }
        }
      }
      // Priority 4: Known registered project workspace match across touched files
      if (!projectId && Array.isArray(s.topFiles) && s.topFiles.length > 0) {
        projectId = findSavedByTouchedFiles(s.topFiles);
      }
      // Priority 5: Inferred workspace path
      if (!projectId && s.inferredWorkspace) {
        projectId = findSavedByWorkspace(s.inferredWorkspace) || ensureAutoProject(s.inferredWorkspace);
      }
      // Priority 6: Unassigned fallback
      if (!projectId) {
        projectId = ensureUnassignedProject();
      }

      const proj = projectMap.get(projectId);
      proj.conversationCount++;
      proj.turnCount += s.turnCount;
      proj.inputTokens += s.inputTokens;
      proj.cacheReadTokens += s.cacheReadTokens;
      proj.outputTokens += s.outputTokens;
      proj.totalTokens += s.totalTokens;
      if (!proj.lastUpdatedAt || (s.updatedAt && s.updatedAt > proj.lastUpdatedAt)) {
        proj.lastUpdatedAt = s.updatedAt;
      }

      return {
        ...s,
        title: meta.title || s.autoTitle,
        customTitle: meta.title || '',
        projectId,
        projectName: proj.name,
        projectIcon: proj.icon,
        projectColor: proj.color,
        tags: meta.tags !== undefined ? sanitizeTagList(meta.tags) : sanitizeTagList(s.liveTags),
        pinned: meta.pinned !== undefined ? Boolean(meta.pinned) : Boolean(s.livePinned),
        notes: meta.notes || '',
      };
    });

    const projects = Array.from(projectMap.values()).map((p) => {
      const totalIn = p.inputTokens + p.cacheReadTokens;
      return {
        ...p,
        cacheHitRate: totalIn > 0 ? p.cacheReadTokens / totalIn : 0,
      };
    });

    projects.sort((a, b) => {
      if (a.id === 'unassigned' && b.id !== 'unassigned') return 1;
      if (b.id === 'unassigned' && a.id !== 'unassigned') return -1;
      return b.totalTokens - a.totalTokens || b.conversationCount - a.conversationCount;
    });

    return { projects, conversations: assignedConversations };
  }
}

export function hasLiveConversationApi() {
  return Boolean(process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN);
}

export async function syncConversationToLiveApi(conversationId, { title, tags, pinned }) {
  if (!hasLiveConversationApi()) return { synced: false, reason: 'unavailable' };
  const annotations = {};
  if (title !== undefined && title.trim()) annotations.title = title.trim();
  if (pinned !== undefined) annotations.pinned = Boolean(pinned);
  if (Array.isArray(tags) && tags.length > 0) annotations.tags = tags;
  if (Object.keys(annotations).length === 0) return { synced: false, reason: 'noop' };

  try {
    const res = await fetch(
      `http://${process.env.ANTIGRAVITY_LS_ADDRESS}/product.v1.ConversationService/UpdateConversation`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Connect-Protocol-Version': '1',
          'x-antigravity-csrf-token': process.env.ANTIGRAVITY_CSRF_TOKEN,
        },
        body: JSON.stringify({ conversationId, annotations }),
        signal: AbortSignal.timeout(1500),
      },
    );
    return { synced: res.ok, status: res.status };
  } catch (err) {
    return { synced: false, reason: err?.message || 'error' };
  }
}

const liveCacheMemo = {
  path: null,
  mtimeMs: -1,
  size: -1,
  map: new Map(),
  syncedAt: null,
};

export function loadSyncedLiveMetadata(pluginRoot, dataDir) {
  const candidates = Array.from(new Set([
    path.join(pluginRoot, '.data', 'live-metadata-cache.json'),
    dataDir ? path.join(dataDir, 'live-metadata-cache.json') : null,
  ].filter(Boolean)));

  let best = null;
  for (const fp of candidates) {
    try {
      const stat = fs.statSync(fp);
      if (!stat.isFile()) continue;
      if (!best || stat.mtimeMs > best.mtimeMs) {
        best = { path: fp, mtimeMs: stat.mtimeMs, size: stat.size };
      }
    } catch {
      // ignore missing/unreadable candidate
    }
  }

  if (!best) {
    return { map: new Map(), syncedAt: null };
  }

  if (
    liveCacheMemo.path === best.path &&
    liveCacheMemo.mtimeMs === best.mtimeMs &&
    liveCacheMemo.size === best.size
  ) {
    return { map: liveCacheMemo.map, syncedAt: liveCacheMemo.syncedAt };
  }

  try {
    const raw = fs.readFileSync(best.path, 'utf8');
    const parsed = JSON.parse(raw);
    const map = new Map();
    const convs = parsed?.conversations && typeof parsed.conversations === 'object'
      ? parsed.conversations
      : {};
    for (const [id, c] of Object.entries(convs)) {
      if (!id || !c || typeof c !== 'object') continue;
      map.set(id, {
        title: String(c.title || '').trim(),
        summary: String(c.summary || '').trim(),
        tags: Array.isArray(c.tags) ? c.tags : [],
        pinned: Boolean(c.pinned),
        archived: Boolean(c.archived),
        workspacePath: normalizeWsPath(c.workspacePath || ''),
        hostProjectId: String(c.projectId || '').trim(),
      });
    }
    liveCacheMemo.path = best.path;
    liveCacheMemo.mtimeMs = best.mtimeMs;
    liveCacheMemo.size = best.size;
    liveCacheMemo.map = map;
    liveCacheMemo.syncedAt = parsed?.syncedAt || null;
    return { map, syncedAt: liveCacheMemo.syncedAt };
  } catch {
    return { map: new Map(), syncedAt: null };
  }
}

export async function fetchLiveConversationTitles() {
  const map = new Map();
  if (!hasLiveConversationApi()) return map;
  let pageToken = '';
  let page = 0;
  try {
    while (page < 20) {
      page++;
      const body = { pageSize: 100, includeArchived: true };
      if (pageToken) body.pageToken = pageToken;
      const res = await fetch(
        `http://${process.env.ANTIGRAVITY_LS_ADDRESS}/product.v1.ConversationService/ListConversations`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Connect-Protocol-Version': '1',
            'x-antigravity-csrf-token': process.env.ANTIGRAVITY_CSRF_TOKEN,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(1500),
        },
      );
      if (!res.ok) break;
      const json = await res.json();
      for (const c of json.conversations || []) {
        if (!c?.id) continue;
        let rawWs =
          (Array.isArray(c.metadata?.workspaceUris) && c.metadata.workspaceUris[0]) ||
          c.metadata?.workspaceUri ||
          c.metadata?.workspacePath ||
          (Array.isArray(c.state?.workspaceUris) && c.state.workspaceUris[0]) ||
          (Array.isArray(c.workspaceUris) && c.workspaceUris[0]) ||
          '';
        if (typeof rawWs === 'string') {
          if (rawWs.startsWith('file:///')) {
            try { rawWs = decodeURIComponent(rawWs.slice(8)); } catch { /* ignore */ }
          } else if (rawWs.startsWith('file://')) {
            try { rawWs = decodeURIComponent(rawWs.slice(7)); } catch { /* ignore */ }
          }
        }
        map.set(c.id, {
          title: String(c.annotations?.title || '').trim(),
          summary: String(c.state?.summary || '').trim(),
          tags: Array.isArray(c.annotations?.tags) ? c.annotations.tags : [],
          pinned: Boolean(c.annotations?.pinned),
          archived: Boolean(c.annotations?.archived),
          workspacePath: normalizeWsPath(rawWs),
          hostProjectId: String(c.metadata?.projectId || '').trim(),
        });
      }
      pageToken = json.nextPageToken || '';
      if (!pageToken) break;
    }
  } catch {
    // ignore
  }
  return map;
}

export async function getMergedLiveMetadata(pluginRoot, dataDir) {
  const cached = loadSyncedLiveMetadata(pluginRoot, dataDir);
  const liveMap = await fetchLiveConversationTitles();
  if (liveMap.size === 0) return cached;

  const merged = new Map(cached.map);
  for (const [id, entry] of liveMap.entries()) {
    const cachedEntry = cached.map.get(id);
    merged.set(id, {
      ...entry,
      workspacePath: entry.workspacePath || cachedEntry?.workspacePath || '',
      hostProjectId: entry.hostProjectId || cachedEntry?.hostProjectId || '',
    });
  }
  return {
    map: merged,
    syncedAt: new Date().toISOString(),
  };
}
