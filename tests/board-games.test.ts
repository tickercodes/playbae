import { describe, expect, it } from 'vitest';
import { ticTacToe, type TicTacToeState } from '../src/games/tic-tac-toe';
import { dotsAndBoxes, type DotsState } from '../src/games/dots-and-boxes';
import { memoryMatch, type MemoryState } from '../src/games/memory-match';
import { checkers } from '../src/games/checkers';
import { seededRng } from '../src/lib/random';
import type { PlayerId } from '../src/games/types';

const rng = seededRng(42);

function play<S, A>(game: { reduce(s: S, a: A, p: PlayerId, r: () => number): S }, state: S, moves: Array<[A, PlayerId]>): S {
  return moves.reduce((s, [a, p]) => game.reduce(s, a, p, rng), state);
}

describe('Tic Tac Toe', () => {
  it('detects a draw', () => {
    // X O X / X O O / O X X
    const order = [0, 1, 2, 4, 3, 5, 7, 6, 8];
    let s: TicTacToeState = ticTacToe.setup(rng);
    for (const cell of order) s = ticTacToe.reduce(s, { type: 'mark', cell }, s.turn, rng);
    expect(s.draw).toBe(true);
    expect(s.winner).toBeNull();
  });

  it('detects a diagonal win', () => {
    let s: TicTacToeState = ticTacToe.setup(rng);
    for (const cell of [0, 1, 4, 2, 8]) s = ticTacToe.reduce(s, { type: 'mark', cell }, s.turn, rng);
    expect(s.winner).toBe(0);
    expect(s.line).toEqual([0, 4, 8]);
  });
});

describe('Dots and Boxes', () => {
  it('awards a box and an extra turn to the player who closes it', () => {
    let s: DotsState = dotsAndBoxes.setup(rng);
    // Box (0,0): top h0, bottom h4, left v0, right v1.
    s = dotsAndBoxes.reduce(s, { type: 'line', dir: 'h', index: 0 }, 0, rng);
    s = dotsAndBoxes.reduce(s, { type: 'line', dir: 'h', index: 4 }, 1, rng);
    s = dotsAndBoxes.reduce(s, { type: 'line', dir: 'v', index: 0 }, 0, rng);
    s = dotsAndBoxes.reduce(s, { type: 'line', dir: 'v', index: 1 }, 1, rng);
    expect(s.boxes[0]).toBe(1);
    expect(s.points).toEqual([0, 1]);
    expect(s.turn).toBe(1);
  });

  it('finishes when every box is claimed', () => {
    let s: DotsState = dotsAndBoxes.setup(rng);
    for (let i = 0; i < 20; i++) s = dotsAndBoxes.reduce(s, { type: 'line', dir: 'h', index: i }, s.turn, rng);
    for (let i = 0; i < 20; i++) s = dotsAndBoxes.reduce(s, { type: 'line', dir: 'v', index: i }, s.turn, rng);
    expect(s.boxes.every((b) => b !== null)).toBe(true);
    expect(s.winner !== null || s.draw).toBe(true);
    expect(s.points[0] + s.points[1]).toBe(16);
  });
});

describe('Memory Match', () => {
  const pairOf = (s: MemoryState, i: number) => s.cards.findIndex((c, j) => j !== i && c === s.cards[i]);

  it('deals 18 picture pairs', () => {
    const s = memoryMatch.setup(rng);
    expect(s.cards).toHaveLength(36);
    expect(new Set(s.cards).size).toBe(18);
    const flipped = memoryMatch.reduce(s, { type: 'flip', card: 0 }, 0, rng);
    expect(memoryMatch.view(flipped, { viewer: 'both', names: ['Ada', 'Bea'] })).toContain('mm-card__art');
  });

  it('keeps the turn after a match', () => {
    let s = memoryMatch.setup(rng);
    const b = pairOf(s, 0);
    s = memoryMatch.reduce(s, { type: 'flip', card: 0 }, 0, rng);
    s = memoryMatch.reduce(s, { type: 'flip', card: b }, 0, rng);
    expect(s.points).toEqual([1, 0]);
    expect(s.turn).toBe(0);
    expect(s.flipped).toEqual([]);
  });

  it('passes the turn after a mismatch is acknowledged', () => {
    let s = memoryMatch.setup(rng);
    const miss = s.cards.findIndex((c) => c !== s.cards[0]);
    s = memoryMatch.reduce(s, { type: 'flip', card: 0 }, 0, rng);
    s = memoryMatch.reduce(s, { type: 'flip', card: miss }, 0, rng);
    expect(memoryMatch.reduce(s, { type: 'flip', card: 5 }, 0, rng)).toBe(s);
    s = memoryMatch.reduce(s, { type: 'continue' }, 0, rng);
    expect(s.turn).toBe(1);
  });

  it('never reveals face-down cards to a viewer', () => {
    let s = memoryMatch.setup(rng);
    s = memoryMatch.reduce(s, { type: 'flip', card: 3 }, 0, rng);
    const redacted = memoryMatch.redact(s, 1);
    expect(redacted.cards.filter(Boolean)).toEqual([s.cards[3]]);
  });
});

describe('Two-device board view', () => {
  const names = ['Ada', 'Bea'] as const;

  it('tells each online player when it is their turn', () => {
    const start = ticTacToe.setup(rng);
    const host = ticTacToe.view(start, { viewer: 0, names });
    const guest = ticTacToe.view(start, { viewer: 1, names });
    expect(host).toContain('is-yours');
    expect(host).toContain('<strong>You</strong>');
    expect(guest).toContain('<strong>Ada</strong>');
    expect(guest).not.toContain('is-yours');
  });

  it('shows player 1 their own checkers side at the bottom', () => {
    const start = checkers.setup(rng);
    const host = checkers.view(start, { viewer: 0, names });
    const guest = checkers.view(start, { viewer: 1, names });
    const firstPiece = (html: string) => html.match(/ck-piece ck-piece--p(\d)/)?.[1];
    const lastPiece = (html: string) => [...html.matchAll(/ck-piece ck-piece--p(\d)/g)].at(-1)?.[1];
    expect(firstPiece(host)).toBe('1');
    expect(lastPiece(host)).toBe('0');
    expect(firstPiece(guest)).toBe('0');
    expect(lastPiece(guest)).toBe('1');
  });
});
