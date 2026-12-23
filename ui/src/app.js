import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';
import { detectInitialLang, saveLang, t as tr, rangeLabelI18n } from './i18n.js';

const PALETTE_SWATCHES = [
  '#111827', '#ef4444', '#c2410c', '#a16207',
  '#059669', '#0284c7', '#8b5cf6', '#db2777',
];

const SVG_ICONS = [
  { id: 'folder', label: '文件夹', kw: 'folder dir project 文件夹 项目', p: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>' },
  { id: 'dollar', label: '金融', kw: 'dollar money finance 金融 财务 钱', p: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1.1-3 2.5 1.3 2.2 3 2.5 3 1.1 3 2.5-1.3 2.5-3 2.5-3-1.1-3-2.5"/><path d="M12 5.5v13"/>' },
  { id: 'book', label: '书籍', kw: 'book doc read learning 书 文档 学习', p: '<path d="M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 1-2-2V4z"/><path d="M5 17h14"/>' },
  { id: 'grad', label: '学术', kw: 'grad school study research 学术 教育 毕业', p: '<path d="M2 10l10-5 10 5-10 5-10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/>' },
  { id: 'pencil', label: '编辑', kw: 'pencil edit write 铅笔 编辑 写作', p: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>' },
  { id: 'nib', label: '创作', kw: 'nib pen design 钢笔 创作 设计', p: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="1.5"/>' },
  { id: 'code', label: '代码', kw: 'code braces dev 代码 开发 编程', p: '<path d="M8 4a2 2 0 0 0-2 2v3a2 2 0 0 1-2 2 2 2 0 0 1 2 2v3a2 2 0 0 0 2 2"/><path d="M16 4a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0-2 2v3a2 2 0 0 1-2 2"/>' },
  { id: 'terminal', label: '终端', kw: 'terminal cli shell 终端 命令行', p: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3"/><path d="M13 15h4"/>' },
  { id: 'music', label: '音乐', kw: 'music audio 音乐 音频', p: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' },
  { id: 'cupcake', label: '生活', kw: 'cupcake food life 美食 生活 甜品', p: '<path d="M6 12h12l-1.5 8h-9L6 12z"/><path d="M5 12a3 3 0 0 1 2-5.2A4 4 0 0 1 15 6a3 3 0 0 1 4 6"/>' },
  { id: 'ribbon', label: '策划', kw: 'ribbon bow gift 丝带 策划 活动', p: '<path d="M12 12c-3-4-7-4-7-1s4 3 7 1zm0 0c3-4 7-4 7-1s-4 3-7 1z"/><path d="M12 12l-3 8m3-8l3 8"/>' },
  { id: 'palette', label: '视觉', kw: 'palette art color ui 调色盘 视觉 美术', p: '<path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4a5 5 0 0 0 5-5 4 4 0 0 0-9-4z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>' },
  { id: 'stethoscope', label: '医疗', kw: 'stethoscope health med 听诊器 医疗 健康', p: '<path d="M6 4v5a4 4 0 0 0 8 0V4"/><path d="M10 13v3a4 4 0 0 0 8 0v-2"/><circle cx="18" cy="12" r="2"/>' },
  { id: 'med', label: '急救', kw: 'med asterisk clinic 医疗 星星', p: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>' },
  { id: 'lotus', label: '冥想', kw: 'lotus zen mind 莲花 冥想 专注', p: '<path d="M12 5c2.5 3 3.5 6.5 0 12-3.5-5.5-2.5-9 0-12z"/><path d="M12 17c-4.5 0-8-2.5-8-6 3 0 6 1.5 8 6zm0 0c4.5 0 8-2.5 8-6-3 0-6 1.5-8 6z"/>' },
  { id: 'briefcase', label: '工作', kw: 'briefcase work job 公文包 工作 职场', p: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' },
  { id: 'chart', label: '数据', kw: 'chart data analytics 图表 数据 分析', p: '<path d="M4 20h16"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="6" width="3" height="12" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>' },
  { id: 'kettlebell', label: '体能', kw: 'kettlebell gym fitness 壶铃 健身', p: '<path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M6 12a6 6 0 0 1 12 0l-1.2 6.5A2 2 0 0 1 14.8 20H9.2a2 2 0 0 1-2-1.5L6 12z"/>' },
  { id: 'dumbbell', label: '运动', kw: 'dumbbell workout sport 哑铃 运动', p: '<path d="M6 9v6M18 9v6M3 10.5v3M21 10.5v3M6 12h12"/>' },
  { id: 'notebook', label: '笔记', kw: 'notebook notes memo 笔记本 记录', p: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M3 8h3M3 12h3M3 16h3M9 8h6M9 12h6"/>' },
  { id: 'scale', label: '法务', kw: 'scale law balance 天平 法律 决策', p: '<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-2 5h4l-2-5zm14 0l-2 5h4l-2-5z"/>' },
  { id: 'globe-stand', label: '地理', kw: 'globe stand geography 地球仪 地理', p: '<circle cx="11" cy="10" r="6"/><path d="M15.5 4.5a8 8 0 0 1-9 11M11 18v3M8 21h6"/>' },
  { id: 'plane', label: '出行', kw: 'plane travel flight 飞机 出行 旅游', p: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>' },
  { id: 'globe', label: '网络', kw: 'globe web net 地球 网络 全球', p: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>' },
  { id: 'wrench', label: '工具', kw: 'wrench tool fix 扳手 工具 维护', p: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.5-2.5 1.8-2.8z"/>' },
  { id: 'paw', label: '调研', kw: 'paw pet research 爪印 调研 探索', p: '<circle cx="7.5" cy="9.5" r="1.5"/><circle cx="12" cy="7.5" r="1.5"/><circle cx="16.5" cy="9.5" r="1.5"/><path d="M12 12.5c-2.5 0-4.5 2-4.5 4 0 1.4 1.1 2 2.5 2h4c1.4 0 2.5-.6 2.5-2 0-2-2-4-4.5-4z"/>' },
  { id: 'flask', label: '实验', kw: 'flask lab science 实验 科研 化学', p: '<path d="M9 3h6M10 3v5.5L5.5 17A2 2 0 0 0 7.3 20h9.4a2 2 0 0 0 1.8-3L14 8.5V3"/>' },
  { id: 'brain', label: 'AI/思考', kw: 'brain ai think 大脑 思考 智能', p: '<path d="M9.5 4A3.5 3.5 0 0 0 6 7.5c0 .7.2 1.3.5 1.8A3.5 3.5 0 0 0 6 16a3.5 3.5 0 0 0 6 2.4V4h-2.5zm5 0A3.5 3.5 0 0 1 18 7.5c0 .7-.2 1.3-.5 1.8A3.5 3.5 0 0 1 18 16a3.5 3.5 0 0 1-6 2.4V4h2.5z"/>' },
  { id: 'heart', label: '收藏', kw: 'heart love care 爱心 收藏 个人', p: '<path d="M12 20s-7-4.5-8.5-8.5A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 4.5C19 15.5 12 20 12 20z"/>' },
  { id: 'plant', label: '成长', kw: 'plant grow green 盆栽 成长 习惯', p: '<path d="M7 14h10l-1.2 6H8.2L7 14z"/><path d="M12 14V8"/><path d="M12 10c-3 0-5-2-5-5 3 0 5 2 5 5zm0-1c3 0 5-2 5-5-3 0-5 2-5 5z"/>' },
];

const SVG_ICON_MAP = new Map(SVG_ICONS.map((ic) => [ic.id, ic]));

function resolveIconColor(color) {
  const c = String(color || '#4f46e5').trim();
  if (c.toLowerCase() === '#111827' || c.toLowerCase() === '#000000') {
    return 'var(--fg-primary)';
  }
  return c;
}

function renderProjectIcon(icon, color, size = 16) {
  const raw = String(icon || '').trim();
  if (raw.startsWith('svg:')) {
    const id = raw.slice(4);
    const def = SVG_ICON_MAP.get(id) || SVG_ICONS[0];
    const stroke = resolveIconColor(color);
    return `<svg class="proj-svg-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${esc(stroke)}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${def.p}</svg>`;
  }
  return `<span class="proj-emoji-icon" style="font-size:${size}px;line-height:1">${esc(raw || '📁')}</span>`;
}

const state = {
  connected: false,
  loading: true,
  error: null,
  dashboard: null,
  viewMode: 'tree', // 'tree' (🌊 聚焦流图) | 'files' | 'list'
  treeRange: 'today', // 'today' | 'yesterday' | '3d' | '7d' | 'all'
  clusterMode: 'compact', // 'compact' | 'raw'
  onlyNewNodes: false,
  flowFilter: 'all', // 'all' | 'unread'
  flowMetric: 'count', // 'count' | 'tokens'
  flowExpandedBranches: new Set(['unread']), // 'unread' | 'read'
  flowExpandedProjects: new Set(), // key: `${branch}:${projectId}`
  flowAutoExpandedUnread: new Set(), // tracks unread projects explicitly collapsed by user
  focusedBubbleProject: null, // { branch, projId } | null
  bubbleYMode: 'A', // 'A' (project swimlanes) | 'B' (turn depth) | 'C' (compact gantt)
  bubbleXMode: 'elastic', // 'elastic' | 'linear'
  bubbleScope: 'all', // 'all' | 'single'
  flowZoom: 1,
  flowPanX: 0,
  flowPanY: 0,
  iconSearchQuery: '',
  treeData: null,
  treeLoading: false,
  inboxData: null,
  inboxLoading: false,
  filesData: null,
  filesLoading: false,
  filesRange: 'today',
  filesOnlyEdited: false,
  filesExtGroup: 'all', // 'all' | 'md' | 'code' | 'data' | 'doc'
  filesQuery: '',
  breakStatus: null,
  breakModalOpen: false,
  breakDraft: null,
  collapsedProjects: new Set(),
  collapsedConvs: new Set(),
  highlightedTurnIndices: [],
  selectedProjectId: 'all',
  selectedConvId: null,
  detail: null,
  detailLoading: false,
  searchQuery: '',
  filterTag: '',
  filterModel: '',
  sortBy: 'updated',
  tokenViewMode: 'treemap', // 'treemap' | 'list'
  lang: detectInitialLang(),
  modalProject: null, // null | draft object
  inlineTagConvId: null,
  toast: null,
  pendingInitialConvId: null,
  pendingInitialProjId: null,
  chartHoverText: '',
  canToggleAuxPane: true,
};

let toastTimer = null;

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtNum(n) {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

function fmtInt(n) {
  return (Number(n) || 0).toLocaleString('en-US');
}

function fmtPct(r) {
  return `${((Number(r) || 0) * 100).toFixed(1)}%`;
}

function fmtTime(iso) {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin >= 0 && diffMin < 1) return '刚刚';
    if (diffMin >= 1 && diffMin < 60) return `${diffMin} 分钟前`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr >= 1 && diffHr < 24) return `${diffHr} 小时前`;
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}-${dd} ${hh}:${mi}`;
  } catch {
    return String(iso).slice(0, 16);
  }
}

function fmtClock(iso) {
  if (!iso) return '--:--';
  try {
    const d = new Date(iso);
    const now = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    const sameDay = d.getFullYear() === now.getFullYear()
      && d.getMonth() === now.getMonth()
      && d.getDate() === now.getDate();
    if (sameDay) return `${hh}:${mi}`;
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${mm}-${dd} ${hh}:${mi}`;
  } catch {
    return String(iso).slice(11, 16);
  }
}

function L(key, vars) {
  return tr(state.lang, key, vars);
}

function rangeLabel(range) {
  return rangeLabelI18n(state.lang, range);
}

function hexAlpha(hex, alpha = 0.14) {
  const clean = String(hex || '#4f46e5').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 'rgba(79,70,229,0.14)';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function toFileUri(winOrPosixPath) {
  const norm = String(winOrPosixPath || '').replace(/\\/g, '/');
  if (/^[a-zA-Z]:\//.test(norm)) {
    return `file:///${norm.split('/').map((seg, i) => (i === 0 ? seg : encodeURIComponent(seg))).join('/')}`;
  }
  return `file://${norm.split('/').map(encodeURIComponent).join('/')}`;
}

function shortModel(name) {
  return String(name || 'unknown').replace(/^gemini-/i, 'g-');
}

function showToast(msg) {
  state.toast = msg;
  if (toastTimer) clearTimeout(toastTimer);
  render();
  toastTimer = setTimeout(() => {
    state.toast = null;
    render();
  }, 2400);
}

const app = new App({ name: 'Workspace Hub', version: '1.0.0' }, {});

function applyContext(ctx) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

// Register handlers BEFORE connect()
app.ontoolinput = () => {
  if (!state.dashboard) {
    state.loading = true;
    render();
  }
};

app.ontoolresult = (result) => {
  const sc = result?.structuredContent;
  if (sc?.initialConversationId) {
    state.pendingInitialConvId = sc.initialConversationId;
  }
  if (sc?.initialProjectId) {
    state.pendingInitialProjId = sc.initialProjectId;
  }
  if (state.connected && state.pendingInitialConvId && !state.selectedConvId) {
    const cid = state.pendingInitialConvId;
    state.pendingInitialConvId = null;
    openConversationDetail(cid);
  }
};

app.onhostcontextchanged = (ctx) => {
  applyContext(ctx);
};

async function loadDashboard({ refresh = false } = {}) {
  state.loading = true;
  state.error = null;
  render();
  try {
    const res = await app.callServerTool({
      name: 'hub_get_dashboard',
      arguments: { refresh },
    });
    const data = res?.structuredContent;
    if (!data) throw new Error('Empty dashboard response');
    state.dashboard = data;

    if (state.pendingInitialProjId && data.projects.some((p) => p.id === state.pendingInitialProjId)) {
      state.selectedProjectId = state.pendingInitialProjId;
    }
    state.pendingInitialProjId = null;

    if (state.pendingInitialConvId) {
      const target = state.pendingInitialConvId;
      state.pendingInitialConvId = null;
      if (data.conversations.some((c) => c.id === target)) {
        openConversationDetail(target);
      }
    }
  } catch (err) {
    state.error = err?.message || '读取看板数据失败';
  } finally {
    state.loading = false;
    render();
  }
}

async function loadActivityTree({ refresh = false } = {}) {
  state.treeLoading = true;
  render();
  try {
    const res = await app.callServerTool({
      name: 'hub_get_activity_tree',
      arguments: {
        range: state.treeRange,
        tzOffsetMinutes: new Date().getTimezoneOffset(),
        clusterMode: state.clusterMode,
        refresh,
      },
    });
    if (res?.isError) throw new Error(res.content?.[0]?.text || '读取回溯树失败');
    state.treeData = res?.structuredContent || null;
  } catch (err) {
    showToast(`回溯树加载失败: ${err?.message || err}`);
  } finally {
    state.treeLoading = false;
    render();
  }
}

async function loadUnreadInbox({ refresh = false } = {}) {
  state.inboxLoading = true;
  render();
  try {
    const res = await app.callServerTool({
      name: 'hub_get_unread_inbox',
      arguments: {
        tzOffsetMinutes: new Date().getTimezoneOffset(),
        refresh,
      },
    });
    if (res?.isError) throw new Error(res.content?.[0]?.text || '读取未读列表失败');
    state.inboxData = res?.structuredContent || null;
  } catch (err) {
    showToast(`未读列表加载失败: ${err?.message || err}`);
  } finally {
    state.inboxLoading = false;
    render();
  }
}

async function markRead({ conversationId = null, all = false } = {}) {
  try {
    await app.callServerTool({
      name: 'hub_mark_read',
      arguments: all ? { all: true } : { conversationId },
    });
    await Promise.all([loadUnreadInbox({ refresh: false }), loadActivityTree({ refresh: false })]);
    if (all) showToast('已全部标为已读');
  } catch (err) {
    showToast(`标记已读失败: ${err?.message || err}`);
  }
}

async function loadFilesList({ refresh = false } = {}) {
  state.filesLoading = true;
  render();
  try {
    const res = await app.callServerTool({
      name: 'hub_get_files',
      arguments: {
        range: state.filesRange,
        tzOffsetMinutes: new Date().getTimezoneOffset(),
        onlyEdited: state.filesOnlyEdited,
        query: state.filesQuery,
        refresh,
      },
    });
    if (res?.isError) throw new Error(res.content?.[0]?.text || '读取文件箱失败');
    state.filesData = res?.structuredContent || null;
  } catch (err) {
    showToast(`文件箱加载失败: ${err?.message || err}`);
  } finally {
    state.filesLoading = false;
    render();
  }
}

async function openLocal(filePath, mode = 'reveal') {
  if (!filePath) return;
  try {
    const res = await app.callServerTool({
      name: 'hub_open_local_path',
      arguments: { filePath, mode },
    });
    if (res?.isError || res?.structuredContent?.ok === false) {
      throw new Error(res?.structuredContent?.error || res?.content?.[0]?.text || '打开失败');
    }
    const sc = res.structuredContent || {};
    if (sc.note) showToast(sc.note);
    else showToast(mode === 'open' ? '已用本地默认软件打开' : '已在资源管理器中定位');
  } catch (err) {
    showToast(`无法打开: ${err?.message || err}`);
  }
}

async function callBreakReminder(args = { action: 'status' }) {
  try {
    const res = await app.callServerTool({
      name: 'hub_break_reminder',
      arguments: args,
    });
    if (res?.isError) throw new Error(res.content?.[0]?.text || '闹钟操作失败');
    state.breakStatus = res?.structuredContent || state.breakStatus;
    updateAlarmPillOnly();
    if (args.action !== 'status') render();
    return state.breakStatus;
  } catch (err) {
    if (args.action !== 'status') showToast(`闹钟操作失败: ${err?.message || err}`);
    return null;
  }
}

function fmtCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function getLiveRemainingMs() {
  const bs = state.breakStatus;
  if (!bs || !bs.enabled || !bs.nextTriggerAt) return 0;
  return Math.max(0, Date.parse(bs.nextTriggerAt) - Date.now());
}

function updateAlarmPillOnly() {
  const btn = document.getElementById('alarm-pill-btn');
  if (!btn) return;
  const bs = state.breakStatus;
  if (!bs || !bs.enabled) {
    btn.className = 'alarm-pill';
    btn.textContent = L('alarmIdle');
    return;
  }
  const rem = getLiveRemainingMs();
  if (rem <= 0) {
    btn.className = 'alarm-pill due';
    btn.textContent = L('alarmDue');
  } else {
    btn.className = 'alarm-pill running';
    btn.textContent = `⏰ ${fmtCountdown(rem)}`;
  }
}

function fileTypeIcon(ext) {
  const e = String(ext || '').toLowerCase();
  if (['.md', '.txt'].includes(e)) return '📝';
  if (['.xlsx', '.xls', '.csv', '.db', '.sqlite'].includes(e)) return '📊';
  if (['.pdf', '.docx', '.doc', '.pptx'].includes(e)) return '📄';
  if (['.html', '.htm', '.svg', '.png', '.jpg', '.webp'].includes(e)) return '🖼️';
  if (['.json', '.yaml', '.yml', '.toml', '.ini'].includes(e)) return '⚙️';
  if (['.js', '.mjs', '.ts', '.tsx', '.py', '.ps1', '.sh', '.css', '.sql'].includes(e)) return '💻';
  return '📎';
}

function matchesExtGroup(ext, group) {
  if (!group || group === 'all') return true;
  const e = String(ext || '').toLowerCase();
  if (group === 'md') return ['.md', '.txt'].includes(e);
  if (group === 'code') return ['.js', '.mjs', '.ts', '.tsx', '.py', '.ps1', '.sh', '.css', '.json', '.sql', '.yaml', '.yml'].includes(e);
  if (group === 'data') return ['.xlsx', '.xls', '.csv', '.db', '.sqlite'].includes(e);
  if (group === 'doc') return ['.html', '.htm', '.pdf', '.docx', '.doc', '.pptx', '.png', '.jpg', '.svg', '.webp'].includes(e);
  return true;
}

async function openConversationDetail(convId, turnIndices = []) {
  const idxList = Array.isArray(turnIndices)
    ? turnIndices.filter((n) => Number.isFinite(n))
    : (Number.isFinite(turnIndices) ? [turnIndices] : []);
  state.selectedConvId = convId;
  state.highlightedTurnIndices = idxList;
  state.detailLoading = true;
  state.chartHoverText = '';
  render();
  // Auto-mark conversation read if it is currently unread
  const isUnreadNow = (state.inboxData?.items || []).some((it) => it.conversationId === convId);
  if (isUnreadNow) {
    markRead({ conversationId: convId });
  }
  try {
    const res = await app.callServerTool({
      name: 'hub_get_conversation_detail',
      arguments: { conversationId: convId },
    });
    if (res?.isError) throw new Error(res.content?.[0]?.text || '读取详情失败');
    state.detail = res?.structuredContent || null;
  } catch (err) {
    showToast(`详情加载失败: ${err?.message || err}`);
    state.detail = null;
  } finally {
    state.detailLoading = false;
    render();
    const ds = document.querySelector('.detail-scroll');
    if (ds) ds.scrollTop = 0;
  }
}

async function saveProjectDraft(draft, { isDelete = false } = {}) {
  try {
    const payload = isDelete
      ? { id: draft.id, delete: true }
      : {
          id: draft.id,
          name: draft.name.trim() || draft.id,
          icon: draft.icon.trim() || '📁',
          color: draft.color || '#4f46e5',
          tags: draft.tags,
          workspacePaths: draft.workspacePathsText
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean),
          notes: draft.notes || '',
        };
    await app.callServerTool({
      name: 'hub_save_project',
      arguments: payload,
    });
    if (isDelete && state.selectedProjectId === draft.id) {
      state.selectedProjectId = 'all';
    }
    state.modalProject = null;
    await Promise.all([loadDashboard({ refresh: false }), loadActivityTree({ refresh: false })]);
    if (state.selectedConvId) {
      await openConversationDetail(state.selectedConvId, state.highlightedTurnIndices);
    }
    showToast(isDelete ? '已删除自定义项目配置' : '已保存项目图标与标签');
  } catch (err) {
    showToast(`保存失败: ${err?.message || err}`);
  }
}

async function saveConvMeta(conversationId, patch) {
  try {
    await app.callServerTool({
      name: 'hub_save_conversation_meta',
      arguments: { conversationId, ...patch },
    });
    await Promise.all([loadDashboard({ refresh: false }), loadActivityTree({ refresh: false })]);
    if (state.selectedConvId === conversationId && state.detail) {
      // Refresh detail header metadata in place
      const updated = state.dashboard?.conversations?.find((c) => c.id === conversationId);
      if (updated) {
        state.detail = {
          ...state.detail,
          title: updated.title,
          customTitle: updated.customTitle,
          projectId: updated.projectId,
          projectName: updated.projectName,
          projectIcon: updated.projectIcon,
          projectColor: updated.projectColor,
          tags: updated.tags,
          pinned: updated.pinned,
          notes: updated.notes,
        };
      }
      render();
    }
    showToast('已保存对话变更');
  } catch (err) {
    showToast(`保存失败: ${err?.message || err}`);
  }
}

async function openFileInHost(filePath) {
  if (!state.canToggleAuxPane) return;
  try {
    const uri = toFileUri(filePath);
    const result = await app.request(
      {
        method: 'com.google.antigravity/toggle-aux-pane',
        params: { tabType: 'fileView', uri },
      },
      z.object({ isError: z.boolean().optional() }).passthrough(),
    );
    if (result?.isError) {
      showToast('当前视图不支持直接打开文件标签页');
    }
  } catch (err) {
    state.canToggleAuxPane = false;
    showToast('当前视图不支持侧栏文件预览');
  }
}

function getFilteredConversations() {
  const dash = state.dashboard;
  if (!dash) return [];
  const q = state.searchQuery.trim().toLowerCase();
  const projectMap = new Map((dash.projects || []).map((p) => [p.id, p]));

  const filtered = (dash.conversations || []).filter((c) => {
    if (state.selectedProjectId !== 'all' && c.projectId !== state.selectedProjectId) return false;
    if (state.filterModel && !(c.models || []).includes(state.filterModel)) return false;
    if (state.filterTag) {
      const proj = projectMap.get(c.projectId);
      const hasConvTag = (c.tags || []).includes(state.filterTag);
      const hasProjTag = (proj?.tags || []).includes(state.filterTag);
      if (!hasConvTag && !hasProjTag) return false;
    }
    if (q) {
      const hay = [
        c.title,
        c.autoTitle,
        c.projectName,
        c.id,
        ...(c.tags || []),
        ...(c.topFiles || []),
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (state.sortBy === 'tokens') return b.totalTokens - a.totalTokens;
    if (state.sortBy === 'turns') return b.turnCount - a.turnCount;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
  return filtered;
}

function renderTokenBar(inputTokens, cacheReadTokens, outputTokens, totalTokens) {
  const denom = Math.max(totalTokens || (inputTokens + cacheReadTokens + outputTokens), 1);
  const pIn = ((inputTokens / denom) * 100).toFixed(2);
  const pCache = ((cacheReadTokens / denom) * 100).toFixed(2);
  const pOut = ((outputTokens / denom) * 100).toFixed(2);
  return `
    <div class="tok-bar" title="Input ${fmtInt(inputTokens)} · Cache ${fmtInt(cacheReadTokens)} · Output ${fmtInt(outputTokens)}">
      <div class="tok-seg-in" style="width:${pIn}%"></div>
      <div class="tok-seg-cache" style="width:${pCache}%"></div>
      <div class="tok-seg-out" style="width:${pOut}%"></div>
    </div>
  `;
}

function renderTurnSvgChart(turns) {
  if (!turns || turns.length === 0) {
    return '<div class="empty-state" style="padding:16px">暂无轮次数据</div>';
  }
  const visibleTurns = turns.slice(-40);
  const maxTok = Math.max(...visibleTurns.map((t) => t.totalTokens || 0), 1);
  const width = Math.max(320, visibleTurns.length * 16 + 32);
  const height = 128;
  const padL = 10;
  const padR = 10;
  const padT = 10;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const gap = 4;
  const barW = Math.max(6, (plotW - gap * (visibleTurns.length - 1)) / visibleTurns.length);

  const bars = visibleTurns.map((t, i) => {
    const x = padL + i * (barW + gap);
    const hIn = (t.inputTokens / maxTok) * plotH;
    const hCache = (t.cacheReadTokens / maxTok) * plotH;
    const hOut = (t.outputTokens / maxTok) * plotH;
    const yIn = padT + plotH - hIn;
    const yCache = yIn - hCache;
    const yOut = yCache - hOut;
    const tip = `T${t.turnIndex}: 总计 ${fmtInt(t.totalTokens)} (In ${fmtNum(t.inputTokens)} / Cache ${fmtNum(t.cacheReadTokens)} / Out ${fmtNum(t.outputTokens)})`;
    return `
      <g class="chart-bar-group" data-tip="${esc(tip)}" style="cursor:pointer">
        <title>${esc(tip)}</title>
        <rect x="${x.toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${plotH}" fill="transparent" />
        ${hIn > 0 ? `<rect x="${x.toFixed(1)}" y="${yIn.toFixed(1)}" width="${barW.toFixed(1)}" height="${hIn.toFixed(1)}" rx="1.5" fill="var(--tok-input)" />` : ''}
        ${hCache > 0 ? `<rect x="${x.toFixed(1)}" y="${yCache.toFixed(1)}" width="${barW.toFixed(1)}" height="${hCache.toFixed(1)}" rx="1.5" fill="var(--tok-cache)" />` : ''}
        ${hOut > 0 ? `<rect x="${x.toFixed(1)}" y="${yOut.toFixed(1)}" width="${barW.toFixed(1)}" height="${hOut.toFixed(1)}" rx="1.5" fill="var(--tok-output)" />` : ''}
        ${(visibleTurns.length <= 16 || i === 0 || i === visibleTurns.length - 1 || (i + 1) % 5 === 0)
          ? `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 6}" text-anchor="middle" font-size="9.5" fill="var(--fg-tertiary)">T${t.turnIndex}</text>`
          : ''}
      </g>
    `;
  }).join('');

  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" width="100%" style="min-width:${Math.min(width, 320)}px;display:block">
        <line x1="${padL}" y1="${padT + plotH}" x2="${width - padR}" y2="${padT + plotH}" stroke="var(--border-primary)" stroke-width="1" />
        ${bars}
      </svg>
    </div>
    <div class="chart-tooltip-readout" id="chart-readout">${esc(state.chartHoverText || `峰值单轮 ${fmtNum(maxTok)} Tokens · 悬停柱状图查看明细`)}</div>
  `;
}

function extractTrackTokens(text) {
  const s = String(text || '').toLowerCase();
  const out = new Set();
  for (const m of s.matchAll(/[a-z0-9_-]{3,}/g)) out.add(m[0]);
  const zh = s.replace(/[^\u4e00-\u9fa5]/g, '');
  for (let i = 0; i < zh.length - 1; i++) {
    out.add(zh.slice(i, i + 2));
  }
  return out;
}

function setOverlapCount(a, b) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n;
}

function fmtDuration(startIso, endIso) {
  const s = Date.parse(startIso || '');
  const e = Date.parse(endIso || '');
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return '单次';
  const mins = Math.max(1, Math.round((e - s) / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return m > 0 ? `${h}h${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh > 0 ? `${d}d${rh}h` : `${d}d`;
}

function isLogOrTablePaste(prompt) {
  const s = String(prompt || '').trim();
  if (!s) return false;
  if (/^(root@|ps\s+[a-z]:\\|[a-z]:\\|error:|traceback|exception|at\s+file:\/\/\/|\|[-:\s|]+\|)/im.test(s)) {
    return true;
  }
  if (/\[[=#-]{4,}\]|\d+%\s*\|/.test(s)) return true;
  const pipeCount = (s.match(/\|/g) || []).length;
  if (pipeCount >= 4) return true;
  return false;
}

function classifyMainAndSideTracks(realTurns, convTitle = '') {
  if (!realTurns || realTurns.length === 0) {
    return { turns: [], mainLabel: '', sideTracks: [], maintTurns: [] };
  }
  const sideCueStartRe = /^(另外|顺便|还有个|还有一个|新想法|新任务|插播|再加一个|额外|除此之外|顺带|另一个|想再加)/;
  const sideCueAnyRe = /另外|顺便|还有个|还有一个|新想法|新任务|插播|再加一个|额外|除此之外|顺带|另一个|想再加/;
  const maintCueRe = /^(\/compact|确认|认可|同意|好的|可以|继续|执行|行|没问题|ok|yes|proceed|go|保存|提交|同步|打包|重启|刷新|测试一下)[。！!，,.\s]*$|维护文档|更新文档|更新手册|同步文档|维护上下文|压缩上下文|复制回|同步更新/i;

  const maintSet = new Set();
  const substItems = [];

  for (let i = 0; i < realTurns.length; i++) {
    const t = realTurns[i];
    const prompt = String(t.promptPreview || '').trim();
    const tsMs = Date.parse(t.timestamp || t.lastTimestamp || '') || 0;
    if (i > 0 && maintCueRe.test(prompt)) {
      maintSet.add(i);
    } else {
      substItems.push({
        idx: i,
        turn: t,
        prompt,
        tsMs,
        toks: extractTrackTokens(prompt),
        files: new Set((t.editedFiles || []).map((f) => String(f).toLowerCase())),
        isLogPaste: i > 0 && isLogOrTablePaste(prompt),
        hasStartCue: i > 0 && sideCueStartRe.test(prompt),
        hasAnyCue: i > 0 && sideCueAnyRe.test(prompt),
      });
    }
  }

  // Global topic clustering across all substantive turns
  const clusters = [];
  let lastCluster = null;
  let lastItemTs = 0;

  for (const item of substItems) {
    const gapMin = (lastItemTs > 0 && item.tsMs > lastItemTs)
      ? (item.tsMs - lastItemTs) / 60_000
      : 0;

    // Rule 3: Pure terminal logs / tables / progress bars always stay with the preceding cluster
    if (item.isLogPaste && lastCluster) {
      lastCluster.items.push(item);
      for (const f of item.files) lastCluster.files.add(f);
      lastItemTs = item.tsMs || lastItemTs;
      continue;
    }

    let bestCluster = null;
    let bestScore = 0;
    for (const cl of clusters) {
      const kwOv = setOverlapCount(item.toks, cl.keywords);
      const fileOv = setOverlapCount(item.files, cl.files);
      const score = kwOv * 2 + fileOv * 4;
      if (score > bestScore) {
        bestScore = score;
        bestCluster = cl;
      }
    }

    // Rule 1: No hard cut on casual "另外" — only boost branch split if at sentence start OR (gap > 15m) OR zero overlap
    const strongSideSplit = item.hasStartCue
      ? (bestScore < 4 || gapMin > 15)
      : (item.hasAnyCue && bestScore === 0 && gapMin > 15);

    // Rule 2: Relax short follow-up absorption to <=28 chars (especially within <=3m of previous turn)
    const isShortFollowUp = !strongSideSplit && lastCluster && (
      (item.prompt.length <= 28 && gapMin <= 3) ||
      (item.prompt.length <= 18 && bestScore === 0)
    );

    if (isShortFollowUp) {
      lastCluster.items.push(item);
      for (const k of item.toks) lastCluster.keywords.add(k);
      for (const f of item.files) lastCluster.files.add(f);
    } else if (!strongSideSplit && bestCluster && bestScore >= 2) {
      bestCluster.items.push(item);
      for (const k of item.toks) bestCluster.keywords.add(k);
      for (const f of item.files) bestCluster.files.add(f);
      lastCluster = bestCluster;
    } else {
      const cl = {
        id: clusters.length,
        items: [item],
        keywords: new Set(item.toks),
        files: new Set(item.files),
        firstIdx: item.idx,
      };
      clusters.push(cl);
      lastCluster = cl;
    }
    lastItemTs = item.tsMs || lastItemTs;
  }

  // Rule 4: Anchor T1's cluster as Main; only switch Main if a later cluster reaches >= 2x weight
  let mainCluster = clusters[0] || null;
  if (mainCluster) {
    const t1Weight = mainCluster.items.length * 3 + mainCluster.files.size;
    let bestLater = mainCluster;
    let bestLaterWeight = t1Weight;
    for (const cl of clusters) {
      const w = cl.items.length * 3 + cl.files.size;
      if (w > bestLaterWeight) {
        bestLater = cl;
        bestLaterWeight = w;
      }
    }
    if (bestLater !== mainCluster && bestLaterWeight >= t1Weight * 2) {
      mainCluster = bestLater;
    }
  }

  // Cap visible side tracks to top 4 most substantial clusters; merge tiny 1-turn fragments into nearest side or "其他支线"
  const otherClusters = clusters
    .filter((cl) => cl !== mainCluster)
    .sort((a, b) => b.items.length - a.items.length);

  const keptSides = otherClusters.slice(0, 4).sort((a, b) => a.firstIdx - b.firstIdx);
  const overflowClusters = otherClusters.slice(4);
  if (overflowClusters.length > 0) {
    const misc = {
      id: -1,
      items: overflowClusters.flatMap((c) => c.items),
      firstIdx: Math.min(...overflowClusters.map((c) => c.firstIdx)),
      isMisc: true,
    };
    keptSides.push(misc);
  }

  const sideIdByTurnIdx = new Map();
  const sideTracks = keptSides.map((cl, i) => {
    const sid = i + 1;
    for (const it of cl.items) sideIdByTurnIdx.set(it.idx, sid);
    const repPrompt = cl.isMisc
      ? `零散微调 (${cl.items.length} 轮)`
      : (cl.items[0]?.prompt || `副线 ${sid}`).replace(/^(另外|顺便|还有个|还有一个|我想|再加一个)[，,：:\s]*/, '');
    return {
      id: sid,
      label: truncStr(repPrompt, 16) || `副线 ${sid}`,
      turnIndices: cl.items.map((it) => it.turn.turnIndex),
    };
  });

  const maintTurns = [];
  const annotated = realTurns.map((t, i) => {
    if (maintSet.has(i)) {
      const mt = { ...t, track: 'maint', trackTag: '🛠️ 维护' };
      maintTurns.push(mt);
      return mt;
    }
    const sid = sideIdByTurnIdx.get(i);
    if (sid) {
      return { ...t, track: 'side', sideId: sid, trackTag: `🌿 副线${sid}` };
    }
    return { ...t, track: 'main', trackTag: '🧭 主线' };
  });

  const mainRep = mainCluster?.items?.[0]?.prompt || convTitle || realTurns[0].promptPreview;
  return {
    turns: annotated,
    mainLabel: truncStr(mainRep, 24),
    sideTracks,
    maintTurns,
  };
}

function buildMermaidFlowchart(trackedTurns, mainLabel, sideTracks) {
  const lines = ['flowchart TD'];
  const safe = (s) => String(s || '').replace(/"/g, "'").replace(/\r?\n/g, ' ').trim();
  let lastMainId = null;
  let lastMaintId = null;
  const lastSideId = new Map();

  for (const t of trackedTurns) {
    const id = `T${t.turnIndex}`;
    const label = safe(`T${t.turnIndex}: ${truncStr(t.promptPreview, 18)}`);
    if (t.track === 'main') {
      lines.push(`  ${id}["🧭 ${label}"]`);
      if (lastMainId) lines.push(`  ${lastMainId} --> ${id}`);
      lastMainId = id;
    } else if (t.track === 'maint') {
      lines.push(`  ${id}[/"🛠️ 维护: ${label}"/]`);
      if (lastMaintId) lines.push(`  ${lastMaintId} --> ${id}`);
      else if (lastMainId) lines.push(`  ${lastMainId} -.-> ${id}`);
      lastMaintId = id;
    } else {
      const sid = t.sideId || 1;
      lines.push(`  ${id}(["🌿 副线${sid}: ${label}"])`);
      const prevSide = lastSideId.get(sid);
      if (prevSide) {
        lines.push(`  ${prevSide} --> ${id}`);
      } else if (lastMainId) {
        lines.push(`  ${lastMainId} -.-> ${id}`);
      }
      lastSideId.set(sid, id);
    }
  }
  return lines.join('\n');
}

function renderTrackFlowchartSvg(trackedTurns) {
  if (!trackedTurns || trackedTurns.length === 0) return '';

  // Lane 0: Main; optional Lane 1: Maint; subsequent lanes: Side 1, Side 2...
  const hasMaint = trackedTurns.some((t) => t.track === 'maint');
  const maintLane = hasMaint ? 1 : -1;
  const sideLaneMap = new Map();
  let nextLane = hasMaint ? 2 : 1;
  for (const t of trackedTurns) {
    if (t.track === 'side') {
      const sid = t.sideId || 1;
      if (!sideLaneMap.has(sid)) sideLaneMap.set(sid, nextLane++);
    }
  }

  const laneCount = nextLane;
  const labelColW = 56;
  const stepX = 34;
  const laneH = 42;
  const padT = 26;
  const padB = 14;
  const padR = 20;
  const nodeSz = 16;

  // Build short summary per lane
  const laneSummary = new Map();
  const firstMain = trackedTurns.find((t) => t.track === 'main');
  if (firstMain) laneSummary.set(0, truncStr(firstMain.promptPreview, 18));
  if (hasMaint) laneSummary.set(maintLane, '确认 / 执行 / 文档维护');
  for (const [sid, lIdx] of sideLaneMap.entries()) {
    const firstSide = trackedTurns.find((t) => t.track === 'side' && (t.sideId || 1) === sid);
    if (firstSide) laneSummary.set(lIdx, truncStr(firstSide.promptPreview, 18));
  }

  const svgW = Math.max(320, labelColW + trackedTurns.length * stepX + padR);
  const svgH = padT + (laneCount - 1) * laneH + padB + 14;

  const laneY = (lane) => padT + lane * laneH;

  const coords = trackedTurns.map((t, idx) => {
    const lane = t.track === 'main'
      ? 0
      : (t.track === 'maint' ? maintLane : (sideLaneMap.get(t.sideId || 1) || (hasMaint ? 2 : 1)));
    return {
      ...t,
      lane,
      x: labelColW + idx * stepX + 10,
      y: laneY(lane),
    };
  });

  // Lane guide lines, left labels & concise per-lane summary above each track
  const guides = [];
  for (let l = 0; l < laneCount; l++) {
    const y = laneY(l);
    const isMain = l === 0;
    const isMaint = l === maintLane;
    const color = isMain ? 'var(--accent)' : (isMaint ? '#0d9488' : '#d97706');
    const text = isMain ? '🧭 主线' : (isMaint ? '🛠️ 维护' : `🌿 副${hasMaint ? l - 1 : l}`);
    const sum = laneSummary.get(l) || '';
    guides.push(`
      <text x="6" y="${(y + 1).toFixed(1)}" dominant-baseline="central" font-size="10.5" font-weight="700" fill="${color}">${text}</text>
      ${sum ? `<text x="${labelColW + 2}" y="${(y - 13).toFixed(1)}" font-size="9.5" fill="var(--fg-tertiary)">${esc(sum)}</text>` : ''}
      <line x1="${labelColW - 4}" y1="${y}" x2="${svgW - 8}" y2="${y}" stroke="var(--border-secondary)" stroke-width="1" stroke-dasharray="2 3"/>
    `);
  }

  // Edges connecting main spine, maint lane, and side branches
  const edges = [];
  let lastMain = null;
  const lastByLane = new Map();

  for (const nd of coords) {
    if (nd.lane === 0) {
      if (lastMain) {
        edges.push(`<line x1="${lastMain.x}" y1="${lastMain.y}" x2="${nd.x}" y2="${nd.y}" stroke="var(--accent)" stroke-width="2.2"/>`);
      }
      lastMain = nd;
    } else {
      const stroke = nd.lane === maintLane ? '#0d9488' : '#d97706';
      const prevS = lastByLane.get(nd.lane);
      if (prevS) {
        edges.push(`<line x1="${prevS.x}" y1="${prevS.y}" x2="${nd.x}" y2="${nd.y}" stroke="${stroke}" stroke-width="2"/>`);
      } else if (lastMain) {
        const mx = ((lastMain.x + nd.x) / 2).toFixed(1);
        edges.push(`<path d="M ${lastMain.x},${lastMain.y} C ${mx},${lastMain.y} ${mx},${nd.y} ${nd.x},${nd.y}" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="3 2"/>`);
      }
      lastByLane.set(nd.lane, nd);
    }
  }

  // Compact hoverable squares
  const nodes = coords.map((nd, idx) => {
    const isMain = nd.lane === 0;
    const isMaint = nd.lane === maintLane;
    const isLatest = idx === coords.length - 1;
    const stroke = isMain ? 'var(--accent)' : (isMaint ? '#0d9488' : '#d97706');
    const fill = isLatest
      ? stroke
      : (isMain ? 'var(--bg-info)' : (isMaint ? 'var(--bg-success)' : 'var(--bg-warning)'));
    const textFill = isLatest
      ? '#ffffff'
      : (isMain ? 'var(--fg-info)' : (isMaint ? 'var(--fg-success)' : 'var(--fg-warning)'));
    const qText = truncStr(nd.promptPreview || '', 72);
    const aText = truncStr(nd.replyPreview || '', 84);
    const tipMeta = `T${nd.turnIndex} · ${nd.trackTag} · ${fmtClock(nd.lastTimestamp || nd.timestamp)}`;
    return `
      <g class="track-sq-node" data-tip-meta="${esc(tipMeta)}" data-tip-q="${esc(qText)}" data-tip-a="${esc(aText)}" style="cursor:pointer">
        <rect x="${(nd.x - nodeSz / 2).toFixed(1)}" y="${(nd.y - nodeSz / 2).toFixed(1)}" width="${nodeSz}" height="${nodeSz}" rx="${isMain ? 4 : (isMaint ? 2 : 8)}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <text x="${nd.x}" y="${(nd.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-weight="700" fill="${textFill}">${nd.turnIndex}</text>
      </g>
    `;
  });

  const lastNd = coords[coords.length - 1];
  const initMeta = `T${lastNd.turnIndex} · ${lastNd.trackTag} · ${fmtClock(lastNd.lastTimestamp || lastNd.timestamp)}`;
  const initQ = truncStr(lastNd.promptPreview || '', 72);
  const initA = truncStr(lastNd.replyPreview || '', 84);

  return `
    <div class="track-flow-wrap">
      <div class="track-graph-scroll">
        <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" style="display:block">
          ${guides.join('')}
          ${edges.join('')}
          ${nodes.join('')}
        </svg>
      </div>
      <div class="track-hover-card" id="track-hover-card">
        <div class="track-hover-meta" id="track-hover-meta">${esc(initMeta)} <span style="font-weight:400;color:var(--fg-tertiary)">（悬停小方块切换预览）</span></div>
        <div class="track-hover-q" id="track-hover-q"><span class="qa-tag q">问</span>${esc(initQ)}</div>
        <div class="track-hover-a" id="track-hover-a" style="${initA ? '' : 'display:none'}"><span class="qa-tag a">答</span>${esc(initA)}</div>
      </div>
    </div>
  `;
}

function renderCatchUpSection(d) {
  const realTurns = (d.turns || []).filter((t) => {
    const p = String(t.promptPreview || '').trim();
    return p && !p.startsWith('(系统/无用户输入');
  });
  if (realTurns.length === 0) {
    return `
      <section class="detail-section catchup-section">
        <h3>⚡ 快速回溯（Catch-up）</h3>
        <div style="color:var(--fg-tertiary);font-size:12px">暂无可回溯的问答记录</div>
      </section>
    `;
  }

  const { turns: trackedTurns, mainLabel, sideTracks } = classifyMainAndSideTracks(realTurns, d.title);
  const mermaidCode = buildMermaidFlowchart(trackedTurns, mainLabel, sideTracks);
  state.lastMermaidCode = mermaidCode;

  const mainTurns = trackedTurns.filter((t) => t.track === 'main');
  const currentTurn = trackedTurns[trackedTurns.length - 1];
  const isUnread = Boolean(
    (state.inboxData?.items || []).some((it) => it.conversationId === d.id),
  );

  return `
    <section class="detail-section catchup-section">
      <div class="catchup-head">
        <h3>${esc(L('catchupTitle'))}</h3>
        <div style="display:flex;gap:5px;align-items:center">
          <button type="button" class="btn btn-sm" data-action="copy-mermaid" style="padding:2px 7px;font-size:11px" title="${esc(L('copyMermaidTitle'))}">📋 Mermaid</button>
          ${isUnread ? `<button type="button" class="btn btn-primary btn-sm" data-action="mark-one-read" data-conv-id="${esc(d.id)}" style="padding:2px 8px;font-size:11px">${esc(L('markOneRead'))}</button>` : ''}
        </div>
      </div>

      <!-- Mermaid-style Visual Logic Flowchart -->
      ${renderTrackFlowchartSvg(trackedTurns)}

      <!-- Current Latest Turn -->
      <div class="catchup-current" style="margin-bottom:10px">
        <div class="catchup-step-meta" style="margin-bottom:4px">
          <span class="catchup-tbadge current">${esc(L('latestBadge', { n: currentTurn.turnIndex }))}</span>
          <span class="track-pill-mini ${currentTurn.track}">${esc(currentTurn.trackTag)}</span>
          <span>${esc(fmtTime(currentTurn.lastTimestamp || currentTurn.timestamp))}</span>
        </div>
        <div class="qa-line"><span class="qa-tag q">${esc(L('qaQ'))}</span>${esc(currentTurn.promptPreview)}</div>
        ${currentTurn.replyPreview ? `<div class="qa-line" style="color:var(--fg-secondary);margin-top:3px"><span class="qa-tag a">${esc(L('qaA'))}</span>${esc(currentTurn.replyPreview)}</div>` : ''}
      </div>

      <!-- Separated Main Track Content -->
      <div class="track-block main-block">
        <div class="track-block-head">
          <span class="track-pill main">${esc(L('mainTrackTitle', { n: mainTurns.length }))}</span>
        </div>
        <div class="track-block-list">
          ${mainTurns.slice(-4).map((t) => `
            <div class="catchup-step">
              <div class="catchup-step-meta">
                <span class="catchup-tbadge">T${t.turnIndex}</span>
                <span>${esc(fmtClock(t.lastTimestamp || t.timestamp))}</span>
              </div>
              <div class="catchup-q"><span class="qa-tag q">${esc(L('qaQ'))}</span>${esc(truncStr(t.promptPreview, 58))}</div>
              ${t.replyPreview ? `<div class="catchup-a"><span class="qa-tag a">${esc(L('qaA'))}</span>${esc(truncStr(t.replyPreview, 72))}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Separated Side Tracks Content -->
      ${sideTracks.length > 0 ? sideTracks.map((st) => {
        const sTurns = trackedTurns.filter((t) => t.track === 'side' && t.sideId === st.id);
        return `
          <div class="track-block side-block">
            <div class="track-block-head">
              <span class="track-pill side">${esc(L('sideTrackTitle', { id: st.id, label: st.label }))}</span>
              <span style="font-size:10.5px;color:var(--fg-tertiary)">${sTurns.length} ${esc(L('turnUnit'))}</span>
            </div>
            <div class="track-block-list">
              ${sTurns.slice(-3).map((t) => `
                <div class="catchup-step">
                  <div class="catchup-step-meta">
                    <span class="catchup-tbadge">T${t.turnIndex}</span>
                    <span>${esc(fmtClock(t.lastTimestamp || t.timestamp))}</span>
                  </div>
                  <div class="catchup-q"><span class="qa-tag q">${esc(L('qaQ'))}</span>${esc(truncStr(t.promptPreview, 58))}</div>
                  ${t.replyPreview ? `<div class="catchup-a"><span class="qa-tag a">${esc(L('qaA'))}</span>${esc(truncStr(t.replyPreview, 72))}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('') : ''}
    </section>
  `;
}

function renderDetailPane() {
  if (!state.selectedConvId) return '';
  if (state.detailLoading) {
    return `
      <aside class="detail-pane">
        <div class="detail-header">
          <button class="btn btn-sm back-btn" data-action="close-detail">${esc(L('back'))}</button>
          <span class="detail-header-title">${esc(L('loadingDetail'))}</span>
          <button class="btn btn-ghost btn-sm" data-action="close-detail">✕</button>
        </div>
        <div class="detail-scroll"><div class="empty-state">${esc(L('parsingTranscript'))}</div></div>
      </aside>
    `;
  }
  const d = state.detail;
  if (!d) {
    return `
      <aside class="detail-pane">
        <div class="detail-header">
          <button class="btn btn-sm back-btn" data-action="close-detail">${esc(L('back'))}</button>
          <span class="detail-header-title">${esc(L('noDetail'))}</span>
          <button class="btn btn-ghost btn-sm" data-action="close-detail">✕</button>
        </div>
        <div class="detail-scroll"><div class="empty-state">${esc(L('detailReadError'))}</div></div>
      </aside>
    `;
  }

  const projects = state.dashboard?.projects || [];
  const maxTool = Math.max(...(d.toolBreakdown || []).map((t) => t.count), 1);

  return `
    <aside class="detail-pane">
      <div class="detail-header">
        <button class="btn btn-sm back-btn" data-action="close-detail">${esc(L('back'))}</button>
        <span class="detail-header-title" style="display:inline-flex;align-items:center;gap:6px">${renderProjectIcon(d.projectIcon, d.projectColor, 15)} ${esc(d.title)}</span>
        <button class="btn btn-ghost btn-sm" data-action="close-detail" title="${esc(L('closeDetailTitle'))}">✕</button>
      </div>
      <div class="detail-scroll">
        <!-- 0. Quick Catch-Up Panel (Top Priority) -->
        ${renderCatchUpSection(d)}

        <!-- 1. Editable Metadata (Collapsible) -->
        <details class="detail-section detail-fold">
          <summary class="detail-fold-summary">${esc(L('metaFoldSummary'))}</summary>
          <div style="margin-top:8px">
          <div class="field-row">
            <label class="field-label">${esc(L('customTitleLabel'))}</label>
            <input class="input" id="detail-title-input" value="${esc(d.customTitle || d.title)}" placeholder="${esc(L('customTitlePlaceholder'))}" />
          </div>
          <div class="field-row">
            <label class="field-label">${esc(L('projectLabel'))}</label>
            <select class="select" id="detail-project-select">
              ${projects.map((p) => `<option value="${esc(p.id)}" ${p.id === d.projectId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <label class="field-label">${esc(L('convTagsLabel'))}</label>
            <div class="conv-tags-wrap" style="margin-top:2px">
              ${(d.tags || []).map((t) => `<span class="tag-pill">${esc(t)} <span class="tag-x" data-action="remove-conv-tag" data-tag="${esc(t)}">×</span></span>`).join('') || `<span style="color:var(--fg-tertiary);font-size:11.5px">${esc(L('noTagsYet'))}</span>`}
            </div>
            <div class="inline-add-row">
              <input class="input" id="detail-tag-input" placeholder="${esc(L('newTagPlaceholder'))}" style="flex:1;padding:4px 8px" />
              <button class="btn btn-sm" data-action="add-conv-tag">${esc(L('addBtn'))}</button>
            </div>
          </div>
          <div class="field-row">
            <label class="field-label">${esc(L('notesLabel'))}</label>
            <textarea class="textarea" id="detail-notes-input" rows="2" placeholder="${esc(L('notesPlaceholder'))}">${esc(d.notes || '')}</textarea>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
            <span style="font-size:10.5px;color:var(--fg-tertiary);font-family:var(--mono)">ID: ${esc(d.id.slice(0, 8))}…</span>
            <button class="btn btn-primary btn-sm" data-action="save-conv-detail">${esc(L('saveChanges'))}</button>
          </div>
          </div>
        </details>

        <!-- 2. Token & Model Analytics (Collapsible) -->
        <details class="detail-section detail-fold">
          <summary class="detail-fold-summary">${esc(L('analyticsFoldSummary', { t: fmtNum(d.totalTokens), h: fmtPct(d.cacheHitRate) }))}</summary>
          <div style="margin-top:10px">
          <div class="stat-mini-grid">
            <div class="stat-mini"><div class="k">${esc(L('statTotal'))}</div><div class="v">${fmtNum(d.totalTokens)}</div></div>
            <div class="stat-mini"><div class="k">${esc(L('statCacheHit'))}</div><div class="v" style="color:var(--fg-success)">${fmtPct(d.cacheHitRate)}</div></div>
            <div class="stat-mini"><div class="k">Uncached Input</div><div class="v" style="color:var(--tok-input)">${fmtNum(d.inputTokens)}</div></div>
            <div class="stat-mini"><div class="k">Cache Read</div><div class="v" style="color:var(--tok-cache)">${fmtNum(d.cacheReadTokens)}</div></div>
            <div class="stat-mini"><div class="k">Output</div><div class="v" style="color:var(--tok-output)">${fmtNum(d.outputTokens)}</div></div>
            <div class="stat-mini"><div class="k">${esc(L('statTurnsCalls'))}</div><div class="v">${d.turnCount} / ${d.plannerCalls}</div></div>
          </div>
          <div style="margin-top:9px">${renderTokenBar(d.inputTokens, d.cacheReadTokens, d.outputTokens, d.totalTokens)}</div>

          <h3 style="margin-top:12px">${esc(L('perTurnDist'))}</h3>
          <div class="token-legend" style="margin-bottom:6px">
            <span class="legend-item"><span class="legend-dot" style="background:var(--tok-input)"></span>Input</span>
            <span class="legend-item"><span class="legend-dot" style="background:var(--tok-cache)"></span>Cache</span>
            <span class="legend-item"><span class="legend-dot" style="background:var(--tok-output)"></span>Output</span>
          </div>
          ${renderTurnSvgChart(d.turns)}

          <h3 style="margin-top:12px">${esc(L('modelBreakdownTitle'))}</h3>
          ${(d.modelBreakdown || []).length === 0 ? `<div style="color:var(--fg-tertiary);font-size:11.5px">${esc(L('noModelCalls'))}</div>` : `
            <table class="mini-table">
              <thead><tr><th>${esc(L('thModel'))}</th><th class="num">${esc(L('thCalls'))}</th><th class="num">${esc(L('thTotalTok'))}</th><th class="num">${esc(L('thCachePct'))}</th></tr></thead>
              <tbody>
                ${d.modelBreakdown.map((m) => `
                  <tr>
                    <td style="font-family:var(--mono)">${esc(shortModel(m.model))}</td>
                    <td class="num">${m.calls}</td>
                    <td class="num">${fmtNum(m.totalTokens)}</td>
                    <td class="num" style="color:var(--fg-success)">${fmtPct(m.cacheHitRate)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `}

          <h3 style="margin-top:12px">${esc(L('toolBreakdownTitle'))}</h3>
          ${(d.toolBreakdown || []).length === 0 ? `<div style="color:var(--fg-tertiary);font-size:11.5px">${esc(L('noToolCalls'))}</div>` : d.toolBreakdown.slice(0, 12).map((t) => `
            <div class="tool-row">
              <span class="tool-name" title="${esc(t.name)}">${esc(t.name)}</span>
              <div class="tool-track"><div class="tool-fill" style="width:${Math.max(4, (t.count / maxTool) * 100).toFixed(1)}%"></div></div>
              <span class="tool-count">${t.count}</span>
            </div>
          `).join('')}
          </div>
        </details>

        <!-- 6. Touched Files -->
        <section class="detail-section">
          <h3>${esc(L('touchedFilesTitle', { n: d.touchedFiles?.length || 0 }))}</h3>
          ${(d.touchedFiles || []).length === 0 ? `<div style="color:var(--fg-tertiary);font-size:11.5px">${esc(L('noTouchedFiles'))}</div>` : d.touchedFiles.slice(0, 40).map((f) => `
            <div class="file-item" title="${esc(f.path)}">
              <span class="file-path ${state.canToggleAuxPane ? 'clickable' : ''}" data-action="open-file" data-path="${esc(f.path)}">${esc(f.path)}</span>
              <span class="file-badges" style="align-items:center">
                ${f.reads > 0 ? `<span class="mini-tag">${esc(L('badgeRead', { n: f.reads }))}</span>` : ''}
                ${f.edits > 0 ? `<span class="mini-tag" style="color:var(--fg-warning)">${esc(L('badgeEdit', { n: f.edits }))}</span>` : ''}
                <span class="detail-file-actions">
                  <button type="button" class="icon-act-btn" data-action="local-open" data-path="${esc(f.path)}" title="${esc(L('actLocalOpen'))}">↗</button>
                  <button type="button" class="icon-act-btn" data-action="local-reveal" data-path="${esc(f.path)}" title="${esc(L('actLocalReveal'))}">📂</button>
                </span>
              </span>
            </div>
          `).join('')}
        </section>

        <!-- 7. Artifacts -->
        ${(d.artifactPaths || []).length > 0 ? `
          <section class="detail-section">
            <h3>${esc(L('artifactsTitle', { n: d.artifactPaths.length }))}</h3>
            ${d.artifactPaths.map((a) => `
              <div class="file-item" title="${esc(a.path)}">
                <span class="file-path">${esc(a.name)}</span>
                <span class="detail-file-actions">
                  <button type="button" class="icon-act-btn" data-action="local-open" data-path="${esc(a.path)}" title="${esc(L('actLocalOpen'))}">↗</button>
                  <button type="button" class="icon-act-btn" data-action="local-reveal" data-path="${esc(a.path)}" title="${esc(L('actLocalReveal'))}">📂</button>
                </span>
              </div>
            `).join('')}
          </section>
        ` : ''}

        <!-- 8. Turn Timeline (Collapsible) -->
        <details class="detail-section detail-fold">
          <summary class="detail-fold-summary">${esc(L('turnHistorySummary', { n: d.turns?.length || 0 }))}</summary>
          <div style="margin-top:8px">
          ${(d.turns || []).map((t) => `
            <div class="turn-item ${state.highlightedTurnIndices.includes(t.turnIndex) ? 'highlighted' : ''}" data-turn-index="${t.turnIndex}">
              <div class="turn-head">
                <strong>T${t.turnIndex}</strong>
                <span>${esc(fmtClock(t.lastTimestamp || t.timestamp))} · ${fmtNum(t.totalTokens)} tok</span>
              </div>
              <div class="qa-line"><span class="qa-tag q">${esc(L('qaQ'))}</span>${esc(t.promptPreview)}</div>
              ${t.replyPreview ? `<div class="qa-line" style="color:var(--fg-secondary)"><span class="qa-tag a">${esc(L('qaA'))}</span>${esc(t.replyPreview)}</div>` : ''}
              <div class="turn-foot">
                ${(t.editedFiles || []).map((fn, idx) => `<button type="button" class="file-chip" data-action="open-file" data-path="${esc((t.editedFilePaths || [])[idx] || fn)}" title="${esc(L('openFileTitle'))}">✎ ${esc(fn)}</button>`).join('')}
                ${(t.models || []).map((m) => `<span class="model-chip">${esc(shortModel(m))}</span>`).join('')}
                ${(t.tools || []).slice(0, 6).map((tn) => `<span class="mini-tag">${esc(tn)}</span>`).join('')}
              </div>
            </div>
          `).join('')}
          </div>
        </details>
      </div>
    </aside>
  `;
}

function renderProjectModal() {
  const m = state.modalProject;
  if (!m) return '';
  const q = (state.iconSearchQuery || '').trim().toLowerCase();
  const visibleIcons = q
    ? SVG_ICONS.filter((ic) => ic.label.toLowerCase().includes(q) || ic.kw.toLowerCase().includes(q) || ic.id.includes(q))
    : SVG_ICONS;
  const activeColor = resolveIconColor(m.color);
  return `
    <div class="modal-backdrop" data-action="close-modal-bg">
      <div class="modal-card">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
          <span class="proj-icon-badge" style="width:36px;height:36px;border-radius:10px;--item-soft:${hexAlpha(m.color, 0.14)}">${renderProjectIcon(m.icon, m.color, 20)}</span>
          <h2 style="margin:0">${m.isNew ? '新建 Project 分组' : `编辑 Project：${esc(m.name)}`}</h2>
        </div>

        <div class="field-row">
          <label class="field-label">显示名称</label>
          <input class="input" id="proj-name-input" value="${esc(m.name)}" placeholder="例如：My Web App" />
        </div>

        <div class="field-row">
          <label class="field-label">图标与颜色（ChatGPT 风格统一着色）</label>
          <div class="cgpt-icon-picker">
            <div class="cgpt-search-row">
              <input class="input cgpt-search-input" id="icon-search-input" value="${esc(state.iconSearchQuery)}" placeholder="搜索图标（如：调研、代码、大脑、医疗…）" />
              <button type="button" class="btn btn-sm cgpt-clear-btn" data-action="clear-icon-search">清除</button>
            </div>
            <div class="cgpt-swatch-row">
              ${PALETTE_SWATCHES.map((c) => `<button type="button" class="cgpt-swatch ${m.color === c ? 'active' : ''}" data-action="pick-color" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('')}
            </div>
            <div class="cgpt-icon-grid">
              ${visibleIcons.length === 0 ? `<div style="grid-column:1/-1;text-align:center;padding:12px;color:var(--fg-tertiary);font-size:12px">未找到匹配图标</div>` : visibleIcons.map((ic) => {
                const val = `svg:${ic.id}`;
                const isActive = m.icon === val;
                return `<button type="button" class="cgpt-icon-btn ${isActive ? 'active' : ''}" data-action="pick-svg-icon" data-icon="${val}" title="${esc(ic.label)}">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${esc(activeColor)}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ic.p}</svg>
                </button>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">Project 标签</label>
          <div class="conv-tags-wrap" style="margin-top:2px">
            ${(m.tags || []).map((t) => `<span class="tag-pill">${esc(t)} <span class="tag-x" data-action="modal-remove-tag" data-tag="${esc(t)}">×</span></span>`).join('') || '<span style="color:var(--fg-tertiary);font-size:11.5px">暂无标签</span>'}
          </div>
          <div class="inline-add-row">
            <input class="input" id="proj-tag-input" placeholder="输入标签后点击添加或回车" style="flex:1" />
            <button type="button" class="btn btn-sm" data-action="modal-add-tag">+ 添加</button>
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">关联工作区路径（每行一个，用于自动归类对话）</label>
          <textarea class="textarea" id="proj-ws-input" rows="2" placeholder="例如：~/projects/my-app" style="font-family:var(--mono);font-size:11.5px">${esc(m.workspacePathsText)}</textarea>
        </div>

        <div class="field-row">
          <label class="field-label">备注</label>
          <input class="input" id="proj-notes-input" value="${esc(m.notes || '')}" placeholder="可选备注" />
        </div>

        <div class="modal-footer">
          <div>
            ${(!m.isNew && m.isSaved) ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-project">重置/删除</button>` : ''}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn" data-action="close-modal">取消</button>
            <button type="button" class="btn btn-primary" data-action="submit-project">保存</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function filterVisualTree() {
  const td = state.treeData;
  if (!td) return { projects: [], nodeCount: 0, newCount: 0, convCount: 0 };
  const q = state.searchQuery.trim().toLowerCase();

  const isSystemEmptyCluster = (cl) => {
    const p = String(cl.promptPreview || '').trim();
    const s = String(cl.shortLabel || '').trim();
    const noUserPrompt = !p || p.startsWith('(系统/无用户输入');
    const sysLabel = !s || s.includes('系统/无用户输入');
    return noUserPrompt && sysLabel;
  };

  const matchesCluster = (proj, conv, cl) => {
    if (isSystemEmptyCluster(cl)) return false;
    if (state.onlyNewNodes && !cl.isNew) return false;
    if (!q) return true;
    const hay = [
      proj.name,
      conv.title,
      cl.shortLabel,
      cl.promptPreview,
      cl.replyPreview,
      ...(conv.tags || []),
      ...(proj.tags || []),
      ...(cl.editedFiles || []),
      ...(cl.tools || []),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  };

  const projects = [];
  let nodeCount = 0;
  let newCount = 0;
  let convCount = 0;

  for (const p of td.treeProjects || []) {
    if (state.selectedProjectId !== 'all' && p.id !== state.selectedProjectId) continue;
    if (state.filterTag && !(p.tags || []).includes(state.filterTag)) {
      const hasAnyConvTag = (p.conversations || []).some((c) => (c.tags || []).includes(state.filterTag));
      if (!hasAnyConvTag) continue;
    }

    const filteredConvs = [];
    for (const c of p.conversations || []) {
      if (state.filterTag && !(p.tags || []).includes(state.filterTag) && !(c.tags || []).includes(state.filterTag)) continue;
      const sourceClusters = c.clusters || [];
      const filteredClusters = sourceClusters.filter((cl) => matchesCluster(p, c, cl));
      if (filteredClusters.length === 0) continue;
      nodeCount += filteredClusters.length;
      newCount += filteredClusters.filter((cl) => cl.isNew).length;
      convCount++;
      filteredConvs.push({
        ...c,
        clusters: filteredClusters,
        hasNew: filteredClusters.some((cl) => cl.isNew),
      });
    }
    if (filteredConvs.length === 0) continue;
    projects.push({
      ...p,
      conversations: filteredConvs,
      hasNew: filteredConvs.some((c) => c.hasNew),
    });
  }

  return { projects, nodeCount, newCount, convCount };
}

function renderCompactFocusStrip(lastFocus, fallbackLatest) {
  const f = lastFocus || fallbackLatest;
  const isFallback = !lastFocus && Boolean(fallbackLatest);
  if (!f) {
    return `
      <div class="last-focus-strip">
        <div class="last-focus-text"><span>📍 暂无交互记录</span></div>
      </div>
    `;
  }
  const label = f.shortLabel || f.conversationTitle || '最新节点';
  const icon = f.actionIcon || '●';
  return `
    <div class="last-focus-strip" style="--focus-color:${esc(f.projectColor || 'var(--accent)')}">
      <div class="last-focus-text" title="${esc(f.promptPreview || '')}">
        <span>${isFallback ? `📍 ${esc(rangeLabel(state.treeRange))}无新动向，上次：` : '📍 刚刚：'}</span>
        <strong>${renderProjectIcon(f.projectIcon, f.projectColor, 14)} ${esc(f.projectName)}</strong>
        <span class="last-focus-sep">/</span>
        <span style="overflow:hidden;text-overflow:ellipsis">${esc(f.conversationTitle)}</span>
        <span class="last-focus-sep">→</span>
        <span class="last-focus-action">${esc(icon)} ${esc(label)}</span>
        <span class="last-focus-age">(${esc(fmtTime(f.lastTimestamp || f.timestamp))})</span>
      </div>
      <div style="display:flex;gap:5px;flex-shrink:0">
        ${isFallback && state.treeRange === 'today' ? `<button class="btn btn-sm" data-action="set-tree-range" data-range="3d">看近3天</button>` : ''}
        <button class="btn btn-sm" data-action="open-cluster" data-conv-id="${esc(f.conversationId)}" data-turns="${f.turnIndex}">详情 →</button>
      </div>
    </div>
  `;
}

function renderClusterTooltip(cl) {
  const start = fmtClock(cl.startTimestamp);
  const end = fmtClock(cl.endTimestamp);
  const rangeStr = start === end ? start : `${start}–${end}`;
  const lines = [
    `${rangeStr} · ${cl.turnCount > 1 ? `合并 ${cl.turnCount} 轮 (T${cl.turnIndices.join(', T')})` : `T${cl.turnIndices[0]}`} · ${fmtNum(cl.totalTokens)} tok`,
  ];
  if (cl.promptPreview) lines.push(`问：${cl.promptPreview}`);
  if (cl.replyPreview) lines.push(`答：${cl.replyPreview}`);
  if ((cl.editedFiles || []).length > 0) lines.push(`改：${cl.editedFiles.join(', ')}`);
  return lines.join('\n');
}

function truncStr(s, max = 18) {
  const str = String(s || '');
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function renderSvgNodeIcon(icon, color, cx, cy, r) {
  const raw = String(icon || '').trim();
  const sz = Math.max(11, Math.min(20, Math.round(r * 1.15)));
  if (raw.startsWith('svg:')) {
    const id = raw.slice(4);
    const def = SVG_ICON_MAP.get(id) || SVG_ICONS[0];
    const stroke = resolveIconColor(color);
    return `<g transform="translate(${(cx - sz / 2).toFixed(1)}, ${(cy - sz / 2).toFixed(1)}) scale(${(sz / 24).toFixed(3)})" fill="none" stroke="${esc(stroke)}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${def.p}</g>`;
  }
  return `<text x="${cx.toFixed(1)}" y="${(cy + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="${Math.max(10, Math.round(r * 0.95))}">${esc(raw || '📁')}</text>`;
}

function buildFunnelData(projects) {
  const isTokens = state.flowMetric === 'tokens';
  const metricVal = (conv) => {
    if (isTokens) {
      return Math.max(1, (conv.clusters || []).reduce((s, cl) => s + (cl.totalTokens || 0), 0) || conv.totalTokens || 1);
    }
    return Math.max(1, (conv.clusters || []).length || 1);
  };

  const unreadMap = new Map();
  const readMap = new Map();

  for (const p of projects) {
    for (const c of p.conversations || []) {
      const targetMap = c.isUnread ? unreadMap : readMap;
      if (!targetMap.has(p.id)) {
        targetMap.set(p.id, {
          id: p.id,
          name: p.name,
          icon: p.icon,
          color: p.color || '#4f46e5',
          conversations: [],
          weight: 0,
          convCount: 0,
          nodeCount: 0,
          tokens: 0,
        });
      }
      const entry = targetMap.get(p.id);
      const w = metricVal(c);
      const cTokens = (c.clusters || []).reduce((s, cl) => s + (cl.totalTokens || 0), 0) || c.totalTokens || 0;
      const cClusters = c.clusters || [];
      const startTs = cClusters[0]?.startTimestamp || c.createdAt || c.lastTimestamp || c.updatedAt || '';
      const endTs = cClusters[cClusters.length - 1]?.endTimestamp || c.lastTimestamp || c.updatedAt || startTs;
      const durMs = Math.max(0, (Date.parse(endTs) || 0) - (Date.parse(startTs) || 0));
      entry.conversations.push({
        ...c,
        weight: w,
        nodeCount: cClusters.length,
        turnCount: cClusters.reduce((s, cl) => s + (cl.turnCount || (cl.turnIndices || []).length || 1), 0),
        rangeTokens: cTokens,
        startTs,
        endTs,
        durMs,
        durLabel: fmtDuration(startTs, endTs),
        lastCluster: cClusters[cClusters.length - 1] || null,
      });
      entry.weight += w;
      entry.convCount += 1;
      entry.nodeCount += (c.clusters || []).length;
      entry.tokens += cTokens;
    }
  }

  const sortProjs = (m) => Array.from(m.values()).map((p) => ({
    ...p,
    conversations: p.conversations.sort((a, b) => String(a.startTs || '').localeCompare(String(b.startTs || ''))),
  })).sort((a, b) => b.weight - a.weight);
  const unreadProjs = sortProjs(unreadMap);
  const readProjs = sortProjs(readMap);

  const branches = [];
  if (unreadProjs.length > 0 || state.flowFilter === 'unread') {
    branches.push({
      id: 'unread',
      label: '待我看',
      color: '#f97316',
      colorSoft: '#fb7185',
      projects: unreadProjs,
      weight: unreadProjs.reduce((s, p) => s + p.weight, 0),
      convCount: unreadProjs.reduce((s, p) => s + p.convCount, 0),
      nodeCount: unreadProjs.reduce((s, p) => s + p.nodeCount, 0),
      tokens: unreadProjs.reduce((s, p) => s + p.tokens, 0),
    });
  }
  if (state.flowFilter !== 'unread' && readProjs.length > 0) {
    branches.push({
      id: 'read',
      label: '已读活跃',
      color: '#6366f1',
      colorSoft: '#818cf8',
      projects: readProjs,
      weight: readProjs.reduce((s, p) => s + p.weight, 0),
      convCount: readProjs.reduce((s, p) => s + p.convCount, 0),
      nodeCount: readProjs.reduce((s, p) => s + p.nodeCount, 0),
      tokens: readProjs.reduce((s, p) => s + p.tokens, 0),
    });
  }

  const totalWeight = branches.reduce((s, b) => s + b.weight, 0);
  const totalConvs = branches.reduce((s, b) => s + b.convCount, 0);
  const totalNodes = branches.reduce((s, b) => s + b.nodeCount, 0);
  const totalTokens = branches.reduce((s, b) => s + b.tokens, 0);

  return { branches, totalWeight, totalConvs, totalNodes, totalTokens };
}

function renderProjectBubbleChart(funnel, standalone = false) {
  const focus = state.focusedBubbleProject;
  if (!standalone && !focus) return '';
  const br = focus ? funnel.branches.find((b) => b.id === focus.branch) : null;
  const focusPr = br?.projects?.find((p) => p.id === focus.projId) || null;
  const effectiveScope = standalone ? (state.bubbleScope === 'single' && focusPr ? 'single' : 'all') : state.bubbleScope;
  if (effectiveScope === 'single' && (!focusPr || !focusPr.conversations || focusPr.conversations.length === 0)) return '';

  // Collect projects according to scope ('all' active projects in funnel vs 'single' focused project)
  const projEntries = [];
  if (effectiveScope === 'all') {
    const seen = new Map();
    for (const b of funnel.branches) {
      for (const p of (b.projects || [])) {
        if (!p.conversations || p.conversations.length === 0) continue;
        if (!seen.has(p.id)) {
          seen.set(p.id, { ...p, conversations: [...p.conversations] });
        } else {
          const existing = seen.get(p.id);
          const idSet = new Set(existing.conversations.map((c) => c.id));
          for (const c of p.conversations) {
            if (!idSet.has(c.id)) existing.conversations.push(c);
          }
        }
      }
    }
    projEntries.push(...Array.from(seen.values()).sort((a, b) => b.conversations.length - a.conversations.length));
  } else {
    projEntries.push(focusPr);
  }

  const allItems = [];
  projEntries.forEach((p, pIdx) => {
    const pHex = p.color === '#111827' ? '#6366f1' : (p.color || '#6366f1');
    for (const cv of p.conversations) {
      const startMs = Date.parse(cv.startTs || cv.endTs || cv.updatedAt || '') || 0;
      const endMs = Math.max(startMs, Date.parse(cv.endTs || cv.startTs || cv.updatedAt || '') || startMs);
      if (!startMs) continue;
      allItems.push({
        cv,
        projId: p.id,
        projName: p.name,
        projIdx: pIdx,
        projColor: pHex,
        startMs,
        endMs,
        turns: cv.turnCount || cv.nodeCount || 1,
        tok: cv.rangeTokens || cv.totalTokens || 0,
      });
    }
  });
  if (allItems.length === 0) return '';
  allItems.sort((a, b) => a.startMs - b.startMs);

  const yMode = state.bubbleYMode || 'A';
  const xMode = state.bubbleXMode || 'elastic';
  const W = 1080;
  const H = yMode === 'A' ? Math.max(360, Math.min(540, 84 + projEntries.length * 76)) : 380;
  const padL = yMode === 'A' ? 124 : 56;
  const padR = 32;
  const padT = 34;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  let minT = Math.min(...allItems.map((it) => it.startMs));
  let maxT = Math.max(...allItems.map((it) => it.endMs));
  if (maxT <= minT) {
    minT -= 1800_000;
    maxT += 1800_000;
  } else {
    const span = maxT - minT;
    minT -= span * 0.04;
    maxT += span * 0.05;
  }

  // Piecewise X mapper: elastic stretches dense buckets so bubbles don't pile up
  let xOf;
  if (xMode === 'linear') {
    xOf = (t) => padL + ((Math.max(minT, Math.min(maxT, t)) - minT) / (maxT - minT)) * plotW;
  } else {
    const binCount = 24;
    const binSpan = (maxT - minT) / binCount;
    const bins = [];
    let totalW = 0;
    for (let i = 0; i < binCount; i++) {
      const bStart = minT + i * binSpan;
      const bEnd = bStart + binSpan;
      const cnt = allItems.filter((it) => it.startMs >= bStart && it.startMs < bEnd).length;
      const w = 1 + cnt * 1.5;
      bins.push({ accStart: totalW, w });
      totalW += w;
    }
    xOf = (t) => {
      const cl = Math.max(minT, Math.min(maxT, t));
      if (cl >= maxT) return W - padR;
      const idx = Math.min(binCount - 1, Math.max(0, Math.floor((cl - minT) / binSpan)));
      const frac = (cl - (minT + idx * binSpan)) / binSpan;
      const b = bins[idx];
      return padL + ((b.accStart + frac * b.w) / totalW) * plotW;
    };
  }

  const isTokens = state.flowMetric === 'tokens';
  const maxTurns = Math.max(...allItems.map((it) => it.turns), 1);
  const maxTok = Math.max(...allItems.map((it) => it.tok), 1);
  const rOf = (it) => {
    const ratio = isTokens ? (Math.max(0, it.tok) / maxTok) : (Math.max(1, it.turns) / maxTurns);
    return Math.max(8, Math.min(23, 8 + Math.sqrt(ratio) * 15));
  };

  // Position nodes according to Y mode A / B / C
  const positioned = [];
  const swimlaneMeta = [];
  let dynamicH = 380;

  if (yMode === 'A') {
    // Strictly non-overlapping sub-rows inside each project swimlane
    let curY = padT + 14;
    projEntries.forEach((p) => {
      const pItems = allItems.filter((it) => it.projId === p.id);
      const subRows = []; // tracks placed nodes per sub-row for strict circle non-collision
      const laneNodes = [];
      pItems.forEach((it) => {
        const r = rOf(it);
        const cx = xOf(it.startMs);
        const endX = xOf(it.endMs);
        let rIdx = subRows.findIndex((rowNodes) =>
          rowNodes.every((prev) => Math.abs(cx - prev.cx) >= (r + prev.r + 5))
        );
        if (rIdx === -1) {
          rIdx = subRows.length;
          subRows.push([]);
        }
        const node = { ...it, r, cx, endX, subRowIdx: rIdx };
        subRows[rIdx].push(node);
        laneNodes.push(node);
      });
      const subRowH = 34;
      const laneH = Math.max(58, subRows.length * subRowH + 18);
      const laneTop = curY;
      const laneMid = laneTop + laneH / 2;
      const startRowY = laneMid - ((subRows.length - 1) * subRowH) / 2;
      laneNodes.forEach((n) => {
        n.cy = startRowY + n.subRowIdx * subRowH;
        positioned.push(n);
      });
      swimlaneMeta.push({ p, top: laneTop, height: laneH, mid: laneMid });
      curY += laneH;
    });
    dynamicH = Math.max(360, curY + padB + 12);
  } else if (yMode === 'B') {
    const plotH_B = dynamicH - padT - padB;
    allItems.forEach((it) => {
      const r = rOf(it);
      const cx = xOf(it.startMs);
      const endX = xOf(it.endMs);
      const cy = padT + plotH_B - 14 - (Math.sqrt(Math.max(1, it.turns)) / Math.sqrt(maxTurns)) * (plotH_B - 28);
      positioned.push({ ...it, r, cx, endX, cy });
    });
  } else {
    const rows = [];
    allItems.forEach((it) => {
      const r = rOf(it);
      const cx = xOf(it.startMs);
      const endX = Math.max(cx + r + 6, xOf(it.endMs));
      let rowIdx = rows.findIndex((lastEnd) => lastEnd + 8 < cx - r);
      if (rowIdx === -1) {
        rowIdx = rows.length;
        rows.push(endX);
      } else {
        rows[rowIdx] = endX;
      }
      positioned.push({ ...it, r, cx, endX, rowIdx });
    });
    const stepY = 34;
    dynamicH = Math.max(360, padT + padB + rows.length * stepY + 24);
    positioned.forEach((n) => { n.cy = padT + 18 + n.rowIdx * stepY; });
  }

  const finalH = dynamicH;
  const finalPlotH = finalH - padT - padB;

  // Vertical 8-hour grid lines (00:00, 08:00, 16:00) + 00:00-08:00 gray night band
  const dayLines = [];
  const nightBands = [];
  const gridXParts = [];
  const dStart = new Date(minT);
  dStart.setHours(0, 0, 0, 0);
  let curDay = dStart.getTime();
  let lastDateLblX = -Infinity;
  let lastTimeLblX = -Infinity;
  while (curDay <= maxT + 86400_000) {
    const dayX1 = xOf(Math.max(minT, curDay));
    const dayX2 = xOf(Math.min(maxT, curDay + 86400_000));
    const dayW = dayX2 - dayX1;

    // 00:00 - 08:00 night gray band
    const nStart = Math.max(minT, curDay);
    const nEnd = Math.min(maxT, curDay + 8 * 3600_000);
    if (nEnd > nStart) {
      const nx1 = xOf(nStart);
      const nx2 = xOf(nEnd);
      nightBands.push(`<rect x="${nx1.toFixed(1)}" y="${padT}" width="${Math.max(0, nx2 - nx1).toFixed(1)}" height="${finalPlotH}" fill="var(--fg-tertiary)" fill-opacity="0.075"/>`);
    }
    // 00:00 (24:00) day boundary
    if (curDay >= minT && curDay <= maxT) {
      const dx = xOf(curDay);
      const dObj = new Date(curDay);
      const dLbl = `${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
      const isNarrowDay = dayW < 18;
      const showDateLbl = (dx - lastDateLblX >= 44) && (dx + 36 <= W - padR + 12);
      if (showDateLbl) lastDateLblX = dx;
      dayLines.push(`
        <line x1="${dx.toFixed(1)}" y1="${padT - 6}" x2="${dx.toFixed(1)}" y2="${padT + finalPlotH + 6}" stroke="var(--fg-secondary)" stroke-opacity="${isNarrowDay ? '0.2' : '0.42'}" stroke-width="${isNarrowDay ? '1' : '1.5'}"/>
        ${showDateLbl ? `<text x="${(dx + 6).toFixed(1)}" y="${padT - 13}" font-size="11.5" font-weight="600" fill="var(--fg-secondary)">${dLbl}</text>` : ''}
      `);
      if (dx - lastTimeLblX >= 38 && dx >= padL + 8 && dx <= W - padR - 8) {
        lastTimeLblX = dx;
        gridXParts.push(`<text x="${dx.toFixed(1)}" y="${finalH - 10}" text-anchor="middle" font-size="10.5" fill="var(--fg-secondary)">24:00</text>`);
      }
    }
    // 08:00 and 16:00 8-hour grid lines (only when day column is wide enough)
    if (dayW >= 60) {
      for (const hr of [8, 16]) {
        const tHr = curDay + hr * 3600_000;
        if (tHr >= minT && tHr <= maxT) {
          const hx = xOf(tHr);
          const showHrLbl = (hx - lastTimeLblX >= 38) && (hx >= padL + 8) && (hx <= W - padR - 8);
          if (showHrLbl) lastTimeLblX = hx;
          gridXParts.push(`
            <line x1="${hx.toFixed(1)}" y1="${padT}" x2="${hx.toFixed(1)}" y2="${padT + finalPlotH}" stroke="var(--border-secondary)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2 3"/>
            ${showHrLbl ? `<text x="${hx.toFixed(1)}" y="${finalH - 10}" text-anchor="middle" font-size="10" fill="var(--fg-tertiary)">${String(hr).padStart(2, '0')}:00</text>` : ''}
          `);
        }
      }
    }
    curDay += 86400_000;
  }
  const gridX = nightBands.join('') + gridXParts.join('');

  // Y guides & left project anchor circles (Lunar prototype aesthetic)
  let yGuides = `<rect x="${padL - 8}" y="${padT - 6}" width="${plotW + 16}" height="${finalPlotH + 12}" rx="12" fill="var(--bg-secondary)" fill-opacity="0.28" stroke="var(--border-primary)" stroke-opacity="0.75" stroke-dasharray="3 3"/>`;
  if (yMode === 'A') {
    yGuides += swimlaneMeta.map((lm, idx) => {
      const p = lm.p;
      const pHex = p.color === '#111827' ? '#6366f1' : (p.color || '#6366f1');
      const shortName = p.name.length > 7 ? p.name.slice(0, 6) + '…' : p.name;
      return `
        ${idx > 0 ? `<line x1="${padL - 6}" y1="${lm.top.toFixed(1)}" x2="${W - padR + 6}" y2="${lm.top.toFixed(1)}" stroke="var(--border-secondary)" stroke-width="1" stroke-dasharray="3 4"/>` : ''}
        <g class="clickable" data-action="select-project" data-id="${esc(state.selectedProjectId === p.id ? 'all' : p.id)}">
          <circle cx="50" cy="${lm.mid.toFixed(1)}" r="22" fill="${hexAlpha(pHex, 0.16)}" stroke="${esc(pHex)}" stroke-width="2"/>
          <text x="50" y="${(lm.mid + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="700" fill="var(--fg-primary)">${esc(shortName)}</text>
          <text x="50" y="${(lm.mid + 32).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="var(--fg-tertiary)">${p.conversations.length}条</text>
          <line x1="74" y1="${lm.mid.toFixed(1)}" x2="${padL - 10}" y2="${lm.mid.toFixed(1)}" stroke="var(--border-primary)" stroke-width="1.3" stroke-dasharray="3 3"/>
        </g>
      `;
    }).join('');
  } else if (yMode === 'B') {
    const yTicks = Array.from(new Set([1, Math.max(2, Math.round(maxTurns / 4)), maxTurns]));
    yGuides += yTicks.map((tv) => {
      const y = padT + finalPlotH - 14 - (Math.sqrt(tv) / Math.sqrt(maxTurns)) * (finalPlotH - 28);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border-secondary)" stroke-width="1" stroke-dasharray="2 4"/>
        <text x="${W - padR - 4}" y="${(y - 5).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--fg-tertiary)">${tv}轮</text>
      `;
    }).join('');
  }

  // Bottom X ticks already computed in gridX above

  // Render duration bars first, then bubbles anchored at start time
  const barsSvg = positioned.map((n) => {
    const color = n.projColor;
    const barEnd = Math.max(n.cx + 8, n.endX);
    return `
      <line x1="${n.cx.toFixed(1)}" y1="${n.cy.toFixed(1)}" x2="${barEnd.toFixed(1)}" y2="${n.cy.toFixed(1)}" stroke="${esc(color)}" stroke-width="4.5" stroke-linecap="round" stroke-opacity="${n.cv.isUnread ? '0.62' : '0.45'}"/>
      <circle cx="${barEnd.toFixed(1)}" cy="${n.cy.toFixed(1)}" r="2.8" fill="${esc(color)}" fill-opacity="0.9"/>
    `;
  }).join('');

  const bubblesSvg = positioned.map((n) => {
    const cv = n.cv;
    const color = n.projColor;
    const isSel = state.selectedConvId === cv.id;
    const lastTurns = (cv.lastCluster?.turnIndices || [1]).join(',');
    const tipTitle = `[${n.projName}] ${cv.isUnread ? '● 待看 · ' : ''}${cv.title}`;
    const tipMeta = `${fmtClock(cv.startTs)}–${fmtClock(cv.endTs)} (${cv.durLabel}) · ${n.turns} 轮 · ${fmtNum(n.tok)} tok`;
    const badgeText = isTokens ? fmtNum(n.tok) : String(n.turns);
    const selRingR = cv.isUnread ? n.r + 6.2 : n.r + 4;
    const badgeCx = n.cx + n.r * 0.72;
    const badgeCy = n.cy - n.r * 0.72;
    return `
      <g class="bubble-node clickable ${isSel ? 'is-selected' : ''}" data-action="open-cluster" data-conv-id="${esc(cv.id)}" data-turns="${esc(lastTurns)}" data-b-title="${esc(tipTitle)}" data-b-meta="${esc(tipMeta)}">
        ${isSel ? `<circle cx="${n.cx.toFixed(1)}" cy="${n.cy.toFixed(1)}" r="${selRingR.toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="2.2"/>` : ''}
        ${cv.isUnread ? `<circle cx="${n.cx.toFixed(1)}" cy="${n.cy.toFixed(1)}" r="${(n.r + 3.2).toFixed(1)}" fill="none" stroke="${esc(color)}" stroke-width="1.5" stroke-dasharray="3 2.5" stroke-opacity="0.9"/>` : ''}
        <circle cx="${n.cx.toFixed(1)}" cy="${n.cy.toFixed(1)}" r="${n.r.toFixed(1)}" fill="${hexAlpha(color, cv.isUnread ? 0.84 : 0.68)}" stroke="${esc(color)}" stroke-width="1.8"/>
        ${n.r >= 12 ? `<text x="${n.cx.toFixed(1)}" y="${(n.cy + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="${isTokens ? '9' : '11'}" font-weight="700" fill="#ffffff" style="pointer-events:none">${esc(badgeText)}</text>` : ''}
        ${cv.isUnread ? `<circle cx="${badgeCx.toFixed(1)}" cy="${badgeCy.toFixed(1)}" r="3.8" fill="#ef4444" stroke="var(--bg-primary)" stroke-width="1.6" style="pointer-events:none"/>` : ''}
      </g>
    `;
  }).join('');

  // Project bubble chart: render pure chart + card header controls when standalone
  const ranges = ['today', 'yesterday', '3d', '7d', 'all'];
  const allTags = state.dashboard?.allTags || [];
  const unreadCount = state.inboxData?.unreadCount ?? state.treeData?.stats?.unreadCount ?? 0;

  return `
    <div class="bubble-panel" style="${standalone ? 'margin-top:0;border:none;background:transparent;padding:0' : ''}">
      <div class="card-toolbar">
        <div class="card-toolbar-row">
          <div class="card-toolbar-group">
            <div class="view-tabs">
              <button type="button" class="view-tab ${yMode === 'A' ? 'active' : ''}" data-action="set-bubble-ymode" data-ymode="A">${esc(L('modeSwimlane'))}</button>
              <button type="button" class="view-tab ${yMode === 'B' ? 'active' : ''}" data-action="set-bubble-ymode" data-ymode="B">${esc(L('modeDepth'))}</button>
              <button type="button" class="view-tab ${yMode === 'C' ? 'active' : ''}" data-action="set-bubble-ymode" data-ymode="C">${esc(L('modeGantt'))}</button>
            </div>
            <div class="view-tabs">
              <button type="button" class="view-tab ${xMode === 'elastic' ? 'active' : ''}" data-action="set-bubble-xmode" data-xmode="elastic">${esc(L('xElastic'))}</button>
              <button type="button" class="view-tab ${xMode === 'linear' ? 'active' : ''}" data-action="set-bubble-xmode" data-xmode="linear">${esc(L('xLinear'))}</button>
            </div>
          </div>
          ${standalone ? `
          <div class="range-pills">
            ${ranges.map((r) => `<button type="button" class="tag-pill ${state.treeRange === r ? 'active' : 'neutral'}" data-action="set-tree-range" data-range="${r}">${esc(rangeLabel(r))}</button>`).join('')}
          </div>
          ` : ''}
        </div>
        <div class="card-toolbar-row">
          ${standalone ? `
          <div class="card-toolbar-group">
            <div class="view-tabs">
              <button type="button" class="view-tab ${state.flowMetric === 'count' ? 'active' : ''}" data-action="set-flow-metric" data-metric="count">${esc(L('metricCount'))}</button>
              <button type="button" class="view-tab ${state.flowMetric === 'tokens' ? 'active' : ''}" data-action="set-flow-metric" data-metric="tokens">${esc(L('metricTokens'))}</button>
            </div>
            ${allTags.length > 0 ? `
              <select id="tag-filter-select" class="input compact-select ${state.filterTag ? 'is-active' : ''}" title="${esc(L('tagFilterTitle'))}">
                <option value="">${esc(L('tagAll'))}</option>
                ${allTags.map((t) => `<option value="${esc(t)}" ${state.filterTag === t ? 'selected' : ''}>#${esc(t)}</option>`).join('')}
              </select>
            ` : ''}
            <input class="input" id="search-input" value="${esc(state.searchQuery)}" placeholder="${esc(L('searchPlaceholder'))}" style="padding:3px 8px;font-size:12px;width:130px" />
            ${unreadCount > 0 ? `<button type="button" class="btn btn-sm" data-action="mark-all-read" title="${esc(L('markAllReadTitle'))}">${esc(L('markAllRead'))}</button>` : ''}
          </div>
          ` : '<div></div>'}
          <div class="card-toolbar-legend">
            <span class="mini-tag">${esc(L('convCountTag', { n: allItems.length }))}</span>
            <span style="display:inline-flex;align-items:center;gap:4px"><svg width="14" height="14" viewBox="0 0 14 14" style="vertical-align:-2px"><circle cx="6.5" cy="7.5" r="5.2" fill="none" stroke="var(--fg-secondary)" stroke-width="1.1" stroke-dasharray="2.2 1.8"/><circle cx="6.5" cy="7.5" r="3.4" fill="var(--fg-tertiary)" fill-opacity="0.45"/><circle cx="10" cy="4" r="2.4" fill="#ef4444" stroke="var(--bg-primary)" stroke-width="1"/></svg>${esc(L('unreadLegend'))}</span>
            <span>${esc(L('bubbleLegend', { m: isTokens ? L('metricWordTok') : L('metricWordTurns') }))}</span>
          </div>
        </div>
      </div>
      <div class="flow-viewport" id="flow-viewport" style="min-height:460px;background:var(--bg-primary);background-image:none">
        <div class="flow-stage" id="flow-stage" style="transform: translate(${state.flowPanX}px, ${state.flowPanY}px) scale(${state.flowZoom})">
          <svg class="flow-svg" viewBox="0 0 ${W} ${finalH}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
            ${yGuides}
            ${gridX}
            ${dayLines.join('')}
            ${barsSvg}
            ${bubblesSvg}
          </svg>
        </div>
        <div class="flow-zoom-bar">
          <button type="button" class="btn btn-sm" data-action="flow-zoom-out" title="${esc(L('zoomOut'))}">−</button>
          <button type="button" class="btn btn-sm" data-action="flow-zoom-reset" title="${esc(L('zoomReset'))}" id="flow-zoom-pct">${Math.round(state.flowZoom * 100)}%</button>
          <button type="button" class="btn btn-sm" data-action="flow-zoom-in" title="${esc(L('zoomIn'))}">+</button>
          <button type="button" class="btn btn-sm" data-action="flow-zoom-reset" title="${esc(L('zoomReset'))}">${esc(L('zoomFitBtn'))}</button>
        </div>
      </div>
      <div class="bubble-readout" id="bubble-readout" style="margin-top:8px">${esc(L('bubbleReadoutHint'))}</div>
    </div>
  `;
}

function renderWeightedFlowSvg(projects) {
  const isTokens = state.flowMetric === 'tokens';
  const funnel = buildFunnelData(projects);
  if (funnel.totalConvs === 0) {
    return `
      <div class="empty-state" style="padding:36px 16px">
        <div style="font-size:26px;margin-bottom:6px">${state.flowFilter === 'unread' ? '✨' : '🌊'}</div>
        <div style="margin-bottom:10px">${state.flowFilter === 'unread' ? '当前时间范围内没有待查看的回复' : '当前条件下没有匹配的对话记录'}</div>
        <div style="display:flex;gap:8px;justify-content:center">
          ${state.flowFilter === 'unread' ? `<button class="btn btn-sm" data-action="set-flow-filter" data-filter="all">查看全部对话</button>` : ''}
          ${state.treeRange === 'today' ? `<button class="btn btn-primary btn-sm" data-action="set-tree-range" data-range="7d">切换到近 7 天</button>` : ''}
        </div>
      </div>
    `;
  }

  const fmtMetric = (b) => (isTokens ? fmtNum(b.tokens) : String(b.convCount));
  const fmtConvMetric = (c) => (isTokens ? fmtNum(c.rangeTokens) : `${c.turnCount || c.nodeCount}`);

  // Layout constants
  const colX = [88, 286, 516, 760];
  const convRowH = 54;
  const projMinH = 66;
  const branchGap = 32;
  const topPad = 36;
  const bottomPad = 36;

  const isLatestMode = state.flowFilter === 'latest';
  const isProjectExpanded = (branchId, projId) => {
    const key = `${branchId}:${projId}`;
    if (isLatestMode || branchId === 'unread') {
      return !state.flowAutoExpandedUnread.has(key);
    }
    return state.flowExpandedProjects.has(key);
  };

  // Compute vertical positions bottom-up
  let curY = topPad;
  const layoutBranches = [];

  for (const br of funnel.branches) {
    const brExpanded = (isLatestMode || state.flowExpandedBranches.has(br.id)) && br.projects.length > 0;
    const layoutProjs = [];
    const brStartY = curY;

    if (!brExpanded) {
      const y = curY + 38;
      curY += 76 + branchGap;
      layoutBranches.push({ ...br, expanded: false, y, projects: [] });
      continue;
    }

    for (const pr of br.projects) {
      const prExpanded = isProjectExpanded(br.id, pr.id);
      const prStartY = curY;
      const layoutConvs = [];

      if (!prExpanded) {
        const py = curY + projMinH / 2;
        curY += projMinH + 10;
        layoutProjs.push({ ...pr, expanded: false, y: py, conversations: [] });
      } else {
        for (const cv of pr.conversations) {
          const cy = curY + convRowH / 2;
          curY += convRowH;
          layoutConvs.push({ ...cv, y: cy });
        }
        const py = (layoutConvs[0].y + layoutConvs[layoutConvs.length - 1].y) / 2;
        curY += 14;
        layoutProjs.push({ ...pr, expanded: true, y: py, conversations: layoutConvs });
      }
    }

    const by = layoutProjs.length > 0
      ? (layoutProjs[0].y + layoutProjs[layoutProjs.length - 1].y) / 2
      : brStartY + 36;
    curY += branchGap;
    layoutBranches.push({ ...br, expanded: true, y: by, projects: layoutProjs });
  }

  const svgH = Math.max(240, curY - branchGap + bottomPad);
  const rootY = layoutBranches.length > 0
    ? (layoutBranches[0].y + layoutBranches[layoutBranches.length - 1].y) / 2
    : svgH / 2;

  const hasExpandedConvs = layoutBranches.some((b) => b.projects.some((p) => p.conversations.length > 0));
  const hasExpandedProjs = layoutBranches.some((b) => b.projects.length > 0);
  const svgW = hasExpandedConvs ? 1020 : (hasExpandedProjs ? 740 : 480);

  const maxW = Math.max(1, funnel.totalWeight);
  const ribbonWidth = (w, minPx = 3, maxPx = 34) => {
    const ratio = Math.sqrt(Math.max(0, w) / maxW);
    return Math.max(minPx, Math.min(maxPx, minPx + ratio * (maxPx - minPx)));
  };
  const circleRadius = (w, minR = 8, maxR = 26) => {
    const ratio = Math.sqrt(Math.max(0, w) / maxW);
    return Math.max(minR, Math.min(maxR, minR + ratio * (maxR - minR)));
  };

  const bezier = (x1, y1, x2, y2) => {
    const mx = ((x1 + x2) / 2).toFixed(1);
    return `M ${x1.toFixed(1)},${y1.toFixed(1)} C ${mx},${y1.toFixed(1)} ${mx},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  };

  const defs = [];
  const ribbons = [];
  const nodes = [];
  let gradIdx = 0;

  const addRibbon = (x1, y1, x2, y2, w, c1, c2, opacity = 0.34) => {
    const gid = `fg-${gradIdx++}`;
    defs.push(`<linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="${esc(c1)}"/><stop offset="100%" stop-color="${esc(c2)}"/></linearGradient>`);
    ribbons.push(`<path class="flow-ribbon" d="${bezier(x1, y1, x2, y2)}" stroke="url(#${gid})" stroke-width="${w.toFixed(1)}" stroke-opacity="${opacity}" fill="none" stroke-linecap="round"/>`);
  };

  // Root node
  const rootColor = '#4f46e5';
  const rootR = 24;
  nodes.push(`
    <g class="flow-node flow-root">
      <circle cx="${colX[0]}" cy="${rootY.toFixed(1)}" r="${rootR}" fill="${hexAlpha(rootColor, 0.14)}" stroke="${rootColor}" stroke-width="2.5"/>
      <text class="flow-big-num" x="${colX[0]}" y="${(rootY - 2).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${esc(isTokens ? fmtNum(funnel.totalTokens) : String(funnel.totalConvs))}</text>
      <text class="flow-sub-label" x="${colX[0]}" y="${(rootY + 38).toFixed(1)}" text-anchor="middle">${esc(rangeLabel(state.treeRange))}总览</text>
      <text class="flow-micro-label" x="${colX[0]}" y="${(rootY + 53).toFixed(1)}" text-anchor="middle">${funnel.totalNodes} 节点 · ${fmtNum(funnel.totalTokens)} tok</text>
    </g>
  `);

  for (const br of layoutBranches) {
    const brR = circleRadius(br.weight, 15, 25);
    const rw = ribbonWidth(br.weight, 5, 34);
    addRibbon(colX[0], rootY, colX[1], br.y, rw, rootColor, br.color, 0.36);

    nodes.push(`
      <g class="flow-node flow-branch clickable" data-action="toggle-flow-branch" data-branch="${br.id}">
        ${br.id === 'unread' && br.convCount > 0 ? `<circle class="flow-pulse-ring" cx="${colX[1]}" cy="${br.y.toFixed(1)}" r="${(brR + 6).toFixed(1)}" fill="none" stroke="${br.color}" stroke-width="1.5" stroke-opacity="0.45"/>` : ''}
        <circle cx="${colX[1]}" cy="${br.y.toFixed(1)}" r="${brR.toFixed(1)}" fill="${hexAlpha(br.color, 0.22)}" stroke="${br.color}" stroke-width="2.4"/>
        <text class="flow-big-num" x="${(colX[1] - brR - 10).toFixed(1)}" y="${(br.y - 6).toFixed(1)}" text-anchor="end" fill="${br.color}">${esc(fmtMetric(br))}</text>
        <text class="flow-branch-title" x="${(colX[1] - brR - 10).toFixed(1)}" y="${(br.y + 12).toFixed(1)}" text-anchor="end">${esc(br.label)} ${br.expanded ? '▾' : '▸'}</text>
      </g>
    `);

    for (const pr of br.projects) {
      const prColor = resolveIconColor(pr.color);
      const prHex = pr.color || '#4f46e5';
      const prR = circleRadius(pr.weight, 13, 21);
      const prW = ribbonWidth(pr.weight, 3.5, 24);
      addRibbon(colX[1], br.y, colX[2], pr.y, prW, br.color, prHex === '#111827' ? '#64748b' : prHex, 0.34);

      nodes.push(`
        <g class="flow-node flow-proj clickable" data-action="toggle-flow-proj" data-branch="${br.id}" data-proj-id="${esc(pr.id)}">
          <circle cx="${colX[2]}" cy="${pr.y.toFixed(1)}" r="${prR.toFixed(1)}" fill="var(--bg-tertiary)" stroke="${esc(prColor)}" stroke-width="2.4"/>
          <circle cx="${colX[2]}" cy="${pr.y.toFixed(1)}" r="${(prR - 2).toFixed(1)}" fill="${hexAlpha(prHex, 0.14)}"/>
          ${renderSvgNodeIcon(pr.icon, pr.color, colX[2], pr.y, prR)}
          <text class="flow-proj-num" x="${(colX[2] - prR - 9).toFixed(1)}" y="${(pr.y - 5).toFixed(1)}" text-anchor="end">${esc(fmtMetric(pr))}</text>
          <text class="flow-proj-label" x="${(colX[2] - prR - 9).toFixed(1)}" y="${(pr.y + 11).toFixed(1)}" text-anchor="end">${esc(truncStr(pr.name, 12))} ${pr.expanded ? '▾' : '▸'}</text>
        </g>
      `);

      for (const cv of pr.conversations) {
        const cvR = circleRadius(cv.weight, 8, 17);
        const cvW = ribbonWidth(cv.weight, 2.5, 14);
        const cvStroke = cv.isUnread ? br.color : (prHex === '#111827' ? '#64748b' : prHex);
        addRibbon(colX[2], pr.y, colX[3], cv.y, cvW, prHex === '#111827' ? '#64748b' : prHex, cvStroke, cv.isUnread ? 0.42 : 0.28);

        const isSel = state.selectedConvId === cv.id;
        const lastTurns = (cv.lastCluster?.turnIndices || [1]).join(',');
        const startClock = fmtClock(cv.startTs);
        const endClock = fmtClock(cv.endTs);
        const timeSpanStr = startClock === endClock ? startClock : `${startClock}–${endClock}`;
        const durBarW = Math.max(14, Math.min(72, 14 + Math.round(Math.sqrt(Math.max(0, cv.durMs) / 60000) * 6)));
        const subText = isLatestMode
          ? `${timeSpanStr} (${cv.durLabel}) · ${truncStr(cv.lastCluster?.promptPreview || cv.lastPromptPreview || '', 16)}`
          : `${timeSpanStr} · 持续 ${cv.durLabel}`;
        nodes.push(`
          <g class="flow-node flow-conv clickable ${isSel ? 'is-selected' : ''}" data-action="open-cluster" data-conv-id="${esc(cv.id)}" data-turns="${esc(lastTurns)}">
            ${isSel ? `<circle cx="${colX[3]}" cy="${cv.y.toFixed(1)}" r="${(cvR + 5).toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="2"/>` : ''}
            <rect x="${(colX[3] + cvR + 6).toFixed(1)}" y="${(cv.y + 6).toFixed(1)}" width="${durBarW}" height="4" rx="2" fill="${esc(cvStroke)}" fill-opacity="0.32"/>
            <circle cx="${colX[3]}" cy="${cv.y.toFixed(1)}" r="${cvR.toFixed(1)}" fill="${hexAlpha(cvStroke, cv.isUnread ? 0.28 : 0.16)}" stroke="${esc(cvStroke)}" stroke-width="2"/>
            <text class="flow-conv-num" x="${colX[3]}" y="${(cv.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="10">${esc(fmtConvMetric(cv))}</text>
            <text class="flow-conv-title" x="${(colX[3] + cvR + 10).toFixed(1)}" y="${(cv.y - 4).toFixed(1)}">${cv.isUnread ? '● ' : ''}${esc(truncStr(cv.title, 22))}</text>
            <text class="flow-conv-sub" x="${(colX[3] + cvR + 10).toFixed(1)}" y="${(cv.y + 19).toFixed(1)}">${esc(truncStr(subText, 30))}</text>
          </g>
        `);
      }
    }
  }

  return `
    <div class="flow-svg-wrap" id="flow-viewport">
      <div class="flow-stage" id="flow-stage" style="transform:translate(${state.flowPanX.toFixed(1)}px, ${state.flowPanY.toFixed(1)}px) scale(${state.flowZoom.toFixed(2)})">
        <svg class="flow-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
          <defs>${defs.join('')}</defs>
          <g class="flow-ribbons">${ribbons.join('')}</g>
          <g class="flow-nodes">${nodes.join('')}</g>
        </svg>
      </div>
      <div class="flow-zoom-bar">
        <button type="button" class="btn btn-sm" data-action="flow-zoom-out" title="缩小">−</button>
        <button type="button" class="btn btn-sm" data-action="flow-zoom-reset" title="重置为适应一页" id="flow-zoom-pct">${Math.round(state.flowZoom * 100)}%</button>
        <button type="button" class="btn btn-sm" data-action="flow-zoom-in" title="放大">+</button>
        <button type="button" class="btn btn-sm" data-action="flow-zoom-reset" title="适应一页">⊡ 适应一页</button>
      </div>
    </div>
  `;
}

function renderTimelineOrbitView(dash) {
  if (state.treeLoading && !state.treeData) {
    return `<div class="empty-state">${esc(L('loadingOrbit'))}</div>`;
  }
  const td = state.treeData;
  if (!td) {
    return `<div class="empty-state">${esc(L('noOrbitData'))} <button class="btn btn-sm" data-action="refresh">${esc(L('retry'))}</button></div>`;
  }
  const { projects } = filterVisualTree();
  const funnel = buildFunnelData(projects);
  const ranges = ['today', 'yesterday', '3d', '7d', 'all'];
  const allTags = dash.allTags || [];
  const unreadCount = state.inboxData?.unreadCount ?? td.stats?.unreadCount ?? 0;
  const chartHtml = renderProjectBubbleChart(funnel, true);

  if (!chartHtml) {
    return `
      <section class="vt-canvas flow-canvas" style="padding:10px 12px">
        <div class="card-toolbar">
          <div class="card-toolbar-row">
            <div class="card-toolbar-group">
              ${allTags.length > 0 ? `
                <select id="tag-filter-select" class="input compact-select ${state.filterTag ? 'is-active' : ''}" title="${esc(L('tagFilterTitle'))}">
                  <option value="">${esc(L('tagAll'))}</option>
                  ${allTags.map((t) => `<option value="${esc(t)}" ${state.filterTag === t ? 'selected' : ''}>#${esc(t)}</option>`).join('')}
                </select>
              ` : ''}
              <input class="input" id="search-input" value="${esc(state.searchQuery)}" placeholder="${esc(L('searchPlaceholder'))}" style="padding:3px 8px;font-size:12px;width:130px" />
              ${unreadCount > 0 ? `<button type="button" class="btn btn-sm" data-action="mark-all-read" title="${esc(L('markAllReadTitle'))}">${esc(L('markAllRead'))}</button>` : ''}
            </div>
            <div class="range-pills">
              ${ranges.map((r) => `<button type="button" class="tag-pill ${state.treeRange === r ? 'active' : 'neutral'}" data-action="set-tree-range" data-range="${r}">${esc(rangeLabel(r))}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="empty-state" style="padding:36px 16px">
          <div style="margin-bottom:10px">${esc(state.flowFilter === 'unread' ? L('emptyUnread') : L('emptyConvs'))}</div>
          <div style="display:flex;gap:8px;justify-content:center">
            ${state.flowFilter === 'unread' ? `<button class="btn btn-sm" data-action="set-flow-filter" data-filter="all">${esc(L('viewAllConvs'))}</button>` : ''}
            ${state.treeRange !== 'all' ? `<button class="btn btn-primary btn-sm" data-action="set-tree-range" data-range="all">${esc(L('switchAllTime'))}</button>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  return `
    <section class="vt-canvas flow-canvas" style="padding:10px 12px">
      ${chartHtml}
    </section>
  `;
}

function renderLatestMessagesFeed(projects) {
  const items = [];
  for (const p of projects) {
    for (const c of p.conversations || []) {
      const lastCl = (c.clusters || [])[(c.clusters || []).length - 1] || null;
      if (!lastCl) continue;
      items.push({
        convId: c.id,
        title: c.title,
        isUnread: Boolean(c.isUnread),
        projectName: p.name,
        projectIcon: p.icon,
        projectColor: p.color,
        promptPreview: lastCl.promptPreview || c.lastPromptPreview || '',
        replyPreview: lastCl.replyPreview || c.lastReplyPreview || '',
        shortLabel: lastCl.shortLabel || '',
        editedFiles: lastCl.editedFiles || [],
        lastTurns: (lastCl.turnIndices || [1]).join(','),
        ts: lastCl.endTimestamp || c.lastTimestamp || c.updatedAt || '',
      });
    }
  }
  items.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));

  if (items.length === 0) {
    return `<div class="empty-state" style="padding:32px 16px">当前时间范围内没有匹配的最新对话消息</div>`;
  }

  return `
    <div class="latest-feed">
      ${items.map((it) => `
        <article class="latest-card ${state.selectedConvId === it.convId ? 'selected' : ''}" data-action="open-cluster" data-conv-id="${esc(it.convId)}" data-turns="${esc(it.lastTurns)}">
          <div class="latest-card-head">
            <div style="display:flex;align-items:center;gap:7px;min-width:0">
              <span class="conv-proj-chip" style="border-left:2px solid ${esc(it.projectColor)}">${renderProjectIcon(it.projectIcon, it.projectColor, 13)} ${esc(it.projectName)}</span>
              <span class="latest-card-title">${esc(it.title)}</span>
              ${it.isUnread ? `<span class="unread-conv-tag">● 待看</span>` : ''}
            </div>
            <span style="font-size:11px;color:var(--fg-tertiary);white-space:nowrap">${esc(fmtTime(it.ts))}</span>
          </div>
          ${it.promptPreview ? `<div class="qa-line"><span class="qa-tag q">问</span>${esc(truncStr(it.promptPreview, 96))}</div>` : ''}
          ${it.replyPreview ? `<div class="qa-line" style="color:var(--fg-secondary)"><span class="qa-tag a">答</span>${esc(truncStr(it.replyPreview, 120))}</div>` : ''}
        </article>
      `).join('')}
    </div>
  `;
}

function renderActivityTreeView(dash) {
  if (state.treeLoading && !state.treeData) {
    return `<div class="empty-state">${esc(L('loadingFlow'))}</div>`;
  }
  const td = state.treeData;
  if (!td) {
    return `<div class="empty-state">${esc(L('noFlowData'))} <button class="btn btn-sm" data-action="refresh">${esc(L('retry'))}</button></div>`;
  }

  const { projects } = filterVisualTree();
  const ranges = ['today', 'yesterday', '3d', '7d', 'all'];
  const allTags = dash.allTags || [];
  const unreadCount = state.inboxData?.unreadCount ?? td.stats?.unreadCount ?? 0;

  return `
    <section class="vt-canvas flow-canvas" style="padding:10px 12px">
      <div class="card-toolbar">
        <div class="card-toolbar-row">
          <div class="card-toolbar-group">
            <div class="view-tabs">
              <button class="view-tab ${state.flowFilter === 'all' ? 'active' : ''}" data-action="set-flow-filter" data-filter="all">${esc(L('filterAll'))}</button>
              <button class="view-tab ${state.flowFilter === 'latest' ? 'active' : ''}" data-action="set-flow-filter" data-filter="latest">${esc(L('filterLatest'))}</button>
            </div>
            ${state.flowFilter !== 'latest' ? `
            <div class="view-tabs">
              <button class="view-tab ${state.flowMetric === 'count' ? 'active' : ''}" data-action="set-flow-metric" data-metric="count">${esc(L('metricCount'))}</button>
              <button class="view-tab ${state.flowMetric === 'tokens' ? 'active' : ''}" data-action="set-flow-metric" data-metric="tokens">${esc(L('metricTokens'))}</button>
            </div>
            ` : ''}
          </div>
          <div class="range-pills">
            ${ranges.map((r) => `<button class="tag-pill ${state.treeRange === r ? 'active' : 'neutral'}" data-action="set-tree-range" data-range="${r}">${esc(rangeLabel(r))}</button>`).join('')}
          </div>
        </div>
        <div class="card-toolbar-row">
          <div class="card-toolbar-group">
            ${allTags.length > 0 ? `
              <select id="tag-filter-select" class="input compact-select ${state.filterTag ? 'is-active' : ''}" title="${esc(L('tagFilterTitle'))}">
                <option value="">${esc(L('tagAll'))}</option>
                ${allTags.map((t) => `<option value="${esc(t)}" ${state.filterTag === t ? 'selected' : ''}>#${esc(t)}</option>`).join('')}
              </select>
            ` : ''}
            <input class="input" id="search-input" value="${esc(state.searchQuery)}" placeholder="${esc(L('searchPlaceholder'))}" style="padding:3px 8px;font-size:12px;width:130px" />
            ${unreadCount > 0 ? `<button class="btn btn-sm" data-action="mark-all-read" title="${esc(L('markAllReadTitle'))}">${esc(L('markAllRead'))}</button>` : ''}
          </div>
          <div></div>
        </div>
      </div>
      ${renderWeightedFlowSvg(projects)}
    </section>
  `;
}

function renderUnreadInboxView() {
  if (state.inboxLoading && !state.inboxData) {
    return `<div class="empty-state">正在统计待查看的回复…</div>`;
  }
  const data = state.inboxData || { unreadCount: 0, items: [] };
  const items = (data.items || []).filter((it) =>
    state.selectedProjectId === 'all' || it.projectId === state.selectedProjectId,
  );

  return `
    <div class="tree-controls">
      <div style="font-size:13px;font-weight:700">
        📬 待查看回复 <span style="color:var(--fg-tertiary);font-weight:500">(${items.length})</span>
      </div>
      <div class="tree-meta-actions">
        <span style="font-size:11px;color:var(--fg-tertiary)">点击打开详情或再追问会自动消点</span>
        ${items.length > 0 ? `<button class="btn btn-sm" data-action="mark-all-read">✓ 全部标为已读</button>` : ''}
      </div>
    </div>

    ${items.length === 0 ? `
      <div class="empty-state">
        <div style="font-size:28px;margin-bottom:6px">✨</div>
        <div>当前没有未读的 AI 回复，所有最新答复你都已看过</div>
      </div>
    ` : `
      <div class="inbox-list">
        ${items.map((it) => `
          <article class="inbox-card">
            <div class="inbox-head">
              <div style="display:flex;align-items:center;gap:7px;min-width:0">
                <span class="conv-proj-chip" style="border-left:2px solid ${esc(it.projectColor)}">${esc(it.projectIcon)} ${esc(it.projectName)}</span>
                <span class="inbox-title">${esc(it.title)}</span>
              </div>
              <span style="font-size:11px;color:var(--fg-tertiary);white-space:nowrap">T${it.lastTurnIndex} · ${esc(fmtTime(it.lastReplyAt))}</span>
            </div>
            ${it.promptPreview ? `<div class="qa-line"><span class="qa-tag q">问</span>${esc(it.promptPreview)}</div>` : ''}
            ${it.replyPreview ? `<div class="qa-line" style="color:var(--fg-secondary)"><span class="qa-tag a">答</span>${esc(it.replyPreview)}</div>` : ''}
            <div class="inbox-foot">
              <div class="conv-tags-wrap">
                ${(it.editedFiles || []).slice(0, 4).map((fn, idx) => `<button type="button" class="file-chip" data-action="local-reveal" data-path="${esc((it.editedFilePaths || [])[idx] || fn)}" title="在文件夹中定位">📂 ${esc(fn)}</button>`).join('')}
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm" data-action="mark-one-read" data-conv-id="${esc(it.conversationId)}">✓ 已读</button>
                <button class="btn btn-primary btn-sm" data-action="open-cluster" data-conv-id="${esc(it.conversationId)}" data-turns="${it.lastTurnIndex}">查看并消点 →</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `}
  `;
}

function renderFileBoxView() {
  if (state.filesLoading && !state.filesData) {
    return `<div class="empty-state">${esc(L('loadingFiles'))}</div>`;
  }
  const data = state.filesData || { files: [] };
  const files = (data.files || []).filter((f) => {
    if (state.selectedProjectId !== 'all' && f.projectId !== state.selectedProjectId) return false;
    if (!matchesExtGroup(f.ext, state.filesExtGroup)) return false;
    return true;
  });
  const ranges = ['today', '3d', '7d', 'all'];
  const extGroups = [
    { id: 'all', label: L('extAll') },
    { id: 'md', label: L('extMd') },
    { id: 'code', label: L('extCode') },
    { id: 'data', label: L('extData') },
    { id: 'doc', label: L('extDoc') },
  ];

  return `
    <section class="vt-canvas flow-canvas" style="padding:10px 12px">
      <div class="card-toolbar">
        <div class="card-toolbar-row">
          <div class="card-toolbar-group">
            ${extGroups.map((g) => `<button type="button" class="tag-pill ${state.filesExtGroup === g.id ? 'active' : 'neutral'}" data-action="set-files-ext" data-group="${g.id}">${esc(g.label)}</button>`).join('')}
            <button type="button" class="tag-pill ${state.filesOnlyEdited ? 'active' : 'neutral'}" data-action="toggle-files-edited">${esc(L('onlyEdited'))}</button>
          </div>
          <div class="range-pills">
            ${ranges.map((r) => `<button type="button" class="tag-pill ${state.filesRange === r ? 'active' : 'neutral'}" data-action="set-files-range" data-range="${r}">${esc(rangeLabel(r))}</button>`).join('')}
          </div>
        </div>
        <div class="card-toolbar-row">
          <div class="card-toolbar-group">
            <input class="input" id="files-search-input" value="${esc(state.filesQuery)}" placeholder="${esc(L('searchFilesPlaceholder'))}" style="padding:3px 8px;font-size:12px;width:190px" />
          </div>
          <span class="mini-tag">${esc(L('fileCountTag', { n: files.length }))}</span>
        </div>
      </div>

      ${files.length === 0 ? `<div class="empty-state" style="padding:32px 16px">${esc(L('emptyFiles'))}</div>` : `
        <div class="filebox-grid">
          ${files.map((f) => {
            const pHex = f.projectColor === '#111827' ? '#6366f1' : (f.projectColor || '#6366f1');
            return `
            <div class="filebox-tile ${f.exists ? '' : 'missing'}" style="--tile-color:${esc(pHex)}" title="${esc(f.path)}">
              <div class="filebox-tile-head">
                <span class="filebox-tile-icon">${fileTypeIcon(f.ext)}</span>
                <span class="filebox-tile-name">${esc(f.name)}</span>
                <div class="filebox-tile-badges">
                  ${f.kind === 'artifact' ? `<span class="mini-tag" style="color:var(--accent)">${esc(L('badgeArtifact'))}</span>` : ''}
                  ${f.edits > 0 ? `<span class="mini-tag" style="color:var(--fg-warning)">${esc(L('badgeEdit', { n: f.edits }))}</span>` : ''}
                  ${f.reads > 0 ? `<span class="mini-tag">${esc(L('badgeRead', { n: f.reads }))}</span>` : ''}
                  ${!f.exists ? `<span class="mini-tag" style="color:var(--fg-danger)">${esc(L('badgeMissing'))}</span>` : ''}
                </div>
              </div>
              <div class="filebox-tile-dir">${esc(f.dir)}</div>
              <div class="filebox-tile-foot">
                <div class="filebox-tile-meta">
                  <span class="filebox-tile-proj" style="border-left:2px solid ${esc(pHex)}">${renderProjectIcon(f.projectIcon, f.projectColor, 11)} ${esc(truncStr(f.projectName, 11))}</span>
                  <span class="filebox-tile-time">${esc(fmtTime(f.lastTouchedAt))}</span>
                </div>
                <div class="filebox-tile-acts">
                  <button type="button" class="tile-act-btn" data-action="open-cluster" data-conv-id="${esc(f.conversationId)}" data-turns="" title="${esc(L('actSourceConv'))}">💬</button>
                  <button type="button" class="tile-act-btn primary" data-action="local-open" data-path="${esc(f.path)}" ${f.exists ? '' : 'disabled'} title="${esc(L('actLocalOpen'))}">↗</button>
                  <button type="button" class="tile-act-btn" data-action="local-reveal" data-path="${esc(f.path)}" ${f.exists ? '' : 'disabled'} title="${esc(L('actLocalReveal'))}">📂</button>
                </div>
              </div>
            </div>
          `;
          }).join('')}
        </div>
      `}
    </section>
  `;
}

function renderBreakModal() {
  if (!state.breakModalOpen) return '';
  const d = state.breakDraft || state.breakStatus || {
    enabled: false,
    intervalMinutes: 45,
    message: L('alarmDefaultMsg'),
    playSound: true,
  };
  const rem = getLiveRemainingMs();
  const presets = [25, 30, 45, 60, 90];

  return `
    <div class="modal-backdrop" data-action="close-break-modal-bg">
      <div class="modal-card">
        <h2>${esc(L('breakModalTitle'))}</h2>
        <div style="padding:10px 12px;border-radius:var(--radius-md);background:var(--bg-secondary);margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:11px;color:var(--fg-tertiary)">${esc(L('breakStatusLabel'))}</div>
            <div style="font-weight:700;font-size:15px;font-family:var(--mono);color:${state.breakStatus?.enabled ? 'var(--fg-success)' : 'var(--fg-secondary)'}">
              ${state.breakStatus?.enabled ? esc(L('breakCountdown', { t: fmtCountdown(rem) })) : esc(L('breakPaused'))}
            </div>
          </div>
          <div style="display:flex;gap:6px">
            ${state.breakStatus?.enabled
              ? `<button type="button" class="btn btn-sm" data-action="break-snooze">${esc(L('snooze5m'))}</button><button type="button" class="btn btn-sm" data-action="break-pause">${esc(L('breakPause'))}</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-action="break-start">${esc(L('breakStart'))}</button>`}
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">${esc(L('breakIntervalLabel'))}</label>
          <input class="input" id="break-interval-input" type="number" min="1" max="240" value="${esc(d.intervalMinutes)}" style="width:100px" />
          <div class="preset-row">
            ${presets.map((m) => `<button type="button" class="tag-pill ${Number(d.intervalMinutes) === m ? 'active' : 'neutral'}" data-action="pick-break-interval" data-min="${m}">${esc(L('breakMinUnit', { m }))}</button>`).join('')}
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">${esc(L('breakMsgLabel'))}</label>
          <input class="input" id="break-msg-input" value="${esc(state.lang === 'en' && d.message === '该起身活动、喝水、远眺 2 分钟啦！' ? L('alarmDefaultMsg') : (d.message || L('alarmDefaultMsg')))}" placeholder="${esc(L('breakMsgPlaceholder'))}" />
        </div>

        <div class="field-row" style="flex-direction:row;align-items:center;gap:8px;margin-top:4px">
          <input type="checkbox" id="break-sound-check" ${d.playSound ? 'checked' : ''} />
          <label for="break-sound-check" style="font-size:12.5px">${esc(L('breakSoundLabel'))}</label>
        </div>

        <div style="font-size:11px;color:var(--fg-tertiary);margin-top:8px;line-height:1.5">
          ${esc(L('breakHint'))}
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-sm" data-action="break-test">${esc(L('breakTestBtn'))}</button>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn" data-action="close-break-modal">${esc(L('close'))}</button>
            <button type="button" class="btn btn-primary" data-action="break-save">${esc(L('saveAndRestart'))}</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function layoutSquarifiedTreemap(items, W = 1000, H = 560) {
  const valid = items
    .map((it) => ({ ...it, _val: Math.max(1, Number(it.totalTokens) || 1) }))
    .sort((a, b) => b._val - a._val);
  if (valid.length === 0) return [];
  const total = valid.reduce((s, it) => s + it._val, 0);
  const totalArea = W * H;
  const nodes = valid.map((it) => ({ ...it, _area: (it._val / total) * totalArea }));
  const rects = [];

  let x = 0;
  let y = 0;
  let w = W;
  let h = H;

  const worst = (row, side) => {
    if (row.length === 0 || side <= 0) return Infinity;
    const sum = row.reduce((s, n) => s + n._area, 0);
    const s2 = side * side;
    let maxR = 0;
    for (const n of row) {
      const r = Math.max((s2 * n._area) / (sum * sum), (sum * sum) / (s2 * n._area));
      if (r > maxR) maxR = r;
    }
    return maxR;
  };

  let i = 0;
  while (i < nodes.length) {
    const horiz = w >= h;
    const side = horiz ? h : w;
    const row = [nodes[i]];
    let curWorst = worst(row, side);
    i++;
    while (i < nodes.length) {
      const cand = [...row, nodes[i]];
      const nextWorst = worst(cand, side);
      if (nextWorst <= curWorst) {
        row.push(nodes[i]);
        curWorst = nextWorst;
        i++;
      } else {
        break;
      }
    }
    const rowArea = row.reduce((s, n) => s + n._area, 0);
    const thickness = side > 0 ? rowArea / side : 0;
    let offset = 0;
    for (const n of row) {
      const len = thickness > 0 ? n._area / thickness : 0;
      if (horiz) {
        rects.push({ item: n, x, y: y + offset, w: thickness, h: len });
      } else {
        rects.push({ item: n, x: x + offset, y, w: len, h: thickness });
      }
      offset += len;
    }
    if (horiz) {
      x += thickness;
      w = Math.max(0, w - thickness);
    } else {
      y += thickness;
      h = Math.max(0, h - thickness);
    }
  }
  return rects;
}

function renderTokenTreemap(filteredConvs) {
  const W = 760;
  const H = 520;
  const grandTotal = filteredConvs.reduce((s, c) => s + (c.totalTokens || 0), 0) || 1;

  // Group by project when viewing multiple projects (clean semiconductor die blocks)
  const projMap = new Map();
  for (const c of filteredConvs) {
    const pid = c.projectId || 'unassigned';
    if (!projMap.has(pid)) {
      projMap.set(pid, {
        id: pid,
        name: c.projectName || 'Unassigned',
        icon: c.projectIcon,
        color: c.projectColor === '#111827' ? '#6366f1' : (c.projectColor || '#6366f1'),
        totalTokens: 0,
        convs: [],
      });
    }
    const g = projMap.get(pid);
    g.totalTokens += (c.totalTokens || 0);
    g.convs.push(c);
  }
  const groups = Array.from(projMap.values());
  const useGrouped = state.selectedProjectId === 'all' && groups.length > 1;

  const renderChipCells = (convs, boxW, boxH, pHex, maxVisible = 10) => {
    const sorted = [...convs].sort((a, b) => (b.totalTokens || 0) - (a.totalTokens || 0));
    const minTok = grandTotal * 0.012;
    const kept = [];
    const tail = [];
    for (const c of sorted) {
      if (kept.length < maxVisible && (kept.length < 3 || (c.totalTokens || 0) >= minTok)) {
        kept.push(c);
      } else {
        tail.push(c);
      }
    }
    if (tail.length === 1) {
      kept.push(tail.pop());
    } else if (tail.length > 1) {
      const tailTok = tail.reduce((s, c) => s + (c.totalTokens || 0), 0);
      kept.push({
        _isOther: true,
        _count: tail.length,
        totalTokens: tailTok,
        projectColor: pHex,
      });
    }

    const rects = layoutSquarifiedTreemap(kept, boxW, boxH);
    return rects.map((r) => {
      const c = r.item;
      const pct = ((c.totalTokens || 0) / grandTotal) * 100;
      const style = `left:${(r.x / boxW * 100).toFixed(3)}%;top:${(r.y / boxH * 100).toFixed(3)}%;width:${(r.w / boxW * 100).toFixed(3)}%;height:${(r.h / boxH * 100).toFixed(3)}%;--chip-color:${esc(pHex)};--chip-bg:${hexAlpha(pHex, c._isOther ? 0.1 : 0.22)}`;
      if (c._isOther) {
        const showTxt = r.w >= 58 && r.h >= 24;
        return `
          <div class="treemap-cell" style="${style}">
            <div class="treemap-chip tm-other" data-action="set-token-view-mode" data-mode="list" title="${esc(L('tmOtherTooltip', { n: c._count, t: fmtNum(c.totalTokens) }))}">
              ${showTxt ? `<div class="tm-other-lbl">${esc(L('tmOtherSmaller', { n: c._count }))}</div><div class="tm-val-xs">${fmtNum(c.totalTokens)}</div>` : ''}
            </div>
          </div>
        `;
      }
      const isSel = state.selectedConvId === c.id;
      const isLarge = r.w >= 138 && r.h >= 72;
      const isMed = !isLarge && r.w >= 84 && r.h >= 44;
      const isSmall = !isLarge && !isMed && r.w >= 52 && r.h >= 22;
      const tip = `[${c.projectName}] ${c.title}\n${fmtNum(c.totalTokens)} tok (${pct.toFixed(1)}%) · ${c.turnCount} ${L('turnUnit')} · ${L('cachePrefix')}${fmtPct(c.cacheHitRate)} · ${shortModel(c.primaryModel)}`;
      return `
        <div class="treemap-cell" style="${style}">
          <div class="treemap-chip ${isSel ? 'selected' : ''} ${isLarge ? 'sz-lg' : isMed ? 'sz-md' : isSmall ? 'sz-sm' : 'sz-xs'}" data-action="open-conv" data-id="${esc(c.id)}" title="${esc(tip)}">
            ${isLarge ? `
              <div class="tm-head">
                <span class="tm-val">${fmtNum(c.totalTokens)}</span>
                <span class="tm-pct">${pct.toFixed(1)}%</span>
              </div>
              <div class="tm-title">${esc(c.title)}</div>
              <div class="tm-meta">${c.turnCount} ${esc(L('turnUnit'))} · ${esc(L('cachePrefix'))}${fmtPct(c.cacheHitRate)}</div>
              <div class="tm-bar">${renderTokenBar(c.inputTokens, c.cacheReadTokens, c.outputTokens, c.totalTokens)}</div>
            ` : isMed ? `
              <div class="tm-head">
                <span class="tm-val">${fmtNum(c.totalTokens)}</span>
              </div>
              <div class="tm-title-sm">${esc(c.title)}</div>
              <div class="tm-bar">${renderTokenBar(c.inputTokens, c.cacheReadTokens, c.outputTokens, c.totalTokens)}</div>
            ` : isSmall ? `
              <div class="tm-val-xs">${fmtNum(c.totalTokens)}</div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  };

  if (!useGrouped) {
    const pHex = groups[0]?.color || '#6366f1';
    return `<div class="treemap-stage">${renderChipCells(filteredConvs, W, H, pHex, 24)}</div>`;
  }

  // Group smaller projects (<1.5% total) into one compact die if there are many
  const sortedGroups = [...groups].sort((a, b) => b.totalTokens - a.totalTokens);
  const groupRects = layoutSquarifiedTreemap(sortedGroups, W, H);
  return `
    <div class="treemap-stage">
      ${groupRects.map((gr) => {
        const g = gr.item;
        const pct = (g.totalTokens / grandTotal) * 100;
        const showHeader = gr.w >= 72 && gr.h >= 44;
        const innerH = Math.max(12, gr.h - (showHeader ? 22 : 4));
        const innerW = Math.max(12, gr.w - 4);
        const gStyle = `left:${(gr.x / W * 100).toFixed(3)}%;top:${(gr.y / H * 100).toFixed(3)}%;width:${(gr.w / W * 100).toFixed(3)}%;height:${(gr.h / H * 100).toFixed(3)}%;--die-color:${esc(g.color)};--die-bg:${hexAlpha(g.color, 0.1)}`;
        return `
          <div class="treemap-die-wrap" style="${gStyle}">
            <div class="treemap-die">
              ${showHeader ? `
                <div class="treemap-die-head" data-action="select-project" data-id="${esc(g.id)}" title="${esc(g.name)} · ${fmtNum(g.totalTokens)} tok (${pct.toFixed(1)}%) · ${g.convs.length}">
                  <span class="treemap-die-name">${renderProjectIcon(g.icon, g.color, 11)} ${esc(g.name)}</span>
                  <span class="treemap-die-val">${fmtNum(g.totalTokens)}</span>
                </div>
              ` : ''}
              <div class="treemap-die-body">
                ${renderChipCells(g.convs, innerW, innerH, g.color, gr.w >= 180 ? 9 : 4)}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderListView(dash, filteredConvs) {
  const mode = state.tokenViewMode || 'treemap';
  const allTags = dash.allTags || [];
  return `
    <section class="vt-canvas flow-canvas" style="padding:10px 12px">
      <div class="card-toolbar">
        <div class="card-toolbar-row">
          <div class="card-toolbar-group">
            <div class="view-tabs">
              <button type="button" class="view-tab ${mode === 'treemap' ? 'active' : ''}" data-action="set-token-view-mode" data-mode="treemap">${esc(L('modeTreemap'))}</button>
              <button type="button" class="view-tab ${mode === 'list' ? 'active' : ''}" data-action="set-token-view-mode" data-mode="list">${esc(L('modeList'))}</button>
            </div>
            <input class="input" id="search-input" value="${esc(state.searchQuery)}" placeholder="${esc(L('searchConvPlaceholder'))}" style="padding:3px 8px;font-size:12px;width:160px" />
            <select class="input compact-select" id="model-filter">
              <option value="">${esc(L('allModels'))}</option>
              ${(dash.allModels || []).map((m) => `<option value="${esc(m)}" ${state.filterModel === m ? 'selected' : ''}>${esc(shortModel(m))}</option>`).join('')}
            </select>
            ${mode === 'list' ? `
              <select class="input compact-select" id="sort-select">
                <option value="updated" ${state.sortBy === 'updated' ? 'selected' : ''}>${esc(L('sortUpdated'))}</option>
                <option value="tokens" ${state.sortBy === 'tokens' ? 'selected' : ''}>${esc(L('sortTokens'))}</option>
                <option value="turns" ${state.sortBy === 'turns' ? 'selected' : ''}>${esc(L('sortTurns'))}</option>
              </select>
            ` : ''}
            ${allTags.length > 0 ? `
              <select id="tag-filter-select" class="input compact-select ${state.filterTag ? 'is-active' : ''}" title="${esc(L('tagFilterTitle'))}">
                <option value="">${esc(L('tagAll'))}</option>
                ${allTags.map((t) => `<option value="${esc(t)}" ${state.filterTag === t ? 'selected' : ''}>#${esc(t)}</option>`).join('')}
              </select>
            ` : ''}
          </div>
          <div class="card-toolbar-legend">
            <span class="legend-item"><span class="legend-dot" style="background:var(--tok-input)"></span>In</span>
            <span class="legend-item"><span class="legend-dot" style="background:var(--tok-cache)"></span>Cache</span>
            <span class="legend-item"><span class="legend-dot" style="background:var(--tok-output)"></span>Out</span>
            <span class="mini-tag">${esc(L('convCountTag', { n: filteredConvs.length }))}</span>
          </div>
        </div>
      </div>

      ${filteredConvs.length === 0 ? `<div class="empty-state" style="padding:32px 16px">${esc(L('emptyMatchConvs'))}</div>`
        : mode === 'treemap'
          ? renderTokenTreemap(filteredConvs)
          : `
            <div class="conv-list">
              ${filteredConvs.map((c) => `
                <article class="conv-card ${state.selectedConvId === c.id ? 'selected' : ''}" data-action="open-conv" data-id="${esc(c.id)}">
                  <div class="conv-top">
                    <div class="conv-title">${esc(c.title)}</div>
                    <div class="conv-tokens-badge">${fmtNum(c.totalTokens)} tok</div>
                  </div>
                  <div class="conv-meta-row">
                    <span class="conv-proj-chip" style="border-left:2px solid ${esc(c.projectColor)}">${renderProjectIcon(c.projectIcon, c.projectColor, 13)} ${esc(c.projectName)}</span>
                    <span>${c.turnCount} ${esc(L('turnUnit'))}</span>
                    <span>${c.touchedFileCount} ${esc(L('fileUnit'))}</span>
                    <span>${esc(fmtTime(c.updatedAt))}</span>
                    <span class="cache-chip">${esc(L('cachePrefix'))}${fmtPct(c.cacheHitRate)}</span>
                  </div>
                  <div class="conv-bar-wrap">${renderTokenBar(c.inputTokens, c.cacheReadTokens, c.outputTokens, c.totalTokens)}</div>
                  <div class="conv-bottom-row">
                    <div class="conv-tags-wrap">
                      ${(c.tags || []).map((t) => `<span class="tag-pill" style="cursor:default">${esc(t)}</span>`).join('')}
                      ${state.inlineTagConvId === c.id ? `
                        <input class="input inline-tag-input" data-conv-id="${esc(c.id)}" placeholder="${esc(L('addTagPlaceholder'))}" style="padding:1px 6px;font-size:11px;width:108px" />
                      ` : `<button type="button" class="btn btn-ghost btn-sm" data-action="start-inline-tag" data-id="${esc(c.id)}" style="padding:1px 5px;font-size:11px">${esc(L('addTagBtn'))}</button>`}
                    </div>
                    <div style="display:flex;align-items:center;gap:5px">
                      <span class="model-chip">${esc(shortModel(c.primaryModel))}</span>
                      <button type="button" class="pin-btn ${c.pinned ? 'pinned' : ''}" data-action="toggle-pin" data-id="${esc(c.id)}" title="${esc(c.pinned ? L('unpinTitle') : L('pinTitle'))}">${c.pinned ? '📌' : '📍'}</button>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          `}
    </section>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  if (state.loading && !state.dashboard) {
    root.innerHTML = `<div class="boot-state">正在扫描本地对话与 Token 消耗记录…</div>`;
    return;
  }

  if (state.error && !state.dashboard) {
    root.innerHTML = `
      <div class="boot-state" style="flex-direction:column;gap:10px">
        <div>加载失败：${esc(state.error)}</div>
        <button class="btn btn-primary" data-action="refresh">重试</button>
      </div>
    `;
    return;
  }

  const dash = state.dashboard;
  const projects = dash.projects || [];
  const allConvs = dash.conversations || [];
  const filteredConvs = getFilteredConversations();
  const activeProject = state.selectedProjectId === 'all'
    ? null
    : projects.find((p) => p.id === state.selectedProjectId) || null;

  // Compute KPI metrics for current scope
  const scopeConvs = activeProject ? allConvs.filter((c) => c.projectId === activeProject.id) : allConvs;
  const sIn = scopeConvs.reduce((a, c) => a + c.inputTokens, 0);
  const sCache = scopeConvs.reduce((a, c) => a + c.cacheReadTokens, 0);
  const sOut = scopeConvs.reduce((a, c) => a + c.outputTokens, 0);
  const sTotal = sIn + sCache + sOut;
  const sHit = sIn + sCache > 0 ? sCache / (sIn + sCache) : 0;
  const sTurns = scopeConvs.reduce((a, c) => a + c.turnCount, 0);

  const unreadCount = state.inboxData?.unreadCount ?? state.treeData?.stats?.unreadCount ?? 0;
  const isAllActive = state.selectedProjectId === 'all' && state.flowFilter !== 'unread';
  const isUnreadActive = state.flowFilter === 'unread';

  const projectRailItems = `
    <button class="proj-item proj-item-compact ${isAllActive ? 'active' : ''}" data-action="select-project" data-id="all" title="${esc(L('allConvsTooltip', { n: allConvs.length, t: fmtNum(dash.overview.totalTokens) }))}" style="--item-color:var(--accent);--item-soft:var(--accent-soft)">
      <span class="proj-icon-badge">✨</span>
      <span class="proj-name">${esc(L('allConvs'))}</span>
      <span class="proj-inline-stat">${allConvs.length}·${fmtNum(dash.overview.totalTokens)}</span>
    </button>
    <button class="proj-item proj-item-compact proj-item-unread ${isUnreadActive ? 'active' : ''}" data-action="toggle-rail-unread" title="${esc(L('unreadRailTooltip'))}" style="--item-color:#ef4444;--item-soft:rgba(239,68,68,0.12)">
      <span class="proj-icon-badge"><span class="rail-unread-dot"></span></span>
      <span class="proj-name">${esc(L('unread'))}</span>
      <span class="proj-unread-count ${unreadCount > 0 ? 'has-unread' : ''}">${unreadCount}</span>
    </button>
    <div class="rail-section-label">${esc(L('projectsLabel', { n: projects.length }))}</div>
    ${projects.map((p) => {
      const tip = `${p.name} · ${p.conversationCount} · ${fmtNum(p.totalTokens)}${(p.tags || []).length > 0 ? ` · #${p.tags.join(' #')}` : ''}`;
      return `
      <div class="proj-item proj-item-compact ${state.selectedProjectId === p.id ? 'active' : ''}" data-action="select-project" data-id="${esc(p.id)}" title="${esc(tip)}" style="--item-color:${esc(p.color)};--item-soft:${hexAlpha(p.color, 0.14)}">
        <span class="proj-icon-badge">${renderProjectIcon(p.icon, p.color, 14)}</span>
        <span class="proj-name">${esc(p.name)}</span>
        <span class="proj-inline-stat">${p.conversationCount}·${fmtNum(p.totalTokens)}</span>
        <button type="button" class="proj-edit-btn" data-action="edit-project" data-id="${esc(p.id)}" title="${esc(L('editProjTitle'))}">✎</button>
      </div>
    `;
    }).join('')}
  `;

  const bs = state.breakStatus;
  const remMs = getLiveRemainingMs();
  const alarmRunning = Boolean(bs?.enabled);
  const alarmDue = alarmRunning && remMs <= 0;

  root.innerHTML = `
    <div class="hub-shell ${state.selectedConvId ? 'has-detail' : ''}">
      <aside class="project-rail">
        <div class="rail-header">
          <div class="brand"><span class="brand-dot"></span>Workspace Hub</div>
          <button class="btn btn-sm" data-action="new-project" title="${esc(L('newProjectTitle'))}">${esc(L('newProject'))}</button>
        </div>
        <div class="rail-scroll">${projectRailItems}</div>
      </aside>

      <main class="main-pane">
        <div class="mobile-proj-strip">
          <button class="tag-pill ${state.selectedProjectId === 'all' ? 'active' : 'neutral'}" data-action="select-project" data-id="all">✨ ${esc(L('filterAll'))} (${allConvs.length})</button>
          ${projects.map((p) => `<button class="tag-pill ${state.selectedProjectId === p.id ? 'active' : 'neutral'}" data-action="select-project" data-id="${esc(p.id)}">${renderProjectIcon(p.icon, p.color, 13)} ${esc(p.name)}</button>`).join('')}
          <button class="btn btn-sm" data-action="new-project">+</button>
        </div>

        <header class="main-header">
          <div class="main-title-group">
            <span style="display:inline-flex;align-items:center">${activeProject ? renderProjectIcon(activeProject.icon, activeProject.color, 20) : '<span style="font-size:19px">✨</span>'}</span>
            <h1>${activeProject ? esc(activeProject.name) : esc(L('allProjectsOverview'))}</h1>
            ${activeProject ? `<button class="btn btn-sm" data-action="edit-project" data-id="${esc(activeProject.id)}">${esc(L('edit'))}</button>` : ''}
          </div>
          <div class="header-actions">
            <div class="view-tabs">
              <button class="view-tab ${state.viewMode === 'tree' ? 'active' : ''}" data-action="set-view-mode" data-mode="tree">${esc(L('tabFlow'))}${unreadCount > 0 ? `<span class="unread-count-pill">${unreadCount}</span>` : ''}</button>
              <button class="view-tab ${state.viewMode === 'orbit' ? 'active' : ''}" data-action="set-view-mode" data-mode="orbit">${esc(L('tabOrbit'))}</button>
              <button class="view-tab ${state.viewMode === 'files' ? 'active' : ''}" data-action="set-view-mode" data-mode="files">${esc(L('tabFiles'))}</button>
              <button class="view-tab ${state.viewMode === 'list' ? 'active' : ''}" data-action="set-view-mode" data-mode="list">${esc(L('tabTokens'))}</button>
            </div>
            <button type="button" id="alarm-pill-btn" class="alarm-pill ${alarmDue ? 'due' : (alarmRunning ? 'running' : '')}" data-action="open-break-modal" title="${esc(L('alarmTitle'))}">${alarmDue ? esc(L('alarmDue')) : (alarmRunning ? `⏰ ${fmtCountdown(remMs)}` : esc(L('alarmIdle')))}</button>
            <button type="button" class="btn btn-sm lang-toggle-btn" data-action="toggle-lang" title="${esc(L('langSwitchTitle'))}">${esc(L('langSwitchLabel'))}</button>
            <button class="btn btn-sm" data-action="refresh" title="${esc(L('refreshTitle'))}">↻</button>
          </div>
        </header>

        <div class="main-scroll">
          ${alarmDue ? `
            <div class="in-app-alarm-banner">
              <span>⏰ <strong>${esc(bs?.message || L('alarmDefaultMsg'))}</strong></span>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm" data-action="break-snooze">${esc(L('snooze5m'))}</button>
                <button class="btn btn-primary btn-sm" data-action="break-reset">${esc(L('resetBreakDone'))}</button>
              </div>
            </div>
          ` : ''}
          ${activeProject && (activeProject.tags || []).length > 0 ? `
            <div class="conv-tags-wrap" style="margin-bottom:10px">
              ${activeProject.tags.map((t) => `<span class="tag-pill" data-action="toggle-filter-tag" data-tag="${esc(t)}"># ${esc(t)}</span>`).join('')}
            </div>
          ` : ''}

          ${state.viewMode === 'tree' ? renderActivityTreeView(dash)
            : state.viewMode === 'orbit' ? renderTimelineOrbitView(dash)
            : state.viewMode === 'inbox' ? renderUnreadInboxView()
            : state.viewMode === 'files' ? renderFileBoxView()
            : `
            <section class="kpi-grid">
              <div class="kpi-card">
                <div class="kpi-label">${esc(L('kpiTotalTok'))}</div>
                <div class="kpi-value">${fmtNum(sTotal)}</div>
                <div class="kpi-sub">In ${fmtNum(sIn)} · Out ${fmtNum(sOut)}</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">${esc(L('kpiCacheHit'))}</div>
                <div class="kpi-value" style="color:var(--fg-success)">${fmtPct(sHit)}</div>
                <div class="kpi-sub">Cache Read ${fmtNum(sCache)}</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">${esc(L('kpiConvCount'))}</div>
                <div class="kpi-value">${scopeConvs.length}</div>
                <div class="kpi-sub">${activeProject ? esc(L('kpiPathMap', { n: activeProject.workspacePaths.length })) : esc(L('kpiProjCount', { n: dash.overview.projectCount }))}</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">${esc(L('kpiTotalTurns'))}</div>
                <div class="kpi-value">${sTurns}</div>
                <div class="kpi-sub">${esc(L('kpiAvgPerConv', { v: scopeConvs.length ? fmtNum(Math.round(sTotal / scopeConvs.length)) : 0 }))}</div>
              </div>
            </section>
            ${renderListView(dash, filteredConvs)}
          `}
        </div>
      </main>

      ${renderDetailPane()}
    </div>
    ${renderProjectModal()}
    ${renderBreakModal()}
    ${state.toast ? `<div class="toast">${esc(state.toast)}</div>` : ''}
  `;

  // Re-focus inline tag input if active
  if (state.inlineTagConvId) {
    const inp = root.querySelector('.inline-tag-input');
    if (inp) inp.focus();
  }
}

function syncModalFormToDraft() {
  const m = state.modalProject;
  if (!m) return;
  const nameEl = document.getElementById('proj-name-input');
  const iconEl = document.getElementById('proj-icon-input');
  const wsEl = document.getElementById('proj-ws-input');
  const notesEl = document.getElementById('proj-notes-input');
  if (nameEl) m.name = nameEl.value;
  if (iconEl) m.icon = iconEl.value;
  if (wsEl) m.workspacePathsText = wsEl.value;
  if (notesEl) m.notes = notesEl.value;
}

// Delegated event listeners
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'edit-project') {
    e.stopPropagation();
    const id = el.dataset.id;
    const p = state.dashboard?.projects?.find((x) => x.id === id);
    if (!p) return;
    state.modalProject = {
      isNew: false,
      isSaved: Boolean(p.isSaved),
      id: p.id,
      name: p.name,
      icon: p.icon,
      color: p.color,
      tags: [...(p.tags || [])],
      workspacePathsText: (p.workspacePaths || []).join('\n'),
      notes: p.notes || '',
    };
    render();
    return;
  }

  if (action === 'new-project') {
    const slug = `proj-${Date.now().toString(36)}`;
    state.modalProject = {
      isNew: true,
      isSaved: false,
      id: slug,
      name: '',
      icon: 'svg:folder',
      color: PALETTE_SWATCHES[5],
      tags: [],
      workspacePathsText: '',
      notes: '',
    };
    state.iconSearchQuery = '';
    render();
    return;
  }

  if (action === 'select-project') {
    const id = el.dataset.id;
    state.selectedProjectId = id;
    if (id === 'all' && state.flowFilter === 'unread') {
      state.flowFilter = 'all';
    }
    render();
    return;
  }

  if (action === 'toggle-rail-unread') {
    if (state.flowFilter === 'unread') {
      state.flowFilter = 'all';
    } else {
      state.flowFilter = 'unread';
      state.selectedProjectId = 'all';
      if (state.viewMode !== 'tree' && state.viewMode !== 'orbit') {
        state.viewMode = 'orbit';
      }
      if (!state.treeData) {
        loadActivityTree({ refresh: false });
        return;
      }
    }
    render();
    return;
  }

  if (action === 'refresh') {
    Promise.all([
      loadDashboard({ refresh: true }),
      loadActivityTree({ refresh: true }),
      loadUnreadInbox({ refresh: false }),
      state.viewMode === 'files' ? loadFilesList({ refresh: false }) : Promise.resolve(),
      callBreakReminder({ action: 'status' }),
    ]);
    return;
  }

  if (action === 'set-view-mode') {
    state.viewMode = el.dataset.mode;
    if ((state.viewMode === 'tree' || state.viewMode === 'orbit') && !state.treeData) {
      loadActivityTree({ refresh: false });
    } else if (state.viewMode === 'inbox') {
      loadUnreadInbox({ refresh: false });
    } else if (state.viewMode === 'files') {
      loadFilesList({ refresh: false });
    } else {
      render();
    }
    return;
  }

  if (action === 'mark-one-read') {
    markRead({ conversationId: el.dataset.convId });
    return;
  }

  if (action === 'mark-all-read') {
    markRead({ all: true });
    return;
  }

  if (action === 'set-files-range') {
    state.filesRange = el.dataset.range;
    loadFilesList({ refresh: false });
    return;
  }

  if (action === 'toggle-files-edited') {
    state.filesOnlyEdited = !state.filesOnlyEdited;
    loadFilesList({ refresh: false });
    return;
  }

  if (action === 'set-files-ext') {
    state.filesExtGroup = el.dataset.group;
    render();
    return;
  }

  if (action === 'local-open') {
    e.stopPropagation();
    openLocal(el.dataset.path, 'open');
    return;
  }

  if (action === 'local-reveal') {
    e.stopPropagation();
    openLocal(el.dataset.path, 'reveal');
    return;
  }

  if (action === 'open-break-modal') {
    const cur = state.breakStatus || {
      enabled: false,
      intervalMinutes: 45,
      message: L('alarmDefaultMsg'),
      playSound: true,
    };
    state.breakDraft = { ...cur };
    state.breakModalOpen = true;
    render();
    return;
  }

  if (action === 'close-break-modal') {
    state.breakModalOpen = false;
    state.breakDraft = null;
    render();
    return;
  }

  if (action === 'close-break-modal-bg') {
    if (e.target === el) {
      state.breakModalOpen = false;
      state.breakDraft = null;
      render();
    }
    return;
  }

  if (action === 'pick-break-interval') {
    if (!state.breakDraft) state.breakDraft = {};
    state.breakDraft.intervalMinutes = Number(el.dataset.min) || 45;
    const msgEl = document.getElementById('break-msg-input');
    const sndEl = document.getElementById('break-sound-check');
    if (msgEl) state.breakDraft.message = msgEl.value;
    if (sndEl) state.breakDraft.playSound = sndEl.checked;
    render();
    return;
  }

  if (action === 'break-start') {
    callBreakReminder({ action: 'start' });
    showToast(L('toastBreakStart'));
    return;
  }

  if (action === 'break-pause') {
    callBreakReminder({ action: 'pause' });
    showToast(L('toastBreakPause'));
    return;
  }

  if (action === 'break-snooze') {
    callBreakReminder({ action: 'snooze', snoozeMinutes: 5 });
    showToast(L('toastBreakSnooze'));
    return;
  }

  if (action === 'break-reset') {
    callBreakReminder({ action: 'reset' });
    showToast(L('toastBreakReset'));
    return;
  }

  if (action === 'break-save') {
    const iv = Number(document.getElementById('break-interval-input')?.value) || 45;
    const msg = document.getElementById('break-msg-input')?.value || '';
    const snd = Boolean(document.getElementById('break-sound-check')?.checked);
    state.breakModalOpen = false;
    state.breakDraft = null;
    callBreakReminder({
      action: 'configure',
      enabled: true,
      intervalMinutes: iv,
      message: msg,
      playSound: snd,
    }).then(() => callBreakReminder({ action: 'reset' }));
    showToast(L('toastBreakSave', { iv }));
    return;
  }

  if (action === 'break-test') {
    const msg = document.getElementById('break-msg-input')?.value || state.breakStatus?.message || '';
    callBreakReminder({ action: 'test', message: msg });
    showToast(L('toastBreakTest'));
    return;
  }

  if (action === 'set-tree-range') {
    state.treeRange = el.dataset.range;
    loadActivityTree({ refresh: false });
    return;
  }

  if (action === 'set-cluster-mode') {
    state.clusterMode = el.dataset.mode;
    loadActivityTree({ refresh: false });
    return;
  }

  if (action === 'toggle-only-new') {
    state.onlyNewNodes = !state.onlyNewNodes;
    render();
    return;
  }

  if (action === 'open-cluster') {
    if (e.target.closest('[data-action="open-file"]')) return;
    e.stopPropagation();
    const cid = el.dataset.convId;
    const rawTurns = String(el.dataset.turns || '');
    const list = rawTurns
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    openConversationDetail(cid, list);
    return;
  }

  if (action === 'toggle-tree-proj') {
    if (e.target.closest('button')) return;
    const id = el.dataset.id;
    if (state.collapsedProjects.has(id)) state.collapsedProjects.delete(id);
    else state.collapsedProjects.add(id);
    render();
    return;
  }

  if (action === 'toggle-tree-conv') {
    if (e.target.closest('button')) return;
    const id = el.dataset.id;
    if (state.collapsedConvs.has(id)) state.collapsedConvs.delete(id);
    else state.collapsedConvs.add(id);
    render();
    return;
  }

  if (action === 'tree-expand-all') {
    state.collapsedProjects.clear();
    state.collapsedConvs.clear();
    render();
    return;
  }

  if (action === 'tree-collapse-turns') {
    state.collapsedProjects.clear();
    state.collapsedConvs.clear();
    for (const p of state.treeData?.treeProjects || []) {
      for (const c of p.conversations || []) {
        state.collapsedConvs.add(c.id);
      }
    }
    render();
    return;
  }

  if (action === 'open-turn') {
    if (e.target.closest('[data-action="open-file"]')) return;
    e.stopPropagation();
    const cid = el.dataset.convId;
    const tidx = Number(el.dataset.turnIndex);
    openConversationDetail(cid, Number.isFinite(tidx) ? tidx : null);
    return;
  }

  if (action === 'toggle-filter-tag') {
    const t = el.dataset.tag;
    state.filterTag = state.filterTag === t ? '' : t;
    render();
    return;
  }

  if (action === 'clear-filter-tag') {
    state.filterTag = '';
    render();
    return;
  }

  if (action === 'start-inline-tag') {
    e.stopPropagation();
    state.inlineTagConvId = el.dataset.id;
    render();
    return;
  }

  if (action === 'toggle-pin') {
    e.stopPropagation();
    const id = el.dataset.id;
    const c = state.dashboard?.conversations?.find((x) => x.id === id);
    if (c) saveConvMeta(id, { pinned: !c.pinned });
    return;
  }

  if (action === 'open-conv') {
    if (e.target.closest('input, button')) return;
    openConversationDetail(el.dataset.id);
    return;
  }

  if (action === 'close-detail') {
    state.selectedConvId = null;
    state.highlightedTurnIndices = [];
    state.detail = null;
    render();
    return;
  }

  if (action === 'add-conv-tag') {
    const inp = document.getElementById('detail-tag-input');
    const val = (inp?.value || '').trim();
    if (!val || !state.detail) return;
    const next = Array.from(new Set([...(state.detail.tags || []), val]));
    saveConvMeta(state.detail.id, { tags: next });
    return;
  }

  if (action === 'remove-conv-tag') {
    const tag = el.dataset.tag;
    if (!state.detail) return;
    const next = (state.detail.tags || []).filter((t) => t !== tag);
    saveConvMeta(state.detail.id, { tags: next });
    return;
  }

  if (action === 'save-conv-detail') {
    if (!state.detail) return;
    const title = document.getElementById('detail-title-input')?.value ?? '';
    const projectId = document.getElementById('detail-project-select')?.value ?? '';
    const notes = document.getElementById('detail-notes-input')?.value ?? '';
    saveConvMeta(state.detail.id, { title, projectId, notes });
    return;
  }

  if (action === 'open-file') {
    e.stopPropagation();
    openFileInHost(el.dataset.path);
    return;
  }

  if (action === 'close-modal') {
    state.modalProject = null;
    render();
    return;
  }

  if (action === 'close-modal-bg') {
    if (e.target === el) {
      state.modalProject = null;
      render();
    }
    return;
  }

  if (action === 'copy-mermaid') {
    const code = state.lastMermaidCode || '';
    if (code && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(
        () => showToast('已复制 Mermaid 流程图代码'),
        () => showToast('复制失败，请手动重试'),
      );
    } else {
      showToast('暂无可复制的流程图');
    }
    return;
  }

  if (action === 'flow-zoom-in') {
    state.flowZoom = Math.min(3.0, +(state.flowZoom + 0.25).toFixed(2));
    applyFlowTransform();
    return;
  }

  if (action === 'flow-zoom-out') {
    state.flowZoom = Math.max(0.5, +(state.flowZoom - 0.25).toFixed(2));
    applyFlowTransform();
    return;
  }

  if (action === 'flow-zoom-reset') {
    state.flowZoom = 1;
    state.flowPanX = 0;
    state.flowPanY = 0;
    applyFlowTransform();
    return;
  }

  if (action === 'set-flow-filter') {
    state.flowFilter = el.dataset.filter || 'all';
    if (state.flowFilter === 'unread') {
      state.flowExpandedBranches.add('unread');
    }
    render();
    return;
  }

  if (action === 'set-flow-metric') {
    state.flowMetric = el.dataset.metric || 'count';
    render();
    return;
  }

  if (action === 'set-token-view-mode') {
    state.tokenViewMode = el.dataset.mode || 'treemap';
    render();
    return;
  }

  if (action === 'toggle-lang') {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    saveLang(state.lang);
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    render();
    return;
  }

  if (action === 'toggle-flow-branch') {
    const br = el.dataset.branch;
    if (state.flowExpandedBranches.has(br)) state.flowExpandedBranches.delete(br);
    else state.flowExpandedBranches.add(br);
    render();
    return;
  }

  if (action === 'close-bubble-panel') {
    state.focusedBubbleProject = null;
    render();
    return;
  }

  if (action === 'set-bubble-ymode') {
    state.bubbleYMode = el.dataset.ymode || 'A';
    render();
    return;
  }

  if (action === 'set-bubble-xmode') {
    state.bubbleXMode = el.dataset.xmode || 'elastic';
    render();
    return;
  }

  if (action === 'set-bubble-scope') {
    state.bubbleScope = el.dataset.scope || 'all';
    render();
    return;
  }

  if (action === 'toggle-flow-proj') {
    const br = el.dataset.branch;
    const pid = el.dataset.projId;
    const key = `${br}:${pid}`;
    // Toggle XY Bubble Chart focus for this project
    if (state.focusedBubbleProject && state.focusedBubbleProject.branch === br && state.focusedBubbleProject.projId === pid) {
      state.focusedBubbleProject = null;
    } else {
      state.focusedBubbleProject = { branch: br, projId: pid };
    }
    if (br === 'unread') {
      if (state.flowAutoExpandedUnread.has(key)) state.flowAutoExpandedUnread.delete(key);
      else state.flowAutoExpandedUnread.add(key);
    } else {
      if (state.flowExpandedProjects.has(key)) state.flowExpandedProjects.delete(key);
      else state.flowExpandedProjects.add(key);
    }
    render();
    return;
  }

  if (action === 'pick-svg-icon') {
    syncModalFormToDraft();
    state.modalProject.icon = el.dataset.icon;
    render();
    return;
  }

  if (action === 'clear-icon-search') {
    syncModalFormToDraft();
    state.iconSearchQuery = '';
    render();
    return;
  }

  if (action === 'pick-emoji') {
    syncModalFormToDraft();
    state.modalProject.icon = el.dataset.emoji;
    render();
    return;
  }

  if (action === 'pick-color') {
    syncModalFormToDraft();
    state.modalProject.color = el.dataset.color;
    render();
    return;
  }

  if (action === 'modal-add-tag') {
    syncModalFormToDraft();
    const inp = document.getElementById('proj-tag-input');
    const val = (inp?.value || '').trim();
    if (!val) return;
    if (!state.modalProject.tags.includes(val)) {
      state.modalProject.tags.push(val);
    }
    render();
    return;
  }

  if (action === 'modal-remove-tag') {
    syncModalFormToDraft();
    state.modalProject.tags = state.modalProject.tags.filter((t) => t !== el.dataset.tag);
    render();
    return;
  }

  if (action === 'submit-project') {
    syncModalFormToDraft();
    saveProjectDraft(state.modalProject);
    return;
  }

  if (action === 'delete-project') {
    syncModalFormToDraft();
    saveProjectDraft(state.modalProject, { isDelete: true });
    return;
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'search-input') {
    state.searchQuery = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const next = document.getElementById('search-input');
    if (next) {
      next.focus();
      try { next.setSelectionRange(pos, pos); } catch {}
    }
  } else if (e.target.id === 'icon-search-input') {
    syncModalFormToDraft();
    state.iconSearchQuery = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const next = document.getElementById('icon-search-input');
    if (next) {
      next.focus();
      try { next.setSelectionRange(pos, pos); } catch {}
    }
  } else if (e.target.id === 'files-search-input') {
    state.filesQuery = e.target.value;
    const pos = e.target.selectionStart;
    loadFilesList({ refresh: false }).then(() => {
      const next = document.getElementById('files-search-input');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'model-filter') {
    state.filterModel = e.target.value;
    render();
  } else if (e.target.id === 'sort-select') {
    state.sortBy = e.target.value;
    render();
  } else if (e.target.id === 'tag-filter-select') {
    state.filterTag = e.target.value;
    render();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.target.classList.contains('inline-tag-input')) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const convId = e.target.dataset.convId;
      const val = e.target.value.trim();
      state.inlineTagConvId = null;
      if (val) {
        const c = state.dashboard?.conversations?.find((x) => x.id === convId);
        const next = Array.from(new Set([...(c?.tags || []), val]));
        saveConvMeta(convId, { tags: next });
      } else {
        render();
      }
    } else if (e.key === 'Escape') {
      state.inlineTagConvId = null;
      render();
    }
    return;
  }
  if (e.target.id === 'detail-tag-input' && e.key === 'Enter') {
    e.preventDefault();
    const val = e.target.value.trim();
    if (val && state.detail) {
      const next = Array.from(new Set([...(state.detail.tags || []), val]));
      saveConvMeta(state.detail.id, { tags: next });
    }
    return;
  }
  if (e.target.id === 'proj-tag-input' && e.key === 'Enter') {
    e.preventDefault();
    syncModalFormToDraft();
    const val = e.target.value.trim();
    if (val && state.modalProject && !state.modalProject.tags.includes(val)) {
      state.modalProject.tags.push(val);
      render();
    }
    return;
  }
  if (e.key === 'Escape' && state.modalProject) {
    state.modalProject = null;
    render();
  } else if (e.key === 'Escape' && state.breakModalOpen) {
    state.breakModalOpen = false;
    state.breakDraft = null;
    render();
  }
});

document.addEventListener('mouseover', (e) => {
  const bn = e.target.closest('.bubble-node');
  if (bn) {
    const ro = document.getElementById('bubble-readout');
    if (ro) {
      ro.innerHTML = `<strong>${esc(bn.dataset.bTitle || '')}</strong> <span style="color:var(--fg-tertiary);margin-left:8px">${esc(bn.dataset.bMeta || '')}</span>`;
    }
    return;
  }
  const sq = e.target.closest('.track-sq-node');
  if (sq) {
    const metaEl = document.getElementById('track-hover-meta');
    const qEl = document.getElementById('track-hover-q');
    const aEl = document.getElementById('track-hover-a');
    if (metaEl) metaEl.textContent = sq.dataset.tipMeta || '';
    if (qEl) qEl.innerHTML = `<span class="qa-tag q">问</span>${esc(sq.dataset.tipQ || '')}`;
    if (aEl) {
      const aVal = sq.dataset.tipA || '';
      aEl.style.display = aVal ? '' : 'none';
      aEl.innerHTML = `<span class="qa-tag a">答</span>${esc(aVal)}`;
    }
    return;
  }
  const g = e.target.closest('.chart-bar-group');
  if (g) {
    const tip = g.dataset.tip || '';
    state.chartHoverText = tip;
    const ro = document.getElementById('chart-readout');
    if (ro) ro.textContent = tip;
  }
});

function applyFlowTransform() {
  const stage = document.getElementById('flow-stage');
  if (stage) {
    stage.style.transform = `translate(${state.flowPanX.toFixed(1)}px, ${state.flowPanY.toFixed(1)}px) scale(${state.flowZoom.toFixed(2)})`;
  }
  const pct = document.getElementById('flow-zoom-pct');
  if (pct) pct.textContent = `${Math.round(state.flowZoom * 100)}%`;
}

let flowDrag = null;

document.addEventListener('wheel', (e) => {
  const vp = e.target.closest('#flow-viewport');
  if (!vp) return;
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.15 : -0.15;
  state.flowZoom = Math.max(0.5, Math.min(3.5, +(state.flowZoom + delta).toFixed(2)));
  applyFlowTransform();
}, { passive: false });

document.addEventListener('mousedown', (e) => {
  const vp = e.target.closest('#flow-viewport');
  if (!vp || e.target.closest('.flow-zoom-bar') || e.target.closest('.flow-node.clickable')) return;
  flowDrag = {
    startX: e.clientX,
    startY: e.clientY,
    origPanX: state.flowPanX,
    origPanY: state.flowPanY,
  };
  vp.classList.add('is-panning');
});

document.addEventListener('mousemove', (e) => {
  if (!flowDrag) return;
  state.flowPanX = flowDrag.origPanX + (e.clientX - flowDrag.startX);
  state.flowPanY = flowDrag.origPanY + (e.clientY - flowDrag.startY);
  applyFlowTransform();
});

document.addEventListener('mouseup', () => {
  if (!flowDrag) return;
  flowDrag = null;
  const vp = document.getElementById('flow-viewport');
  if (vp) vp.classList.remove('is-panning');
});

async function boot() {
  try {
    await app.connect();
    state.connected = true;
    applyContext(app.getHostContext());
    await Promise.all([
      loadDashboard({ refresh: false }),
      loadActivityTree({ refresh: false }),
      loadUnreadInbox({ refresh: false }),
      callBreakReminder({ action: 'status' }),
    ]);
    setInterval(() => updateAlarmPillOnly(), 1000);
    setInterval(() => callBreakReminder({ action: 'status' }), 30000);
  } catch (err) {
    state.loading = false;
    state.error = err?.message || '无法连接到 Antigravity MCP 宿主';
    render();
  }
}

boot();
