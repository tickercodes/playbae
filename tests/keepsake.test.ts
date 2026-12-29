import { describe, expect, it } from 'vitest';
import { GIFTS } from '../src/data/keepsake/gifts';
import { CARE_ROUNDS, HATCHLINGS, TRAITS } from '../src/data/keepsake/hatchlings';
import { TUNE_MOODS } from '../src/data/keepsake/tunes';
import { UNIVERSES } from '../src/data/keepsake/universes';
import { anotherUs, ending } from '../src/games/keepsake/another-us';
import { BOX, BUDGET, DREAM_POINTS, giftMarket, LOVED_POINTS, score, type GiftMarketState } from '../src/games/keepsake/gift-market';
import { hatchDay, hatchlingFor } from '../src/games/keepsake/hatch-day';
import { inspire, musicBox } from '../src/games/keepsake/music-box';
import { SECRET, type Pair } from '../src/games/keepsake/shared';
import type { AnyGame } from '../src/games/types';
import { BASS_ROWS, decodeTune, encodeTune, harmony, MELODY_ROWS, REST } from '../src/lib/music-box';
import { canRematch } from '../src/lib/player/rematch';
import { seededRng } from '../src/lib/random';

const rng = seededRng(11);
const names = ['Ada', 'Bea'] as const;

/** Every action a view offers must be one the reducer accepts. */
function offered(game: AnyGame, state: unknown) {
  for (const viewer of [0, 1, 'both'] as const) {
    const seen = viewer === 'both' ? state : game.redact(state, viewer);
    const html = game.view(seen, { viewer, names });
    expect(html).not.toContain('undefined');
    for (const [, raw] of html.matchAll(/data-act="([^"]+)"/g)) {
      const action: unknown = JSON.parse(raw!.replace(/&quot;/g, '"'));
      expect(game.isAction(action), raw).toBe(true);
    }
  }
}

describe('Another Us', () => {
  it('plays a full life and hides the first pick', () => {
    let s = anotherUs.reduce(anotherUs.setup(rng), { type: 'start' }, 0, rng);
    const total = UNIVERSES[s.universe]!.chapters.length;
    for (let chapter = 0; chapter < total; chapter++) {
      offered(anotherUs, s);
      s = anotherUs.reduce(s, { type: 'pick', option: 1, chapter }, 0, rng);
      expect(anotherUs.redact(s, 1).picks[0]).toBe(SECRET);
      expect(anotherUs.view(s, { viewer: 'both', names })).toContain('Pass to Bea');
      s = anotherUs.reduce(s, { type: 'pass', step: chapter }, 1, rng);
      expect(anotherUs.view(s, { viewer: 'both', names })).not.toContain('is-picked');
      s = anotherUs.reduce(s, { type: 'pick', option: chapter % 2, chapter }, 1, rng);
      offered(anotherUs, s);
      s = anotherUs.reduce(s, { type: 'next', chapter }, 0, rng);
    }
    expect(s.phase).toBe('over');
    expect(canRematch(s)).toBe(true);
    expect(ending(s).matches).toBe(Math.floor(total / 2));
    offered(anotherUs, s);
    const again = anotherUs.reduce(s, { type: 'rematch' }, 0, rng);
    expect(again.universe).not.toBe(s.universe);
  });

  it('ignores a stale pick from an earlier chapter', () => {
    let s = anotherUs.reduce(anotherUs.setup(rng), { type: 'start' }, 0, rng);
    s = anotherUs.reduce(s, { type: 'pick', option: 0, chapter: 0 }, 0, rng);
    s = anotherUs.reduce(s, { type: 'pick', option: 0, chapter: 0 }, 1, rng);
    s = anotherUs.reduce(s, { type: 'next', chapter: 0 }, 0, rng);
    expect(anotherUs.reduce(s, { type: 'pick', option: 0, chapter: 0 }, 1, rng)).toBe(s);
  });

  it('gives everyone the same daily universe', () => {
    const a = anotherUs.reduce(anotherUs.setup(seededRng(1)), { type: 'daily', day: 20000 }, 0, rng);
    const b = anotherUs.reduce(anotherUs.setup(seededRng(2)), { type: 'daily', day: 20000 }, 1, rng);
    expect(a.universe).toBe(b.universe);
  });
});

function wished(): GiftMarketState {
  let s = giftMarket.setup(rng);
  for (const p of [0, 1] as const) {
    for (const gift of s.catalog.slice(p * 3, p * 3 + 3)) s = giftMarket.reduce(s, { type: 'wish', gift }, p, rng);
    s = giftMarket.reduce(s, { type: 'wished' }, p, rng);
  }
  return s;
}

describe('Gift Market', () => {
  it('keeps wishlists and bids secret', () => {
    let s = giftMarket.setup(rng);
    offered(giftMarket, s);
    s = giftMarket.reduce(s, { type: 'wish', gift: s.catalog[0]! }, 0, rng);
    expect(giftMarket.redact(s, 1).wishes[0]).toEqual([SECRET]);
    expect(giftMarket.reduce(s, { type: 'wished' }, 0, rng)).toBe(s);
    s = wished();
    expect(s.phase).toBe('bid');
    offered(giftMarket, s);
    s = giftMarket.reduce(s, { type: 'draft', value: 7, lot: 0 }, 0, rng);
    expect(giftMarket.redact(s, 1).draft[0]).toBe(0);
    s = giftMarket.reduce(s, { type: 'bid', value: 7, lot: 0 }, 0, rng);
    expect(giftMarket.redact(s, 1).bids[0]).toBe(SECRET);
    offered(giftMarket, s);
  });

  it('charges only the winner and rejects overspending', () => {
    let s = wished();
    expect(giftMarket.reduce(s, { type: 'bid', value: BUDGET + 1, lot: 0 }, 0, rng)).toBe(s);
    s = giftMarket.reduce(s, { type: 'bid', value: 5, lot: 0 }, 0, rng);
    s = giftMarket.reduce(s, { type: 'bid', value: 3, lot: 0 }, 1, rng);
    expect(s.hearts).toEqual([BUDGET - 5, BUDGET]);
    expect(s.sold[0]!.winners).toEqual([0]);
    offered(giftMarket, s);
  });

  it('scores dream and loved gifts for the giver', () => {
    let s = wished();
    // Seat 0 buys seat 1's three dream gifts (lots 3 to 5) and one extra (lot 6).
    while (s.phase === 'bid') {
      const lot = s.sold.length;
      s = giftMarket.reduce(s, { type: 'bid', value: lot >= 3 && lot <= 6 ? 2 : 0, lot }, 0, rng);
      s = giftMarket.reduce(s, { type: 'bid', value: 0, lot }, 1, rng);
      s = giftMarket.reduce(s, { type: 'next', lot: lot + 1 }, 0, rng);
    }
    expect(s.phase).toBe('unwrap');
    expect(s.unwrapped[0]).toBe(true);
    offered(giftMarket, s);
    s = giftMarket.reduce(s, { type: 'love', gift: s.catalog[6]! }, 1, rng);
    expect(giftMarket.redact(s, 0).loved[1]).toEqual([]);
    s = giftMarket.reduce(s, { type: 'unwrapped' }, 1, rng);
    expect(s.phase).toBe('over');
    expect(score(s, 0)).toBe(3 * DREAM_POINTS + LOVED_POINTS);
    expect(score(s, 1)).toBe(0);
    offered(giftMarket, s);
  });

  it('stops bidding once boxes are full or hearts run out', () => {
    let s = wished();
    while (s.phase === 'bid') {
      const lot = s.sold.length;
      s = giftMarket.reduce(s, { type: 'bid', value: 1, lot }, 0, rng);
      s = giftMarket.reduce(s, { type: 'bid', value: 1, lot }, 1, rng);
      s = giftMarket.reduce(s, { type: 'next', lot: lot + 1 }, 0, rng);
    }
    expect(s.sold).toHaveLength(BOX);
    expect(s.phase).toBe('unwrap');
  });

  it('has unique gifts', () => {
    expect(GIFTS).toHaveLength(12);
    expect(giftMarket.setup(rng).catalog).toHaveLength(12);
    expect(new Set(GIFTS.map((g) => g.id)).size).toBe(GIFTS.length);
  });
});

describe('Hatch Day', () => {
  it('offers every trait in every round and covers every trait pair', () => {
    for (const round of CARE_ROUNDS) expect(round.options.map((o) => o.trait).sort()).toEqual([...TRAITS].sort());
    expect(new Set(HATCHLINGS.map((h) => [...h.traits].sort().join())).size).toBe(6);
  });

  it('hatches the creature matching the strongest traits', () => {
    const pick = (round: number, trait: string) => CARE_ROUNDS[round]!.options.findIndex((o) => o.trait === trait);
    const history = CARE_ROUNDS.map((_, r): Pair<number> => [pick(r, 'playful'), pick(r, 'dreamy')]);
    expect(hatchlingFor({ history, tiebreak: [0, 1, 2, 3] }).id).toBe('luma');
  });

  it('plays through to naming', () => {
    let s = hatchDay.setup(rng);
    for (let round = 0; round < CARE_ROUNDS.length; round++) {
      offered(hatchDay, s);
      s = hatchDay.reduce(s, { type: 'care', option: 0, round }, 0, rng);
      expect(hatchDay.redact(s, 1).picks[0]).toBe(SECRET);
      s = hatchDay.reduce(s, { type: 'care', option: 2, round }, 1, rng);
      offered(hatchDay, s);
      s = hatchDay.reduce(s, { type: 'next', round }, 0, rng);
    }
    s = hatchDay.reduce(s, { type: 'name', index: 2 }, 1, rng);
    expect(s.name).toBe(2);
    offered(hatchDay, s);
  });
});

describe('Music Box', () => {
  it('keeps each part private until both are done', () => {
    let s = musicBox.reduce(musicBox.setup(rng), { type: 'mood', index: 1 }, 0, rng);
    offered(musicBox, s);
    expect(musicBox.reduce(s, { type: 'done' }, 0, rng)).toBe(s);
    s = musicBox.reduce(s, { type: 'note', step: 0, row: 3 }, 0, rng);
    s = musicBox.reduce(s, { type: 'note', step: 1, row: 2 }, 1, rng);
    expect(musicBox.reduce(s, { type: 'note', step: 5, row: 0 }, 1, rng)).toBe(s);
    expect(musicBox.redact(s, 1).melody.every((n) => n === REST)).toBe(true);
    expect(musicBox.redact(s, 0).bass.every((n) => n === REST)).toBe(true);
    s = musicBox.reduce(s, { type: 'done' }, 0, rng);
    expect(musicBox.reduce(s, { type: 'note', step: 1, row: 1 }, 0, rng)).toBe(s);
    offered(musicBox, s);
    s = musicBox.reduce(s, { type: 'done' }, 1, rng);
    expect(s.phase).toBe('together');
    expect(musicBox.redact(s, 1).melody[0]).toBe(3);
    offered(musicBox, s);
    s = musicBox.reduce(s, { type: 'finish' }, 1, rng);
    offered(musicBox, s);
    expect(musicBox.reduce(s, { type: 'rematch' }, 0, rng).lead).toBe(1);
  });

  it('round-trips tunes through a link and rejects junk', () => {
    const tune = { mood: 2, title: 1, melody: inspire('melody', rng), bass: inspire('bass', rng) };
    expect(decodeTune(encodeTune(tune))).toEqual(tune);
    expect(decodeTune('99999999999999')).toBeNull();
    expect(decodeTune('<script>')).toBeNull();
    expect(harmony(tune)).toBeGreaterThanOrEqual(0);
  });

  it('matches each mood to the grid size', () => {
    for (const m of TUNE_MOODS) {
      expect(m.scale).toHaveLength(MELODY_ROWS);
      expect(m.bass).toHaveLength(BASS_ROWS);
    }
  });
});
