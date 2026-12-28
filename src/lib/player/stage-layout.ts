/**
 * Views return a flat list: scores, turn, then the board or card.
 * On a wide screen the play surface stays in the center column and
 * scores and status sit in a side rail; controls stay in play. Nodes are moved, not copied, so
 * morph has to see the flat order again before the next render.
 */
/** Left rail on desktop: read-only context only. Controls stay in the play column. */
const RAIL = [
  '.g-scoreboard',
  '.g-turn',
  '.g-status',
  '.g-sides',
  '.g-muted',
  '.g-progress',
  '.g-meter',
  '.ad-prompt--bottle',
  '.g-actions--rail',
].join(',');

function restoreGroup(group: HTMLElement | null): HTMLElement[] {
  if (!group) return [];
  const items = [...group.children].filter((el): el is HTMLElement => el instanceof HTMLElement);
  group.remove();
  return items;
}

/** Put rail and play nodes back in view order so the next morph can update them in place. */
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

/** Side rail is a desktop layout. Phones keep the view order: status, then board, then actions. */
export function splitStageLayout(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(min-width: 1080px)').matches;
}

export function layoutStage(stage: HTMLElement, splitLayout = splitStageLayout()): void {
  releaseStage(stage);
  const kids = [...stage.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
  kids.forEach((el, index) => {
    el.dataset.stageIndex = String(index);
  });

  const split = splitLayout && kids.length > 0;
  stage.classList.toggle('is-split', split);

  for (const el of kids) {
    const rail = split && el.matches(RAIL);
    el.classList.toggle('is-rail', rail);
    el.classList.toggle('is-board', split && !rail);
  }

  if (!split) return;

  const rail = document.createElement('div');
  rail.className = 'g-rail';
  const play = document.createElement('div');
  play.className = 'g-play';
  stage.insertBefore(rail, stage.firstChild);
  stage.insertBefore(play, rail.nextSibling);
  for (const el of kids) {
    if (el.classList.contains('is-rail')) rail.append(el);
    else play.append(el);
  }

  // Waiting and result screens have no board. Keep the status in the play
  // column so that column still fills the chat height.
  if (![...play.children].some((el) => el instanceof HTMLElement && !el.hidden)) {
    for (const el of [...rail.children]) {
      if (el instanceof HTMLElement && el.matches('.g-status, .g-result')) {
        el.classList.remove('is-rail');
        el.classList.add('is-board');
        play.append(el);
      }
    }
  }
}
