/** Helpers for the Turismo page (ADR 0062). Tested in tests/tourism.test.ts. */

/** Order of the districts on the page: the town first, then Conservatória, which gets most visitors. */
export const DISTRICT_ORDER = ['Valença (sede)', 'Conservatória', 'Barão de Juparanã', 'Santa Isabel do Rio Preto', 'Pentagna', 'Parapeúna'];

export function districtSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\(sede\)/, '')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * The contact text of the Prefeitura's page mixes phones, notes and
 * WhatsApp marks: "(24) 2453-1995", "(21) 98817-0747 (whatsapp)",
 * "5524981335085 (whatsapp)", "2198053-6554". Returns the first phone as a
 * tel: link when it has a DDD, plus whether it was marked as WhatsApp.
 */
export function contactPhone(text: string): { label: string; href: string; whatsapp: boolean } | null {
  const whatsapp = /whats/i.test(text);
  const m = text.match(/(?:\+?55\s?)?\(?(\d{2})\)?\s?(9?\d{4})-?(\d{4})/);
  if (!m) return null;
  const [, ddd, first, last] = m;
  return { label: `(${ddd}) ${first}-${last}`, href: `tel:+55${ddd}${first}${last}`, whatsapp };
}

/** "@conta" -> Instagram link. */
export function instagramUrl(handle: string): string | null {
  const m = handle.trim().match(/^@?([A-Za-z0-9._]{2,30})$/);
  return m ? `https://www.instagram.com/${m[1]}/` : null;
}

export function siteUrl(text: string): string {
  return /^https?:\/\//i.test(text) ? text : `https://${text}`;
}
