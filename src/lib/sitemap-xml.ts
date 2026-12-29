import { SITE } from '../config/site';
import { allSitemapEntries } from './sitemap-paths';

const XML_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, max-age=3600',
} as const;

export async function sitemapUrlsetXml(site?: URL | null): Promise<Response> {
  const base = site ?? new URL(SITE.url);
  const entries = await allSitemapEntries();
  const urls = entries
    .map(({ path, lastmod }) => {
      const date = lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : '';
      return `  <url><loc>${new URL(path, base).href}</loc>${date}</url>`;
    })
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