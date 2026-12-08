/**
 * Validates every file in data/opportunities against the data contract.
 * File-level rules (not expressible inside one record) are checked here:
 *  - file name must equal `<slug>.json`
 *  - slugs must be unique
 *  - shortLinks must be unique and must not clash with a page of the site
 * Exit code 1 on any problem, so CI blocks the merge.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { OpportunitySchema } from '../site/src/schemas/opportunity.ts';
import { PhotosSchema } from '../site/src/schemas/photo.ts';
import { ContactsSchema } from '../site/src/schemas/contacts.ts';
import { WasteCollectionSchema } from '../site/src/schemas/waste.ts';
import { FinancesSchema } from '../site/src/schemas/finances.ts';
import { WeatherAlertsSchema } from '../site/src/schemas/weather-alerts.ts';
import { FinancesNeighboursSchema } from '../site/src/schemas/finances-neighbours.ts';
import { LawSchema } from '../site/src/schemas/law.ts';
import { PharmacyDutySchema } from '../site/src/schemas/pharmacy-duty.ts';
import { LawQuestionsSchema } from '../site/src/schemas/law-questions.ts';

const DIR = new URL('../data/opportunities/', import.meta.url).pathname;
const PHOTOS = new URL('../data/photos.json', import.meta.url).pathname;
const PHOTO_DIR = new URL('../site/src/assets/photos/', import.meta.url).pathname;
const PAGES_DIR = new URL('../site/src/pages/', import.meta.url).pathname;

/** First path segments already taken by pages of the site (oportunidades, sobre, og...). */
async function reservedSegments(): Promise<Set<string>> {
  const names = (await readdir(PAGES_DIR)).filter((n) => !n.startsWith('['));
  return new Set([...names.map((n) => n.replace(/\.[a-z]+$/, '')), '_astro', 'favicon']);
}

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

/** Telefones e endereços (ADR 0018). */
export async function validateContacts(): Promise<string[]> {
  const file = new URL('../data/contacts.json', import.meta.url).pathname;
  const result = ContactsSchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `contacts.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateOpportunities(dir = DIR): Promise<string[]> {
  const { errors, ids: photoIds } = await validatePhotos();
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
  const slugs = new Set<string>();
  const shortLinks = new Map<string, string>();
  const reserved = await reservedSegments();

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
    for (const short of result.data.shortLinks) {
      if (reserved.has(short)) errors.push(`${file}: short link "${short}" clashes with a page of the site`);
      const owner = shortLinks.get(short);
      if (owner) errors.push(`${file}: short link "${short}" is already used by ${owner}`);
      shortLinks.set(short, file);
    }
  }
  return errors;
}

export async function validateWaste(): Promise<string[]> {
  const file = new URL('../data/waste-collection.json', import.meta.url).pathname;
  const result = WasteCollectionSchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `waste-collection.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateFinances(): Promise<string[]> {
  const file = new URL('../data/finances.json', import.meta.url).pathname;
  const result = FinancesSchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `finances.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateHolidays(): Promise<string[]> {
  const { HolidaysSchema } = await import('../site/src/schemas/holidays.ts');
  const result = HolidaysSchema.safeParse(JSON.parse(await readFile(new URL('../data/holidays.json', import.meta.url), 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `holidays.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateTenders(): Promise<string[]> {
  const { TendersSchema } = await import('../site/src/schemas/tenders.ts');
  const result = TendersSchema.safeParse(JSON.parse(await readFile(new URL('../data/licitacoes.json', import.meta.url), 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `licitacoes.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateRecentContracts(): Promise<string[]> {
  const { RecentContractsSchema } = await import('../site/src/schemas/recent-contracts.ts');
  const result = RecentContractsSchema.safeParse(JSON.parse(await readFile(new URL('../data/contratos-recentes.json', import.meta.url), 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `contratos-recentes.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateNeighbours(): Promise<string[]> {
  const file = new URL('../data/finances-neighbours.json', import.meta.url).pathname;
  const result = FinancesNeighboursSchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `finances-neighbours.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateWeatherAlerts(): Promise<string[]> {
  const file = new URL('../data/weather-alerts.json', import.meta.url).pathname;
  const result = WeatherAlertsSchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `weather-alerts.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateBoletimSource(): Promise<string[]> {
  const { BoletimSourceSchema } = await import('../site/src/schemas/boletim-source.ts');
  const data = BoletimSourceSchema.safeParse(JSON.parse(await readFile(new URL('../data/boletim-source.json', import.meta.url), 'utf8')));
  if (!data.success) return data.error.issues.map((i) => `boletim-source.json: ${i.path.join('.')}: ${i.message}`);
  return data.data.latest.date > data.data.checkedAt ? ['boletim-source.json: latest.date is after checkedAt'] : [];
}

export async function validateSchools(): Promise<string[]> {
  const { SchoolsSchema } = await import('../site/src/schemas/schools.ts');
  const file = new URL('../data/schools.json', import.meta.url);
  const raw = await readFile(file, 'utf8').catch(() => null);
  if (raw === null) return []; // before the first run of the "Escolas" workflow
  const result = SchoolsSchema.safeParse(JSON.parse(raw));
  if (!result.success) return result.error.issues.map((i) => `schools.json: ${i.path.join('.')}: ${i.message}`);
  const ids = result.data.schools.map((s) => s.inep);
  return new Set(ids).size === ids.length ? [] : ['schools.json: repeated INEP code'];
}

export async function validateHealth(): Promise<string[]> {
  const { HealthSchema } = await import('../site/src/schemas/health.ts');
  const raw = await readFile(new URL('../data/health.json', import.meta.url), 'utf8').catch(() => null);
  if (raw === null) return []; // before the first run of the "Saúde (CNES)" workflow
  const result = HealthSchema.safeParse(JSON.parse(raw));
  if (!result.success) return result.error.issues.map((i) => `health.json: ${i.path.join('.')}: ${i.message}`);
  const ids = result.data.services.map((s) => s.cnes);
  return new Set(ids).size === ids.length ? [] : ['health.json: repeated CNES code'];
}

export async function validatePharmacies(): Promise<string[]> {
  const { PharmaciesSchema } = await import('../site/src/schemas/pharmacies.ts');
  const raw = await readFile(new URL('../data/pharmacies.json', import.meta.url), 'utf8');
  const result = PharmaciesSchema.safeParse(JSON.parse(raw));
  return result.success ? [] : result.error.issues.map((i) => `pharmacies.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateCityNews(): Promise<string[]> {
  const { CityNewsSchema } = await import('../site/src/schemas/city-news.ts');
  const raw = await readFile(new URL('../data/city-news.json', import.meta.url), 'utf8').catch(() => null);
  if (raw === null) return [];
  const result = CityNewsSchema.safeParse(JSON.parse(raw));
  return result.success ? [] : result.error.issues.map((i) => `city-news.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateColleges(): Promise<string[]> {
  const { CollegesSchema } = await import('../site/src/schemas/colleges.ts');
  const raw = await readFile(new URL('../data/colleges.json', import.meta.url), 'utf8').catch(() => null);
  if (raw === null) return []; // before the first run of the "Faculdades" workflow
  const result = CollegesSchema.safeParse(JSON.parse(raw));
  return result.success ? [] : result.error.issues.map((i) => `colleges.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateTourism(): Promise<string[]> {
  const { TourismSchema } = await import('../site/src/schemas/tourism.ts');
  const raw = await readFile(new URL('../data/tourism.json', import.meta.url), 'utf8').catch(() => null);
  if (raw === null) return []; // before the first run of the "Turismo" workflow
  const result = TourismSchema.safeParse(JSON.parse(raw));
  return result.success ? [] : result.error.issues.map((i) => `tourism.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateWhereTo(): Promise<string[]> {
  const { WhereToSchema } = await import('../site/src/schemas/where-to.ts');
  const result = WhereToSchema.safeParse(JSON.parse(await readFile(new URL('../data/where-to.json', import.meta.url), 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `where-to.json: ${i.path.join('.')}: ${i.message}`);
}

export async function validateLaws(): Promise<string[]> {
  const dir = new URL('../data/laws/', import.meta.url).pathname;
  const errors: string[] = [];
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.json'))) {
    const result = LawSchema.safeParse(JSON.parse(await readFile(join(dir, name), 'utf8')));
    if (!result.success) errors.push(...result.error.issues.map((i) => `laws/${name}: ${i.path.join('.')}: ${i.message}`));
    else if (`${result.data.slug}.json` !== name) errors.push(`laws/${name}: slug "${result.data.slug}" does not match the file name`);
  }
  return errors;
}

export async function validatePharmacyDuty(): Promise<string[]> {
  const file = new URL('../data/pharmacy-duty.json', import.meta.url).pathname;
  const result = PharmacyDutySchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  return result.success ? [] : result.error.issues.map((i) => `pharmacy-duty.json: ${i.path.join('.')}: ${i.message}`);
}

/** Every question cites articles that exist in data/laws. */
export async function validateLawQuestions(): Promise<string[]> {
  const file = new URL('../data/law-questions.json', import.meta.url).pathname;
  if (!existsSync(file)) return [];
  const result = LawQuestionsSchema.safeParse(JSON.parse(await readFile(file, 'utf8')));
  if (!result.success) return result.error.issues.map((i) => `law-questions.json: ${i.path.join('.')}: ${i.message}`);
  const dir = new URL('../data/laws/', import.meta.url).pathname;
  const known = new Set<string>();
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.json'))) {
    const law = JSON.parse(await readFile(join(dir, name), 'utf8'));
    for (const a of law.articles) known.add(`${law.slug}/${a.id}`);
  }
  return result.data.questions.flatMap((q) =>
    q.cites.filter((c) => !known.has(`${c.law}/${c.article}`)).map((c) => `law-questions.json: ${q.id} cites ${c.law}/${c.article}, which does not exist`),
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = [...(await validateOpportunities()), ...(await validateContacts()), ...(await validateWaste()), ...(await validateFinances()), ...(await validateLaws()), ...(await validateLawQuestions()), ...(await validatePharmacyDuty()), ...(await validateWeatherAlerts()), ...(await validateNeighbours()), ...(await validateHolidays()), ...(await validateTenders()), ...(await validateRecentContracts()), ...(await validateBoletimSource()), ...(await validateSchools()), ...(await validateHealth()), ...(await validateCityNews()), ...(await validatePharmacies()), ...(await validateColleges()), ...(await validateTourism()), ...(await validateWhereTo())];
  if (errors.length) {
    console.error(`✗ ${errors.length} problem(s) in data/:\n  ` + errors.join('\n  '));
    process.exit(1);
  }
  console.log('✓ data/ is valid (opportunities, photos, contacts, waste collection, finances and laws)');
}
