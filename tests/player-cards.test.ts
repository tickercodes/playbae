import { describe, expect, it } from 'vitest';
import { GAME_LOADERS } from '../src/games/registry';
import type { GameSlug } from '../src/data/game-slugs';
import { coupleQuizGame, wouldYouRatherGame } from '../src/games/paired-games';
import { seededRng } from '../src/lib/random';

const rng = seededRng(11);
const ctx = { viewer: 0 as const, names: ['Ada', 'Bea'] as const };

const UNSCORED: GameSlug[] = [
  'truth-or-dare',
  'would-you-rather',
  'never-have-i-ever',
  'love-language-quiz',
  'date-night-ideas',
  '36-questions',
  'deep-questions-for-couples',
  'flirty-questions-for-couples',
  'draw-and-guess',
  'fantasy-match',
  'roleplay-roulette',
  'midnight-menu',
  'another-us',
  'hatch-day',
  'music-box',
];

function cards(html: string): string {
  const start = html.indexOf('class="g-scoreboard');
  expect(start).toBeGreaterThan(-1);
  const cluster = html.indexOf('g-score__cluster', html.indexOf('g-score--p1', start));
  const afterCluster = html.indexOf('</div>', cluster) + 6;
  return html.slice(start, html.indexOf('</div>', afterCluster));
}

describe('player cards', () => {
  it.each(UNSCORED)('%s shows both players without points', async (slug) => {
    const game = await GAME_LOADERS[slug]();
    expect(cards(game.view(game.setup(rng), ctx))).not.toContain('<strong');
  });

  it('keeps Would You Rather unscored through the results', () => {
    let state = wouldYouRatherGame.setup(rng);
    while (!state.finished) {
      state = wouldYouRatherGame.reduce(state, { type: 'pick', option: 0 }, 0, rng);
      state = wouldYouRatherGame.reduce(state, { type: 'pick', option: 1 }, 1, rng);
      const reveal = wouldYouRatherGame.view(state, ctx);
      expect(reveal).toContain('Talk it out!');
      expect(cards(reveal)).not.toContain('<strong');
      state = wouldYouRatherGame.reduce(state, { type: 'next' }, 0, rng);
    }
    expect(cards(wouldYouRatherGame.view(state, ctx))).not.toContain('<strong');
  });

  it('awards a couple quiz point to the guesser on reveal', () => {
    let state = coupleQuizGame.setup(rng);
    state = coupleQuizGame.reduce(state, { type: 'pick', option: 0 }, 0, rng);
    state = coupleQuizGame.reduce(state, { type: 'pick', option: 0 }, 1, rng);
    const html = cards(coupleQuizGame.view(state, ctx));
    const [first, second] = html.split('g-score--p1');
    expect(first).toContain('aria-label="0 points"');
    expect(second).toContain('aria-label="1 points"');
  });
});
