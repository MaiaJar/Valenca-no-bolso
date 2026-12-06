/** One .ics file per session of each agenda event (ADR 0044). */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { icsFile, itemFile, sessionItem } from '../../lib/calendar-file';

export const getStaticPaths = (async () => {
  const events = (await getCollection('events')).map((e) => e.data);
  return events.flatMap((event) =>
    event.sessions.map((session) => ({
      params: { file: itemFile(event.slug, session.date, session.time).replace(/\.ics$/, '') },
      props: { item: sessionItem(event, session) },
    })),
  );
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsFile([props.item]), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
