import { playerSeatMark } from '../data/players';
import type { PlayerId, Viewer } from './types';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]!);
}

/**
 * Attributes that make an element dispatch `action` when clicked.
 * `as` selects the seat in pass-and-play; online it is ignored.
 */
export function act(action: unknown, as?: PlayerId): string {
  const seat = as === undefined ? '' : ` data-as="${as}"`;
  return `data-act="${esc(JSON.stringify(action))}"${seat}`;
}

export const RESTART_ATTR = 'data-restart';

export function canAct(viewer: Viewer, player: PlayerId): boolean {
  return viewer === 'both' || viewer === player;
}

export function seatLabel(names: readonly [string, string], player: PlayerId, viewer: Viewer): string {
  if (viewer === player) return 'You';
  return esc(names[player]);
}

export function statusBar(text: string, tone: 'turn' | 'wait' | 'win' | 'info' = 'info'): string {
  return `<p class="g-status g-status--${tone}" role="status" aria-live="polite">${text}</p>`;
}

export function winnerBanner(text: string, winner: PlayerId | 'draw'): string {
  const tone = winner === 'draw' ? 'draw' : `p${winner}`;
  const mark = winner === 'draw' ? '' : playerSeatMark(winner);
  return `<p class="g-status g-status--winner g-status--winner--${tone}" role="status" aria-live="polite">${mark}${text}</p>`;
}

export function roundWinBanner(winner: PlayerId | 'draw', viewer: Viewer, names: readonly [string, string]): string {
  if (winner === 'draw') return winnerBanner('This round is a draw.', 'draw');
  const verb = viewer === winner ? 'take' : 'takes';
  return winnerBanner(`${seatLabel(names, winner, viewer)} ${verb} the round.`, winner);
}

/** `data-key` on the number makes the morph swap it in fresh, so the bump animation plays on change. */
export function scoreboard(
  names: readonly [string, string],
  scores: readonly [number, number],
  viewer: Viewer,
  active?: PlayerId,
  unit = 'points',
  winner?: PlayerId | 'draw',
  pieces?: readonly [string, string],
): string {
  const dormant = scores[0] === 0 && scores[1] === 0;
  const stat = (p: PlayerId) =>
    dormant
      ? `<strong class="is-dormant" data-key="0" aria-hidden="true"></strong>`
      : `<strong data-key="${scores[p]}" aria-label="${scores[p]} ${unit}">${scores[p]}</strong>`;
  return seatCards(names, viewer, stat, active, winner, pieces);
}

export function playerCards(names: readonly [string, string], viewer: Viewer, active?: PlayerId): string {
  return seatCards(names, viewer, () => '', active);
}

function seatCards(
  names: readonly [string, string],
  viewer: Viewer,
  stat: (p: PlayerId) => string,
  active?: PlayerId,
  winner?: PlayerId | 'draw',
  pieces?: readonly [string, string],
): string {
  const seat = (p: PlayerId) => {
    const turn =
      active === p
        ? '<em class="g-turn-flag">Turn</em>'
        : '<span class="g-turn-flag g-turn-flag--slot" aria-hidden="true"></span>';
    const piece = pieces ? `<span class="g-score__piece">${esc(pieces[p])}</span>` : '';
    const label = `<span class="g-score__label"><span class="g-score__name">${seatLabel(names, p, viewer)}</span>${piece}</span>`;
    const cls = `g-score g-score--p${p}${active === p ? ' is-active' : ''}${winner === p ? ` is-winner--p${p}` : ''}${viewer === p ? ' is-you' : ''}`;
    return `<div class="${cls}">${turn}<div class="g-score__cluster">${playerSeatMark(p)}${label}</div>${stat(p)}</div>`;
  };
  return `<div class="g-scoreboard">${seat(0)}${seat(1)}</div>`;
}

export function turnBanner(turn: PlayerId, viewer: Viewer, names: readonly [string, string], hint: string, waiting = 'Waiting for their move'): string {
  const mine = canAct(viewer, turn);
  const who = viewer === 'both' ? esc(names[turn]) : mine ? 'You' : esc(names[turn]);
  const detail = mine ? esc(hint) : esc(waiting);
  return `<div class="g-turn g-turn--p${turn}${mine ? ' is-yours' : ''}" role="status" aria-live="polite">${playerSeatMark(turn)}<strong>${who}</strong><span>${detail}</span></div>`;
}

export function seatSides(viewer: Viewer, names: readonly [string, string], pieces: readonly [string, string]): string {
  if (viewer === 'both') {
    return `<p class="g-sides"><span>${playerSeatMark(0)}${esc(names[0])} · ${esc(pieces[0])}</span><span>${playerSeatMark(1)}${esc(names[1])} · ${esc(pieces[1])}</span></p>`;
  }
  const foe = other(viewer);
  return `<p class="g-sides"><span>${playerSeatMark(viewer)}You · ${esc(pieces[viewer])}</span><span>${playerSeatMark(foe)}${seatLabel(names, foe, viewer)} · ${esc(pieces[foe])}</span></p>`;
}

export function turnStatus(
  game: { winner: PlayerId | null; draw: boolean; turn: PlayerId },
  viewer: Viewer,
  names: readonly [string, string],
  copy: { hint: string; draw: string },
): string {
  if (game.winner !== null) {
    return statusBar(`${seatLabel(names, game.winner, viewer)} ${viewer === game.winner ? 'win' : 'wins'}!`, 'win');
  }
  if (game.draw) return statusBar(esc(copy.draw), 'info');
  return turnBanner(game.turn, viewer, names, copy.hint);
}

export function other(player: PlayerId): PlayerId {
  return player === 0 ? 1 : 0;
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
