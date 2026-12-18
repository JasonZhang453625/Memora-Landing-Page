import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const dist = new URL('../dist/', import.meta.url);
const page = await readFile(new URL('index.html', dist), 'utf8');
const version = page.match(/data-fallback-version="([\d.]+)"/)?.[1];
const sheet = page.match(/<link rel="stylesheet" href="\/([^"]+)">/);
if (!version || !sheet) throw Error('Missing release version or stylesheet in dist/index.html');

// A file:// page cannot load Astro's module graph. Ship the same React entry as
// one local script instead, including the UI SDK's dynamically imported modules.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'tsx',
    contents: `
      import {createRoot} from 'react-dom/client';
      import Landing from './src/components/Landing';
      createRoot(document.getElementById('app')).render(<Landing fallbackVersion="${version}" />);
    `,
  },
  bundle: true,
  jsx: 'automatic',
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const css = await readFile(new URL(sheet[1], dist), 'utf8');
const head = page.slice(0, page.indexOf('<body>')).replace(sheet[0], () => '<style>' + css + '</style>');
const js = outputFiles[0].text.replaceAll('</script', '<\\/script');
let html = head + '<body><div id="app"></div><script>' + js + '</script></body></html>';
const types = { webp: 'image/webp', svg: 'image/svg+xml' };
for (const path of new Set(html.match(/(?<![\w.])\/images\/[\w/-]+\.(?:webp|svg)/g))) {
  const bytes = await readFile(new URL(path.slice(1), dist));
  const uri = 'data:' + types[path.split('.').at(-1)] + ';base64,' + bytes.toString('base64');
  html = html.replaceAll('"' + path + '"', '"' + uri + '"').replaceAll('(' + path + ')', '(' + uri + ')');
}
html = html.replaceAll('"/privacy/"', '"https://memora.wang/privacy/"');
if (/(?:["'(])\/(?:images|_astro)\//.test(html)) throw Error('Incomplete asset export');
const license = await readFile(new URL('LICENSE.liquid-glass.txt', dist), 'utf8');
await writeFile(new URL('article-hub-landing.html', dist), html + '\n<!--\n' + license + '-->\n');
