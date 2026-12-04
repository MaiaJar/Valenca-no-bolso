/**
 * Data contract for "Telefones e endereços" (data/contacts.json, ADR 0018).
 * Curated by hand from official sources; every group points to one source,
 * with the date of the document and the day it was checked.
 * Only institutions: no names of office holders (they change and are not
 * what people need to find the place).
 */
import { z } from 'zod';
import { todayInValenca } from '../lib/dates';

const text = z.string().trim().min(1);
const isoDate = z.iso.date();
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
/** "(24) 3524-0050", "153", "192" */
const phone = z.string().regex(/^(\(\d{2}\) \d{4,5}-\d{4}|\d{3})$/);

export const ContactEntrySchema = z.object({
  name: text,
  address: text.optional(),
  phones: z.array(z.object({ number: phone, label: text.optional() })).default([]),
  /** Extension on the Prefeitura's central number. */
  extensions: z.array(z.string().regex(/^\d{4}$/)).default([]),
  emails: z.array(z.email()).default([]),
  note: text.optional(),
});

export const ContactsSchema = z
  .object({
    schemaVersion: z.literal(1),
    /** Central number of the Prefeitura, for the extensions. */
    central: phone,
    sources: z
      .array(
        z.object({
          id: slug,
          label: text,
          url: z.url({ protocol: /^https$/ }).optional(),
          /** Date printed on the document. */
          documentDate: isoDate.optional(),
          checkedAt: isoDate,
          note: text.optional(),
        }),
      )
      .min(1),
    groups: z
      .array(
        z.object({
          id: slug,
          title: text,
          intro: text.optional(),
          sourceId: slug,
          entries: z.array(ContactEntrySchema).min(1),
        }),
      )
      .min(1),
  })
  .superRefine((c, ctx) => {
    const ids = new Set(c.sources.map((s) => s.id));
    c.sources.forEach((s, i) => {
      if (!s.url && !s.note) ctx.addIssue({ code: 'custom', path: ['sources', i, 'note'], message: 'a source without url needs a note' });
      if (s.checkedAt > todayInValenca()) ctx.addIssue({ code: 'custom', path: ['sources', i, 'checkedAt'], message: 'checkedAt is in the future' });
    });
    c.groups.forEach((g, i) => {
      if (!ids.has(g.sourceId)) ctx.addIssue({ code: 'custom', path: ['groups', i, 'sourceId'], message: `unknown source ${g.sourceId}` });
      g.entries.forEach((e, j) => {
        if (!e.phones.length && !e.extensions.length && !e.emails.length && !e.address) {
          ctx.addIssue({ code: 'custom', path: ['groups', i, 'entries', j], message: 'entry has no way to reach it' });
        }
      });
    });
  });

export type Contacts = z.infer<typeof ContactsSchema>;
