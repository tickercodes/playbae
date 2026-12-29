const PROGRESS = '.g-progress';
const SURFACE = '.deck-card, .pc-prompt, .ad-board, .mv-board, .draw-board, .sense-board:not(.tap-pad)';

export function prepareMobileStage(html: string): string {
  if (!html.includes('g-progress') && !html.includes('g-scoreboard--desk')) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelector('.g-scoreboard--desk')?.remove();
  const kids = [...template.content.children];
  const progress = kids.filter((el) => el.matches(PROGRESS));
  const surface = kids.find((el) => el.matches(SURFACE));
  if (!progress.length) return template.innerHTML;
  if (surface) {
    const bar = document.createElement('div');
    bar.className = 'g-pager';
    bar.append(...progress);
    surface.prepend(bar);
  } else {
    // A round pad cannot hold a pager, so it sits just above the pad.
    const pad = kids.find((el) => el.matches('.tap-pad'));
    if (pad) pad.before(...progress);
  }
  return template.innerHTML;
}

const STAGE_TOP = '.g-scoreboard, .g-status, .g-turn, .g-sides, .chips, .g-progress, .ad-prompt--bottle';
const STAGE_BOTTOM = '.g-actions, .g-form, .mv-keys, .draw-prompt, .pc-options';
const BOARD_TOP = '.ks-steps, .g-pager';
const BOARD_BOTTOM = [
  '.ks-actions, .ks-bid, .ks-chips, .ks-choices, .ks-gifts--two',
  '.ad-options, .ad-dice, .ad-reels',
  '.btn, .sense-controls, .sense-lock, .g-form',
].join(', ');

function visibleKids(root: HTMLElement): HTMLElement[] {
  return [...root.children].filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !el.hidden && getComputedStyle(el).display !== 'none',
  );
}

function clearZones(root: HTMLElement): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-zone]')) delete el.dataset.zone;
}

/** Pins leading context to the top and trailing controls to the bottom. */
function zone(root: HTMLElement, top: string, bottom: string): void {
  const kids = visibleKids(root);
  let start = 0;
  while (start < kids.length && kids[start]!.matches(top)) start++;
  let end = kids.length;
  while (end > start && kids[end - 1]!.matches(bottom)) end--;
  const middle = kids.slice(start, end);
  if (!middle.length) {
    if (end < kids.length) kids[end]!.dataset.zone = 'start';
    return;
  }
  const first = middle[0]!;
  const last = middle[middle.length - 1]!;
  first.dataset.zone = 'start';
  last.dataset.zone = first === last ? 'both' : 'end';
}

export function zoneMobilePlay(stage: HTMLElement, on: boolean): void {
  clearZones(stage);
  if (!on) {
    // Desktop keepsake boards share the same top, middle and bottom layout.
    const board = stage.querySelector<HTMLElement>(':scope > .g-play > .ks-board');
    if (board && !board.querySelector(':scope > .ks-frame')) zone(board, BOARD_TOP, BOARD_BOTTOM);
    return;
  }
  // A note under a square board stays at the foot of the stage.
  const square = stage.querySelector(':scope > :is(.ck-board, .ttt-board, .db-board, .mm-board, .bs-board, .bs-pair)');
  zone(stage, STAGE_TOP, square ? `${STAGE_BOTTOM}, .g-muted` : STAGE_BOTTOM);
  const board = stage.querySelector<HTMLElement>(
    ':scope > :is(.ks-board, .ad-board, .ad-gate, .sense-board:not(.tap-pad), .mv-board, .num-board)',
  );
  if (!board) return;
  // Another Us gives the spare height to its picture and keeps the words below it.
  if (board.querySelector(':scope > .ks-frame')) return;
  zone(board, BOARD_TOP, BOARD_BOTTOM);
}

const MIN_FIT = 0.56;

/** Borders and shadows can make scrollHeight a few pixels taller than clientHeight. */
const fits = (board: HTMLElement) => board.scrollHeight <= board.clientHeight + 4;

export function fitPlayBoard(stage: HTMLElement, on: boolean): void {
  const board = on
    ? stage.querySelector<HTMLElement>(':scope > :is(.ks-board, .ad-board, .ad-gate)')
    : stage.querySelector<HTMLElement>(':scope > .g-play > .ks-board');
  if (!board) return;
  const prop = board.matches('.ks-board') ? '--ks-fit' : '--fit';
  board.classList.remove('is-scroll');
  board.style.removeProperty(prop);
  let fit = 1;
  board.style.setProperty(prop, '1');
  while (!fits(board) && fit > MIN_FIT) {
    fit = Math.round((fit - 0.04) * 100) / 100;
    board.style.setProperty(prop, String(fit));
  }
  board.classList.toggle('is-scroll', !fits(board));
}
