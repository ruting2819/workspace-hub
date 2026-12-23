import path from 'node:path';
import { spawn } from 'node:child_process';

function toBase64Utf8(str) {
  return Buffer.from(String(str ?? ''), 'utf8').toString('base64');
}

export class BreakReminderService {
  constructor(store, pluginRoot) {
    this.store = store;
    this.ps1Path = path.join(pluginRoot, 'server', 'alarm-popup.ps1');
    this.isPopupActive = false;
    this.timer = null;
  }

  startLoop() {
    if (this.timer) return;
    // Normalize overdue trigger time gently on startup
    const cfg = this.store.getBreakReminder();
    if (cfg.enabled) {
      const now = Date.now();
      const nextMs = Date.parse(cfg.nextTriggerAt || '');
      if (!Number.isFinite(nextMs) || nextMs < now) {
        this.store.saveBreakReminder({
          nextTriggerAt: new Date(now + cfg.intervalMinutes * 60_000).toISOString(),
        });
      }
    }
    this.timer = setInterval(() => this._tick(), 5000);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  stopLoop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  _tick() {
    const cfg = this.store.getBreakReminder();
    if (!cfg.enabled || this.isPopupActive) return;
    const nextMs = Date.parse(cfg.nextTriggerAt || '');
    if (!Number.isFinite(nextMs)) return;
    if (Date.now() >= nextMs) {
      this.triggerPopup({ testOnly: false });
    }
  }

  getStatus() {
    const cfg = this.store.getBreakReminder();
    const now = Date.now();
    const nextMs = Date.parse(cfg.nextTriggerAt || '');
    const remainingMs = cfg.enabled && Number.isFinite(nextMs) ? Math.max(0, nextMs - now) : 0;
    return {
      ...cfg,
      remainingMs,
      isPopupActive: this.isPopupActive,
      serverNow: new Date(now).toISOString(),
    };
  }

  handleAction({ action = 'status', enabled, intervalMinutes, message, playSound, snoozeMinutes } = {}) {
    const now = Date.now();
    const cur = this.store.getBreakReminder();

    if (action === 'configure') {
      const nextInterval = intervalMinutes !== undefined
        ? Math.min(240, Math.max(1, Math.round(Number(intervalMinutes) || 45)))
        : cur.intervalMinutes;
      const nextEnabled = enabled !== undefined ? Boolean(enabled) : cur.enabled;
      const patch = {
        intervalMinutes: nextInterval,
        enabled: nextEnabled,
        message: message !== undefined ? String(message).trim().slice(0, 160) || cur.message : cur.message,
        playSound: playSound !== undefined ? Boolean(playSound) : cur.playSound,
      };
      if (nextEnabled) {
        if (!cur.enabled || nextInterval !== cur.intervalMinutes || !cur.nextTriggerAt) {
          patch.nextTriggerAt = new Date(now + nextInterval * 60_000).toISOString();
          patch.snoozeCount = 0;
        }
      } else {
        patch.nextTriggerAt = null;
      }
      this.store.saveBreakReminder(patch);
      return this.getStatus();
    }

    if (action === 'start') {
      const iv = intervalMinutes !== undefined
        ? Math.min(240, Math.max(1, Math.round(Number(intervalMinutes) || cur.intervalMinutes)))
        : cur.intervalMinutes;
      this.store.saveBreakReminder({
        enabled: true,
        intervalMinutes: iv,
        nextTriggerAt: new Date(now + iv * 60_000).toISOString(),
        snoozeCount: 0,
      });
      return this.getStatus();
    }

    if (action === 'pause') {
      this.store.saveBreakReminder({ enabled: false, nextTriggerAt: null });
      return this.getStatus();
    }

    if (action === 'reset') {
      this.store.saveBreakReminder({
        enabled: true,
        nextTriggerAt: new Date(now + cur.intervalMinutes * 60_000).toISOString(),
        snoozeCount: 0,
      });
      return this.getStatus();
    }

    if (action === 'snooze') {
      const mins = Math.min(60, Math.max(1, Math.round(Number(snoozeMinutes) || 5)));
      this.store.saveBreakReminder({
        enabled: true,
        nextTriggerAt: new Date(now + mins * 60_000).toISOString(),
        snoozeCount: (cur.snoozeCount || 0) + 1,
      });
      return this.getStatus();
    }

    if (action === 'test') {
      const popup = this.triggerPopup({
        testOnly: true,
        title: '离座休息提醒（测试弹窗）',
        message: message !== undefined && String(message).trim() ? String(message).trim() : cur.message,
      });
      return { ...this.getStatus(), popup };
    }

    return this.getStatus();
  }

  triggerPopup({ testOnly = false, title, message } = {}) {
    const cfg = this.store.getBreakReminder();
    const now = Date.now();
    const finalTitle = String(title || '离座休息提醒').slice(0, 60);
    const finalMessage = String(message || cfg.message || '该起身活动、喝水、远眺 2 分钟啦！').slice(0, 200);

    if (process.env.WORKSPACE_HUB_NO_POPUP === '1') {
      if (!testOnly) {
        this.store.saveBreakReminder({
          lastTriggeredAt: new Date(now).toISOString(),
          nextTriggerAt: cfg.enabled ? new Date(now + cfg.intervalMinutes * 60_000).toISOString() : null,
        });
      }
      return { triggered: true, simulated: true, title: finalTitle, message: finalMessage };
    }

    if (this.isPopupActive) {
      return { triggered: false, reason: 'already_active' };
    }

    this.isPopupActive = true;
    if (!testOnly) {
      // Push nextTriggerAt temporarily while popup is open so tick doesn't re-fire
      this.store.saveBreakReminder({
        lastTriggeredAt: new Date(now).toISOString(),
      });
    }

    const args = [
      '-NoProfile',
      '-STA',
      '-WindowStyle', 'Hidden',
      '-ExecutionPolicy', 'Bypass',
      '-File', this.ps1Path,
      '-TitleB64', toBase64Utf8(finalTitle),
      '-MessageB64', toBase64Utf8(finalMessage),
      '-IntervalMinutes', String(cfg.intervalMinutes || 45),
      '-PlaySound', cfg.playSound ? 'true' : 'false',
      '-SnoozeCount', String(cfg.snoozeCount || 0),
    ];

    let stdout = '';
    try {
      const child = spawn('powershell.exe', args, {
        shell: false,
        stdio: ['ignore', 'pipe', 'ignore'],
        windowsHide: true,
      });
      if (child.stdout) {
        child.stdout.on('data', (chunk) => {
          stdout += chunk.toString('utf8');
        });
      }
      child.on('exit', () => {
        this.isPopupActive = false;
        if (testOnly) return;
        const latest = this.store.getBreakReminder();
        if (!latest.enabled) return;
        const exitNow = Date.now();
        if (stdout.includes('ACTION:SNOOZE_10')) {
          this.store.saveBreakReminder({
            nextTriggerAt: new Date(exitNow + 10 * 60_000).toISOString(),
            snoozeCount: (latest.snoozeCount || 0) + 1,
          });
        } else if (stdout.includes('ACTION:SNOOZE_5')) {
          this.store.saveBreakReminder({
            nextTriggerAt: new Date(exitNow + 5 * 60_000).toISOString(),
            snoozeCount: (latest.snoozeCount || 0) + 1,
          });
        } else {
          this.store.saveBreakReminder({
            nextTriggerAt: new Date(exitNow + latest.intervalMinutes * 60_000).toISOString(),
            snoozeCount: 0,
          });
        }
      });
      child.on('error', () => {
        this.isPopupActive = false;
      });
      if (typeof child.unref === 'function') child.unref();
      return { triggered: true, simulated: false };
    } catch (err) {
      this.isPopupActive = false;
      return { triggered: false, reason: err?.message || 'spawn_error' };
    }
  }
}
