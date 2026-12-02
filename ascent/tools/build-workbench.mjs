// Build the parts workbench into one self-contained page: dist/workbench.html
// (published as Corin's live "Parts workbench" artifact; republish after every part change).
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = await esbuild.build({
  entryPoints: [join(root, 'dev/workbench.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  write: false,
});
const js = out.outputFiles[0].text;
const ref = readFileSync(join(root, 'dev/reference-sheet.jpg')).toString('base64');
let html = readFileSync(join(root, 'dev/workbench.template.html'), 'utf8');
html = html.replace('__REF__', `data:image/jpeg;base64,${ref}`).replace('__SCRIPT__', () => js.replace(/<\/script/g, '<\\/script'));
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/workbench.html'), html);
console.log(`dist/workbench.html ${(html.length / 1024).toFixed(0)} KB`);
