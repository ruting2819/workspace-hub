const LEADING_FILLER_PATTERNS = [
  /^(请问|帮我|请帮我|麻烦帮我|麻烦|能帮我|能否帮我|你可以帮我|你能不能)\s*/,
  /^(我遇到了一个新问题|我遇到个问题|有个新问题|新问题|问题|顺便问一下|顺便|还有|其实|我觉得|我希望|我想要能够|我想要|我想|想要|需要)\s*/,
  /^(就是说|就是|然后呢|然后|能不能|可不可以|可以|现在|这里|这个|那个|再把|再|帮)\s*/,
  /^(关于|针对|对于)\s*/,
  /^(在\s*[^，,。]{1,18}(?:里|中|里面|上)\s*)/,
  /^(把|给)\s*/,
];

const ACTION_VERB_RE = /(编辑|更新|维护|新增|增加|修复|修一下|修好|优化|重构|整合|搭建|创建|新建|排查|分析|清理|迁移|部署|做一个|做成|实现|整理|升级|补齐|调整|删掉|删除|合并|拆分|查看|看看|检查|测试|验证|导出|导入|生成|配置|定制)/;

const MICRO_FOLLOWUP_RE = /^(继续|好的|好|行|ok|okay|可以|同意|确认|报错了|报错|失败了|失败|不对|还是不对|不行|还是不行|再试|试一下|重试|修一下|改一下|再改|调整一下|微调|继续吧|执行|开始|proceed|go|yes|sure|done|fix|retry|next)[。！!?.，,\s]*$/i;

function basenameOnly(shortOrFullPath) {
  const clean = String(shortOrFullPath || '').replace(/\\/g, '/');
  const parts = clean.split('/').filter(Boolean);
  return parts[parts.length - 1] || clean;
}

function truncateChars(str, max = 14) {
  const s = String(str || '').trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
}

export function isContinuationPrompt(prompt) {
  const s = String(prompt || '').trim();
  if (!s) return true;
  if (s.length <= 8 && !ACTION_VERB_RE.test(s)) return true;
  if (MICRO_FOLLOWUP_RE.test(s)) return true;
  if (/^(还是|依然|依旧|同样|刚才|上面|这里|再|顺便|还有|另外|不对|报错|这个报错)/.test(s) && s.length <= 26) {
    return true;
  }
  return false;
}

function stripPromptNoise(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/@\[[^\]]*[\\/]([^\\/\]]+)\]/g, '$1');
  s = s.replace(/@([^\s，,。：:；;]+)/g, '$1');
  s = s.replace(/`([^`]+)`/g, '$1');
  s = s.replace(/[*_~#>]+/g, '');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function extractShortPhrase(rawPrompt) {
  let s = stripPromptNoise(rawPrompt);
  if (!s) return '';

  // Handle short topic prefix like "视图优化：..." or "Bug修复: ..."
  const colonMatch = s.match(/^([^\s：:]{2,7})[：:]\s*(.+)$/);
  if (colonMatch) {
    const prefix = colonMatch[1];
    let rest = colonMatch[2];
    for (let i = 0; i < 4; i++) {
      let changed = false;
      for (const re of LEADING_FILLER_PATTERNS) {
        const next = rest.replace(re, '').trim();
        if (next !== rest) {
          rest = next;
          changed = true;
        }
      }
      if (!changed) break;
    }
    const firstClause = rest.split(/[。！？\n；;，,]/)[0].trim();
    const cleanedRest = firstClause
      .replace(/(一下|看看|吧|啊|呢|以上|的|了)+$/g, '')
      .trim();
    if (cleanedRest.length >= 2) {
      return truncateChars(`${prefix}·${cleanedRest}`, 14);
    }
    return truncateChars(prefix, 14);
  }

  // Iteratively peel conversational setup fillers
  for (let i = 0; i < 5; i++) {
    let changed = false;
    for (const re of LEADING_FILLER_PATTERNS) {
      const next = s.replace(re, '').trim();
      if (next !== s) {
        s = next;
        changed = true;
      }
    }
    if (!changed) break;
  }

  let clause = s.split(/[。！？\n；;]/)[0].trim();

  // If the opening clause is long or narrative, jump to first actionable verb phrase
  if (clause.length > 16 || /(短时间内|时间长了|但是|所以|因为|发现)/.test(clause)) {
    const m = clause.match(ACTION_VERB_RE);
    if (m && m.index !== undefined) {
      clause = clause.slice(m.index).trim();
    }
  }

  // Trim at first comma if clause is still long
  if (clause.length > 15) {
    const parts = clause.split(/[，,]/).map((p) => p.trim()).filter(Boolean);
    if (parts[0] && parts[0].length >= 4) {
      clause = parts[0];
    } else if (parts[1]) {
      clause = parts[1];
    }
  }

  // Remove redundant leading fillers again after slicing
  for (let i = 0; i < 2; i++) {
    for (const re of LEADING_FILLER_PATTERNS) {
      clause = clause.replace(re, '').trim();
    }
  }

  // Strip trailing particles and dangling punctuation
  clause = clause
    .replace(/[。！!？?，,；;：:、\s]+$/g, '')
    .replace(/(一下|看看|处理|吧|啊|呢|呀|嘛|以上)+$/g, '')
    .replace(/(的|了)+$/g, '')
    .trim();

  if (clause.length < 3) return '';
  return truncateChars(clause, 14);
}

export function classifyRecency(isoTimestamp, nowMs = Date.now()) {
  const tsMs = Date.parse(isoTimestamp || '');
  if (!Number.isFinite(tsMs)) return { ageLevel: 'older', isNew: false };
  const diffMin = (nowMs - tsMs) / 60_000;
  if (diffMin <= 15) return { ageLevel: 'hot', isNew: true };
  if (diffMin <= 45) return { ageLevel: 'new', isNew: true };
  if (diffMin <= 240) return { ageLevel: 'recent', isNew: false };
  return { ageLevel: 'older', isNew: false };
}

export function summarizeActionLabel(turns) {
  const list = Array.isArray(turns) ? turns : [];
  let hasEdits = false;
  let hasRun = false;
  let hasRead = false;
  const editedBasenames = [];
  const seenFiles = new Set();

  for (const t of list) {
    for (const f of t.editedFiles || []) {
      hasEdits = true;
      const bn = basenameOnly(f);
      if (!seenFiles.has(bn.toLowerCase())) {
        seenFiles.add(bn.toLowerCase());
        editedBasenames.push(bn);
      }
    }
    if ((t.tools || []).includes('run_command')) hasRun = true;
    if ((t.readFileCount || 0) > 0 || (t.tools || []).includes('search_web')) hasRead = true;
  }

  let actionIcon = '💬';
  let verb = '讨论';
  if (hasEdits) {
    actionIcon = '✎';
    verb = '修改';
  } else if (hasRun) {
    actionIcon = '⚡';
    verb = '运行';
  } else if (hasRead) {
    actionIcon = '🔍';
    verb = '查看';
  }

  // Pick first substantive prompt (skip micro follow-ups when better exists)
  let pickedPrompt = '';
  for (const t of list) {
    const p = String(t.promptPreview || '').trim();
    if (p && !isContinuationPrompt(p)) {
      pickedPrompt = p;
      break;
    }
  }
  if (!pickedPrompt && list[0]?.promptPreview) {
    pickedPrompt = list[0].promptPreview;
  }

  let shortLabel = isContinuationPrompt(pickedPrompt) ? '' : extractShortPhrase(pickedPrompt);
  if (!shortLabel || shortLabel.length < 3) {
    if (editedBasenames.length > 0) {
      shortLabel = truncateChars(`${verb} ${editedBasenames[0]}`, 14);
    } else {
      const lastReply = [...list].reverse().find((t) => (t.replyPreview || '').trim())?.replyPreview || '';
      const replyShort = extractShortPhrase(lastReply);
      shortLabel = replyShort && replyShort.length >= 3
        ? truncateChars(replyShort, 14)
        : `${verb}对话`;
    }
  }

  return { actionIcon, shortLabel, verb };
}

function turnTimeMs(turn, fallback = 0) {
  const iso = turn?.lastTimestamp || turn?.timestamp || '';
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : fallback;
}

function turnStartMs(turn, fallback = 0) {
  const iso = turn?.timestamp || turn?.lastTimestamp || '';
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : fallback;
}

function hasFileOverlap(clusterTurnsList, nextTurn) {
  const nextFiles = nextTurn.editedFilePaths || nextTurn.editedFiles || [];
  if (nextFiles.length === 0) return false;
  const existing = new Set();
  for (const t of clusterTurnsList) {
    for (const f of t.editedFilePaths || t.editedFiles || []) {
      existing.add(String(f).toLowerCase());
    }
  }
  return nextFiles.some((f) => existing.has(String(f).toLowerCase()));
}

function buildClusterObject(groupTurns, nowMs) {
  const sorted = [...groupTurns].sort((a, b) => a.turnIndex - b.turnIndex);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const { actionIcon, shortLabel } = summarizeActionLabel(sorted);

  const startTimestamp = first.timestamp || first.lastTimestamp || null;
  const endTimestamp = last.lastTimestamp || last.timestamp || startTimestamp;
  const { ageLevel, isNew } = classifyRecency(endTimestamp, nowMs);

  const editedFiles = [];
  const editedFilePaths = [];
  const seenFile = new Set();
  const toolCounts = new Map();
  let totalTokens = 0;

  for (const t of sorted) {
    totalTokens += Number(t.totalTokens) || 0;
    const files = t.editedFiles || [];
    const paths = t.editedFilePaths || [];
    for (let i = 0; i < files.length; i++) {
      const fp = paths[i] || files[i];
      const key = String(fp).toLowerCase();
      if (!seenFile.has(key) && editedFiles.length < 6) {
        seenFile.add(key);
        editedFiles.push(files[i]);
        editedFilePaths.push(fp);
      }
    }
    for (const tn of t.tools || []) {
      toolCounts.set(tn, (toolCounts.get(tn) || 0) + 1);
    }
  }

  const tools = Array.from(toolCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name]) => name);

  const anchorPrompt = (sorted.find((t) => !isContinuationPrompt(t.promptPreview)) || first).promptPreview || '';
  const latestReply = [...sorted].reverse().find((t) => (t.replyPreview || '').trim())?.replyPreview || '';

  return {
    clusterId: `c-${first.turnIndex}-${last.turnIndex}`,
    shortLabel,
    actionIcon,
    turnIndices: sorted.map((t) => t.turnIndex),
    turnCount: sorted.length,
    startTimestamp,
    endTimestamp,
    isNew,
    ageLevel,
    editedFiles,
    editedFilePaths,
    tools,
    totalTokens,
    promptPreview: anchorPrompt,
    replyPreview: latestReply,
  };
}

export function clusterTurns(turns, { mode = 'compact', nowMs = Date.now() } = {}) {
  const sorted = [...(turns || [])].sort((a, b) => a.turnIndex - b.turnIndex);
  if (sorted.length === 0) return [];

  if (mode === 'raw') {
    return sorted.map((t) => buildClusterObject([t], nowMs));
  }

  // Pass 1: semantic + temporal merge
  const groups = [];
  for (const t of sorted) {
    if (groups.length === 0) {
      groups.push([t]);
      continue;
    }
    const cur = groups[groups.length - 1];
    const prevEnd = turnTimeMs(cur[cur.length - 1]);
    const nextStart = turnStartMs(t, prevEnd);
    const gapMin = prevEnd > 0 && nextStart > 0 ? Math.max(0, (nextStart - prevEnd) / 60_000) : 0;

    const shouldMerge =
      cur.length < 6 &&
      gapMin <= 20 &&
      (
        isContinuationPrompt(t.promptPreview) ||
        hasFileOverlap(cur, t) ||
        (gapMin <= 8 && cur.length < 4)
      );

    if (shouldMerge) {
      cur.push(t);
    } else {
      groups.push([t]);
    }
  }

  // Pass 2: dense conversation guard (> 6 clusters -> merge nearby up to 8 turns each)
  if (groups.length > 6) {
    const merged = [];
    for (const g of groups) {
      if (merged.length === 0) {
        merged.push([...g]);
        continue;
      }
      const prev = merged[merged.length - 1];
      const prevEnd = turnTimeMs(prev[prev.length - 1]);
      const nextStart = turnStartMs(g[0], prevEnd);
      const gapMin = prevEnd > 0 && nextStart > 0 ? Math.max(0, (nextStart - prevEnd) / 60_000) : 0;

      if (gapMin <= 45 && prev.length + g.length <= 8) {
        prev.push(...g);
      } else {
        merged.push([...g]);
      }
    }
    return merged.map((g) => buildClusterObject(g, nowMs));
  }

  return groups.map((g) => buildClusterObject(g, nowMs));
}
