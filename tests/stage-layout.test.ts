// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { layoutStage, paintStage, releaseStage } from '../src/lib/player/stage-layout';

describe('layoutStage', () => {
  it('keeps the board in the center column and sends scores and turn to the side', () => {
    const stage = document.createElement('div');
    stage.innerHTML = `
      <div class="g-scoreboard">scores</div>
      <div class="g-turn">Your turn</div>
      <p class="g-sides">You · red</p>
      <div class="ck-board"></div>
      <div class="g-actions"><button>Rematch</button></div>
    `;

    layoutStage(stage, true);

    const rail = stage.querySelector('.g-rail');
    expect(stage.classList.contains('is-split')).toBe(true);
    expect(stage.querySelector('.ck-board')?.classList.contains('is-board')).toBe(true);
    expect(rail?.querySelector('.g-scoreboard')).not.toBeNull();
    expect(rail?.querySelector('.g-turn')).not.toBeNull();
    expect(rail?.querySelector('.g-sides')).not.toBeNull();
    expect(rail?.querySelector('.g-actions')).toBeNull();
    expect(stage.querySelector(':scope > .g-play > .ck-board')).not.toBeNull();
    expect(stage.querySelector(':scope > .g-play > .g-actions')).not.toBeNull();
  });

  it('restores the flat view order before the next morph', () => {
    const stage = document.createElement('div');
    stage.innerHTML = '<div class="g-scoreboard">scores</div><div class="ck-board"></div><div class="g-actions">again</div>';
    layoutStage(stage, true);
    expect(stage.querySelector('.g-play')).not.toBeNull();
    releaseStage(stage);
    expect(stage.querySelector('.g-play')).toBeNull();
    expect([...stage.children].map((el) => el.classList[0])).toEqual(['g-scoreboard', 'ck-board', 'g-actions']);
  });

  it('keeps players on the left and the result in the play column when there is no board', () => {
    const stage = document.createElement('div');
    stage.innerHTML = '<div class="g-scoreboard">scores</div><p class="g-status">You win</p>';
    layoutStage(stage, true);
    expect(stage.classList.contains('is-split')).toBe(true);
    expect(stage.querySelector('.g-rail .g-scoreboard')).not.toBeNull();
    expect(stage.querySelector('.g-play .g-status')).not.toBeNull();
  });

  it('sends a guess form to the play column even before a list exists', () => {
    const stage = document.createElement('div');
    stage.innerHTML = '<div class="g-scoreboard">scores</div><p class="g-status">Pick</p><form class="g-form">pick</form>';
    layoutStage(stage, true);
    expect(stage.querySelector('.g-rail .g-scoreboard')).not.toBeNull();
    expect(stage.querySelector('.g-play .g-form')).not.toBeNull();
    expect(stage.querySelector('.g-rail .g-status')).not.toBeNull();
  });

  it('updates a split board in place so a click does not rebuild it', () => {
    const stage = document.createElement('div');
    stage.innerHTML = '<div class="g-scoreboard">scores</div><div class="ck-board">one</div>';
    layoutStage(stage, true);
    const board = stage.querySelector('.ck-board');
    paintStage(stage, '<div class="g-scoreboard">scores</div><div class="ck-board">two</div>', true);
    expect(stage.querySelector('.ck-board')).toBe(board);
    expect(board?.textContent).toBe('two');
    expect(stage.querySelector(':scope > .g-play > .ck-board')).toBe(board);
  });

  it('keeps the board above later actions on a narrow screen', () => {
    const stage = document.createElement('div');
    stage.innerHTML = '<div class="g-scoreboard">scores</div><canvas class="draw-pad"></canvas><form class="g-form">guess</form>';
    layoutStage(stage, false);
    expect(stage.classList.contains('is-split')).toBe(false);
    expect(stage.querySelector('.g-rail')).toBeNull();
    expect(stage.querySelector('.g-play')).toBeNull();
    expect([...stage.children].map((el) => el.classList[0])).toEqual(['g-scoreboard', 'draw-pad', 'g-form']);
  });
});
