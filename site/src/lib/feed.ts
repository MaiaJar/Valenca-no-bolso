/**
 * Atom feeds (ADR 0045): follow the Boletim and the opportunities in a feed
 * reader, with no account, e-mail or tracking. Pure, tested in
 * tests/feed.test.ts.
 */

export interface FeedEntry {
  /** Stable, unique and never reused. */
  id: string;
  title: string;
  url: string;
  /** YYYY-MM-DD */
  updated: string;
  summary: string;
  /** Optional HTML body (escaped into the feed). */
  html?: string;
}

export interface Feed {
  title: string;
  subtitle: string;
  /** The page this feed follows. */
  pageUrl: string;
  feedUrl: string;
  entries: FeedEntry[];
}

export function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

const stamp = (date: string) => `${date}T12:00:00Z`;

export function atomFeed(feed: Feed): string {
  const updated = feed.entries.map((e) => e.updated).sort().at(-1) ?? '1970-01-01';
  const entries = feed.entries.map(
    (e) => `  <entry>
    <id>${escapeXml(e.id)}</id>
    <title>${escapeXml(e.title)}</title>
    <link rel="alternate" type="text/html" href="${escapeXml(e.url)}"/>
    <updated>${stamp(e.updated)}</updated>
    <summary>${escapeXml(e.summary)}</summary>${e.html ? `\n    <content type="html">${escapeXml(e.html)}</content>` : ''}
  </entry>`,
  );
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="pt-BR">
  <id>${escapeXml(feed.feedUrl)}</id>
  <title>${escapeXml(feed.title)}</title>
  <subtitle>${escapeXml(feed.subtitle)}</subtitle>
  <link rel="self" type="application/atom+xml" href="${escapeXml(feed.feedUrl)}"/>
  <link rel="alternate" type="text/html" href="${escapeXml(feed.pageUrl)}"/>
  <updated>${stamp(updated)}</updated>
  <author><name>Valença no Bolso</name></author>
${entries.join('\n')}
</feed>
`;
}
