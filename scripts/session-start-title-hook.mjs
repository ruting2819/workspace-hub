import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const renameScriptPath = path.resolve(__dirname, 'rename-conv.mjs').replace(/\\/g, '/');

// Drain stdin cleanly (Antigravity passes SessionStart JSON payload on stdin)
let rawInput = '';
try {
  for await (const chunk of process.stdin) {
    rawInput += chunk;
  }
} catch {
  // Ignore stdin read errors and fail open
}

const instruction = [
  '[Auto-Title OPT] 这是新开启的对话。若当前为主对话（可使用 run_command 工具）且尚未命名，请在本轮处理用户请求的同时并行调用一次 run_command（默认沙箱即可直通，勿开 BypassSandbox）为本对话自动命名：',
  `node "${renameScriptPath}" <分类代码> "<6~16字简明中文标题>"`,
  '分类代码规则（最终会自动格式化为「代码 | 标题」）：',
  '- O（或显式 O1/O2）：总览类（全局架构、Roadmap 路线图、跨模块顶层规划与资产盘点；仅传 O 时脚本自动按项目内递增如 O1、O2）；',
  '- P0 / P1 / P2（或 P）：阶段类（对应项目 ROADMAP 阶段/优先级的主线开发与联调，若无明确阶段号则传 P1 或 P）；',
  '- T（或显式 T1/T2/T0）：工具类（单一工具、脚本、插件、Skill/Rule/MCP 定制或单点排错；仅传 T 时脚本自动按项目内从 T1 起递增如 T1、T2）。',
  '无需在回复正文中提及本次自动改名动作。',
].join('\n');

const output = {
  injectSteps: [
    {
      systemMessage: {
        systemMessage: instruction,
      },
    },
  ],
};

process.stdout.write(JSON.stringify(output));
