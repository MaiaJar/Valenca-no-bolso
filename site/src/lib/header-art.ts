/**
 * The header landscape (ADR 0026): the church-and-coffee illustration in the
 * middle, with its mountains and the stripes of its leaf carried on to both
 * sides. Layer heights and colours were measured on the illustration's edge,
 * so the shapes leave it where they are drawn. Built once as one wide SVG;
 * on narrow screens the sides are cropped and the centre stays.
 */
export const VIEW_W = 2400;
export const VIEW_H = 160;
const ART_RATIO = 829 / 776; // header-art.webp, width / height
export const ART_H = VIEW_H * 1.0;
export const ART_W = ART_H * ART_RATIO;
export const ART_X = (VIEW_W - ART_W) / 2;
export const ART_Y = VIEW_H * 0.05;

const OLIVE = { y: 0.27, c: '#33391d' }; // mountain behind the church
const FIELD = { y: 0.5, c: '#1d2a16' }; // dark green running down into the striped leaf
const STRIPES = [
  { y: 0.605, t: 0.013, c: '#4a4a27' },
  { y: 0.625, t: 0.012, c: '#74643a' },
  { y: 0.652, t: 0.013, c: '#4b4d28' },
  { y: 0.684, t: 0.016, c: '#4b4b26' },
  { y: 0.724, t: 0.008, c: '#4a4b26' },
  { y: 0.775, t: 0.007, c: '#4a4d29' },
];

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
// Whole units across, one decimal down: at the sizes the header is drawn, finer
// numbers are invisible but made up most of every page's weight (ADR 0041).
const fx = (n: number) => String(Math.round(n));
const f = (n: number) => String(Math.round(n * 10) / 10);
/** Points joined with implicit line-tos: "M x y x y ..." */
const poly = (pts: string[]) => pts.join(' ');

function ridge(x0: number, x1: number, y: number, amp: number, period: number, phase: number): string {
  const pts = [`${fx(x0)} ${VIEW_H}`, `${fx(x0)} ${f(y)}`];
  const n = 36;
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const s = Math.abs(x - x0) / Math.abs(x1 - x0);
    pts.push(`${fx(x)} ${f(y + ease(s * 3) * amp * Math.sin((2 * Math.PI * Math.abs(x - x0)) / period + phase))}`);
  }
  pts.push(`${fx(x1)} ${VIEW_H}`);
  return `M${poly(pts)}Z`;
}

/** A stripe leaves the leaf at its measured height, curves up like the leaf tip, then fans out in one long shared wave. */
function stripe(x0: number, x1: number, s0: (typeof STRIPES)[number], k: number, period: number): string {
  const n = 40;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const s = Math.abs(x - x0) / Math.abs(x1 - x0);
    const spread = 1 + 2.2 * ease(s * 1.4);
    const y0 = ART_Y + 0.6 * ART_H + (s0.y - 0.6) * ART_H * spread;
    const rise = -ease(s * 2) * ART_H * 0.1;
    const wave = ease(s * 1.5) * ART_H * 0.05 * Math.sin((2 * Math.PI * Math.abs(x - x0)) / period + 0.6 + k * 0.18);
    const th = s0.t * ART_H * (1 + 1.3 * ease(s * 1.2));
    top.push(`${fx(x)} ${f(y0 + rise + wave - th / 2)}`);
    bottom.push(`${fx(x)} ${f(y0 + rise + wave + th / 2)}`);
  }
  return `M${poly([...top, ...bottom.reverse()])}Z`;
}

export interface Shape {
  d: string;
  fill: string;
  /** Stripes fade in as they leave the illustration. */
  fade?: 'left' | 'right';
}

export function landscape(): Shape[] {
  const mid = VIEW_W / 2;
  const shapes: Shape[] = [];
  for (const [x1, side] of [
    [VIEW_W, 'right'],
    [0, 'left'],
  ] as const) {
    const period = Math.max(380, Math.abs(x1 - mid) * 0.9);
    const phase = side === 'left' ? 0.8 : 0;
    shapes.push({ d: ridge(mid, x1, ART_Y + OLIVE.y * ART_H, VIEW_H * 0.07, period * 0.7, 0.3 + phase), fill: OLIVE.c });
    shapes.push({ d: ridge(mid, x1, ART_Y + FIELD.y * ART_H, VIEW_H * 0.05, period * 0.8, 1.4 + phase), fill: FIELD.c });
    STRIPES.forEach((s, k) => shapes.push({ d: stripe(mid, x1, s, k, period), fill: s.c, fade: side }));
  }
  return shapes;
}
