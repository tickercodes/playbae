import { describe, expect, it } from 'vitest';
import { canRematch } from '../src/lib/player/rematch';
import { ticTacToe } from '../src/games/tic-tac-toe';
import { tapBattle } from '../src/games/tap-battle';
import { cryptoRng } from '../src/lib/random';

const rng = cryptoRng;

describe('canRematch', () => {
  it('is false during play and true once a round ends', () => {
    const start = ticTacToe.setup(rng);
    expect(canRematch(start)).toBe(false);
    let s = ticTacToe.reduce(start, { type: 'mark', cell: 0 }, 0, rng);
    s = ticTacToe.reduce(s, { type: 'mark', cell: 3 }, 1, rng);
    s = ticTacToe.reduce(s, { type: 'mark', cell: 1 }, 0, rng);
    s = ticTacToe.reduce(s, { type: 'mark', cell: 4 }, 1, rng);
    s = ticTacToe.reduce(s, { type: 'mark', cell: 2 }, 0, rng);
    expect(s.winner).toBe(0);
    expect(canRematch(s)).toBe(true);
  });

  it('accepts tap battle over states', () => {
    const over = { ...tapBattle.setup(rng), phase: 'over' as const };
    expect(canRematch(over)).toBe(true);
  });
});