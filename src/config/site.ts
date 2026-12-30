export const SITE = {
  name: 'PlayBae',
  tagline: 'Free couple games online: one phone or two',
  description:
    'Play 35 free couple games online: board games, quizzes and conversation cards on one phone or two with a private code. No signup, no downloads.',
  keywords: [
    'couple games',
    'love games',
    'games for couples',
    'free couple games online',
    'love games for couples',
    'fun couple games',
    'fun two player games',
    'relationship games',
    'two player games for couples',
    '2 player games online',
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
