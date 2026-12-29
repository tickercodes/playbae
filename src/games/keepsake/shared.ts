import { playerSeatMark } from '../../data/players';
import type { GameDefinition, PlayerId, Viewer } from '../types';
import { act, esc, isInt, other, playerCards, statusBar } from '../ui';

export type Pair<T> = [T, T];
export type Names = readonly [string, string];

/** Stands in for a partner's choice that this device must not know yet. */
export const SECRET = -1;

export function setAt<T>(pair: Readonly<Pair<T>>, player: PlayerId, value: T): Pair<T> {
  return player === 0 ? [value, pair[1]] : [pair[0], value];
}

export const bothIn = (pair: Readonly<Pair<unknown>>): boolean => pair[0] !== null && pair[1] !== null;

export function hideOther<T>(pair: Readonly<Pair<T | null>>, viewer: PlayerId, mask: T): Pair<T | null> {
  const them = other(viewer);
  return pair[them] === null ? [pair[0], pair[1]] : setAt(pair, them, mask);
}

export function seatFor(viewer: Viewer, firstDone: boolean): PlayerId {
  return viewer === 'both' ? (firstDone ? 1 : 0) : viewer;
}

/** On a shared phone the second player confirms they have the phone before their private screen appears. */
export function needsHandoff(viewer: Viewer, firstDone: boolean, secondDone: boolean, passed: boolean): boolean {
  return viewer === 'both' && firstDone && !secondDone && !passed;
}

export function handoff(names: Names, step: number): string {
  return `<section class="ks-board ks-handoff" data-key="handoff-${step}">
    ${playerSeatMark(1)}
    <h3>Pass to ${esc(names[1])}</h3>
    <p class="ks-copy">${esc(names[0])}’s choice is hidden. No peeking.</p>
    ${button(`I’m ${names[1]}`, { type: 'pass', step }, { as: 1, primary: true })}
  </section>`;
}

export function button(
  label: string,
  action: unknown,
  options: { as?: PlayerId; primary?: boolean; enabled?: boolean; className?: string } = {},
): string {
  const { as, primary = false, enabled = true, className = '' } = options;
  return `<button type="button" class="btn ${primary ? 'btn--primary' : ''} ${className}" ${enabled ? act(action, as) : 'disabled'}>${esc(label)}</button>`;
}

export const actions = (...buttons: string[]): string => `<div class="ks-actions">${buttons.join('')}</div>`;

export function turnLine(seat: PlayerId, viewer: Viewer, names: Names, hint: string): string {
  return statusBar(viewer === 'both' ? `${esc(names[seat])}: ${esc(hint)}` : esc(hint), 'turn');
}

export const waitLine = (seat: PlayerId, names: Names): string => statusBar(`Locked in. Waiting for ${esc(names[other(seat)])}…`, 'wait');

export function steps(done: number, total: number, label: string): string {
  const dots = Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'is-done' : i === done ? 'is-now' : ''}"></i>`).join('');
  return `<div class="ks-steps"><span>${esc(label)} ${Math.min(done + 1, total)} of ${total}</span><span class="ks-steps__dots" aria-hidden="true">${dots}</span></div>`;
}

export function pickCard(player: PlayerId, names: Names, viewer: Viewer, body: string): string {
  const who = viewer === player ? 'You' : esc(names[player]);
  return `<div class="ks-pick ks-pick--p${player}"><span class="ks-pick__who">${playerSeatMark(player)}${who}</span><div class="ks-pick__body">${body}</div></div>`;
}

export interface Keepsake {
  game: string;
  title: string;
  subtitle: string;
  lines: string[];
  art?: string;
  tone: string;
}

/** Saves the result as an image on this device. Handled by `lib/player/keepsake.ts`. */
export function saveButton(card: Keepsake): string {
  return `<button type="button" class="btn" data-keepsake="${esc(JSON.stringify(card))}">Save card</button>`;
}

export const couple = (names: Names): string => `${names[0]} & ${names[1]}`;

/** Days since the epoch in UTC, so every couple shares the same daily pick. */
export const today = (now = Date.now()): number => Math.floor(now / 86_400_000);

export const isDay = (v: unknown): v is number => isInt(v, 0, 1_000_000);

/**
 * Gives every screen of a keepsake game the standard player cards on desktop.
 * Screens that already show a scoreboard keep their own.
 */
export function withPlayers<S, A>(game: GameDefinition<S, A>, active: (state: S, viewer: Viewer) => PlayerId | undefined): GameDefinition<S, A> {
  return {
    ...game,
    view(state, ctx) {
      const html = game.view(state, ctx);
      if (html.includes('class="g-scoreboard"')) return html;
      const seat = html.includes('ks-handoff') ? 1 : active(state, ctx.viewer);
      const players = playerCards(ctx.names, ctx.viewer, seat).replace('class="g-scoreboard"', 'class="g-scoreboard g-scoreboard--desk"');
      return players + html;
    },
  };
}
