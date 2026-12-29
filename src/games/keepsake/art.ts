import { esc } from '../ui';

/**
 * Keepsake art is picked up by file name from `src/assets/3d/keepsake`.
 * A missing file renders nothing, so new art only has to be dropped in.
 * The expected names are listed in `docs/keepsake-art.md`.
 */
const files = import.meta.glob<string>('../../assets/3d/keepsake/*.webp', { query: '?url', import: 'default', eager: true });

const ART = new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url]));

export const artUrl = (name: string): string | undefined => ART.get(name);

export const artUrls = (names: readonly string[]): string[] => [...new Set(names)].flatMap((name) => ART.get(name) ?? []);

/** A new `key` replays the entrance animation. */
export function art(name: string, className: string, key?: string | number): string {
  const url = ART.get(name);
  if (!url) return '';
  const keyed = key === undefined ? '' : ` data-key="${esc(key)}"`;
  return `<img class="ks-art ${className}" src="${esc(url)}" alt="" draggable="false" decoding="async"${keyed} />`;
}
