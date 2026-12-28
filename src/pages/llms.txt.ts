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
    `- ${GAMES.length} free couple games and love games online for two players; no account, no download, no in app purchases.`,
    '- Play on one device (pass and play) or on two devices linked by a 6 character private room code.',
    '- Two device play is peer to peer over encrypted WebRTC; game moves, answers and chat are never stored.',
    '- Works in any modern mobile or desktop browser, including during a video call.',
    '',
    '## Couple games & love games (keyword hubs)',
    `- [Couple games online](${url('/games/couple-games/')}): Free two-player couple games by type, FAQs and starters.`,
    `- [Love games for couples](${url('/games/love-games/')}): Romantic quizzes, 36 Questions, flirty prompts and more.`,
    `- [All couple games](${url('/games/')}): Full catalog of ${GAMES.length} games.`,
    `- [Long distance games](${url('/games/long-distance-games/')}): Best picks when partners are in different cities.`,
    '',
    '## Games',
    ...GAMES.map((g) => `- [${g.title}](${url(`/games/${g.slug}/`)}): ${g.description}`),
    `- [Long distance games](${url('/games/long-distance-games/')}): The best PlayBae games for couples who are apart.`,
    '',
    '## Guides (couple games, love games, questions)',
    `- [Date night games](${url('/blog/date-night-games/')}): Home date night games trend + 18 picks.`,
    `- [Love games for couples](${url('/blog/love-games-for-couples/')}): Romantic question games and quizzes online.`,
    `- [Question games for couples](${url('/blog/question-games-for-couples/')}): Structured prompt games with secret answers.`,
    `- [Who is more likely to questions](${url('/blog/whos-more-likely-to-questions-for-couples/')}): 95 funny prompts.`,
    ...posts
      .filter((p) => !['date-night-games', 'love-games-for-couples', 'question-games-for-couples', 'whos-more-likely-to-questions-for-couples'].includes(p.id))
      .map((p) => `- [${p.data.title}](${url(`/blog/${p.id}/`)}) (${TOPICS[p.data.topic].label}): ${p.data.description}`),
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
