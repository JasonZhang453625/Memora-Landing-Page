import { readFile, writeFile } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
let html = await readFile(new URL('index.html', dist), 'utf8');
const types = { webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };
for (const path of new Set(html.match(/\/images\/ocean\/[\w-]+\.(?:webp|svg|woff2)/g))) {
  const bytes = await readFile(new URL(path.slice(1), dist));
  html = html.replaceAll(path, 'data:' + types[path.split('.').at(-1)] + ';base64,' + bytes.toString('base64'));
}
const film = await readFile(new URL('images/ocean/dive.mp4', dist));
const standalone = html.replace(/data-src="\/images\/ocean\/dive.mp4"\s*>/, '>' + film.toString('base64'))
  .replaceAll('href="/privacy/"', 'href="https://memora.wang/privacy/"');
if (/(?:src=|href=|url\()["']\/images\/ocean\//.test(standalone) || !standalone.includes('id="ocean-mp4"')) throw Error('Incomplete asset export');
const credits = await readFile(new URL('images/ocean/credits.txt', dist), 'utf8');
await writeFile(new URL('article-hub-landing.html', dist), standalone + '\n<!--\n' + credits + '-->\n');
