/**
 * Data contract for photos (data/photos.json).
 * A photo is only published with author and license: the project never uses
 * an image it has no right to use (see docs/adr/0010-photos-with-license.md).
 */
import { z } from 'zod';

/**
 * 'unverified': author unknown (e.g. found reposted on Pinterest). Allowed only as a
 * temporary choice of the maintainer; the credit says so and the photo should be
 * replaced by an own or licensed one (see ADR 0010).
 */
export const photoLicenses = ['own', 'permission', 'cc0', 'cc-by', 'cc-by-sa', 'public-domain', 'unverified'] as const;

export const licenseLabel: Record<(typeof photoLicenses)[number], string> = {
  own: 'foto do projeto',
  permission: 'uso autorizado pelo autor',
  cc0: 'CC0',
  'cc-by': 'CC BY',
  'cc-by-sa': 'CC BY-SA',
  'public-domain': 'domínio público',
  unverified: 'autor não identificado',
};

export const PhotoSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    /** File name inside site/src/assets/photos/ (jpg, png or webp, at least 1600px wide for full-width use). */
    file: z.string().regex(/^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/),
    /** Describes the image for people who cannot see it. */
    alt: z.string().trim().min(8),
    place: z.string().trim().min(1),
    credit: z.string().trim().min(1),
    license: z.enum(photoLicenses),
    sourceUrl: z.url({ protocol: /^https$/ }).optional(),
    /** CSS object-position when the photo is cropped (e.g. "50% 30%"). */
    focus: z.string().regex(/^\d{1,3}% \d{1,3}%$/).default('50% 50%'),
  })
  .refine((p) => p.license === 'own' || p.license === 'unverified' || p.sourceUrl, {
    message: 'photos that are not the project’s own need sourceUrl (where the license or permission can be checked)',
  });

export const PhotosSchema = z.array(PhotoSchema).superRefine((list, ctx) => {
  const ids = new Set<string>();
  list.forEach((p, i) => {
    if (ids.has(p.id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: `duplicated photo id "${p.id}"` });
    ids.add(p.id);
  });
});

export type Photo = z.infer<typeof PhotoSchema>;
