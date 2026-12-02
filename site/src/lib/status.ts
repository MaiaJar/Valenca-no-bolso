/**
 * Effective status of an opportunity on a given day.
 * Rules, in order:
 *  1. "draft" and "closed" set by hand always win (places can run out before the deadline).
 *  2. closesAt in the past  -> "closed".
 *  3. opensAt in the future -> "upcoming".
 *  4. otherwise "open" (an "upcoming" whose opening day arrived becomes "open").
 * The site is rebuilt every day (deploy.yml schedule) so pages follow the dates.
 */
import type { Opportunity } from '../schemas/opportunity';

export type Status = Opportunity['status'];

export function effectiveStatus(
  o: Pick<Opportunity, 'status' | 'registration'>,
  today: string,
): Status {
  if (o.status === 'draft' || o.status === 'closed') return o.status;
  const { opensAt, closesAt } = o.registration;
  if (closesAt && closesAt < today) return 'closed';
  if (opensAt && opensAt > today) return 'upcoming';
  return 'open';
}
