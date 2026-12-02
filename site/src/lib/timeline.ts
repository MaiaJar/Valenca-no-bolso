/**
 * State of each timeline step on a given day (Valença time, see dates.ts).
 *  done     the step's last day has passed
 *  now      today is within the step
 *  next     the first future step, highlighted only when nothing is happening "now"
 *  upcoming later steps
 *  undated  date not published yet
 */
import type { Opportunity } from '../schemas/opportunity';

export type Step = Opportunity['timeline'][number];
export type StepState = 'done' | 'now' | 'next' | 'upcoming' | 'undated';

export function timelineStates(steps: Step[], today: string): StepState[] {
  const states: StepState[] = steps.map((s) => {
    if (s.start === null) return 'undated';
    const end = s.end ?? s.start;
    if (end < today) return 'done';
    if (s.start <= today) return 'now';
    return 'upcoming';
  });
  if (!states.includes('now')) {
    const i = states.indexOf('upcoming');
    if (i >= 0) states[i] = 'next';
  }
  return states;
}
