import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../config/site';
import { GAMES } from '../data/games';
import { formatDate } from '../lib/format';

/** Full Markdown corpus for retrieval pipelines: game facts plus every guide. */
export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL(SITE.url);
  const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  const games = GAMES.map((g) =>
    [
      `## ${g.title} for Couples`,
      `URL: ${new URL(`/games/${g.slug}/`, base)}`,
      '',
      g.intro,
      '',
      `Players: 2 · Time: ${g.minutes} · Best for: ${g.bestFor}`,
      '',
      ...g.howTo.map((s, i) => `${i + 1}. ${s}`),
      '',
      ...g.faq.flatMap((f) => [`Q: ${f.question}`, `A: ${f.answer}`, '']),
    ].join('\n'),
  );

  const guides = posts.map((p) =>
    [
      `## ${p.data.title}`,
      `URL: ${new URL(`/blog/${p.id}/`, base)}`,
      `Published: ${formatDate(p.data.pubDate)}`,
      '',
      `Summary: ${p.data.tldr}`,
      '',
      p.body ?? '',
      '',
      ...p.data.faq.flatMap((f) => [`Q: ${f.question}`, `A: ${f.answer}`, '']),
    ].join('\n'),
  );

  const url = (path: string) => new URL(path, base).toString();
  const body = [
    `# ${SITE.name}: full content`,
    '',
    `> ${SITE.description}`,
    '',
    `Key hubs: couple games (${url('/games/couple-games/')}), love games (${url('/games/love-games/')}), full catalog (${url('/games/')}).`,
    '',
    '# Games',
    '',
    ...games,
    '# Guides',
    '',
    ...guides,
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
