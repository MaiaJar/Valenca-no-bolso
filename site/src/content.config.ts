import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { OpportunitySchema } from './schemas/opportunity';

// Data lives outside the site (../data) so pipelines and the site share it.
const opportunities = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/opportunities', import.meta.url) }),
  schema: OpportunitySchema,
});

export const collections = { opportunities };
