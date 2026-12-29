import { describe, expect, it } from 'vitest';
import { battleship, SEA } from '../src/games/battleship';
import { checkers, legalSteps, type CheckersState } from '../src/games/checkers';
import { guessNumber } from '../src/games/guess-number';
import { guessMovie, lettersOf } from '../src/games/guess-movie';
import { tapBattle, TAP_CAP } from '../src/games/tap-battle';
import { drawGuess } from '../src/games/draw-guess';
import { wouldYouRatherGame } from '../src/games/paired-games';
import { dotCount } from '../src/games/perception';
import { DRAW_WORDS } from '../src/data/draw-words';
import { MOVIES } from '../src/data/movies';
import { seededRng } from '../src/lib/random';
import { canRematch } from '../src/lib/player/rematch';

const rng = seededRng(7);

describe('Battleship', () => {
  it('hides unhit enemy ships from the other player', () => {
    let state = battleship.setup(rng);
    state = battleship.reduce(state, { type: 'auto' }, 0, rng);
    state = battleship.reduce(state, { type: 'ready' }, 0, rng);
    state = battleship.reduce(state, { type: 'auto' }, 1, rng);
    state = battleship.reduce(state, { type: 'ready' }, 1, rng);
    const seen = battleship.redact(state, 0);
    expect(seen.fleets[0].flat().length).toBe(17);
    expect(seen.fleets[1].flat().length).toBe(0);
    const cell = state.fleets[1][0]![0]!;
    state = battleship.reduce(state, { type: 'fire', cell }, 0, rng);
    const after = battleship.redact(state, 0);
    expect(after.shots[0][cell]).toBe('hit');
    expect(after.fleets[1].flat()).not.toContain(state.fleets[1][1]![0]);
  });

  it('pass-and-play battle only shows the attack grid', () => {
    let state = battleship.setup(rng);
    state = battleship.reduce(state, { type: 'auto' }, 0, rng);
    state = battleship.reduce(state, { type: 'ready' }, 0, rng);
    state = battleship.reduce(state, { type: 'auto' }, 1, rng);
    state = battleship.reduce(state, { type: 'ready' }, 1, rng);
    const html = battleship.view(state, { viewer: 'both', names: ['Ada', 'Bea'] });
    expect(html).not.toContain('Your fleet');
    expect(html.match(/is-ship/g)).toBeNull();
  });

  it('hides the locked fleet from the next player in pass-and-play placement', () => {
    let state = battleship.setup(rng);
    state = battleship.reduce(state, { type: 'auto' }, 0, rng);
    state = battleship.reduce(state, { type: 'ready' }, 0, rng);
    const html = battleship.view(state, { viewer: 'both', names: ['Ada', 'Bea'] });
    expect(html).not.toContain('Your fleet');
    expect(html.match(/is-ship/g)).toBeNull();
  });

  it('rejects overlapping placement', () => {
    let state = battleship.setup(rng);
    state = battleship.reduce(state, { type: 'place', cell: 0 }, 0, rng);
    const again = battleship.reduce(state, { type: 'place', cell: 0 }, 0, rng);
    expect(again).toBe(state);
    expect(state.fleets[0][0]).toHaveLength(5);
    expect(SEA).toBe(10);
  });
});

describe('Checkers', () => {
  it('forces a capture when one is available', () => {
    const board = Array<CheckersState['board'][number]>(64).fill(0);
    // Player 0 man on row 5, player 1 man directly ahead, landing square empty.
    board[5 * 8 + 2] = 1;
    board[4 * 8 + 3] = 2;
    board[0 * 8 + 1] = 2;
    const state: CheckersState = { board, turn: 0, starter: 0, selected: null, chain: null, winner: null, scores: [0, 0] };
    const steps = legalSteps(state, 5 * 8 + 2);
    expect(steps).toEqual([{ to: 3 * 8 + 4, jump: 4 * 8 + 3 }]);
    const quiet = legalSteps(state, 5 * 8 + 2).filter((s) => s.jump === null);
    expect(quiet).toHaveLength(0);
  });

  it('crowns a man that reaches the far row', () => {
    let state = checkers.setup(rng);
    const board = state.board.slice();
    board.fill(0);
    board[1 * 8 + 2] = 1;
    board[7 * 8 + 0] = 2;
    state = { ...state, board };
    state = checkers.reduce(state, { type: 'pick', cell: 1 * 8 + 2 }, 0, rng);
    state = checkers.reduce(state, { type: 'move', to: 0 * 8 + 1 }, 0, rng);
    expect(state.board[0 * 8 + 1]).toBe(3);
  });
});

describe('Guess the number', () => {
  it('keeps the secret hidden until the round ends', () => {
    let state = guessNumber.setup(rng);
    state = guessNumber.reduce(state, { type: 'pick', value: 12 }, 0, rng);
    state = guessNumber.reduce(state, { type: 'pick', value: 80 }, 1, rng);
    expect(guessNumber.redact(state, 0).secrets[1]).toBeNull();
    state = guessNumber.reduce(state, { type: 'guess', value: 40 }, 0, rng);
    expect(state.history[0]?.hint).toBe('low');
    state = guessNumber.reduce(state, { type: 'guess', value: 10 }, 1, rng);
    state = guessNumber.reduce(state, { type: 'guess', value: 80 }, 0, rng);
    expect(state.winner).toBe(0);
    expect(guessNumber.redact(state, 1).secrets[0]).toBe(12);
  });
});

describe('Guess the movie', () => {
  it('shows some letters and is solved by guessing the rest', () => {
    let state = guessMovie.setup(rng);
    const letters = lettersOf(MOVIES[state.order[0]!]!.title);
    expect(state.given.length).toBeGreaterThan(0);
    expect(state.given.length).toBeLessThan(letters.length);
    const wrong = [...'ZQXJKVWY'].find((l) => !letters.includes(l))!;
    state = guessMovie.reduce(state, { type: 'letter', letter: wrong }, 0, rng);
    expect(state.misses).toBe(1);
    expect(guessMovie.reduce(state, { type: 'letter', letter: wrong }, 0, rng)).toBe(state);
    expect(state.solved).toBe(false);
    for (const letter of letters) state = guessMovie.reduce(state, { type: 'letter', letter }, 0, rng);
    expect(state.solved).toBe(true);
    expect(state.scores[0]).toBeGreaterThan(0);
    state = guessMovie.reduce(state, { type: 'next' }, 0, rng);
    expect(state.tried).toEqual([]);
    expect(state.given.every((l) => lettersOf(MOVIES[state.order[1]!]!.title).includes(l))).toBe(true);
  });

  it('only accepts single capital letters', () => {
    expect(guessMovie.isAction({ type: 'letter', letter: 'A' })).toBe(true);
    expect(guessMovie.isAction({ type: 'letter', letter: 'AB' })).toBe(false);
    expect(guessMovie.isAction({ type: 'letter', letter: 'a' })).toBe(false);
  });
});

describe('Tap battle', () => {
  it('awards the round to the higher count and caps impossible scores', () => {
    expect(tapBattle.isAction({ type: 'report', taps: TAP_CAP + 1 })).toBe(false);
    let state = tapBattle.setup(rng);
    state = tapBattle.reduce(state, { type: 'arm' }, 0, rng);
    state = tapBattle.reduce(state, { type: 'arm' }, 1, rng);
    state = tapBattle.reduce(state, { type: 'report', taps: 40 }, 0, rng);
    state = tapBattle.reduce(state, { type: 'report', taps: 55 }, 1, rng);
    expect(state.winner).toBe(1);
    expect(state.scores).toEqual([0, 1]);
  });
});

describe('Draw and guess', () => {
  it('hides the word from the guesser and solves on a correct guess', () => {
    let state = drawGuess.setup(rng);
    const word = DRAW_WORDS[state.words[0]!]!;
    expect(drawGuess.redact(state, 1).words[0]).toBe(-1);
    state = drawGuess.reduce(state, { type: 'stroke', points: [10, 10, 40, 80] }, 0, rng);
    expect(state.strokes).toHaveLength(1);
    state = drawGuess.reduce(state, { type: 'guess', text: word }, 1, rng);
    expect(state.solved).toBe(true);
  });

  it('ends cooperatively after the last word and allows a rematch', () => {
    let state = drawGuess.setup(rng);
    for (let i = 0; i < state.words.length; i++) {
      const guesser = state.drawer === 0 ? 1 : 0;
      state = drawGuess.reduce(state, { type: 'guess', text: DRAW_WORDS[state.words[i]!]! }, guesser, rng);
      state = drawGuess.reduce(state, { type: 'next' }, 0, rng);
    }
    expect(state.phase).toBe('over');
    expect(canRematch(state)).toBe(true);
    expect(drawGuess.view(state, { viewer: 0, names: ['Sam', 'Alex'] })).toContain('together');
    expect(drawGuess.reduce(state, { type: 'rematch' }, 0, rng).phase).toBe('play');
  });

  it('hides the word on one phone until the drawer passes the device', () => {
    let state = drawGuess.setup(rng);
    const word = DRAW_WORDS[state.words[0]!]!;
    state = drawGuess.reduce(state, { type: 'stroke', points: [10, 10, 40, 80] }, 0, rng);
    const drawing = drawGuess.view(state, { viewer: 'both', names: ['Sam', 'Alex'] });
    expect(drawing).toContain(word);
    expect(drawing).not.toContain('data-game-form="guess"');
    state = drawGuess.reduce(state, { type: 'pass' }, 0, rng);
    const guessing = drawGuess.view(state, { viewer: 'both', names: ['Sam', 'Alex'] });
    expect(guessing).not.toContain(word);
    expect(guessing).toContain('data-game-form="guess"');
  });

  it('keeps a long stroke instead of dropping the line', () => {
    let state = drawGuess.setup(rng);
    const points = Array.from({ length: 160 }, (_, i) => (i % 2 === 0 ? i * 4 : 200));
    expect(drawGuess.isAction({ type: 'stroke', points })).toBe(true);
    state = drawGuess.reduce(state, { type: 'stroke', points }, 0, rng);
    expect(state.strokes[0]?.points).toHaveLength(160);
  });
});

describe('Dot count', () => {
  it('awards the round to the closer count', () => {
    let state = dotCount.setup(rng);
    const count = state.rounds[0]!.count!;
    state = dotCount.reduce(state, { type: 'answer', value: count }, 0, rng);
    state = dotCount.reduce(state, { type: 'answer', value: count + 4 }, 1, rng);
    expect(state.phase).toBe('reveal');
    expect(state.roundWinner).toBe(0);
    expect(state.scores).toEqual([1, 0]);
    state = dotCount.reduce(state, { type: 'continue' }, 0, rng);
    expect(state.round).toBe(1);
  });
});

describe('Would You Rather', () => {
  it('does not mark the first pass-and-play pick on the next player screen', () => {
    let state = wouldYouRatherGame.setup(rng);
    state = wouldYouRatherGame.reduce(state, { type: 'pick', option: 0 }, 0, rng);
    const html = wouldYouRatherGame.view(state, { viewer: 'both', names: ['Ada', 'Bea'] });
    expect(html).toContain('Bea, pick your answer');
    expect(html).not.toContain('is-picked');
    expect(html).not.toContain('aria-pressed="true"');
  });
});
