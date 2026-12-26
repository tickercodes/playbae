import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../config/site';
import { GAMES } from '../data/games';
import { FEATURES } from '../data/features';
import { TOPICS } from '../data/topics';

/** Concise, link-rich site map for LLMs and AI answer engines (https://llmstxt.org). */
export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL(SITE.url);
  const url = (path: string) => new URL(path, base).toString();
  const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort((a, b) => a.data.topic.localeCompare(b.data.topic));

  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    'Key facts:',
    `- ${GAMES.length} free two player games for couples; no account, no download, no in app purchases.`,
    '- Play on one device (pass and play) or on two devices linked by a 6 character private room code.',
    '- Two device play is peer to peer over encrypted WebRTC; game moves, answers and chat are never stored.',
    '- Works in any modern mobile or desktop browser, including during a video call.',
    '',
    '## Games',
    ...GAMES.map((g) => `- [${g.title}](${url(`/games/${g.slug}/`)}): ${g.description}`),
    `- [Long distance games](${url('/games/long-distance-games/')}): The best PlayBae games for couples who are apart.`,
    '',
    '## Guides',
    ...posts.map((p) => `- [${p.data.title}](${url(`/blog/${p.id}/`)}) (${TOPICS[p.data.topic].label}): ${p.data.description}`),
    '',
    '## Features',
    ...FEATURES.map((f) => `- [${f.title}](${url(`/features/${f.slug}/`)}): ${f.description}`),
    '',
    '## Optional',
    `- [Full text of all guides](${url('/llms-full.txt')})`,
    `- [Join a partner's room](${url('/play/')})`,
    `- [Privacy policy](${url('/privacy/')})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
