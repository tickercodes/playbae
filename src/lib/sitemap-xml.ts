import { SITE } from '../config/site';
import { allSitemapPaths } from './sitemap-paths';

const XML_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, max-age=3600',
} as const;

export async function sitemapUrlsetXml(site?: URL | null): Promise<Response> {
  const base = site ?? new URL(SITE.url);
  const paths = await allSitemapPaths();
  const urls = paths
    .map((path) => `  <url><loc>${new URL(path, base).href}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  return new Response(body, { headers: XML_HEADERS });
}

export function sitemapIndexXml(site?: URL | null, child = '/sitemap.xml'): Response {
  const base = site ?? new URL(SITE.url);
  const loc = new URL(child, base).href;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${loc}</loc></sitemap>
</sitemapindex>
`;
  return new Response(body, { headers: XML_HEADERS });
}