// Build a single self-contained HTML file (game, styles and font inlined) for
// offline play or hosts that only accept one file: dist/ascent.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = readFileSync(join(root, 'fonts/archivo-wdth.woff2')).toString('base64');
const css = readFileSync(join(root, 'styles.css'), 'utf8').replace("url('fonts/archivo-wdth.woff2')", `url(data:font/woff2;base64,${font})`);
const js = readFileSync(join(root, 'game.js'), 'utf8').replace(/\n\/\/# sourceMappingURL=.*$/, '');
let html = readFileSync(join(root, 'index.html'), 'utf8');
html = html.replace(/<link rel="preload"[^>]*>\n?/, '');
html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}\n</style>`);
html = html.replace(/<script src="game\.js[^"]*"><\/script>/, () => `<script>\n${js}\n</script>`);
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/ascent.html'), html);
console.log(`dist/ascent.html ${(html.length / 1024).toFixed(0)} KB`);
