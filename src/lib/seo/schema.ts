import { SITE } from '../../config/site';
import { CATEGORY_LABELS, GAMES, type GameInfo } from '../../data/games';
import { GAME_KEYWORDS } from '../../data/game-keywords';

type Json = Record<string, unknown>;

export const abs = (path: string) => new URL(path, SITE.url).toString();

const ORG_ID = abs('/#organization');
const SITE_ID = abs('/#website');
const LOGO_ID = abs('/#logo');

const shareImage = (path: string = SITE.ogImage): Json => ({
  '@type': 'ImageObject',
  url: abs(path),
  contentUrl: abs(path),
  width: 1200,
  height: 630,
});

export function baseGraph(): Json[] {
  return [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: SITE.name,
      url: abs('/'),
      description: SITE.description,
      logo: { '@type': 'ImageObject', '@id': LOGO_ID, url: abs('/icon-512.png'), contentUrl: abs('/icon-512.png'), width: 512, height: 512, caption: SITE.name },
      image: { '@id': LOGO_ID },
      email: SITE.email,
      knowsAbout: ['Couple games', 'Love games', 'Long distance relationships', 'Date night ideas'],
    },
    {
      '@type': 'WebSite',
      '@id': SITE_ID,
      name: SITE.name,
      alternateName: 'Play Bae',
      url: abs('/'),
      description: SITE.description,
      inLanguage: SITE.lang,
      keywords: SITE.keywords.join(', '),
      publisher: { '@id': ORG_ID },
      about: [
        { '@type': 'Thing', name: 'Couple games' },
        { '@type': 'Thing', name: 'Love games for couples' },
        { '@type': 'Thing', name: 'Online games for couples' },
        { '@type': 'Thing', name: 'Long distance relationship games' },
      ],
    },
  ];
}

export function breadcrumbs(items: Array<{ name: string; path: string }>): Json {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: abs(item.path) })),
  };
}

export function faqPage(faq: Array<{ question: string; answer: string }>): Json {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  };
}

export function webPage(opts: { path: string; title: string; description: string; type?: string; keywords?: readonly string[]; image?: string }): Json {
  const keywords = opts.keywords ?? SITE.keywords;
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': abs(opts.path) + '#webpage',
    url: abs(opts.path),
    name: opts.title,
    description: opts.description,
    keywords: keywords.join(', '),
    isPartOf: { '@id': SITE_ID },
    publisher: { '@id': ORG_ID },
    primaryImageOfPage: shareImage(opts.image),
    inLanguage: SITE.lang,
  };
}

export function blogPosting(post: {
  path: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  author: string;
  tags: string[];
  section: string;
  wordCount: number;
  image: string;
}): Json {
  return {
    '@type': 'BlogPosting',
    '@id': abs(post.path) + '#article',
    mainEntityOfPage: { '@id': abs(post.path) + '#webpage' },
    url: abs(post.path),
    headline: post.title,
    description: post.description,
    image: shareImage(post.image),
    datePublished: post.pubDate.toISOString(),
    dateModified: (post.updatedDate ?? post.pubDate).toISOString(),
    author: { '@type': 'Organization', name: post.author, url: abs('/about/') },
    publisher: { '@id': ORG_ID },
    articleSection: post.section,
    keywords: post.tags.join(', '),
    wordCount: post.wordCount,
    inLanguage: SITE.lang,
    isPartOf: { '@id': SITE_ID },
  };
}

export function webApplication(): Json {
  return {
    '@type': 'WebApplication',
    '@id': abs('/#app'),
    name: SITE.name,
    url: abs('/'),
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Modern web browser with JavaScript',
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    description: SITE.description,
    isAccessibleForFree: true,
    featureList: [
      `${GAMES.length} free games`,
      'One-phone pass and play',
      'Two-phone multiplayer with a private code',
      'No signup required',
      'Browser-based gameplay',
    ],
  };
}

export function gameSchema(game: GameInfo, path: string): Json[] {
  const fun = GAME_KEYWORDS[game.slug] ?? [];
  return [
    {
      '@type': ['VideoGame', 'WebApplication'],
      '@id': abs(path) + '#game',
      name: `${game.title} for Couples`,
      url: abs(path),
      description: game.description,
      image: shareImage(),
      genre: CATEGORY_LABELS[game.category],
      keywords: [`${game.title} for couples`, 'couple games', 'two player games', ...fun].join(', '),
      audience: { '@type': 'Audience', audienceType: 'Couples' },
      inLanguage: SITE.lang,
      mainEntityOfPage: { '@id': abs(path) + '#webpage' },
      gamePlatform: 'Web browser',
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any (browser based)',
      playMode: ['MultiPlayer', 'CoOp'],
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 2 },
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
      publisher: { '@id': ORG_ID },
    },
    {
      '@type': 'HowTo',
      name: `How to play ${game.title} as a couple`,
      step: game.howTo.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
    },
  ];
}

export function itemList(name: string, items: Array<{ name: string; path: string }>): Json {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, url: abs(item.path) })),
  };
}

export function graph(nodes: Json[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [...baseGraph(), ...nodes] }).replace(/</g, '\\u003c');
}
