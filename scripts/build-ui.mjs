import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const entryJs = path.join(rootDir, 'ui', 'src', 'app.js');
const cssPath = path.join(rootDir, 'ui', 'src', 'styles.css');
const outDir = path.join(rootDir, 'ui', 'dist');
const outHtml = path.join(outDir, 'app.html');

fs.mkdirSync(outDir, { recursive: true });

const buildResult = await esbuild.build({
  entryPoints: [entryJs],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  write: false,
  legalComments: 'none',
});

const jsCode = buildResult.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const cssCode = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Workspace Hub</title>
  <style>${cssCode}</style>
</head>
<body>
  <div id="app">
    <div class="boot-state">Connecting to Workspace Hub…</div>
  </div>
  <script>${jsCode}</script>
</body>
</html>
`;

fs.writeFileSync(outHtml, html, 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');
console.log(`Built ${outHtml} (${(bytes / 1024).toFixed(1)} KiB)`);
if (bytes > 10 * 1024 * 1024) {
  throw new Error(`Bundle exceeds 10 MiB MCP App resource limit: ${bytes} bytes`);
}
