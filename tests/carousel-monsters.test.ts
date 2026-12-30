import { describe, expect, it } from 'vitest';
import { carouselMonsterAt } from '../src/lib/carousel-monsters';

const MONSTERS = ['controller', 'heart', 'card', 'question', 'disc'] as const;
const FEATURED_COUNT = 12;

describe('carousel monsters', () => {
  it('shows every monster before repeating one', () => {
    const assigned = Array.from({ length: FEATURED_COUNT }, (_, index) => carouselMonsterAt(MONSTERS, index));

    for (let start = 0; start < assigned.length; start += MONSTERS.length) {
      const round = assigned.slice(start, start + MONSTERS.length);
      expect(new Set(round).size).toBe(round.length);
    }

    expect(assigned.slice(0, MONSTERS.length)).toEqual([...MONSTERS]);
    expect(assigned[FEATURED_COUNT - 1]).not.toBe(assigned[0]);
  });
});
