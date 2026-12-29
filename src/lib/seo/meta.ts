import { SITE } from '../../config/site';

/** Roughly what search results show before truncating. */
export const TITLE_LIMIT = 65;
export const DESCRIPTION_LIMIT = 160;

export function pageTitle(title: string): string {
  if (title.includes(SITE.name)) return title;
  const branded = `${title} | ${SITE.name}`;
  return branded.length <= TITLE_LIMIT ? branded : title;
}

export function metaDescription(text: string, limit = DESCRIPTION_LIMIT): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const head = clean.slice(0, limit);
  const sentence = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (sentence >= limit * 0.6) return head.slice(0, sentence + 1);
  const word = head.slice(0, limit - 1).replace(/\s+\S*$/, '');
  return `${word.replace(/[\s,;:–—-]+$/, '')}…`;
}

export function pageKeywords(specific: readonly string[], core: readonly string[] = SITE.keywords): string[] {
  const seen = new Set<string>();
  return [...specific, ...core]
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k && !seen.has(k) && seen.add(k));
}

/** Canonical form of a page path: always ends in a slash, matching the sitemap. */
export function canonicalPath(pathname: string): string {
  const path = pathname.replace(/index\.html$/, '').replace(/\.html$/, '');
  return path.endsWith('/') ? path : `${path}/`;
}
