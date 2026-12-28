import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GAME_SLUGS } from '../src/data/game-slugs';
import { GAMES } from '../src/data/games';
import { MOODS } from '../src/data/moods';
import { loveLanguageItems, thirtySixQuestions, coupleQuiz, truthOrDare, wouldYouRather, neverHaveIEver, dateIdeas } from '../src/data/decks';
import { loveLanguageTally } from '../src/games/paired-games';

const BLOG_DIR = fileURLToPath(new URL('../src/content/blog', import.meta.url));
const posts = readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'));
const postSlugs = new Set(posts.map((f) => f.replace(/\.md$/, '')));
const STATIC_PATHS = new Set([
  '/',
  '/games/',
  '/games/couple-games/',
  '/games/love-games/',
  '/games/long-distance-games/',
  '/play/',
  '/blog/',
  '/topics/',
  '/about/',
  '/privacy/',
  '/terms/',
  '/support/',
  '/features/',
]);

describe('blog content', () => {
  it('has a healthy number of posts', () => {
    expect(posts.length).toBeGreaterThanOrEqual(25);
  });

  it.each(posts)('%s does not link removed games or deleted guides', (file) => {
    const body = readFileSync(join(BLOG_DIR, file), 'utf8');
    expect(body).not.toMatch(/connect-four-strategy/);
    expect(body).not.toMatch(/\/games\/(connect-four|darts|keep-the-beat|spin-the-bottle|secret-spots|slow-burn)\//);
  });

  it.each(posts)('%s only links to pages that exist', (file) => {
    const body = readFileSync(join(BLOG_DIR, file), 'utf8');
    const links = [...body.matchAll(/\]\((\/[^)\s#]*)/g)].map((m) => m[1]!);
    for (const link of links) {
      const path = link.endsWith('/') ? link : `${link}/`;
      const blog = path.match(/^\/blog\/([^/]+)\/$/);
      const game = path.match(/^\/games\/([^/]+)\/$/);
      const ok = STATIC_PATHS.has(path) || (blog && postSlugs.has(blog[1]!)) || (game && (GAME_SLUGS as readonly string[]).includes(game[1]!)) || path.startsWith('/topics/') || path.startsWith('/features/');
      expect(ok, `${file} links to missing page ${link}`).toBeTruthy();
    }
  });

  it.each(posts)('%s has at least two tables and no body H1', (file) => {
    const body = readFileSync(join(BLOG_DIR, file), 'utf8').split(/^---$/m).slice(2).join('---');
    expect((body.match(/^\|\s*-{3,}/gm) ?? []).length, `${file} needs 2+ tables`).toBeGreaterThanOrEqual(2);
    expect(body).not.toMatch(/^# /m);
  });
});

describe('game catalog & decks', () => {
  it('has catalog info for every game slug', () => {
    expect(GAMES.map((g) => g.slug).sort()).toEqual([...GAME_SLUGS].sort());
  });

  it('puts every game in exactly one random mood', () => {
    const assigned = MOODS.flatMap((mood) => [...mood.games]);
    expect(assigned.sort()).toEqual([...GAME_SLUGS].sort());
    expect(new Set(assigned).size).toBe(assigned.length);
    expect(MOODS.map((mood) => mood.label)).toEqual(['1 vs 1', '1 + 1', '1 on 1', '1 in 1']);
  });

  it('balances the love language quiz: each pair twice, each language 8 times', () => {
    expect(loveLanguageItems).toHaveLength(20);
    const pairs = new Map<string, number>();
    for (const item of loveLanguageItems) {
      expect(item.a.lang).not.toBe(item.b.lang);
      const key = [item.a.lang, item.b.lang].sort().join('+');
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }
    expect(pairs.size).toBe(10);
    expect([...pairs.values()].every((n) => n === 2)).toBe(true);

    const history = loveLanguageItems.map((_, item) => ({ item, picks: [0, 1] as [number, number], subject: 0 as const }));
    const total = Object.values(loveLanguageTally(history, 0)).reduce((a, b) => a + b, 0);
    expect(total).toBe(20);
  });

  it('has 36 questions in three sets of 12', () => {
    expect(thirtySixQuestions).toHaveLength(36);
    for (const set of [1, 2, 3]) expect(thirtySixQuestions.filter((q) => q.set === set)).toHaveLength(12);
  });

  it('has enough unique content per deck', () => {
    const unique = (xs: string[]) => new Set(xs.map((x) => x.toLowerCase())).size === xs.length;
    expect(unique(truthOrDare.truths.map((c) => c.text))).toBe(true);
    expect(unique(truthOrDare.dares.map((c) => c.text))).toBe(true);
    expect(unique(wouldYouRather.map((c) => c.a + c.b))).toBe(true);
    expect(unique(neverHaveIEver.map((c) => c.text))).toBe(true);
    expect(coupleQuiz.every((q) => q.options.length === 4)).toBe(true);
    expect(dateIdeas.length).toBeGreaterThanOrEqual(40);
  });
});
