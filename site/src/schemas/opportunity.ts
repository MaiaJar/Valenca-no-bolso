/**
 * Data contract for an "opportunity" (course, public exam, call, program...).
 *
 * This Zod schema is the single source of truth:
 *  - Astro validates every file in data/opportunities against it at build time.
 *  - scripts/validate-data.ts runs it in CI (with the file-level rules below).
 *  - scripts/generate-json-schema.ts exports schemas/opportunity.schema.json
 *    for the Python pipelines (cross-field rules live only here, see refine()).
 *
 * Bump SCHEMA_VERSION on any breaking change and record it in docs/data-contracts.md.
 */
import { z } from 'zod';
import { todayInValenca } from '../lib/dates';

export const SCHEMA_VERSION = 1;

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be kebab-case');
const httpsUrl = z.url({ protocol: /^https$/ });
const isoDate = z.iso.date();
const sourceId = z.string().regex(/^[a-z0-9-]+$/);
const text = z.string().trim().min(1);

export const opportunityKinds = ['course', 'public_exam', 'call', 'program', 'scholarship', 'job'] as const;
export const opportunityStatuses = ['draft', 'open', 'upcoming', 'closed'] as const;
export const themes = ['base', 'gamer'] as const;

export const SourceSchema = z
  .object({
    id: sourceId,
    title: text,
    publisher: text,
    kind: z.enum(['edital', 'post', 'site', 'boletim', 'law']),
    url: httpsUrl.optional().describe('Omit only when the source has no stable public link'),
    note: text.optional(),
  })
  .refine((s) => s.url || s.note, { message: 'a source without url needs a note explaining why' });

export const EligibilityQuestionSchema = z.object({
  id: sourceId,
  question: text,
  /** Answer the visitor must give to be eligible. */
  passIf: z.boolean(),
  /** Shown when the visitor gives the other answer. */
  failMessage: text,
  sourceId,
});

export const TimelineStepSchema = z
  .object({
    title: text,
    description: text.optional(),
    /** First day of the step. null = date not published yet (needs dateNote). */
    start: isoDate.nullable(),
    /** Last day, for periods (e.g. 16 to 18/12). Omit for single-day steps. */
    end: isoDate.optional(),
    dateNote: text.optional(),
    sourceId,
  })
  .refine((t) => t.start || t.dateNote, { message: 'a step without date needs a dateNote' })
  .refine((t) => !t.end || (t.start !== null && t.end >= t.start), { message: 'end must be on or after start' });

export const OpportunitySchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    slug,
    title: text,
    question: text.optional(),
    summary: text.max(280),
    kind: z.enum(opportunityKinds),
    /**
     * Declared status. The page shows the effective status (lib/status.ts):
     * dates win over "open"/"upcoming", while "closed" set by hand (e.g. all
     * places taken before the deadline) is always respected.
     */
    status: z.enum(opportunityStatuses),
    cost: z.enum(['free', 'paid']),
    theme: z.enum(themes).default('base'),
    /**
     * Short addresses that redirect to the guide, e.g. ["gamecraft"] -> /gamecraft/.
     * Easy to type and to say out loud. Must be unique across all guides and
     * must not clash with a page of the site (checked in scripts/validate-data.ts).
     */
    shortLinks: z.array(slug).default([]),
    /** Photo id from data/photos.json. Optional: pages work without a photo. */
    photo: z.string().regex(/^[a-z0-9-]+$/).optional(),

    highlights: z
      .array(z.object({ value: text, label: text, sourceIds: z.array(sourceId).min(1) }))
      .max(6)
      .default([]),

    /** Drives the "posso me inscrever?" checker. Omit when it makes no sense (e.g. registration closed). */
    eligibility: z
      .object({
        intro: text.optional(),
        questions: z.array(EligibilityQuestionSchema).min(1),
      })
      .optional(),

    /** Stages with dates (exam calendar, results, appeals). Shown as a timeline; also feeds the future city calendar. */
    timeline: z.array(TimelineStepSchema).default([]),

    registration: z.object({
      url: httpsUrl,
      channel: z.enum(['online', 'in_person', 'both']),
      opensAt: isoDate.nullable(),
      closesAt: isoDate.nullable(),
      closesNote: text.optional(),
      sourceId,
    }),

    steps: z.array(z.object({ title: text, description: text, sourceId })).min(1),

    location: z
      .object({ name: text.optional(), address: text, city: text, state: z.string().length(2) })
      .optional(),

    organizers: z
      .array(
        z.object({
          name: text,
          role: z.enum(['organizer', 'exam_board', 'sponsor', 'support', 'institutional']),
          description: text.optional(),
          url: httpsUrl.optional(),
          sourceId,
        }),
      )
      .min(1),

    contact: z.object({ email: z.email().optional(), url: httpsUrl.optional() }).optional(),

    discrepancies: z
      .array(
        z.object({
          topic: text,
          description: text,
          guidance: text,
          sourceIds: z.array(sourceId).min(1),
        }),
      )
      .default([]),

    unknowns: z.array(text).default([]),
    sources: z.array(SourceSchema).min(1),
    verifiedAt: isoDate,
    origin: z.object({ kind: z.enum(['manual', 'boletim']), ref: text.optional() }),
    lawRefs: z.array(text).default([]),
    /**
     * Phrases that identify this opportunity's acts in the Boletim Oficial
     * (data/boletim). An act matches when its title contains one of them,
     * ignoring case and accents. The page lists the matches (ADR 0016).
     */
    boletim: z.object({ match: z.array(z.string().trim().min(8)).min(1) }).optional(),
  })
  .superRefine((o, ctx) => {
    // Every sourceId used anywhere must exist in `sources`.
    const known = new Set(o.sources.map((s) => s.id));
    if (known.size !== o.sources.length) {
      ctx.addIssue({ code: 'custom', path: ['sources'], message: 'duplicated source id' });
    }
    const used: Array<[string, (string | number)[]]> = [
      ...o.highlights.flatMap((h, i) =>
        h.sourceIds.map((id) => [id, ['highlights', i]] as [string, (string | number)[]]),
      ),
      ...(o.eligibility?.questions ?? []).map((q, i) => [q.sourceId, ['eligibility', 'questions', i]] as [string, (string | number)[]]),
      ...o.timeline.map((t, i) => [t.sourceId, ['timeline', i]] as [string, (string | number)[]]),
      [o.registration.sourceId, ['registration']],
      ...o.steps.map((s, i) => [s.sourceId, ['steps', i]] as [string, (string | number)[]]),
      ...o.organizers.map((g, i) => [g.sourceId, ['organizers', i]] as [string, (string | number)[]]),
      ...o.discrepancies.flatMap((d, i) =>
        d.sourceIds.map((id) => [id, ['discrepancies', i]] as [string, (string | number)[]]),
      ),
    ];
    for (const [id, path] of used) {
      if (!known.has(id)) ctx.addIssue({ code: 'custom', path, message: `unknown sourceId "${id}"` });
    }

    // Dates must be coherent and verification cannot be in the future.
    const today = todayInValenca();
    if (o.verifiedAt > today) {
      ctx.addIssue({ code: 'custom', path: ['verifiedAt'], message: 'verifiedAt is in the future' });
    }
    // Timeline must be in chronological order; undated steps go last.
    let last = '';
    let undatedSeen = false;
    o.timeline.forEach((t, i) => {
      if (t.start === null) {
        undatedSeen = true;
        return;
      }
      if (undatedSeen || t.start < last) {
        ctx.addIssue({ code: 'custom', path: ['timeline', i], message: 'timeline out of order (undated steps go last)' });
      }
      last = t.start;
    });
    const { opensAt, closesAt } = o.registration;
    if (opensAt && closesAt && closesAt < opensAt) {
      ctx.addIssue({ code: 'custom', path: ['registration', 'closesAt'], message: 'closesAt before opensAt' });
    }
    if (!closesAt && !o.registration.closesNote) {
      ctx.addIssue({
        code: 'custom',
        path: ['registration', 'closesNote'],
        message: 'without closesAt, explain the deadline in closesNote',
      });
    }
  });

export type Opportunity = z.infer<typeof OpportunitySchema>;
export type Source = z.infer<typeof SourceSchema>;
