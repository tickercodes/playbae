import { getCollection } from 'astro:content';
import { COMPARISONS, FEATURES } from '../data/features';
import { GAMES } from '../data/games';
import { TOPIC_SLUGS } from '../data/topics';

export interface SitemapEntry {
  path: string;
  lastmod?: Date;
}

const latest = (dates: Date[]): Date | undefined =>
  dates.length ? new Date(Math.max(...dates.map((d) => d.valueOf()))) : undefined;

/** Every indexable URL path (trailing slash), kept in sync with static build output. */
export async function allSitemapEntries(): Promise<SitemapEntry[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  const modified = (post: (typeof posts)[number]) => post.data.updatedDate ?? post.data.pubDate;
  const entries = new Map<string, Date | undefined>();
  const add = (path: string, lastmod?: Date) => entries.set(path, lastmod);

  for (const path of [
    '/',
    '/about/',
    '/games/',
    '/games/couple-games/',
    '/games/love-games/',
    '/games/long-distance-games/',
    '/play/',
    '/privacy/',
    '/support/',
    '/terms/',
    '/features/',
  ]) add(path);

  const newest = latest(posts.map(modified));
  add('/blog/', newest);
  add('/topics/', newest);
  for (const topic of TOPIC_SLUGS) {
    const inTopic = posts.filter((p) => p.data.topic === topic);
    if (inTopic.length) add(`/topics/${topic}/`, latest(inTopic.map(modified)));
  }
  for (const game of GAMES) add(`/games/${game.slug}/`);
  for (const feature of FEATURES) add(`/features/${feature.slug}/`);
  for (const compare of COMPARISONS) add(`/compare/${compare.slug}/`);
  for (const post of posts) add(`/blog/${post.id}/`, modified(post));

  return [...entries]
    .map(([path, lastmod]) => ({ path, lastmod }))
    .sort((a, b) => a.path.localeCompare(b.path));
}
