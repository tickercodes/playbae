export const SITE = {
  name: 'PlayBae',
  tagline: 'Free couple games and love games online: one phone or two',
  description:
    'Play free couple games and love games online: board games, Truth or Dare, Would You Rather, the 36 Questions, love language quiz and more. Play on one phone or two with a private code. No signup, nothing stored.',
  /** Primary phrases for meta keywords and JSON-LD (couple games, love games). */
  keywords: [
    'couple games',
    'love games',
    'games for couples',
    'free couple games online',
    'love games for couples',
    'relationship games',
    'two player games for couples',
  ] as const,
  url: import.meta.env.SITE ?? 'https://playbae.online',
  locale: 'en_US',
  lang: 'en',
  author: 'PlayBae Editorial',
  email: 'tickercode@gmail.com',
  ogImage: '/og-default.png',
  themeColor: '#0b0f06',
} as const;

export const NAV = [
  { href: '/games/', label: 'Games' },
  { href: '/blog/', label: 'Guides' },
  { href: '/topics/', label: 'Topics' },
] as const;
