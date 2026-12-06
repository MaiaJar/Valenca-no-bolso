/**
 * Writes site/dist/sw.js (ADR 0025): the service worker from
 * scripts/sw-template.js with the list of files to keep on the phone and a
 * version that changes whenever any of them changes.
 *   tsx scripts/build-sw.ts [distDir]
 */
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Pages that should open without internet even if never visited. */
export const ESSENTIAL_PAGES = [
  '',
  'telefones/',
  'chuva/',
  'farmacias/',
  'coleta/',
  'onibus/',
  'oportunidades/',
  'agenda/',
  'dinheiro/',
  'pergunte/',
  'leis/',
  'busca/',
  'instalar/',
  'offline/',
  'sobre/',
  'privacidade/',
];

/**
 * Font files for other alphabets (Thai, Vietnamese, extended Latin...). The
 * browser only asks for them when a page has one of those letters, so they are
 * saved when used instead of at install (ADR 0041).
 */
export const isOtherScriptFont = (f: string) =>
  /-(latin-ext|cyrillic|cyrillic-ext|greek|greek-ext|vietnamese|thai|math|symbols)-[\w.-]*\.woff2$/.test(f);

/** Styles, scripts and fonts the pages need; photos are saved when seen. */
export function precacheList(files: string[]): string[] {
  const assets = files.filter((f) => f.startsWith('_astro/') && /\.(css|js|woff2)$/.test(f) && !isOtherScriptFont(f));
  const extra = ['manifest.webmanifest', 'favicon.svg', 'header-art.webp', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
  const pages = ESSENTIAL_PAGES.filter((p) => files.includes(`${p}index.html`));
  return [...pages, ...extra.filter((f) => files.includes(f)), ...assets.sort()];
}

/** Law articles: about 1,800 small pages, saved only when they come up in a search online. */
export const isLawArticle = (url: string) => /\/pergunte\/[^/]+\/art-[^/]+\/?$/.test(url);
/** Place pages (ADR 0038): about 110, saved as they are visited, like law articles. */
export const isPlacePage = (url: string) => /\/bairros\/[^/]+\/?$/.test(url);

/**
 * The search files kept on the phone (ADR 0030): Pagefind's script, its
 * language module, the index and filters, and the excerpts of every page
 * except the law articles. `fragmentUrl` says which page an excerpt file
 * belongs to.
 */
export function searchPrecache(files: string[], fragmentUrl: (file: string) => string): string[] {
  const core = files.filter(
    (f) =>
      f === 'pagefind/pagefind.js' ||
      f === 'pagefind/pagefind-worker.js' ||
      /^pagefind\/[\w.-]+\.pf_meta$/.test(f) ||
      f === 'pagefind/pagefind-entry.json' ||
      /^pagefind\/wasm\.(?!unknown)[\w-]+\.pagefind$/.test(f) ||
      /^pagefind\/(index|filter)\//.test(f),
  );
  const excerpts = files.filter((f) => f.startsWith('pagefind/fragment/') && !isLawArticle(fragmentUrl(f)) && !isPlacePage(fragmentUrl(f)));
  return [...core.sort(), ...excerpts.sort()];
}

/** Reads the page URL inside a Pagefind excerpt file (gzip with a short signature before the JSON). */
async function readFragmentUrl(dist: string, file: string): Promise<string> {
  const text = gunzipSync(await readFile(join(dist, file))).toString('utf8');
  return JSON.parse(text.slice(text.indexOf('{'))).url as string;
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
  const urls = new Map<string, string>();
  for (const f of files.filter((f) => f.startsWith('pagefind/fragment/'))) urls.set(f, await readFragmentUrl(dist, f));
  const list = [...precacheList(files), ...searchPrecache(files, (f) => urls.get(f) ?? '')];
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
