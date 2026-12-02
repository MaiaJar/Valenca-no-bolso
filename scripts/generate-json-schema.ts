/**
 * Exports the Zod contract as JSON Schema (schemas/opportunity.schema.json)
 * so non-TypeScript consumers (Python pipelines) can validate drafts.
 * `--check` fails if the committed file is out of date (used in CI).
 * Note: cross-field rules from superRefine (sourceId references, dates)
 * are not representable in JSON Schema; the CI validator still enforces them.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import { OpportunitySchema } from '../site/src/schemas/opportunity.ts';

const OUT = new URL('../schemas/opportunity.schema.json', import.meta.url).pathname;
const schema = z.toJSONSchema(OpportunitySchema, { io: 'input', unrepresentable: 'any' });
const json = JSON.stringify(
  { $id: 'opportunity.schema.json', title: 'Opportunity', ...schema },
  null,
  2,
) + '\n';

if (process.argv.includes('--check')) {
  const current = await readFile(OUT, 'utf8').catch(() => '');
  if (current !== json) {
    console.error('✗ schemas/opportunity.schema.json is outdated. Run: npm run schema:generate');
    process.exit(1);
  }
  console.log('✓ JSON Schema is up to date');
} else {
  await writeFile(OUT, json);
  console.log('✓ wrote schemas/opportunity.schema.json');
}
