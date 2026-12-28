import type { APIRoute } from 'astro';
import { sitemapUrlsetXml } from '../lib/sitemap-xml';

/** Primary sitemap for search engines (prerendered like robots.txt). */
export const GET: APIRoute = ({ site }) => sitemapUrlsetXml(site);