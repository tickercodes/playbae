import type { APIRoute } from 'astro';
import { sitemapIndexXml } from '../lib/sitemap-xml';

export const GET: APIRoute = ({ site }) => sitemapIndexXml(site, '/sitemap.xml');