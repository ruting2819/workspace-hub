import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DEFAULT_BRAIN_DIR = path.join(os.homedir(), '.gemini', 'antigravity', 'brain');
export const DEFAULT_CLI_HOME_DIR = path.join(os.homedir(), '.gemini', 'antigravity-cli');
export const DEFAULT_CLI_BRAIN_DIR = path.join(DEFAULT_CLI_HOME_DIR, 'brain');

const PARSER_VERSION = 5;
const cache = new Map();
const rootMarkerCache = new Map();

function stripSurroundingQuotes(raw) {
  let s = String(raw ?? '').trim();
  // Unwrap repeated escaped or plain quotes (e.g. "\"C:\\foo\"")
  for (let i = 0; i < 3; i++) {
    if (s.startsWith('\\"') && s.endsWith('\\"') && s.length >= 4) {
      s = s.slice(2, -2).trim();
    } else if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
      s = s.slice(1, -1).trim();
    } else if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
      s = s.slice(1, -1).trim();
    } else {
      break;
    }
  }
  // Handle JSON-escaped backslashes left inside arg strings
  s = s.replace(/\\\\/g, '\\');
  return s;
}

function normalizePath(p) {
  let s = stripSurroundingQuotes(p);
  if (!s) return null;
  // Convert file:/// URI
  if (/^file:\/\/\//i.test(s)) {
    try {
      s = decodeURIComponent(s.replace(/^file:\/\/\//i, ''));
      if (!/^[a-zA-Z]:/.test(s) && !s.startsWith('/')) s = '/' + s;
    } catch {
      return null;
    }
  }
  // Strip trailing punctuation often picked up from shell strings
  s = s.replace(/[),;:`'"]+$/g, '').trim();
  if (!s) return null;
  s = s.replace(/\\/g, '/').replace(/\/+/g, '/');
  if (s.length > 3 && s.endsWith('/')) s = s.slice(0, -1);
  // Lowercase Windows drive letter for consistent deduplication
  if (/^[A-Z]:\//.test(s)) {
    s = s[0].toLowerCase() + s.slice(1);
  }
  return s;
}

function isUserHomeRoot(normPath) {
  if (!normPath) return false;
  const lower = normPath.toLowerCase().replace(/\/+$/, '');
  const homeNorm = normalizePath(os.homedir());
  if (homeNorm && lower === homeNorm.toLowerCase()) return true;
  if (/^[a-z]:\/users\/[^/]+$/i.test(lower)) return true;
  if (/^\/(users|home)\/[^/]+$/i.test(lower)) return true;
  return false;
}

function isPluginHookScriptPath(normPath) {
  if (!normPath) return false;
  const lower = normPath.toLowerCase();
  return /\/\.gemini\/config\/plugins\/workspace-hub\/scripts\/(rename-conv|session-start-title-hook|sync-titles)\.mjs$/.test(lower);
}

function isSystemPath(normPath) {
  if (!normPath) return true;
  const lower = normPath.toLowerCase();
  return (
    lower.includes('/.gemini/antigravity/') ||
    lower.includes('/.gemini/antigravity-cli/') ||
    lower.includes('/.agents/skills/') ||
    lower.includes('/.gemini/config/rules/') ||
    isPluginHookScriptPath(lower) ||
    lower.includes('/appdata/local/') ||
    lower.includes('/appdata/roaming/') ||
    lower.startsWith('c:/windows/') ||
    lower.startsWith('c:/program files') ||
    lower.includes('/node_modules/') ||
    lower === '/tmp' ||
    lower.startsWith('/tmp/')
  );
}

function isConfigPluginPath(normPath) {
  if (!normPath) return false;
  return normPath.toLowerCase().includes('/.gemini/config/plugins/');
}

function isLikelyFilePath(normPath) {
  if (!normPath) return false;
  if (normPath.length < 4 || normPath.length > 260) return false;
  if (/^[a-z]:\/[^<>|?*]+$/i.test(normPath)) return true;
  if (/^\/(users|home|opt|var|workspace|projects)\/[^<>|?*]+$/i.test(normPath)) return true;
  return false;
}

function extractPathsFromArgs(toolName, args) {
  const results = [];
  if (!args || typeof args !== 'object') return results;

  const directKeys = ['Path', 'TargetFile', 'AbsolutePath', 'Cwd', 'ScriptPath', 'FilePath', 'Directory', 'Folder'];
  for (const key of directKeys) {
    if (typeof args[key] === 'string') {
      const n = normalizePath(args[key]);
      if (n && isLikelyFilePath(n)) results.push({ path: n, source: key });
    }
  }

  // Extract Windows drive paths from CommandLine as fallback
  if (typeof args.CommandLine === 'string' && results.length === 0) {
    const cmd = stripSurroundingQuotes(args.CommandLine);
    const regex = /([a-zA-Z]:[\\/][^\s"'`<>|;,)&]+)/g;
    let m;
    while ((m = regex.exec(cmd)) !== null) {
      const n = normalizePath(m[1]);
      if (n && isLikelyFilePath(n) && !isSystemPath(n)) {
        results.push({ path: n, source: 'CommandLine' });
      }
      if (results.length >= 6) break;
    }
  }

  // Deduplicate within single tool call
  const seen = new Set();
  return results.filter((item) => {
    const k = item.path.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function cleanUserPrompt(rawContent) {
  let text = '';
  if (typeof rawContent === 'string') {
    text = rawContent;
  } else if (Array.isArray(rawContent)) {
    text = rawContent
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join(' ');
  } else if (rawContent && typeof rawContent === 'object') {
    text = rawContent.text || JSON.stringify(rawContent);
  }

  // Extract inner <USER_REQUEST> if wrapped
  const reqMatch = text.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  if (reqMatch) {
    text = reqMatch[1];
  } else {
    text = text
      .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '')
      .replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, '')
      .replace(/<SYSTEM_MESSAGE>[\s\S]*?<\/SYSTEM_MESSAGE>/gi, '');
  }

  // Tidy @file mentions to basename for cleaner title readability
  text = text.replace(/@\[[^\]]*[\\/]([^\\/\]]+)\]/g, '@$1');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max - 1).trimEnd() + '…' : str;
}

function cleanAssistantReply(rawContent) {
  let text = '';
  if (typeof rawContent === 'string') {
    text = rawContent;
  } else if (Array.isArray(rawContent)) {
    text = rawContent
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join(' ');
  } else if (rawContent && typeof rawContent === 'object') {
    text = rawContent.text || '';
  }
  if (!text) return '';
  // Collapse fenced code blocks to concise tag
  text = text.replace(/```[\s\S]*?```/g, ' [代码] ');
  // Convert markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  // Strip heading markers, emphasis, inline code backticks, blockquote markers
  text = text.replace(/(^|\n)\s*#{1,6}\s+/g, '$1');
  text = text.replace(/(^|\n)\s*>\s?/g, '$1');
  text = text.replace(/[*_~`]+/g, '');
  text = text.replace(/\s+/g, ' ').trim();
  return truncate(text, 180);
}

function shortDisplayPath(normPath) {
  const parts = String(normPath || '').split('/').filter(Boolean);
  if (parts.length <= 2) return parts.join('/');
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
}

function findRootForPath(normPath) {
  const lower = normPath.toLowerCase();
  if (isConfigPluginPath(normPath)) {
    const match = normPath.match(/^(.*\/\.gemini\/config\/plugins\/[^/]+)/i);
    if (match) return match[1];
  }

  // Determine starting directory
  const segments = normPath.split('/');
  const hasDrive = /^[a-z]:$/i.test(segments[0]);
  const lastSeg = segments[segments.length - 1] || '';
  const looksLikeFile = lastSeg.includes('.') && !lastSeg.startsWith('.');
  let startDir = looksLikeFile ? segments.slice(0, -1).join('/') : normPath;

  if (rootMarkerCache.has(startDir.toLowerCase())) {
    return rootMarkerCache.get(startDir.toLowerCase());
  }

  let cur = startDir;
  let strongRoot = null;
  let weakRoot = null;
  for (let depth = 0; depth < 8; depth++) {
    if (!cur || (hasDrive && /^[a-z]:$/i.test(cur)) || cur === '/' || isUserHomeRoot(cur)) break;
    try {
      const markerGit = fs.existsSync(path.join(cur, '.git'));
      const markerObs = fs.existsSync(path.join(cur, '.obsidian'));
      if (markerGit || markerObs) {
        // Keep outermost repo/vault root so monorepos beat nested sub-packages
        strongRoot = cur;
      }
      const markerPkg =
        fs.existsSync(path.join(cur, 'package.json')) ||
        fs.existsSync(path.join(cur, 'pyproject.toml')) ||
        fs.existsSync(path.join(cur, 'Cargo.toml')) ||
        fs.existsSync(path.join(cur, 'go.mod')) ||
        fs.existsSync(path.join(cur, 'AGENTS.md'));
      if (markerPkg) {
        weakRoot = cur;
      }
    } catch {
      // Unreadable path in sandbox or removed dir; fallback to heuristic below
      break;
    }
    const next = path.posix.dirname(cur);
    if (next === cur) break;
    cur = next;
  }

  let found = strongRoot || weakRoot;

  if (!found) {
    // Heuristic: /workspace/my-project/... -> /workspace/my-project
    if (hasDrive && segments.length >= 3) {
      found = segments.slice(0, 3).join('/');
    } else if (hasDrive && segments.length === 2) {
      found = segments.slice(0, 2).join('/');
    } else if (!hasDrive && segments.length >= 4) {
      found = segments.slice(0, 4).join('/');
    } else {
      found = startDir || normPath;
    }
  }

  if (isUserHomeRoot(found)) {
    found = null;
  }

  if (!lower.includes('node_modules')) {
    rootMarkerCache.set(startDir.toLowerCase(), found);
  }
  return found;
}

export function workspaceNameFromPath(wsPath) {
  if (!wsPath) return '未分组';
  const clean = wsPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const parts = clean.split('/').filter(Boolean);
  return parts[parts.length - 1] || clean;
}

export function slugifyProjectId(wsPath) {
  if (!wsPath) return 'unassigned';
  const name = workspaceNameFromPath(wsPath)
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  // Add short deterministic hash for uniqueness across folders with same basename
  let hash = 0;
  const key = wsPath.toLowerCase();
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0;
  }
  const suffix = Math.abs(hash).toString(36).slice(0, 4);
  return `ws-${name || 'proj'}-${suffix}`;
}

function listArtifacts(convDir) {
  const skip = new Set(['.system_generated', '.user_uploaded', 'scratch', 'browser_sandbox']);
  const artifacts = [];
  const artifactPaths = [];
  try {
    const entries = fs.readdirSync(convDir, { withFileTypes: true });
    for (const entry of entries) {
      if (skip.has(entry.name)) continue;
      if (entry.isFile()) {
        artifacts.push(entry.name);
        const full = path.join(convDir, entry.name);
        let mtimeIso = null;
        try {
          mtimeIso = fs.statSync(full).mtime.toISOString();
        } catch {
          mtimeIso = null;
        }
        artifactPaths.push({
          name: entry.name,
          path: normalizePath(full),
          mtimeIso,
        });
      }
    }
  } catch {
    // ignore
  }
  return { artifacts: artifacts.slice(0, 30), artifactPaths: artifactPaths.slice(0, 30) };
}

function loadCliWorkspaceMap(cliHomeDir = DEFAULT_CLI_HOME_DIR) {
  const map = new Map();
  const historyPath = path.join(cliHomeDir, 'history.jsonl');
  try {
    const raw = fs.readFileSync(historyPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      if (!line || !line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        if (obj?.conversationId && obj?.workspace) {
          const norm = normalizePath(obj.workspace);
          if (norm && !isSystemPath(norm)) {
            map.set(String(obj.conversationId).trim(), norm);
          }
        }
      } catch {
        // ignore malformed history line
      }
    }
  } catch {
    // history.jsonl absent or unreadable
  }
  return map;
}

function loadCliAnnotationTitle(convId, cliHomeDir = DEFAULT_CLI_HOME_DIR) {
  const pbtxtPath = path.join(cliHomeDir, 'annotations', `${convId}.pbtxt`);
  try {
    const raw = fs.readFileSync(pbtxtPath, 'utf8');
    const m = raw.match(/\btitle\s*:\s*"((?:\\.|[^"\\])*)"/);
    if (!m) return '';
    return m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\').trim();
  } catch {
    return '';
  }
}

function parseTranscriptFile(convId, convDir, txPath, stat, options = {}) {
  const source = options.source === 'cli' ? 'cli' : 'desktop';
  const cliWorkspace = options.cliWorkspace ? String(options.cliWorkspace).trim() : '';
  const cliTitle = options.cliTitle ? String(options.cliTitle).trim() : '';
  const cacheKey = `${source}:${convId}`;
  const cached = cache.get(cacheKey);
  if (
    cached &&
    cached.version === PARSER_VERSION &&
    cached.mtimeMs === stat.mtimeMs &&
    cached.size === stat.size &&
    cached.cliWorkspace === cliWorkspace &&
    cached.cliTitle === cliTitle
  ) {
    return cached.data;
  }

  const raw = fs.readFileSync(txPath, 'utf8');
  const lines = raw.split(/\r?\n/);

  let autoTitle = '';
  let createdAt = null;
  let updatedAt = null;
  let lastUserInputAt = null;
  let lastReplyAt = null;
  let inputTokens = 0;
  let cacheReadTokens = 0;
  let outputTokens = 0;
  let errorCount = 0;
  let stepCount = 0;

  const modelMap = new Map();
  const toolMap = new Map();
  const fileMap = new Map();
  const workspaceVotes = new Map();
  const turns = [];
  let currentTurn = null;

  for (const line of lines) {
    if (!line || !line.trim()) continue;
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }

    stepCount++;
    const ts = obj.created_at || null;
    if (ts) {
      if (!createdAt || ts < createdAt) createdAt = ts;
      if (!updatedAt || ts > updatedAt) updatedAt = ts;
    }

    if (obj.type === 'ERROR_MESSAGE') {
      errorCount++;
      continue;
    }

    if (obj.type === 'USER_INPUT') {
      if (ts && (!lastUserInputAt || ts > lastUserInputAt)) lastUserInputAt = ts;
      const cleaned = cleanUserPrompt(obj.content);
      if (cleaned && !autoTitle) {
        autoTitle = truncate(cleaned, 72);
      }
      currentTurn = {
        turnIndex: turns.length + 1,
        timestamp: ts,
        lastTimestamp: ts,
        promptPreview: truncate(cleaned || '(空输入)', 240),
        replyPreview: '',
        editedFiles: [],
        editedFilePaths: [],
        readFileCount: 0,
        toolCallCount: 0,
        inputTokens: 0,
        cacheReadTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        plannerCalls: 0,
        models: [],
        tools: [],
      };
      turns.push(currentTurn);
      continue;
    }

    if (obj.type === 'PLANNER_RESPONSE') {
      const model = String(obj.model || 'unknown');
      const inTok = Number(obj.input_tokens) || 0;
      const cacheTok = Number(obj.cache_read_tokens) || 0;
      const outTok = Number(obj.output_tokens) || 0;
      const stepTotal = inTok + cacheTok + outTok;

      inputTokens += inTok;
      cacheReadTokens += cacheTok;
      outputTokens += outTok;

      let mEntry = modelMap.get(model);
      if (!mEntry) {
        mEntry = { model, calls: 0, inputTokens: 0, cacheReadTokens: 0, outputTokens: 0, totalTokens: 0 };
        modelMap.set(model, mEntry);
      }
      mEntry.calls++;
      mEntry.inputTokens += inTok;
      mEntry.cacheReadTokens += cacheTok;
      mEntry.outputTokens += outTok;
      mEntry.totalTokens += stepTotal;

      if (!currentTurn) {
        currentTurn = {
          turnIndex: turns.length + 1,
          timestamp: ts,
          lastTimestamp: ts,
          promptPreview: '(系统/无用户输入前缀)',
          replyPreview: '',
          editedFiles: [],
          editedFilePaths: [],
          readFileCount: 0,
          toolCallCount: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          plannerCalls: 0,
          models: [],
          tools: [],
        };
        turns.push(currentTurn);
      }
      if (ts) currentTurn.lastTimestamp = ts;
      if (typeof obj.content === 'string' && obj.content.trim()) {
        const cleanedReply = cleanAssistantReply(obj.content);
        if (cleanedReply) {
          currentTurn.replyPreview = cleanedReply;
          if (ts && (!lastReplyAt || ts > lastReplyAt)) lastReplyAt = ts;
        }
      }
      currentTurn.inputTokens += inTok;
      currentTurn.cacheReadTokens += cacheTok;
      currentTurn.outputTokens += outTok;
      currentTurn.totalTokens += stepTotal;
      currentTurn.plannerCalls++;
      if (!currentTurn.models.includes(model)) currentTurn.models.push(model);

      const toolCalls = Array.isArray(obj.tool_calls) ? obj.tool_calls : [];
      for (const tc of toolCalls) {
        const name = String(tc?.name || 'unknown');
        toolMap.set(name, (toolMap.get(name) || 0) + 1);
        if (!currentTurn.tools.includes(name)) currentTurn.tools.push(name);
        currentTurn.toolCallCount++;
        if (name === 'read_file') currentTurn.readFileCount++;

        const extracted = extractPathsFromArgs(name, tc?.args);
        for (const item of extracted) {
          if (isSystemPath(item.path)) continue;

          const fKey = item.path.toLowerCase();
          let fEntry = fileMap.get(fKey);
          if (!fEntry) {
            fEntry = { path: item.path, reads: 0, edits: 0, total: 0, lastTouchedAt: ts || null };
            fileMap.set(fKey, fEntry);
          }
          if (ts && (!fEntry.lastTouchedAt || ts > fEntry.lastTouchedAt)) {
            fEntry.lastTouchedAt = ts;
          }
          fEntry.total++;
          if (name === 'read_file') fEntry.reads++;
          else if (name === 'write_file' || name === 'edit_file') {
            fEntry.edits++;
            if (currentTurn.editedFilePaths.length < 8 && !currentTurn.editedFilePaths.some((p) => p.toLowerCase() === fKey)) {
              currentTurn.editedFilePaths.push(item.path);
              currentTurn.editedFiles.push(shortDisplayPath(item.path));
            }
          }

          // Skip shell hook invocations against installed plugin copies
          if (isConfigPluginPath(item.path) && item.source === 'CommandLine') continue;
          // Only vote non-plugin workspace paths strongly
          const weight = isConfigPluginPath(item.path) ? 0.2 : 1;
          const root = findRootForPath(item.path);
          if (root && !isSystemPath(root) && !isUserHomeRoot(root)) {
            const rKey = root.toLowerCase();
            const prev = workspaceVotes.get(rKey) || { path: root, score: 0 };
            prev.score += weight;
            workspaceVotes.set(rKey, prev);
          }
        }
      }
    }
  }

  const totalInput = inputTokens + cacheReadTokens;
  const totalTokens = totalInput + outputTokens;
  const cacheHitRate = totalInput > 0 ? cacheReadTokens / totalInput : 0;

  const modelBreakdown = Array.from(modelMap.values())
    .map((m) => ({
      ...m,
      cacheHitRate: m.inputTokens + m.cacheReadTokens > 0
        ? m.cacheReadTokens / (m.inputTokens + m.cacheReadTokens)
        : 0,
    }))
    .sort((a, b) => b.totalTokens - a.totalTokens);

  const toolBreakdown = Array.from(toolMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const touchedFiles = Array.from(fileMap.values())
    .sort((a, b) => b.total - a.total || a.path.localeCompare(b.path));

  const sortedWorkspaces = Array.from(workspaceVotes.values())
    .sort((a, b) => b.score - a.score);
  const inferredWorkspace = sortedWorkspaces[0]?.path || cliWorkspace || null;
  const inferredWorkspaceName = inferredWorkspace ? workspaceNameFromPath(inferredWorkspace) : '未分组';
  const inferredProjectId = inferredWorkspace ? slugifyProjectId(inferredWorkspace) : 'unassigned';

  const { artifacts, artifactPaths } = listArtifacts(convDir);

  if (!createdAt) createdAt = stat.birthtime ? stat.birthtime.toISOString() : stat.mtime.toISOString();
  if (!updatedAt) updatedAt = stat.mtime.toISOString();

  const lastTurn = turns[turns.length - 1] || null;
  const hasAgentReplyAfterLastUser = Boolean(
    lastReplyAt && (!lastUserInputAt || lastReplyAt >= lastUserInputAt),
  );

  const resolvedAutoTitle = cliTitle || autoTitle || `对话 ${convId.slice(0, 8)}`;

  const summary = {
    id: convId,
    source,
    cliWorkspace: cliWorkspace || '',
    cliTitle: cliTitle || '',
    autoTitle: resolvedAutoTitle,
    createdAt,
    updatedAt,
    lastUserInputAt,
    lastReplyAt,
    lastTurnIndex: turns.length,
    lastPromptPreview: lastTurn?.promptPreview || '',
    lastReplyPreview: lastTurn?.replyPreview || '',
    lastTurnEditedFiles: lastTurn?.editedFiles || [],
    lastTurnEditedFilePaths: lastTurn?.editedFilePaths || [],
    hasAgentReplyAfterLastUser,
    turnCount: turns.length,
    stepCount,
    plannerCalls: modelBreakdown.reduce((acc, m) => acc + m.calls, 0),
    errorCount,
    inputTokens,
    cacheReadTokens,
    outputTokens,
    totalInput,
    totalTokens,
    cacheHitRate,
    primaryModel: modelBreakdown[0]?.model || 'unknown',
    models: modelBreakdown.map((m) => m.model),
    topTools: toolBreakdown.slice(0, 6),
    touchedFileCount: touchedFiles.length,
    topFiles: touchedFiles.slice(0, 6).map((f) => f.path),
    artifactCount: artifacts.length,
    inferredWorkspace,
    inferredWorkspaceName,
    inferredProjectId,
    transcriptSize: stat.size,
  };

  const detail = {
    ...summary,
    turns,
    modelBreakdown,
    toolBreakdown,
    touchedFiles: touchedFiles.slice(0, 120),
    artifacts,
    artifactPaths,
  };

  const data = { summary, detail };
  cache.set(cacheKey, {
    version: PARSER_VERSION,
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    cliWorkspace,
    cliTitle,
    data,
  });
  return data;
}

export function scanBrainConversations({
  brainDir,
  cliBrainDir,
  cliHomeDir = DEFAULT_CLI_HOME_DIR,
  includeCli = true,
  forceRefresh = false,
} = {}) {
  if (forceRefresh) {
    cache.clear();
    rootMarkerCache.clear();
  }

  const hasExplicitBrainDir = Boolean(brainDir);
  const desktopDir = brainDir || process.env.ANTIGRAVITY_BRAIN_DIR || DEFAULT_BRAIN_DIR;
  const resolvedCliBrainDir = cliBrainDir || process.env.ANTIGRAVITY_CLI_BRAIN_DIR || DEFAULT_CLI_BRAIN_DIR;
  const shouldScanCli = includeCli && (!hasExplicitBrainDir || Boolean(cliBrainDir));

  const results = [];
  let skippedDirs = 0;
  let unreadableDesktop = false;
  let unreadableCli = true;

  const seenCacheKeys = new Set();
  const seenDesktopIds = new Set();

  // 1. Desktop brain directory
  try {
    const entries = fs.readdirSync(desktopDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const convId = entry.name;
      const convDir = path.join(desktopDir, convId);
      const txPath = path.join(convDir, '.system_generated', 'logs', 'transcript.jsonl');
      try {
        const stat = fs.statSync(txPath);
        if (!stat.isFile()) continue;
        seenDesktopIds.add(convId);
        seenCacheKeys.add(`desktop:${convId}`);
        results.push(parseTranscriptFile(convId, convDir, txPath, stat, { source: 'desktop' }));
      } catch {
        skippedDirs++;
      }
    }
  } catch {
    unreadableDesktop = true;
  }

  // 2. CLI brain directory (optional sibling directory)
  if (shouldScanCli) {
    const effectiveCliHome = cliBrainDir ? path.dirname(cliBrainDir) : cliHomeDir;
    const cliWorkspaceMap = loadCliWorkspaceMap(effectiveCliHome);
    try {
      const entries = fs.readdirSync(resolvedCliBrainDir, { withFileTypes: true });
      unreadableCli = false;
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const convId = entry.name;
        if (seenDesktopIds.has(convId)) continue;
        const convDir = path.join(resolvedCliBrainDir, convId);
        const txPath = path.join(convDir, '.system_generated', 'logs', 'transcript.jsonl');
        try {
          const stat = fs.statSync(txPath);
          if (!stat.isFile()) continue;
          seenCacheKeys.add(`cli:${convId}`);
          results.push(parseTranscriptFile(convId, convDir, txPath, stat, {
            source: 'cli',
            cliWorkspace: cliWorkspaceMap.get(convId) || '',
            cliTitle: loadCliAnnotationTitle(convId, effectiveCliHome),
          }));
        } catch {
          skippedDirs++;
        }
      }
    } catch {
      unreadableCli = true;
    }
  }

  if (unreadableDesktop && (!shouldScanCli || unreadableCli)) {
    return {
      conversations: [],
      skippedDirs: 0,
      brainDir: desktopDir,
      brainDirs: shouldScanCli ? [desktopDir, resolvedCliBrainDir] : [desktopDir],
      unreadableRoot: true,
    };
  }

  // Prune deleted conversations from cache
  for (const key of cache.keys()) {
    if (!seenCacheKeys.has(key)) cache.delete(key);
  }

  results.sort((a, b) => (b.summary.updatedAt || '').localeCompare(a.summary.updatedAt || ''));
  return {
    conversations: results,
    skippedDirs,
    brainDir: desktopDir,
    brainDirs: shouldScanCli && !unreadableCli ? [desktopDir, resolvedCliBrainDir] : [desktopDir],
    unreadableRoot: false,
  };
}

export function getSingleConversation(convId, {
  brainDir,
  cliBrainDir,
  cliHomeDir = DEFAULT_CLI_HOME_DIR,
  includeCli = true,
} = {}) {
  if (!convId || /[\\/]/.test(convId)) return null;
  const hasExplicitBrainDir = Boolean(brainDir);
  const desktopDir = brainDir || process.env.ANTIGRAVITY_BRAIN_DIR || DEFAULT_BRAIN_DIR;
  const convDir = path.join(desktopDir, convId);
  const txPath = path.join(convDir, '.system_generated', 'logs', 'transcript.jsonl');
  try {
    const stat = fs.statSync(txPath);
    if (stat.isFile()) {
      return parseTranscriptFile(convId, convDir, txPath, stat, { source: 'desktop' });
    }
  } catch {
    // fall through to CLI dir
  }

  const shouldScanCli = includeCli && (!hasExplicitBrainDir || Boolean(cliBrainDir));
  if (!shouldScanCli) return null;

  const resolvedCliBrainDir = cliBrainDir || process.env.ANTIGRAVITY_CLI_BRAIN_DIR || DEFAULT_CLI_BRAIN_DIR;
  const effectiveCliHome = cliBrainDir ? path.dirname(cliBrainDir) : cliHomeDir;
  const cliConvDir = path.join(resolvedCliBrainDir, convId);
  const cliTxPath = path.join(cliConvDir, '.system_generated', 'logs', 'transcript.jsonl');
  try {
    const stat = fs.statSync(cliTxPath);
    if (stat.isFile()) {
      const cliWorkspaceMap = loadCliWorkspaceMap(effectiveCliHome);
      return parseTranscriptFile(convId, cliConvDir, cliTxPath, stat, {
        source: 'cli',
        cliWorkspace: cliWorkspaceMap.get(convId) || '',
        cliTitle: loadCliAnnotationTitle(convId, effectiveCliHome),
      });
    }
  } catch {
    return null;
  }
  return null;
}
