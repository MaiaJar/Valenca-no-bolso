/** Formats an ISO date (YYYY-MM-DD) as DD/MM/YYYY without timezone surprises. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Map link built from the address. A link, not an embed: no third-party cookies on our page. */
export function mapUrl(address: string, city: string, state: string): string {
  const q = encodeURIComponent(`${address}, ${city} - ${state}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

/** Joins the configured base path with a site-relative path. */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

export const organizerRole: Record<string, string> = {
  organizer: 'Realização',
  sponsor: 'Patrocínio',
  support: 'Apoio',
  institutional: 'Articulação institucional',
};

export const statusLabel: Record<string, string> = {
  open: 'Inscrições abertas',
  upcoming: 'Inscrições em breve',
  closed: 'Inscrições encerradas',
  draft: 'Rascunho',
};
