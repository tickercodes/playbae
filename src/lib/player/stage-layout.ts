/**
 * Views return a flat list: scores, turn, then the board or card.
 * On a wide screen the play surface stays in the center column and
 * scores and status sit in a side rail; controls stay in play.
 */
import { morph } from './morph';

const RAIL = [
  '.g-scoreboard',
  '.g-turn',
  '.g-status',
  '.g-sides',
  '.g-muted',
  '.g-progress',
  '.ad-prompt--bottle',
  '.g-actions--rail',
].join(',');

function restoreGroup(group: HTMLElement | null): HTMLElement[] {
  if (!group) return [];
  const items = [...group.children].filter((el): el is HTMLElement => el instanceof HTMLElement);
  group.remove();
  return items;
}

/** Put rail and play nodes back in view order. */
export function releaseStage(stage: HTMLElement): void {
  const rail = stage.querySelector<HTMLElement>(':scope > .g-rail');
  const play = stage.querySelector<HTMLElement>(':scope > .g-play');
  if (!rail && !play) return;
  const items = [
    ...restoreGroup(rail),
    ...restoreGroup(play),
    ...[...stage.children].filter((el): el is HTMLElement => el instanceof HTMLElement),
  ];
  items.sort((a, b) => Number(a.dataset.stageIndex ?? 0) - Number(b.dataset.stageIndex ?? 0));
  for (const el of items) {
    stage.append(el);
    delete el.dataset.stageIndex;
    el.style.removeProperty('--slot-row');
  }
}

export function splitStageLayout(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(min-width: 1080px)').matches;
}

function splitNodes(kids: HTMLElement[]): { rail: HTMLElement[]; play: HTMLElement[] } {
  const rail: HTMLElement[] = [];
  const play: HTMLElement[] = [];
  for (const el of kids) {
    if (el.matches(RAIL)) rail.push(el);
    else play.push(el);
  }
  // Waiting and result screens have no board. Keep the status in the play
  // column so that column still fills the chat height.
  if (!play.some((el) => !el.hidden)) {
    for (let i = 0; i < rail.length; ) {
      const el = rail[i]!;
      if (el.matches('.g-status, .g-result')) {
        rail.splice(i, 1);
        el.classList.remove('is-rail');
        el.classList.add('is-board');
        play.push(el);
      } else {
        i += 1;
      }
    }
  }
  return { rail, play };
}

function markSplit(kids: HTMLElement[], split: boolean): void {
  for (const el of kids) {
    const rail = split && el.matches(RAIL);
    el.classList.toggle('is-rail', rail);
    el.classList.toggle('is-board', split && !rail);
  }
}

export function layoutStage(stage: HTMLElement, splitLayout = splitStageLayout()): void {
  releaseStage(stage);
  const kids = [...stage.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
  kids.forEach((el, index) => {
    el.dataset.stageIndex = String(index);
  });

  const split = splitLayout && kids.length > 0;
  stage.classList.toggle('is-split', split);
  markSplit(kids, split);

  if (!split) return;

  const rail = document.createElement('div');
  rail.className = 'g-rail';
  const play = document.createElement('div');
  play.className = 'g-play';
  stage.insertBefore(rail, stage.firstChild);
  stage.insertBefore(play, rail.nextSibling);
  const parts = splitNodes(kids);
  for (const el of parts.rail) rail.append(el);
  for (const el of parts.play) play.append(el);
}

/**
 * Update the stage without lifting nodes out of the rail and play columns.
 * Moving a node restarts its CSS animation, which made every click look like a reload.
 */
export function paintStage(stage: HTMLElement, html: string, splitLayout = splitStageLayout()): void {
  const rail = stage.querySelector<HTMLElement>(':scope > .g-rail');
  const play = stage.querySelector<HTMLElement>(':scope > .g-play');
  if (splitLayout && stage.classList.contains('is-split') && rail && play) {
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const kids = [...holder.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
    kids.forEach((el, index) => {
      el.dataset.stageIndex = String(index);
    });
    markSplit(kids, true);
    const parts = splitNodes(kids);
    morph(rail, parts.rail.map((el) => el.outerHTML).join(''));
    morph(play, parts.play.map((el) => el.outerHTML).join(''));
    return;
  }
  releaseStage(stage);
  morph(stage, html);
  layoutStage(stage, splitLayout);
}
