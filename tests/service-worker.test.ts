import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESSENTIAL_PAGES, precacheList } from '../scripts/build-sw.ts';

test('the phone keeps the essential pages, styles, scripts and woff2 fonts, not photos', () => {
  const files = [
    ...ESSENTIAL_PAGES.map((p) => `${p}index.html`),
    'pergunte/codigo-de-posturas/art-18/index.html',
    '_astro/site.abc.css',
    '_astro/page.def.js',
    '_astro/font.ghi.woff2',
    '_astro/font.ghi.woff',
    '_astro/praca.jkl.webp',
    'manifest.webmanifest',
    'icons/icon-192.png',
  ];
  const list = precacheList(files);
  for (const p of ESSENTIAL_PAGES) assert.ok(list.includes(p), p);
  assert.ok(list.includes('_astro/site.abc.css') && list.includes('_astro/font.ghi.woff2'));
  assert.ok(!list.some((f) => f.endsWith('.webp') || f.endsWith('.woff') || f.includes('art-18')));
});

test('the manifest uses paths relative to the site, so it works on any base path', () => {
  const manifest = JSON.parse(readFileSync(new URL('../site/public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable'));
  for (const i of manifest.icons) assert.ok(!i.src.startsWith('/'));
});

test('search works offline: index and page excerpts kept, law articles left for later', async () => {
  const { searchPrecache, isLawArticle } = await import('../scripts/build-sw.ts');
  const files = [
    'pagefind/pagefind.js',
    'pagefind/pagefind-entry.json',
    'pagefind/pagefind-worker.js',
    'pagefind/pagefind.pt-br_9c.pf_meta',
    'pagefind/pagefind-ui.js',
    'pagefind/wasm.pt-br.pagefind',
    'pagefind/wasm.unknown.pagefind',
    'pagefind/index/pt-br_1.pf_index',
    'pagefind/filter/pt-br_2.pf_filter',
    'pagefind/fragment/pt-br_a.pf_fragment',
    'pagefind/fragment/pt-br_b.pf_fragment',
  ];
  const urls: Record<string, string> = {
    'pagefind/fragment/pt-br_a.pf_fragment': '/valenca-no-bolso/farmacias/',
    'pagefind/fragment/pt-br_b.pf_fragment': '/valenca-no-bolso/pergunte/lei-organica/art-12/',
  };
  const list = searchPrecache(files, (f) => urls[f] ?? '');
  for (const f of ['pagefind/pagefind.js', 'pagefind/pagefind-worker.js', 'pagefind/pagefind.pt-br_9c.pf_meta', 'pagefind/pagefind-entry.json', 'pagefind/wasm.pt-br.pagefind', 'pagefind/index/pt-br_1.pf_index', 'pagefind/filter/pt-br_2.pf_filter', 'pagefind/fragment/pt-br_a.pf_fragment']) {
    assert.ok(list.includes(f), f);
  }
  assert.ok(!list.includes('pagefind/fragment/pt-br_b.pf_fragment'));
  assert.ok(!list.includes('pagefind/pagefind-ui.js') && !list.includes('pagefind/wasm.unknown.pagefind'));
  assert.ok(isLawArticle('/valenca-no-bolso/pergunte/codigo-de-posturas/art-18/'));
  assert.ok(!isLawArticle('/valenca-no-bolso/pergunte/codigo-de-posturas/'));
});
