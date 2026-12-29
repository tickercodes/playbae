import type { APIRoute } from 'astro';
import { sitemapUrlsetXml } from '../lib/sitemap-xml';

export const GET: APIRoute = ({ site }) => sitemapUrlsetXml(site);