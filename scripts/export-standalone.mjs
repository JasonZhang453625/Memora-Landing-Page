import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const dist = new URL('../dist/', import.meta.url);
const page = await readFile(new URL('index.html', dist), 'utf8');
const version = page.match(/data-fallback-version="([\d.]+)"/)?.[1];
const sheet = page.match(/<link rel="stylesheet" href="\/([^"]+)">/);
if (!version || !sheet) throw Error('Missing release version or stylesheet in dist/index.html');

const css = await readFile(new URL(sheet[1], dist), 'utf8');
const license = await readFile(new URL('LICENSE.liquid-glass.txt', dist), 'utf8');
const types = { webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg' };

// file:// cannot load Astro's module graph. Bundle the same interactive React
// entry points with their assets, including the optional score.
async function exportHtml(component, name) {
  const solo = component === 'Demo';
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
        import {createRoot} from 'react-dom/client';
        import Entry from './src/components/${component}';
        createRoot(document.getElementById('app')).render(<Entry ${solo ? '' : 'fallbackVersion="' + version + '"'} />);
      `,
    },
    bundle: true,
    jsx: 'automatic',
    write: false,
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const head = solo
    ? '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Memora · 记忆助理互动短片</title><style>' + css + 'body{background:#fff}#app .keynote{width:100%;min-height:100dvh;border-radius:0}#app .theater{min-height:100dvh}</style></head>'
    : page.slice(0, page.indexOf('<body>')).replace(sheet[0], () => '<style>' + css + '</style>');
  const js = outputFiles[0].text.replaceAll('</script', '<\\/script');
  let html = head + '<body><div id="app"></div><script>' + js + '</script></body></html>';
  for (const path of new Set(html.match(/(?<![\w.])\/images\/[\w/-]+\.(?:webp|svg|mp3)/g))) {
    const bytes = await readFile(new URL(path.slice(1), dist));
    const uri = 'data:' + types[path.split('.').at(-1)] + ';base64,' + bytes.toString('base64');
    html = html.replaceAll('"' + path + '"', '"' + uri + '"').replaceAll('(' + path + ')', '(' + uri + ')');
  }
  html = html.replaceAll('"/privacy/"', '"https://memora.wang/privacy/"');
  if (/(?:["'(])\/(?:images|_astro)\//.test(html)) throw Error('Incomplete asset export');
  await writeFile(new URL(name, dist), html + '\n<!--\n' + license + '-->\n');
}

await exportHtml('Landing', 'article-hub-landing.html');
await exportHtml('Demo', 'memora-demo.html');
