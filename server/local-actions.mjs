import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const BLOCKED_OPEN_EXTS = new Set([
  '.exe', '.bat', '.cmd', '.ps1', '.vbs', '.js', '.jse',
  '.msi', '.scr', '.com', '.pif', '.hta', '.wsf', '.reg',
]);

export function openLocalPath(rawPath, mode = 'reveal') {
  const input = String(rawPath || '').trim();
  if (!input) return { ok: false, error: '文件路径为空' };

  const winPath = path.resolve(input);
  let exists = false;
  let isDir = false;
  try {
    const stat = fs.statSync(winPath);
    exists = true;
    isDir = stat.isDirectory();
  } catch {
    exists = false;
  }

  if (!exists) {
    return { ok: false, error: `文件不存在或已被移动: ${winPath}` };
  }

  let effectiveMode = mode === 'open' || mode === 'folder' ? mode : 'reveal';
  let note = null;

  if (effectiveMode === 'open' && !isDir) {
    const ext = path.extname(winPath).toLowerCase();
    if (BLOCKED_OPEN_EXTS.has(ext)) {
      effectiveMode = 'reveal';
      note = '出于安全原因，脚本/可执行文件已改为在资源管理器中定位';
    }
  }

  if (process.env.WORKSPACE_HUB_DRY_RUN_OPEN === '1') {
    return { ok: true, dryRun: true, mode: effectiveMode, path: winPath, note };
  }

  let args;
  if (effectiveMode === 'folder') {
    args = [isDir ? winPath : path.dirname(winPath)];
  } else if (effectiveMode === 'reveal') {
    args = isDir ? [winPath] : [`/select,${winPath}`];
  } else {
    args = [winPath];
  }

  try {
    const child = spawn('explorer.exe', args, {
      detached: true,
      stdio: 'ignore',
      shell: false,
      windowsHide: false,
    });
    child.unref();
    return { ok: true, mode: effectiveMode, path: winPath, note };
  } catch (err) {
    return { ok: false, error: err?.message || '启动资源管理器失败' };
  }
}
