// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { prepareMobileStage, zoneMobilePlay } from '../src/lib/player/mobile-play';

const stageOf = (html: string) => {
  const stage = document.createElement('div');
  stage.innerHTML = html;
  document.body.replaceChildren(stage);
  return stage;
};

describe('mobile play layout', () => {
  it('moves pagination inside the top of the play surface', () => {
    const stage = stageOf(
      prepareMobileStage('<div class="g-scoreboard"></div><p class="g-progress">Card 1 of 3</p><article class="deck-card"><p>Hi</p></article>'),
    );
    expect(stage.querySelector(':scope > .g-progress')).toBeNull();
    const pager = stage.querySelector('.deck-card')!.firstElementChild!;
    expect(pager.className).toBe('g-pager');
    expect(pager.textContent).toBe('Card 1 of 3');
  });

  it('leaves desktop-only player cards out of the phone layout', () => {
    const stage = stageOf(prepareMobileStage('<div class="g-scoreboard g-scoreboard--desk"></div><section class="ks-board"></section>'));
    expect([...stage.children].map((el) => el.className)).toEqual(['ks-board']);
  });

  it('keeps the games-won note under a square board at the foot of the stage', () => {
    const stage = stageOf('<div class="g-scoreboard"></div><div class="db-board"></div><p class="g-muted">Games won</p>');
    zoneMobilePlay(stage, true);
    expect(stage.querySelector<HTMLElement>('.db-board')!.dataset.zone).toBe('both');
    expect(stage.querySelector<HTMLElement>('.g-muted')!.dataset.zone).toBeUndefined();
  });

  it('pins answer options to the bottom', () => {
    const stage = stageOf('<div class="ad-board"><p class="ad-hint">a</p><div class="ad-prompt">b</div><div class="ad-options"></div></div>');
    zoneMobilePlay(stage, true);
    expect(stage.querySelector<HTMLElement>('.ad-prompt')!.dataset.zone).toBe('end');
    expect(stage.querySelector<HTMLElement>('.ad-options')!.dataset.zone).toBeUndefined();
  });

  it('centers content between the header and the controls', () => {
    const stage = stageOf('<div class="g-scoreboard"></div><p class="g-status">Turn</p><div class="num-board"><p>a</p><p>b</p></div><form class="g-form"></form>');
    zoneMobilePlay(stage, true);
    const board = stage.querySelector<HTMLElement>('.num-board')!;
    expect(board.dataset.zone).toBe('both');
    expect((board.firstElementChild as HTMLElement).dataset.zone).toBe('start');
    expect((board.lastElementChild as HTMLElement).dataset.zone).toBe('end');
    expect(stage.querySelector<HTMLElement>('.g-form')!.dataset.zone).toBeUndefined();
    zoneMobilePlay(stage, false);
    expect(stage.querySelector('[data-zone]')).toBeNull();
  });

  it('keeps keepsake steps at the top and bid controls at the bottom', () => {
    const stage = stageOf('<section class="ks-board"><div class="ks-steps"></div><div class="ks-lot"></div><div class="ks-bid"></div><div class="ks-chips"></div><div class="ks-actions"></div></section>');
    zoneMobilePlay(stage, true);
    expect(stage.querySelector<HTMLElement>('.ks-lot')!.dataset.zone).toBe('both');
    expect(stage.querySelector<HTMLElement>('.ks-bid')!.dataset.zone).toBeUndefined();
  });
});
