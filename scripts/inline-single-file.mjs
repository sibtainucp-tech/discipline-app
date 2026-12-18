// Inline the built JS and CSS into dist/index.html so the whole app is one
// self-contained file. This is what the Android WebView loads from
// file:///android_asset/index.html, where external module scripts fail.
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
let html = readFileSync(join(dist, 'index.html'), 'utf8');
const assetsDir = join(dist, 'assets');
const files = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
const jsFile = files.find((f) => f.endsWith('.js'));
const cssFile = files.find((f) => f.endsWith('.css'));
if (!jsFile) throw new Error('No JS bundle found in dist/assets');

const js = readFileSync(join(assetsDir, jsFile), 'utf8').replaceAll('</script', '<\\/script');
const css = cssFile ? readFileSync(join(assetsDir, cssFile), 'utf8') : '';

// Drop external references the WebView cannot load from file://.
html = html
  .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g, '')
  .replace(/<link[^>]*rel="stylesheet"[^>]*>/g, '')
  .replace(/<link[^>]*rel="manifest"[^>]*>/g, '')
  .replace(/<link[^>]*rel="(?:apple-touch-)?icon"[^>]*>/g, '');

const inline = `${css ? `<style>${css}</style>` : ''}<script>${js}</script>`;
// Function replacer: a string replacement would interpret $& and friends
// inside the minified bundle and corrupt the JavaScript.
html = html.replace('</body>', () => `${inline}</body>`);
writeFileSync(join(dist, 'index.html'), html);
rmSync(assetsDir, { recursive: true, force: true });
console.log(`Single-file build: dist/index.html (${html.length} bytes), inlined ${jsFile}${cssFile ? ' + ' + cssFile : ''}`);
