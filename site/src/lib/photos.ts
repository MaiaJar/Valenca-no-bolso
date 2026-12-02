/**
 * Resolves a photo id to its metadata (data/photos.json) and its image file
 * (site/src/assets/photos/), so Astro can resize and convert it at build time.
 * A missing photo returns undefined and the page falls back to a solid band.
 */
import type { ImageMetadata } from 'astro';
import rawPhotos from '../../../data/photos.json';
import { PhotosSchema, licenseLabel, type Photo } from '../schemas/photo';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.{jpg,jpeg,png,webp}', { eager: true });
const photos = PhotosSchema.parse(rawPhotos);

export type ResolvedPhoto = Photo & { image: ImageMetadata; creditLine: string };

export function getPhoto(id: string | undefined): ResolvedPhoto | undefined {
  if (!id) return undefined;
  const meta = photos.find((p) => p.id === id);
  if (!meta) return undefined;
  const image = files[`../assets/photos/${meta.file}`]?.default;
  if (!image) return undefined;
  return { ...meta, image, creditLine: meta.license === 'unverified' ? `Foto: ${meta.credit}` : `Foto: ${meta.credit} (${licenseLabel[meta.license]})` };
}
