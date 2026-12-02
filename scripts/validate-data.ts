/**
 * Validates every file in data/opportunities against the data contract.
 * File-level rules (not expressible inside one record) are checked here:
 *  - file name must equal `<slug>.json`
 *  - slugs must be unique
 * Exit code 1 on any problem, so CI blocks the merge.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { OpportunitySchema } from '../site/src/schemas/opportunity.ts';
import { PhotosSchema } from '../site/src/schemas/photo.ts';

const DIR = new URL('../data/opportunities/', import.meta.url).pathname;
const PHOTOS = new URL('../data/photos.json', import.meta.url).pathname;
const PHOTO_DIR = new URL('../site/src/assets/photos/', import.meta.url).pathname;

/** Photos: contract (author + license) and the image file must exist. */
export async function validatePhotos(): Promise<{ errors: string[]; ids: Set<string> }> {
  const errors: string[] = [];
  const result = PhotosSchema.safeParse(JSON.parse(await readFile(PHOTOS, 'utf8')));
  if (!result.success) {
    for (const issue of result.error.issues) errors.push(`photos.json: ${issue.path.join('.')}: ${issue.message}`);
    return { errors, ids: new Set() };
  }
  for (const p of result.data) {
    if (!existsSync(join(PHOTO_DIR, p.file))) errors.push(`photos.json: "${p.id}" points to a missing file ${p.file}`);
  }
  return { errors, ids: new Set(result.data.map((p) => p.id)) };
}

export async function validateOpportunities(dir = DIR): Promise<string[]> {
  const { errors, ids: photoIds } = await validatePhotos();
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
    if (result.data.photo && !photoIds.has(result.data.photo)) {
      errors.push(`${file}: photo "${result.data.photo}" is not in data/photos.json`);
    }
    slugs.add(slug);
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = await validateOpportunities();
  if (errors.length) {
    console.error(`✗ ${errors.length} problem(s) in data/:\n  ` + errors.join('\n  '));
    process.exit(1);
  }
  console.log('✓ data/ is valid (opportunities and photos)');
}
