import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atomFeed, escapeXml } from '../site/src/lib/feed.ts';

test('an Atom feed with escaped text, the newest date as updated', () => {
  const xml = atomFeed({
    title: 'Boletim Oficial de Valença',
    subtitle: 'Edições & atos',
    pageUrl: 'https://x/boletim/',
    feedUrl: 'https://x/boletim/feed.xml',
    entries: [
      { id: 'https://x/boletim/#ed-2171', title: 'nº 2171', url: 'https://x/boletim/#ed-2171', updated: '2026-12-03', summary: 'Leis <e> decretos', html: '<p>Lei "4.070"</p>' },
      { id: 'https://x/boletim/#ed-2170', title: 'nº 2170', url: 'https://x/boletim/#ed-2170', updated: '2026-12-01', summary: 'Compras' },
    ],
  });
  assert.match(xml, /^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www.w3.org\/2005\/Atom"/);
  assert.match(xml, /<subtitle>Edições &amp; atos<\/subtitle>/);
  assert.match(xml, /<summary>Leis &lt;e&gt; decretos<\/summary>/);
  assert.match(xml, /<content type="html">&lt;p&gt;Lei &quot;4.070&quot;&lt;\/p&gt;<\/content>/);
  assert.equal((xml.match(/<updated>2026-12-03T12:00:00Z<\/updated>/g) ?? []).length, 2);
  assert.equal(escapeXml(`a'b`), 'a&apos;b');
});
