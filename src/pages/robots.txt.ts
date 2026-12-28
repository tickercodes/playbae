import type { APIRoute } from 'astro';
import { SITE } from '../config/site';

/** AI search and assistant crawlers we explicitly welcome, so answers can cite PlayBae. */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
  'meta-externalagent',
  'Amazonbot',
  'YouBot',
  'Applebot',
];

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL(SITE.url);
  const groups = ['*', ...AI_CRAWLERS].map((agent) => `User-agent: ${agent}\nAllow: /\n`).join('\n');
  const body = `${groups}\nSitemap: ${new URL('/sitemap.xml', base)}\nSitemap: ${new URL('/sitemap-index.xml', base)}\n# LLM-friendly summary: ${new URL('/llms.txt', base)}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
