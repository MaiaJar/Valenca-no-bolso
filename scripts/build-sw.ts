/**
 * Writes site/dist/sw.js (ADR 0025): the service worker from
 * scripts/sw-template.js with the list of files to keep on the phone and a
 * version that changes whenever any of them changes.
 *   tsx scripts/build-sw.ts [distDir]
 */
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Pages that should open without internet even if never visited. */
export const ESSENTIAL_PAGES = [
  '',
  'telefones/',
  'farmacias/',
  'coleta/',
  'onibus/',
  'oportunidades/',
  'agenda/',
  'dinheiro/',
  'pergunte/',
  'leis/',
  'instalar/',
  'offline/',
  'sobre/',
  'privacidade/',
];

/** Styles, scripts and fonts the pages need; photos are saved when seen. */
export function precacheList(files: string[]): string[] {
  const assets = files.filter((f) => f.startsWith('_astro/') && /\.(css|js|woff2)$/.test(f));
  const extra = ['manifest.webmanifest', 'favicon.svg', 'header-art.webp', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
  const pages = ESSENTIAL_PAGES.filter((p) => files.includes(`${p}index.html`));
  return [...pages, ...extra.filter((f) => files.includes(f)), ...assets.sort()];
}

async function walk(dir: string, root = dir): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full, root)));
    else out.push(relative(root, full).split('\\').join('/'));
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = process.argv[2] ?? new URL('../site/dist', import.meta.url).pathname;
  if (!existsSync(dist)) throw new Error(`${dist} not found: build the site first`);
  const files = await walk(dist);
  const list = precacheList(files);
  const missing = ESSENTIAL_PAGES.filter((p) => !list.includes(p));
  if (missing.length) throw new Error(`essential pages missing from the build: ${missing.join(', ')}`);
  const hash = createHash('sha256');
  for (const f of list) hash.update(f).update(await readFile(join(dist, f === '' || f.endsWith('/') ? `${f}index.html` : f)));
  const template = await readFile(new URL('./sw-template.js', import.meta.url), 'utf8');
  const sw = template
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__PRECACHE__', JSON.stringify(list));
  await writeFile(join(dist, 'sw.js'), sw);
  console.log(`sw.js: ${list.length} files kept on the phone`);
}
