/**
 * "Fim de ano em Valença" (ADR 0057): the four days people ask about between
 * Christmas and New Year, and the window of the agenda shown with them.
 * Tested in tests/year-end.test.ts.
 */

/** The season a date belongs to: from July on it is this year's, before July last year's. */
export function seasonYear(today: string): number {
  const year = Number(today.slice(0, 4));
  return Number(today.slice(5, 7)) >= 7 ? year : year - 1;
}

/** 24/12, 25/12, 31/12 of the season year and 01/01 of the next. */
export function keyDays(year: number): { date: string; label: string }[] {
  return [
    { date: `${year}-12-24`, label: 'Véspera de Natal' },
    { date: `${year}-12-25`, label: 'Natal' },
    { date: `${year}-12-31`, label: 'Véspera de Ano Novo' },
    { date: `${year + 1}-01-01`, label: 'Ano Novo' },
  ];
}

/** Agenda window: 15/12 to 06/01 (Dia de Reis, when the Christmas programmes end). */
export function seasonWindow(year: number): { from: string; to: string } {
  return { from: `${year}-12-15`, to: `${year + 1}-01-06` };
}
