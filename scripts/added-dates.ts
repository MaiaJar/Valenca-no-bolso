/**
 * When each data file first entered the repository (ADR 0048), for "Novidades
 * no site" on the home page. Reads git history once and writes
 * site/.generated/added.json ({ "data/events/x.json": "2026-12-05" }).
 * A shallow clone has no history: then the file is empty and the strip hides.
 *   tsx scripts/added-dates.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = new URL('../site/.generated/added.json', import.meta.url);
mkdirSync(new URL('.', out), { recursive: true });

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: new URL('..', import.meta.url), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

/** Parses `git log --diff-filter=A --name-only --format=@%cs`; the oldest add wins. */
export function parseAdds(log: string): Record<string, string> {
  const added: Record<string, string> = {};
  let date = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('@')) date = line.slice(1).trim();
    else if (line.trim() && date) added[line.trim()] = date; // log is newest first, so later lines overwrite with older dates
  }
  return added;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let added: Record<string, string> = {};
  try {
    if (git(['rev-parse', '--is-shallow-repository']).trim() === 'true') {
      console.warn('added-dates: shallow clone, no history; "Novidades" will be hidden');
    } else {
      added = parseAdds(git(['log', '--diff-filter=A', '--name-only', '--format=@%cs', '--', 'data/']));
    }
  } catch (e) {
    console.warn(`added-dates: git not available (${(e as Error).message}); "Novidades" will be hidden`);
  }
  writeFileSync(out, JSON.stringify(added));
  console.log(`added-dates: ${Object.keys(added).length} data files dated`);
}
