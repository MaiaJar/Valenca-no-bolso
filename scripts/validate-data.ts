/**
 * Validates every file in data/opportunities against the data contract.
 * File-level rules (not expressible inside one record) are checked here:
 *  - file name must equal `<slug>.json`
 *  - slugs must be unique
 * Exit code 1 on any problem, so CI blocks the merge.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { OpportunitySchema } from '../site/src/schemas/opportunity.ts';

const DIR = new URL('../data/opportunities/', import.meta.url).pathname;

export async function validateOpportunities(dir = DIR): Promise<string[]> {
  const errors: string[] = [];
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
  const slugs = new Set<string>();

  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(dir, file), 'utf8'));
    } catch (e) {
      errors.push(`${file}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    const result = OpportunitySchema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`${file}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
      }
      continue;
    }
    const { slug } = result.data;
    if (`${slug}.json` !== file) errors.push(`${file}: slug "${slug}" must match the file name`);
    if (slugs.has(slug)) errors.push(`${file}: duplicated slug "${slug}"`);
    slugs.add(slug);
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = await validateOpportunities();
  if (errors.length) {
    console.error(`✗ ${errors.length} problem(s) in data/opportunities:\n  ` + errors.join('\n  '));
    process.exit(1);
  }
  console.log('✓ data/opportunities is valid');
}
