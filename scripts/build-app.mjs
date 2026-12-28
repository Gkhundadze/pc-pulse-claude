import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
await build({
  entryPoints: [path.join(root, 'src/renderer/app.js')],
  bundle: true,
  format: 'esm',
  target: 'chrome140',
  minify: true,
  loader: { '.json': 'json' },
  outfile: path.join(out, 'app.js'),
  logLevel: 'warning',
});
for (const f of ['index.html', 'style.css']) fs.copyFileSync(path.join(root, 'src/renderer', f), path.join(out, f));
for (const s of ['georgian', 'latin']) for (const w of [400, 500, 600]) {
  const f = `firago-${s}-${w}-normal.woff2`;
  fs.copyFileSync(path.join(root, 'node_modules/@fontsource/firago/files', f), path.join(out, 'fonts', f));
}
console.log('app ok');
