import type { GameSlug } from '../../data/game-slugs';
import { GAME_SLUGS } from '../../data/game-slugs';

export const PROTOCOL_VERSION = 2;
export const MAX_NAME = 24;
export const MAX_CHAT = 400;
/** Used when someone joins without typing a name. */
import { DEFAULT_PLAYER_NAMES } from '../../data/players';

export const FALLBACK_NAME: string = DEFAULT_PLAYER_NAMES[0];

export type GuestMessage =
  | { t: 'hello'; v: number; name: string }
  | { t: 'action'; a: unknown }
  | { t: 'restart' }
  | { t: 'switch'; game: GameSlug }
  | { t: 'chat'; text: string };

export type HostMessage =
  | { t: 'welcome'; v: number; game: GameSlug; names: [string, string] }
  | { t: 'game'; game: GameSlug }
  | { t: 'state'; s: unknown }
  | { t: 'chat'; text: string }
  | { t: 'reject'; reason: 'full' | 'version' };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Trims, strips control characters and caps length. Rendering still escapes. */
export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const text = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  return text.length > 0 ? text : null;
}

export function parseGuestMessage(raw: unknown): GuestMessage | null {
  if (!isObj(raw)) return null;
  switch (raw.t) {
    case 'hello': {
      if (typeof raw.v !== 'number') return null;
      return { t: 'hello', v: raw.v, name: cleanText(raw.name, MAX_NAME) ?? FALLBACK_NAME };
    }
    case 'action':
      return 'a' in raw ? { t: 'action', a: raw.a } : null;
    case 'restart':
      return { t: 'restart' };
    case 'switch':
      return GAME_SLUGS.includes(raw.game as GameSlug) ? { t: 'switch', game: raw.game as GameSlug } : null;
    case 'chat': {
      const text = cleanText(raw.text, MAX_CHAT);
      return text ? { t: 'chat', text } : null;
    }
    default:
      return null;
  }
}

export function parseHostMessage(raw: unknown): HostMessage | null {
  if (!isObj(raw)) return null;
  switch (raw.t) {
    case 'welcome': {
      if (typeof raw.v !== 'number' || !GAME_SLUGS.includes(raw.game as GameSlug) || !Array.isArray(raw.names)) return null;
      const names = raw.names.map((n) => cleanText(n, MAX_NAME) ?? 'Player');
      return { t: 'welcome', v: raw.v, game: raw.game as GameSlug, names: [names[0] ?? 'Host', names[1] ?? 'You'] };
    }
    case 'game':
      return GAME_SLUGS.includes(raw.game as GameSlug) ? { t: 'game', game: raw.game as GameSlug } : null;
    case 'state':
      return 's' in raw ? { t: 'state', s: raw.s } : null;
    case 'chat': {
      const text = cleanText(raw.text, MAX_CHAT);
      return text ? { t: 'chat', text } : null;
    }
    case 'reject':
      return raw.reason === 'full' || raw.reason === 'version' ? { t: 'reject', reason: raw.reason } : null;
    default:
      return null;
  }
}
