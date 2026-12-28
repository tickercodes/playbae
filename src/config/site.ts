export const SITE = {
  name: 'PlayBae',
  tagline: 'Free games for couples: play together on one phone or two',
  description:
    'PlayBae is a free collection of browser games for couples: Four in a Row, Truth or Dare, Would You Rather, the 36 Questions and more. Play on one phone or connect two phones with a private code. No signup, nothing stored.',
  url: import.meta.env.SITE ?? 'https://playbae.online',
  locale: 'en_US',
  lang: 'en',
  author: 'PlayBae Editorial',
  email: 'hello@playbae.app',
  ogImage: '/og-default.png',
  themeColor: '#0b0f06',
} as const;

export const NAV = [
  { href: '/games/', label: 'Games' },
  { href: '/blog/', label: 'Guides' },
  { href: '/topics/', label: 'Topics' },
] as const;
