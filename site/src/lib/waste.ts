/** Helpers for the waste collection page. Tested in tests/waste.test.ts. */
import type { WasteCollection } from '../schemas/waste';

export const DAY_LABELS: Record<string, string> = {
  segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta', quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo',
};
export const SHIFT_LABELS: Record<string, string> = {
  manha: 'Manhã', tarde: 'Tarde', noite: 'Noite', distritos: 'Distritos', dia: 'Durante o dia',
};

export interface PlaceSchedule {
  place: string;
  /** "segunda" -> ["manha", "noite"] */
  days: { day: string; shifts: string[] }[];
}

export function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** One entry per place, with every day and shift it appears in, A to Z. */
export function byPlace(data: WasteCollection): PlaceSchedule[] {
  const map = new Map<string, Map<string, string[]>>();
  for (const d of data.days) {
    for (const s of d.shifts) {
      for (const place of s.places) {
        const days = map.get(place) ?? new Map<string, string[]>();
        days.set(d.day, [...(days.get(d.day) ?? []), s.shift]);
        map.set(place, days);
      }
    }
  }
  const order: string[] = data.days.map((d) => d.day);
  return [...map.entries()]
    .map(([place, days]) => ({
      place,
      days: [...days.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([day, shifts]) => ({ day, shifts })),
    }))
    .sort((a, b) => a.place.localeCompare(b.place, 'pt-BR'));
}
