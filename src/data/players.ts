import type { PlayerId } from '../games/types';

import muffinArt from '../assets/3d/char-card.png?url';
import strawberryArt from '../assets/3d/char-heart.png?url';

/** Default pass-and-play names when the inputs are left blank. */
export const DEFAULT_PLAYER_NAMES = ['Muffin', 'Strawberry'] as const;

const SEAT_AVATARS = [muffinArt, strawberryArt] as const;
const SEAT_LABELS = ['Muffin', 'Strawberry'] as const;

export function playerSeatMark(player: PlayerId): string {
  return `<img class="g-avatar g-avatar--p${player}" src="${SEAT_AVATARS[player]}" alt="" width="32" height="32" decoding="async" aria-label="${SEAT_LABELS[player]}" />`;
}