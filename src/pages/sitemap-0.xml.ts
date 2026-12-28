import type { APIRoute } from 'astro';
import { sitemapUrlsetXml } from '../lib/sitemap-xml';

/** Alias for Google Search Console submissions that expect sitemap-0.xml from Astro's default name. */
export const GET: APIRoute = ({ site }) => sitemapUrlsetXml(site);