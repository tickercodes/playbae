import type { PlayerId, Rng } from '../types';
import { act, esc } from '../ui';

export type Pair<T> = [T, T];

export const roll = (sides: number, rng: Rng): number => Math.floor(rng() * sides);

/** Draws an unseen index, starting the deck over once every card has been used. */
export function draw(size: number, seen: readonly number[], rng: Rng): { card: number; seen: number[] } {
  const used = seen.length >= size ? [] : seen;
  const open = Array.from({ length: size }, (_, i) => i).filter((i) => !used.includes(i));
  const card = open[roll(open.length, rng)]!;
  return { card, seen: [...used, card] };
}

export function setAt<T>(pair: Readonly<Pair<T>>, player: PlayerId, value: T): Pair<T> {
  return player === 0 ? [value, pair[1]] : [pair[0], value];
}

/** Decorative game art. A new `key` replays the entrance animation. */
export function art(src: string, className: string, key?: string | number): string {
  return `<img class="ad-art ${className}" src="${esc(src)}" alt="" draggable="false"${key === undefined ? '' : ` data-key="${esc(key)}"`} />`;
}

export function promptCard(tag: string, text: string, key: string | number, className = ''): string {
  return `<article class="ad-prompt ${className}" data-key="${esc(key)}" aria-live="polite"><span class="ad-prompt__tag">${esc(tag)}</span><p>${esc(text)}</p></article>`;
}

export function button(label: string, action: unknown, options: { as?: PlayerId; primary?: boolean; enabled?: boolean; className?: string } = {}): string {
  const { as, primary = false, enabled = true, className = '' } = options;
  return `<button type="button" class="btn ${primary ? 'btn--primary' : 'btn--ghost'} ${className}" ${enabled ? act(action, as) : 'disabled'}>${esc(label)}</button>`;
}

/** Either partner may confirm or skip, because consent never depends on whose turn it is. */
export function doneOrSkip(className = '', done = 'Done'): string {
  return `<div class="g-actions ${className}">${button(done, { type: 'done' }, { primary: true })}${button('Skip', { type: 'skip' })}</div>`;
}

export const again = (label = 'Play again'): string => `<div class="g-actions">${button(label, { type: 'again' }, { primary: true })}</div>`;
