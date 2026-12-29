export const SITE = {
  name: 'PlayBae',
  tagline: 'Free couple games and love games online: one phone or two',
  description:
    'Play free couple games online: board games, Truth or Dare, Would You Rather, couple quizzes and love games. One phone or two, no signup, nothing stored.',
  keywords: [
    'couple games',
    'love games',
    'games for couples',
    'free couple games online',
    'love games for couples',
    'relationship games',
    'two player games for couples',
    'online games for couples',
    'date night games',
    'long distance couple games',
  ] as const,
  url: import.meta.env.SITE ?? 'https://playbae.online',
  locale: 'en_US',
  lang: 'en',
  author: 'PlayBae Editorial',
  email: 'tickercode@gmail.com',
  ogImage: '/og-playbae.png',
  ogImageAlt: 'PlayBae: free couple games to play together on one phone or two',
  themeColor: '#0b0f06',
} as const;

export const NAV = [
  { href: '/games/', label: 'Games' },
  { href: '/blog/', label: 'Guides' },
  { href: '/topics/', label: 'Topics' },
] as const;
