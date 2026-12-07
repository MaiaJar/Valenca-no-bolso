/**
 * Accessibility check on the built site (run after `npm run build`).
 * Serves site/dist with `astro preview`, opens each page in light and dark mode
 * with Chrome and runs axe-core (WCAG 2.2 AA). Exit 1 on any violation.
 * Optional: SCREENSHOTS=dir saves screenshots for visual review.
 */
import { createServer } from 'node:http';
import { join, normalize, extname } from 'node:path';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:4321/valenca-no-bolso';
const PAGES = ['/', '/oportunidades/', '/oportunidades/gamecraft-valenca-2026/', '/oportunidades/concurso-professores-valenca-2026/', '/oportunidades/pss-educacao-valenca-2027/', '/privacidade/', '/sobre/', '/onibus/', '/agenda/', '/agenda/calendario/', '/boletim/', '/boletim/o-que-e/', '/farmacias/', '/busca/', '/leis/', '/telefones/', '/telefones/imprimir/', '/coleta/', '/dinheiro/', '/pergunte/', '/instalar/', '/pedir-informacao/', '/chuva/', '/chegou/', '/licitacoes/', '/contratos/', '/feriados/', '/escolas/', '/saude/', '/faculdades/', '/turismo/', '/onde-resolver/', '/emprego/', '/fim-de-ano/', '/bairros/', '/bairros/cambota/', '/offline/', '/pergunte/codigo-de-posturas/', '/pergunte/codigo-de-posturas/art-18/', '/404.html'];
const shots = process.env.SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });

// Minimal static server for site/dist mounted at the GitHub Pages base path.
const DIST = new URL('../site/dist/', import.meta.url).pathname;
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png',
};
const server = createServer(async (req, res) => {
  let path = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/^\/valenca-no-bolso/, '');
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join(DIST, normalize(path)));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(4321);
const axe = await readFile(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
});
let failures = 0;
try {
  for (const scheme of ['light', 'dark'] as const) {
    for (const [vw, vh, name] of [[390, 844, 'mobile'], [1280, 900, 'desktop']] as const) {
      const page = await browser.newPage({ viewport: { width: vw, height: vh }, colorScheme: scheme });
      for (const path of PAGES) {
        await page.goto(BASE + path, { waitUntil: 'networkidle' });
        await page.addScriptTag({ content: axe });
        const res = await page.evaluate(async () =>
          // @ts-expect-error injected global
          axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }),
        );
        for (const v of res.violations) {
          failures++;
          console.error(`✗ [${scheme}/${name}] ${path} ${v.id}: ${v.help}`);
          for (const n of v.nodes.slice(0, 3)) console.error('    ', n.target.join(' '), n.failureSummary?.split('\n')[1] ?? '');
        }
        if (shots) {
          const slug = path.replaceAll('/', '_') || '_';
          await page.screenshot({ path: `${shots}/${scheme}-${name}${slug}.png`, fullPage: true });
        }
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
if (failures) process.exit(1);
console.log('✓ no accessibility violations found');
