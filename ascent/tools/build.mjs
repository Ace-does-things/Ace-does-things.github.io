// Bundle src/ into game.js and stamp a build id into index.html so browsers
// never mix an old cached module with a new one after a deploy.
//   node tools/build.mjs            one-off build
//   node tools/build.mjs --watch    rebuild on change
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');

async function stamp() {
  const js = readFileSync(join(root, 'game.js'));
  const css = readFileSync(join(root, 'styles.css'));
  const id = createHash('sha1').update(js).update(css).digest('hex').slice(0, 10);
  const htmlPath = join(root, 'index.html');
  const html = readFileSync(htmlPath, 'utf8').replace(/\?v=[^"']+/g, `?v=${id}`);
  writeFileSync(htmlPath, html);
  console.log(`built game.js (${(js.length / 1024).toFixed(1)} KB), build ${id}`);
}

const opts = {
  entryPoints: [join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: !watch,
  sourcemap: true,
  outfile: join(root, 'game.js'),
  loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
  logLevel: 'warning',
  plugins: [{ name: 'stamp', setup(b) { b.onEnd((r) => { if (!r.errors.length) stamp(); }); } }],
};

if (watch) {
  const ctx = await esbuild.context(opts);
  await ctx.watch();
  console.log('watching src/ ...');
} else {
  await esbuild.build(opts);
}
