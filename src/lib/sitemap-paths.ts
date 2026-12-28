import { getCollection } from 'astro:content';
import { COMPARISONS, FEATURES } from '../data/features';
import { GAMES } from '../data/games';
import { TOPIC_SLUGS } from '../data/topics';

/** Every indexable URL path (trailing slash), kept in sync with static build output. */
export async function allSitemapPaths(): Promise<string[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  const paths = new Set<string>([
    '/',
    '/about/',
    '/blog/',
    '/games/',
    '/games/couple-games/',
    '/games/love-games/',
    '/games/long-distance-games/',
    '/play/',
    '/privacy/',
    '/support/',
    '/terms/',
    '/topics/',
    '/features/',
    '/compare/browser-games-vs-couple-apps/',
    '/compare/online-vs-board-games-for-couples/',
  ]);
  for (const topic of TOPIC_SLUGS) paths.add(`/topics/${topic}/`);
  for (const game of GAMES) paths.add(`/games/${game.slug}/`);
  for (const feature of FEATURES) paths.add(`/features/${feature.slug}/`);
  for (const compare of COMPARISONS) paths.add(`/compare/${compare.slug}/`);
  for (const post of posts) paths.add(`/blog/${post.id}/`);
  return [...paths].sort();
}