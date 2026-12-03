import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { OpportunitySchema } from './schemas/opportunity';
import { BusLineSchema } from './schemas/bus';
import { MunicipalBusLineSchema } from './schemas/bus-municipal';
import { AnnualEventSchema, EventSchema } from './schemas/event';
import { BoletimEditionSchema } from './schemas/boletim';

// Data lives outside the site (../data) so pipelines and the site share it.
const opportunities = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/opportunities', import.meta.url) }),
  schema: OpportunitySchema,
});

const bus = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/bus', import.meta.url) }),
  schema: BusLineSchema,
});

const events = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/events', import.meta.url) }),
  schema: EventSchema,
});

const annualEvents = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/events-annual', import.meta.url) }),
  schema: AnnualEventSchema,
});

const boletim = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/boletim', import.meta.url) }),
  schema: BoletimEditionSchema,
});

const busMunicipal = defineCollection({
  loader: glob({ pattern: '*.json', base: new URL('../../data/bus-municipal', import.meta.url) }),
  schema: MunicipalBusLineSchema,
});

export const collections = { opportunities, bus, busMunicipal, events, annualEvents, boletim };
