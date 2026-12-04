/**
 * Link preview image (Open Graph, 1200x630 PNG) generated at build time.
 * satori turns a small element tree into SVG; resvg turns the SVG into PNG.
 * No external service and no runtime cost: the PNG is a static file.
 * Colors come from the same palette as the theme the opportunity uses.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { Opportunity } from '../schemas/opportunity';

const require = createRequire(import.meta.url);
const font = (pkg: string) => readFile(require.resolve(pkg));

const palettes = {
  base: { bg: '#2b1a12', panel: '#3a2519', ink: '#ffffff', soft: '#e3d6c6', hl: '#e3b04b', line: '#4a3428' },
  gamer: { bg: '#1a1033', panel: '#2a1b52', ink: '#ffffff', soft: '#d6cef5', hl: '#b8f24a', line: '#4a3690' },
} as const;

// Minimal hyperscript helper so the tree stays readable without JSX.
type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: Array<Node | string>): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children },
});

export async function renderOgImage(o: Opportunity, statusText: string): Promise<Buffer> {
  const p = palettes[o.theme];
  const displayFamily = o.theme === 'gamer' ? 'Chakra Petch' : 'Schibsted Grotesk';
  const title = o.question ? `${o.title}: ${o.question}` : o.title;
  const stats = o.highlights.slice(0, 2);

  // Everything sits in a centered 600px column: WhatsApp on desktop crops the
  // image to a center square, so the title must survive that crop.
  const tree = h(
    'div',
    {
      width: 1200, height: 630, boxSizing: 'border-box', padding: '48px 300px',
      background: p.bg, color: p.ink, flexDirection: 'column', justifyContent: 'space-between',
      alignItems: 'center', textAlign: 'center', fontFamily: 'Schibsted Grotesk',
    },
    h('div', { fontSize: 26, color: p.soft, fontFamily: 'Schibsted Grotesk', fontWeight: 800 }, 'Valença no Bolso'),
    h(
      'div',
      { flexDirection: 'column', alignItems: 'center' },
      h('div', { fontSize: title.length > 40 ? 50 : 60, fontWeight: 700, fontFamily: displayFamily, lineHeight: 1.05, justifyContent: 'center', textAlign: 'center' }, title),
      h('div', { fontSize: 26, color: p.hl, fontWeight: 700, marginTop: 20 }, statusText),
    ),
    h(
      'div',
      { borderTop: `3px dashed ${p.line}`, paddingTop: 18, gap: 56, justifyContent: 'center', width: '100%' },
      ...stats.map((s) =>
        h('div', { flexDirection: 'column', alignItems: 'center' },
          h('div', { fontSize: 44, fontWeight: 700, color: p.hl, fontFamily: displayFamily, lineHeight: 1.1 }, s.value),
          h('div', { fontSize: 20, color: p.soft }, s.label),
        ),
      ),
    ),
  );

  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Schibsted Grotesk', data: await font('@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-400-normal.woff'), weight: 400 },
      { name: 'Schibsted Grotesk', data: await font('@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-800-normal.woff'), weight: 800 },
      { name: 'Schibsted Grotesk', data: await font('@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-700-normal.woff'), weight: 700 },
      { name: 'Chakra Petch', data: await font('@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff'), weight: 700 },
    ],
  });
  return new Resvg(svg).render().asPng();
}


/** Preview for a main page: the illustration, the page title and one line (ADR 0027). */
export async function renderPageOgImage(title: string, line: string): Promise<Buffer> {
  // Read from the project, not relative to this file: the build bundles this module elsewhere.
  const candidates = ['site/src/assets/og/art.png', 'src/assets/og/art.png'];
  const { existsSync } = await import('node:fs');
  const artPath = candidates.find((c) => existsSync(c));
  if (!artPath) throw new Error('og art.png not found');
  const art = await readFile(artPath);
  const src = `data:image/png;base64,${art.toString('base64')}`;
  const p = palettes.base;
  const tree = h(
    'div',
    {
      width: 1200, height: 630, boxSizing: 'border-box', padding: '36px 250px 44px',
      background: '#341a0b', color: p.ink, flexDirection: 'column', justifyContent: 'space-between',
      alignItems: 'center', textAlign: 'center', fontFamily: 'Schibsted Grotesk',
    },
    { type: 'img', props: { src, width: 330, height: 309, style: { display: 'flex' } } } as unknown as Node,
    h(
      'div',
      { flexDirection: 'column', alignItems: 'center' },
      h('div', { fontSize: title.length > 22 ? 54 : 64, fontWeight: 800, lineHeight: 1.05, justifyContent: 'center' }, title),
      h('div', { fontSize: 26, color: p.soft, marginTop: 14, justifyContent: 'center' }, line),
      h('div', { fontSize: 22, color: p.hl, fontWeight: 700, marginTop: 18 }, 'Valença no Bolso'),
    ),
  );
  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Schibsted Grotesk', data: await font('@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-400-normal.woff'), weight: 400 },
      { name: 'Schibsted Grotesk', data: await font('@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-700-normal.woff'), weight: 700 },
      { name: 'Schibsted Grotesk', data: await font('@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-800-normal.woff'), weight: 800 },
    ],
  });
  return new Resvg(svg).render().asPng();
}
