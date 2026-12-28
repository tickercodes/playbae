// @ts-check
import { defineConfig } from 'astro/config';
const site = process.env.SITE_URL ?? 'https://playbae.online';

// https://astro.build/config
export default defineConfig({
  site,
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  integrations: [],
  redirects: {
    '/blog/connect-four-strategy/': '/blog/tic-tac-toe-strategy/',
    '/games/connect-four/': '/games/dots-and-boxes/',
    '/games/darts/': '/games/tap-battle/',
    '/games/keep-the-beat/': '/games/tap-battle/',
    '/games/spin-the-bottle/': '/games/truth-or-dare/',
    '/games/secret-spots/': '/games/love-dice/',
    '/games/slow-burn/': '/games/love-dice/',
  },
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
  vite: {
    build: {
      target: 'es2022',
    },
    server: {
      allowedHosts: ['.trycloudflare.com'],
    },
  },
});
