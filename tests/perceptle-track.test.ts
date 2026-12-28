import { describe, expect, it } from 'vitest';
import { DOT_MAX, DOT_MIN, generateTrackFlight, positionAt } from '../src/lib/perceptle-track';
import { dotCount } from '../src/games/perception';

function rngFrom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

describe('Perceptle track', () => {
  it('lands where the parabola says it should', () => {
    const flight = generateTrackFlight(rngFrom(42));
    const end = positionAt(flight, flight.tLand);
    expect(Math.round(end.x)).toBe(flight.land);
    expect(end.y).toBeCloseTo(0, 5);
    expect(flight.hideAt).toBeCloseTo(flight.tLand * 0.52, 5);
  });
});

describe('Dot count setup', () => {
  it('draws between Perceptle-style bounds', () => {
    for (let seed = 0; seed < 40; seed++) {
      const state = dotCount.setup(rngFrom(seed + 7));
      const count = state.rounds[0]!.count!;
      expect(count).toBeGreaterThanOrEqual(DOT_MIN);
      expect(count).toBeLessThanOrEqual(DOT_MAX);
      expect(state.rounds[0]!.dots).toHaveLength(count);
    }
  });
});