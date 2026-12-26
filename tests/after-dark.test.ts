import { describe, expect, it } from 'vitest';
import { GAME_SLUGS, isAdultGame } from '../src/data/game-slugs';
import { GAMES } from '../src/data/games';
import { RIDDLES } from '../src/data/after-dark/prompts';
import { DICE_GOAL, loveDice, roleplayRoulette, scratchAndTease, spinTheBottle } from '../src/games/after-dark/chance';
import { burnChance, dirtyMinds, keepAStraightFace, LAYERS, ribbonPull, slowBurn, stripHighLow } from '../src/games/after-dark/duels';
import { FANTASY_ROUNDS, fantasyMatch, midnightMenu, SECRET, secretSpots, sharedFantasies } from '../src/games/after-dark/secrets';
import { GAME_LOADERS } from '../src/games/registry';
import type { PlayerId } from '../src/games/types';
import { seededRng } from '../src/lib/random';

const adult = GAME_SLUGS.filter(isAdultGame);
const names = ['Sam', 'Alex'] as const;

describe('After dark catalog', () => {
  it('marks exactly the after dark category as adult', () => {
    expect(adult).toHaveLength(12);
    expect(GAMES.filter((g) => g.category === 'afterdark').map((g) => g.slug)).toEqual(adult);
  });

  it('gives every riddle a valid answer and four different options', () => {
    for (const r of RIDDLES) {
      expect(new Set(r.options).size).toBe(4);
      expect(r.options[r.answer]).toBeTruthy();
    }
  });
});

/** Presses random buttons the way a shared phone would, so every screen gets rendered. */
describe.each(adult)('%s', (slug) => {
  it('never dead-ends or renders a broken screen', async () => {
    const game = await GAME_LOADERS[slug]();
    for (let seed = 1; seed <= 12; seed++) {
      const rng = seededRng(seed);
      let state = game.setup(rng);
      for (let step = 0; step < 250; step++) {
        for (const viewer of [0, 1] as const) {
          expect(game.view(game.redact(state, viewer), { viewer, names })).not.toMatch(/undefined|NaN|\[object/);
        }
        const html = game.view(state, { viewer: 'both', names });
        expect(html).not.toMatch(/undefined|NaN|\[object/);
        const buttons = [...html.matchAll(/data-act="([^"]*)"(?: data-as="(\d)")?/g)];
        expect(buttons.length, `stuck at step ${step}`).toBeGreaterThan(0);
        const [, raw, seat] = buttons[Math.floor(rng() * buttons.length)]!;
        const action: unknown = JSON.parse(raw!.replaceAll('&quot;', '"'));
        expect(game.isAction(action)).toBe(true);
        const next = game.reduce(state, action, Number(seat ?? 0) as PlayerId, rng);
        expect(next === state, `dead button ${raw}`).toBe(false);
        state = next;
      }
    }
  });
});

describe('After dark rules', () => {
  const rng = seededRng(3);

  it('Love Dice: one reroll that always changes the face, and a wish at the goal', () => {
    let s = loveDice.reduce(loveDice.setup(rng), { type: 'roll' }, 0, rng);
    const before = s.dice![1];
    s = loveDice.reduce(s, { type: 'reroll', die: 1 }, 0, rng);
    expect(s.dice![1]).not.toBe(before);
    expect(loveDice.reduce(s, { type: 'reroll', die: 0 }, 0, rng)).toBe(s);
    expect(loveDice.reduce({ ...s, scores: [DICE_GOAL - 1, 0] }, { type: 'done' }, 1, rng).winner).toBe(0);
  });

  it('Spin the Bottle: points at the theme it dealt and only spins forward', () => {
    let s = spinTheBottle.setup(rng);
    for (let i = 0; i < 20; i++) {
      const from = s.angle;
      s = spinTheBottle.reduce(s, { type: 'spin' }, s.turn, rng);
      expect(s.angle).toBeGreaterThan(from);
      expect(s.angle % 360).toBe(s.theme! * 45);
      s = spinTheBottle.reduce(s, { type: 'skip' }, 0, rng);
    }
    expect(s.scores).toEqual([0, 0]);
  });

  it('Roleplay Roulette: keeps held reels, and only the partner can accept', () => {
    let s = roleplayRoulette.reduce(roleplayRoulette.setup(rng), { type: 'pull' }, 0, rng);
    const kept = s.reels![0];
    s = roleplayRoulette.reduce(s, { type: 'hold', reel: 0 }, 0, rng);
    s = roleplayRoulette.reduce(s, { type: 'pull' }, 0, rng);
    expect(s.reels![0]).toBe(kept);
    s = roleplayRoulette.reduce(s, { type: 'offer' }, 0, rng);
    expect(roleplayRoulette.reduce(s, { type: 'answer', yes: true }, 0, rng)).toBe(s);
    expect(roleplayRoulette.reduce(s, { type: 'answer', yes: true }, 1, rng).phase).toBe('scene');
  });

  it('Scratch and Tease: hides unscratched tiles', () => {
    let s = scratchAndTease.setup(rng);
    s = scratchAndTease.reduce(s, { type: 'scratch', tile: 4 }, 0, rng);
    const seen = scratchAndTease.redact(s, 1).tiles;
    expect(seen.filter((t) => t !== -1)).toEqual([s.tiles[4]]);
  });

  it('Strip High Low: a miss costs the guesser, and only they choose how to pay', () => {
    const s = { ...stripHighLow.setup(rng), card: 12 };
    let miss = s;
    while (miss.loser === null) miss = stripHighLow.reduce({ ...s }, { type: 'guess', higher: true }, 0, rng);
    expect(miss.loser).toBe(0);
    expect(stripHighLow.reduce(miss, { type: 'strip' }, 1, rng)).toBe(miss);
    expect(stripHighLow.reduce(miss, { type: 'strip' }, 0, rng).layers).toEqual([LAYERS - 1, LAYERS]);
  });

  it('Slow Burn: banks the pot when safe and loses it on a burn', () => {
    expect(burnChance(5)).toBeGreaterThan(burnChance(0));
    const safe = slowBurn.reduce(slowBurn.setup(rng), { type: 'stoke' }, 0, () => 0.99);
    expect(slowBurn.reduce(safe, { type: 'bank' }, 0, rng).scores[0]).toBe(safe.pot);
    const burned = slowBurn.reduce(safe, { type: 'stoke' }, 0, () => 0);
    expect(burned).toMatchObject({ pot: 0, burned: 0, scores: [0, 0] });
  });

  it('Ribbon Pull: hides the knot until it is pulled', () => {
    const s = ribbonPull.setup(rng);
    expect(ribbonPull.redact(s, 1).knot).toBe(-1);
    const end = ribbonPull.reduce(s, { type: 'pull', ribbon: s.knot }, 0, rng);
    expect(end).toMatchObject({ loser: 0, scores: [0, 1] });
  });

  it('Dirty Minds: a wrong answer lets the partner steal', () => {
    let s = dirtyMinds.setup(rng);
    const { answer } = RIDDLES[s.order[0]!]!;
    s = dirtyMinds.reduce(s, { type: 'answer', option: (answer + 1) % 4 }, 0, rng);
    expect(s.turn).toBe(1);
    expect(dirtyMinds.reduce(s, { type: 'answer', option: answer }, 1, rng).scores).toEqual([0, 1]);
  });

  it('Keep a Straight Face: cracking scores the teaser, surviving scores the target', () => {
    const live = keepAStraightFace.reduce(keepAStraightFace.setup(rng), { type: 'start' }, 0, rng);
    expect(keepAStraightFace.reduce(live, { type: 'cracked' }, 1, rng).scores).toEqual([1, 0]);
    expect(keepAStraightFace.reduce(live, { type: 'survived' }, 0, rng).scores).toEqual([0, 1]);
  });

  it('Secret Spots: sends only found spots to the partner', () => {
    let s = secretSpots.setup(rng);
    for (const p of [0, 1] as const) {
      for (const spot of [1, 4, 7]) s = secretSpots.reduce(s, { type: 'mark', spot }, p, rng);
      s = secretSpots.reduce(s, { type: 'lock' }, p, rng);
    }
    expect(secretSpots.redact(s, 1).spots[0]).toEqual([SECRET, SECRET, SECRET]);
    s = secretSpots.reduce(s, { type: 'guess', spot: 4 }, 0, rng);
    expect(s.found).toEqual({ by: 0, spot: 4 });
    expect(secretSpots.redact(s, 0).spots[1]).toEqual([SECRET, 4, SECRET]);
  });

  it('Fantasy Match: never sends an answer that did not match, even at the end', () => {
    let s = fantasyMatch.setup(rng);
    for (let card = 0; card < FANTASY_ROUNDS; card++) {
      s = fantasyMatch.reduce(s, { type: 'answer', value: card % 3, card }, 0, rng);
      s = fantasyMatch.reduce(s, { type: 'answer', value: card < 6 ? 2 : 0, card }, 1, rng);
    }
    expect(sharedFantasies(s)).toEqual([1, 2, 4, 5]);
    const guest = fantasyMatch.redact(s, 1);
    expect(sharedFantasies(guest)).toEqual([1, 2, 4, 5]);
    expect(guest.answers[0].filter((a) => a !== SECRET)).toHaveLength(4);
  });

  it('Midnight Menu: keeps orders secret until both are complete', () => {
    let s = midnightMenu.setup(rng);
    for (let course = 0; course < 3; course++) s = midnightMenu.reduce(s, { type: 'order', course, dish: 2 }, 0, rng);
    expect(midnightMenu.redact(s, 1).orders[0]).toEqual([SECRET, SECRET, SECRET]);
    for (let course = 0; course < 3; course++) s = midnightMenu.reduce(s, { type: 'order', course, dish: 1 }, 1, rng);
    expect(midnightMenu.redact(s, 1).orders[0]).toEqual([2, 2, 2]);
  });
});
