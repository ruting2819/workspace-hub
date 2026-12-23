import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const CACHE_PATH =
  process.env.WORKSPACE_HUB_LIVE_CACHE ||
  path.join(PLUGIN_ROOT, '.data', 'live-metadata-cache.json');

const addr = process.env.ANTIGRAVITY_LS_ADDRESS;
const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;

if (!addr || !csrf) {
  console.error('Error: ANTIGRAVITY_LS_ADDRESS or ANTIGRAVITY_CSRF_TOKEN is missing.');
  process.exit(1);
}

const rawArgs = process.argv.slice(2);
const force = rawArgs.includes('--force') || rawArgs.includes('-f');
const idArg = rawArgs.find((a) => a.startsWith('--id='));
const conversationId = idArg
  ? idArg.slice('--id='.length).trim()
  : String(process.env.ANTIGRAVITY_CONVERSATION_ID || '').trim();

const positional = rawArgs.filter((a) => !a.startsWith('-'));

if (!conversationId) {
  console.error('Error: No conversationId found (--id=... or ANTIGRAVITY_CONVERSATION_ID).');
  process.exit(1);
}

let rawPrefix = '';
let rawTitle = '';

if (positional.length === 1) {
  const m = positional[0].trim().match(/^([OPT]\d*)\s*\|\s*(.+)$/i);
  if (!m) {
    console.error('Usage: node rename-conv.mjs <O|O1|P0|P1|P2|T|T1...> "<标题>" [--force]');
    process.exit(1);
  }
  rawPrefix = m[1].toUpperCase();
  rawTitle = m[2].trim();
} else if (positional.length >= 2) {
  rawPrefix = positional[0].trim().toUpperCase();
  rawTitle = positional.slice(1).join(' ').trim();
  // Strip accidental duplicate prefix in title if model passed `T1 "T1 | xxx"`
  rawTitle = rawTitle.replace(/^[OPT]\d*\s*\|\s*/i, '').trim();
} else {
  console.error('Usage: node rename-conv.mjs <O|O1|P0|P1|P2|T|T1...> "<标题>" [--force]');
  process.exit(1);
}

if (!/^[OPT]\d*$/.test(rawPrefix) || !rawTitle) {
  console.error(`Invalid prefix "${rawPrefix}" or empty title. Expected O/P/T with optional number.`);
  process.exit(1);
}

async function callLs(method, body) {
  const res = await fetch(`http://${addr}/product.v1.ConversationService/${method}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Connect-Protocol-Version': '1',
      'x-antigravity-csrf-token': csrf,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`${method} failed: HTTP ${res.status} ${txt.slice(0, 200)}`);
  }
  return res.json();
}

function normalizeWsUri(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('file:///')) s = decodeURIComponent(s.slice(8));
  else if (s.startsWith('file://')) s = decodeURIComponent(s.slice(7));
  s = s.replace(/\\/g, '/').replace(/\/+$/, '');
  if (/^[A-Z]:\//.test(s)) s = s[0].toLowerCase() + s.slice(1);
  return s;
}

function getActiveCwdWorkspace() {
  try {
    const norm = normalizeWsUri(process.cwd());
    if (!norm) return '';
    const lower = norm.toLowerCase();
    const homeNorm = normalizeWsUri(os.homedir()).toLowerCase();
    if (lower === homeNorm) return '';
    if (/^[a-z]:\/users\/[^/]+$/i.test(lower) || /^\/(users|home)\/[^/]+$/i.test(lower)) return '';
    if (lower.includes('/.gemini/') || lower.includes('/.agents/')) return '';
    return norm;
  } catch {
    return '';
  }
}

function syncLiveCacheEntry({ title, summary, tags, pinned, archived, projectId, workspacePath, updateTime }) {
  try {
    let cache = { version: 1, syncedAt: '', count: 0, renamedCount: 0, conversations: {} };
    if (fs.existsSync(CACHE_PATH)) {
      cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
      if (!cache.conversations || typeof cache.conversations !== 'object') {
        cache.conversations = {};
      }
    }
    const prev = cache.conversations[conversationId] || {};
    const resolvedWs = normalizeWsUri(workspacePath || '') || normalizeWsUri(prev.workspacePath || '');
    cache.conversations[conversationId] = {
      title: String(title ?? prev.title ?? '').trim(),
      summary: String(summary ?? prev.summary ?? '').trim(),
      tags: Array.isArray(tags) ? tags : (Array.isArray(prev.tags) ? prev.tags : []),
      pinned: Boolean(pinned ?? prev.pinned),
      archived: Boolean(archived ?? prev.archived),
      projectId: String(projectId || prev.projectId || ''),
      workspacePath: resolvedWs,
      updateTime: String(updateTime || prev.updateTime || new Date().toISOString()),
    };
    const entries = Object.values(cache.conversations);
    cache.syncedAt = new Date().toISOString();
    cache.count = entries.length;
    cache.renamedCount = entries.filter((e) => Boolean(e?.title)).length;

    fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
    const tmpPath = `${CACHE_PATH}.tmp.${process.pid}`;
    fs.writeFileSync(tmpPath, JSON.stringify(cache, null, 2), 'utf8');
    fs.renameSync(tmpPath, CACHE_PATH);
  } catch {
    // Non-fatal if cache update fails
  }
}

const cwdWorkspace = getActiveCwdWorkspace();
const current = await callLs('GetConversation', { conversationId });

if (current?.metadata?.parentConversationId && !force) {
  console.log(`Skipped: child subagent conversation (${conversationId}).`);
  process.exit(0);
}

const existingTitle = String(current?.annotations?.title || '').trim();
if (existingTitle && !force) {
  const existingWs =
    (Array.isArray(current?.metadata?.workspaceUris) && current.metadata.workspaceUris[0]) ||
    current?.metadata?.workspaceUri ||
    current?.metadata?.workspacePath ||
    cwdWorkspace;
  syncLiveCacheEntry({
    title: existingTitle,
    summary: current?.state?.summary,
    tags: Array.isArray(current?.annotations?.tags) ? current.annotations.tags : [],
    pinned: Boolean(current?.annotations?.pinned),
    archived: Boolean(current?.annotations?.archived),
    projectId: String(current?.metadata?.projectId || ''),
    workspacePath: existingWs,
    updateTime: String(current?.state?.updateTime || new Date().toISOString()),
  });
  console.log(`Skipped: conversation already has title "${existingTitle}" (use --force to overwrite).`);
  process.exit(0);
}

let finalCode = rawPrefix;
const categoryLetter = rawPrefix[0];
const hasExplicitDigit = rawPrefix.length > 1;

if (!hasExplicitDigit) {
  const projectId = String(current?.metadata?.projectId || process.env.ANTIGRAVITY_PROJECT_ID || '').trim();
  let maxNum = 0;
  const listBody = { pageSize: 100, includeArchived: true };
  if (projectId) listBody.projectId = projectId;

  try {
    const listed = await callLs('ListConversations', listBody);
    for (const c of listed?.conversations || []) {
      if (!c?.id || c.id === conversationId) continue;
      const t = String(c.annotations?.title || '').trim();
      const m = t.match(new RegExp(`^${categoryLetter}(\\d*)\\s*\\|`, 'i'));
      if (m) {
        if (m[1] === '') {
          if (categoryLetter === 'O' && maxNum < 1) maxNum = 1;
        } else {
          const n = Number.parseInt(m[1], 10);
          if (Number.isFinite(n) && n > maxNum) maxNum = n;
        }
      }
    }
  } catch {
    // Fallback to 1 if listing fails
  }

  if (categoryLetter === 'P') {
    finalCode = maxNum > 0 ? `P${maxNum}` : 'P1';
  } else {
    finalCode = `${categoryLetter}${maxNum + 1}`;
  }
}

const finalTitle = `${finalCode} | ${rawTitle}`;
const existingTags = Array.isArray(current?.annotations?.tags) ? current.annotations.tags : [];
const categoryTagMap = { O: 'O-总览', P: 'P-阶段', T: 'T-工具' };
const autoTag = categoryTagMap[categoryLetter];
const nextTags = Array.from(
  new Set([
    ...existingTags.filter((t) => !['O-总览', 'P-阶段', 'T-工具'].includes(t)),
    ...(autoTag ? [autoTag] : []),
  ])
);

const updatedRes = await callLs('UpdateConversation', {
  conversationId,
  annotations: {
    title: finalTitle,
    tags: nextTags,
  },
});

const updated = updatedRes?.conversation || updatedRes || current;

// Fast incremental sync into Workspace Hub live-metadata-cache.json
const rawWs =
  (Array.isArray(updated?.metadata?.workspaceUris) && updated.metadata.workspaceUris[0]) ||
  updated?.metadata?.workspaceUri ||
  updated?.metadata?.workspacePath ||
  cwdWorkspace ||
  '';
syncLiveCacheEntry({
  title: finalTitle,
  summary: String(updated?.state?.summary || '').trim(),
  tags: nextTags,
  pinned: Boolean(updated?.annotations?.pinned),
  archived: Boolean(updated?.annotations?.archived),
  projectId: String(updated?.metadata?.projectId || ''),
  workspacePath: rawWs,
  updateTime: String(updated?.state?.updateTime || new Date().toISOString()),
});

console.log(`Renamed conversation ${conversationId.slice(0, 8)} -> "${finalTitle}"`);
