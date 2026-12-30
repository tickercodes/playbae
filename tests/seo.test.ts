import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE } from '../src/config/site';
import { GAMES } from '../src/data/games';
import { canonicalPath, DESCRIPTION_LIMIT, metaDescription, pageKeywords, pageTitle, TITLE_LIMIT } from '../src/lib/seo/meta';
import { gameSchema, graph, webApplication, webPage } from '../src/lib/seo/schema';
import { GAME_KEYWORDS } from '../src/data/game-keywords';
import { GAME_SLUGS } from '../src/data/game-slugs';

const publicFile = (path: string) => readFileSync(new URL(`../public${path}`, import.meta.url));
const pngSize = (path: string) => {
  const buf = publicFile(path);
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
};

describe('page metadata', () => {
  it('brands short titles and leaves long ones alone', () => {
    expect(pageTitle('Couple Games')).toBe('Couple Games | PlayBae');
    expect(pageTitle('About PlayBae')).toBe('About PlayBae');
    const long = 'x'.repeat(TITLE_LIMIT - 2);
    expect(pageTitle(long)).toBe(long);
  });

  it('fits descriptions into a search snippet', () => {
    expect(metaDescription('  Short   text. ')).toBe('Short text.');
    const sentences = `${'Couple games are fun. '.repeat(6)}This trailing sentence is far too long to fit in the snippet at all.`;
    const cut = metaDescription(sentences);
    expect(cut.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    expect(cut.endsWith('.')).toBe(true);
    const run = metaDescription('word '.repeat(80));
    expect(run.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    expect(run.endsWith('word…')).toBe(true);
  });

  it('keeps the homepage description within the snippet and on keyword', () => {
    expect(SITE.description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    expect(SITE.description).toContain('couple games');
    expect(SITE.description).toContain(String(GAMES.length));
    expect(SITE.keywords).toEqual(expect.arrayContaining(['fun couple games', 'fun two player games']));
  });

  it('dedupes keywords with page phrases first', () => {
    expect(pageKeywords(['Chess', 'couple games'], ['Couple Games', 'love games'])).toEqual(['chess', 'couple games', 'love games']);
  });

  it('normalises canonical paths', () => {
    expect(canonicalPath('/')).toBe('/');
    expect(canonicalPath('/games')).toBe('/games/');
    expect(canonicalPath('/games/index.html')).toBe('/games/');
    expect(canonicalPath('/games/')).toBe('/games/');
  });
});

describe('structured data', () => {
  it('links the organization logo and page image', () => {
    const data = JSON.parse(graph([webPage({ path: '/', title: 'T', description: 'D' }), ...gameSchema(GAMES[0]!, '/games/x/')]));
    const org = data['@graph'].find((n: Record<string, unknown>) => n['@type'] === 'Organization');
    expect(org.logo.url).toMatch(/\/icon-512\.png$/);
    const page = data['@graph'].find((n: Record<string, unknown>) => n['@type'] === 'WebPage');
    expect(page.primaryImageOfPage.url).toContain(SITE.ogImage);
  });

  it('describes the free web app with the live game count', () => {
    const app = webApplication();
    expect(app.offers).toMatchObject({ price: 0, priceCurrency: 'USD' });
    expect(app.featureList).toEqual(expect.arrayContaining([`${GAMES.length} free games`]));
  });
});

describe('game discovery data', () => {
  it('gives every game fun search phrases and related games that are not itself', () => {
    expect(Object.keys(GAME_KEYWORDS).sort()).toEqual([...GAME_SLUGS].sort());
    for (const game of GAMES) {
      expect(GAME_KEYWORDS[game.slug].length).toBeGreaterThanOrEqual(2);
      expect(game.related).not.toContain(game.slug);
      expect(game.related.every((slug) => GAME_SLUGS.includes(slug))).toBe(true);
    }
  });
});

describe('brand assets', () => {
  it('ships every icon referenced by the layout and manifest', () => {
    const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
    const linked = [...layout.matchAll(/rel="(?:icon|apple-touch-icon)" href="([^"]+)"/g)].map((m) => m[1]!);
    expect(linked).toContain('/favicon.ico');
    for (const href of linked) expect(publicFile(href).length).toBeGreaterThan(0);

    const manifest = JSON.parse(publicFile('/manifest.webmanifest').toString()) as { icons: Array<{ src: string; sizes: string; purpose?: string }> };
    for (const icon of manifest.icons) {
      if (icon.src.endsWith('.png')) expect(pngSize(icon.src).join('x')).toBe(icon.sizes);
      else expect(publicFile(icon.src).length).toBeGreaterThan(0);
    }
    expect(manifest.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });

  it('has correctly sized favicon, touch icon and share image', () => {
    const ico = publicFile('/favicon.ico');
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(3);
    expect(pngSize('/favicon-96.png')).toEqual([96, 96]);
    expect(pngSize('/apple-touch-icon.png')).toEqual([180, 180]);
    expect(pngSize(SITE.ogImage)).toEqual([1200, 630]);
  });
});
