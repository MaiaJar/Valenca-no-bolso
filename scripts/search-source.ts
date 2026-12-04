/**
 * Builds the copy of the site that Pagefind indexes.
 *
 * Astro writes HTML without whitespace between tags, so text in neighbouring
 * elements (a tile title and its description, a table cell and the next one)
 * reaches the search index glued together: "postos192", "2025R$ 395,0".
 * Pagefind reads text exactly as the HTML has it, so the excerpts show the
 * glued words.
 *
 * Adding spaces to the real pages could open visible gaps between inline
 * elements, so this script writes a separate copy with a space between every
 * pair of adjacent tags, and Pagefind indexes that copy instead. The pages
 * people see are untouched. See ADR 0028.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

/**
 * Tags whose text Pagefind runs into the next element's text: inline tags,
 * plus a few block-ish ones it does not split on (dt/dd, table cells).
 * Pagefind already separates the other blocks (p, li, h2, div...) and ends
 * them with a period. A space before a closing tag would cost that period,
 * so a space goes only between one element's end and the next one's start.
 */
const GLUING =
  'a|abbr|b|bdi|cite|code|data|dd|dt|em|i|kbd|label|mark|q|s|small|span|strong|sub|summary|sup|td|th|time|u';
const AFTER_GLUING_END = new RegExp(`(</(?:${GLUING})>)(?=<[a-z])`, 'g');
const BEFORE_GLUING_START = new RegExp(`(</[a-z][a-z0-9]*>)(?=<(?:${GLUING})[\\s>])`, 'g');

/** Puts one space where two elements' texts would otherwise touch. */
export function spaceTags(html: string): string {
  return html.replace(AFTER_GLUING_END, '$1 ').replace(BEFORE_GLUING_START, '$1 ');
}

function* htmlFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'pagefind') yield* htmlFiles(path);
    } else if (entry.name.endsWith('.html')) {
      yield path;
    }
  }
}

function main(): void {
  const [site = 'site/dist', out = 'site/.search-source'] = process.argv.slice(2);
  rmSync(out, { recursive: true, force: true });
  let count = 0;
  for (const file of htmlFiles(site)) {
    const target = join(out, relative(site, file));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, spaceTags(readFileSync(file, 'utf8')));
    count += 1;
  }
  console.log(`search-source: ${count} pages copied with spaced tags to ${out}`);
}

if (process.argv[1]?.endsWith('search-source.ts')) main();
