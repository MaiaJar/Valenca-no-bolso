/**
 * Pages per place (ADR 0038): each place of the waste collection table gets a
 * page with its collection days and the health unit that carries its name.
 * Tested in tests/neighbourhood.test.ts.
 */
import { fold } from './waste';

export function placeSlug(place: string): string {
  return fold(place)
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** "ESF Cambota", "EAP Passagem", "Subunidade Carambita" -> the place they are named after. */
export function unitPlace(name: string): string {
  return name.replace(/^(ESF|EAP|Subunidade)\s+/i, '').trim();
}

/** Health units named after the place (exact name, accents and case ignored). */
export function unitsFor<T extends { name: string }>(place: string, units: T[]): T[] {
  return units.filter((u) => /^(ESF|EAP|Subunidade)\s/i.test(u.name) && fold(unitPlace(u.name)) === fold(place));
}
