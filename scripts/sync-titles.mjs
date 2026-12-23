import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');

function parseArg(prefix) {
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : null;
}

function normalizeWsUri(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('file:///')) {
    s = decodeURIComponent(s.slice(8));
  } else if (s.startsWith('file://')) {
    s = decodeURIComponent(s.slice(7));
  }
  return s.replace(/\\/g, '/').replace(/\/+$/, '');
}

const outPath =
  parseArg('--out=') ||
  process.env.WORKSPACE_HUB_LIVE_CACHE ||
  path.join(PLUGIN_ROOT, '.data', 'live-metadata-cache.json');

const addr = process.env.ANTIGRAVITY_LS_ADDRESS;
const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;

if (!addr || !csrf) {
  console.error('Error: ANTIGRAVITY_LS_ADDRESS or ANTIGRAVITY_CSRF_TOKEN is missing from environment.');
  console.error('Run this script from an Antigravity agent shell session.');
  process.exit(1);
}

const endpoint = `http://${addr}/product.v1.ConversationService/ListConversations`;
let existingConversations = {};
try {
  if (fs.existsSync(outPath)) {
    const prev = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    if (prev?.conversations && typeof prev.conversations === 'object') {
      existingConversations = prev.conversations;
    }
  }
} catch {
  existingConversations = {};
}
const conversations = {};
let pageToken = '';
let pageCount = 0;
let totalCount = 0;
let renamedCount = 0;

while (pageCount < 50) {
  pageCount++;
  const body = { pageSize: 100, includeArchived: true };
  if (pageToken) body.pageToken = pageToken;

  const res = await fetch(endpoint, {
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
    const errText = await res.text().catch(() => '');
    console.error(`ListConversations failed: HTTP ${res.status} ${errText.slice(0, 200)}`);
    process.exit(1);
  }

  const json = await res.json();
  const list = Array.isArray(json.conversations) ? json.conversations : [];
  for (const c of list) {
    if (!c?.id) continue;
    const title = String(c.annotations?.title || '').trim();
    const summary = String(c.state?.summary || '').trim();
    if (title) renamedCount++;
    totalCount++;
    const rawWs =
      (Array.isArray(c.metadata?.workspaceUris) && c.metadata.workspaceUris[0]) ||
      c.metadata?.workspaceUri ||
      c.metadata?.workspacePath ||
      (Array.isArray(c.state?.workspaceUris) && c.state.workspaceUris[0]) ||
      (Array.isArray(c.workspaceUris) && c.workspaceUris[0]) ||
      '';
    conversations[c.id] = {
      title,
      summary,
      tags: Array.isArray(c.annotations?.tags) ? c.annotations.tags : [],
      pinned: Boolean(c.annotations?.pinned),
      archived: Boolean(c.annotations?.archived),
      projectId: String(c.metadata?.projectId || ''),
      workspacePath: normalizeWsUri(rawWs) || normalizeWsUri(existingConversations[c.id]?.workspacePath || ''),
      updateTime: String(c.state?.updateTime || ''),
    };
  }

  pageToken = json.nextPageToken || '';
  if (!pageToken) break;
}

const payload = {
  version: 1,
  syncedAt: new Date().toISOString(),
  count: totalCount,
  renamedCount,
  conversations,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const tmpPath = `${outPath}.tmp`;
fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
fs.renameSync(tmpPath, outPath);

console.log(`Synced ${totalCount} conversations (${renamedCount} renamed) -> ${outPath}`);
