/**
 * "Novidades no site" (ADR 0048): what entered the site recently, from the
 * date each data file was first committed (scripts/added-dates.ts).
 * Pure, tested in tests/news.test.ts.
 */
export interface NewsData {
  agenda: { date: string; title: string; slug: string }[];
  opportunities: { date: string; title: string; slug: string }[];
  boletim: { date: string; edition: number }[];
  laws: { date: string }[];
  /** Open purchases by the day proposals started (ADR 0051); the browser drops those already closed. */
  tenders: { date: string; closes: string; title: string }[];
}

export function newsData(
  added: Record<string, string>,
  input: {
    events: { slug: string; title: string; sessions: { date: string }[] }[];
    opportunities: { slug: string; title: string }[];
    editions: { edition: number }[];
    lawFiles: string[];
    tenders?: { opens: string | null; closes: string; object: string; buyer: string }[];
  },
  today: string,
): NewsData {
  const at = (path: string) => added[path];
  return {
    agenda: input.events
      .filter((e) => at(`data/events/${e.slug}.json`) && e.sessions.some((s) => s.date >= today))
      .map((e) => ({ date: at(`data/events/${e.slug}.json`), title: e.title, slug: e.slug })),
    opportunities: input.opportunities
      .filter((o) => at(`data/opportunities/${o.slug}.json`))
      .map((o) => ({ date: at(`data/opportunities/${o.slug}.json`), title: o.title, slug: o.slug })),
    boletim: input.editions
      .filter((e) => at(`data/boletim/${e.edition}.json`))
      .map((e) => ({ date: at(`data/boletim/${e.edition}.json`), edition: e.edition })),
    laws: input.lawFiles.filter((f) => at(f)).map((f) => ({ date: at(f) })),
    tenders: (input.tenders ?? [])
      .filter((t) => t.opens)
      .map((t) => ({ date: t.opens!.slice(0, 10), closes: t.closes, title: `${t.object.split(/[,.;]/)[0].slice(0, 70)} (${t.buyer})` })),
  };
}

/** The first day of the window that ends today: "the last 7 days" is today and the 6 before. */
export function windowStart(today: string, days = 7): string {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}
