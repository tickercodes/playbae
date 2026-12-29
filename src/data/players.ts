import type { PlayerId } from '../games/types';

import muffinArt from '../assets/avatars/muffin.webp?url';
import strawberryArt from '../assets/avatars/strawberry.webp?url';

export const DEFAULT_PLAYER_NAMES = ['Muffin', 'Strawberry'] as const;

export const SEAT_AVATARS = [muffinArt, strawberryArt] as const;
const SEAT_LABELS = ['Muffin', 'Strawberry'] as const;

export function playerSeatMark(player: PlayerId): string {
  return `<img class="g-avatar g-avatar--p${player}" src="${SEAT_AVATARS[player]}" alt="" width="32" height="32" decoding="async" aria-label="${SEAT_LABELS[player]}" />`;
}