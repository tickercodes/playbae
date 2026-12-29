import { MOVIES } from '../data/movies';
import type { GameDefinition, PlayerId, Rng } from './types';
import { act, canAct, isRecord, other, scoreboard, seatLabel, statusBar, esc } from './ui';

const ROUNDS = 6;
const MAX_MISSES = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface GuessMovieState {
  order: number[];
  round: number;
  guesser: PlayerId;
  /** Letters shown from the start of the round. */
  given: string[];
  tried: string[];
  misses: number;
  solved: boolean;
  revealed: boolean;
  lastGuess: string | null;
  scores: [number, number];
  winner: PlayerId | 'draw' | null;
}

export type GuessMovieAction = { type: 'letter'; letter: string } | { type: 'next' } | { type: 'rematch' };

function pickOrder(rng: Rng): number[] {
  const ids = MOVIES.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, ROUNDS);
}

export function lettersOf(title: string): string[] {
  return [...new Set(title.toUpperCase().replace(/[^A-Z]/g, ''))];
}

function givenLetters(title: string, rng: Rng): string[] {
  const letters = lettersOf(title);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j]!, letters[i]!];
  }
  const count = Math.min(letters.length - 1, Math.max(1, Math.round(letters.length / 3)));
  return letters.slice(0, Math.max(0, count));
}

function fresh(rng: Rng, guesser: PlayerId, scores: [number, number]): GuessMovieState {
  const order = pickOrder(rng);
  return {
    order,
    round: 0,
    guesser,
    given: givenLetters(MOVIES[order[0]!]!.title, rng),
    tried: [],
    misses: 0,
    solved: false,
    revealed: false,
    lastGuess: null,
    scores,
    winner: null,
  };
}

function movieOf(state: GuessMovieState) {
  return MOVIES[state.order[state.round]!]!;
}

export const guessMovie: GameDefinition<GuessMovieState, GuessMovieAction> = {
  setup: (rng) => fresh(rng, 0, [0, 0]),

  reduce(state, action, player, rng) {
    if (action.type === 'rematch') {
      if (state.winner === null) return state;
      return fresh(rng, other(state.guesser), state.scores);
    }
    if (action.type === 'next') {
      if (!state.solved && !state.revealed) return state;
      if (state.round + 1 >= ROUNDS) {
        const winner = state.scores[0] === state.scores[1] ? 'draw' : state.scores[0] > state.scores[1] ? 0 : 1;
        return { ...state, winner };
      }
      const round = state.round + 1;
      return {
        ...state,
        round,
        guesser: other(state.guesser),
        given: givenLetters(MOVIES[state.order[round]!]!.title, rng),
        tried: [],
        misses: 0,
        solved: false,
        revealed: false,
        lastGuess: null,
      };
    }
    if (state.winner !== null || state.solved || state.revealed || player !== state.guesser) return state;
    const { letter } = action;
    if (state.given.includes(letter) || state.tried.includes(letter)) return state;
    const tried = [...state.tried, letter];
    const needed = lettersOf(movieOf(state).title);
    if (needed.includes(letter)) {
      const solved = needed.every((l) => state.given.includes(l) || tried.includes(l));
      if (!solved) return { ...state, tried, lastGuess: letter };
      const scores: [number, number] = [...state.scores];
      scores[player] += Math.max(1, MAX_MISSES - state.misses);
      return { ...state, tried, solved: true, lastGuess: letter, scores };
    }
    const misses = state.misses + 1;
    return { ...state, tried, misses, revealed: misses >= MAX_MISSES, lastGuess: letter };
  },

  redact: (state) => state,

  isAction(value): value is GuessMovieAction {
    if (!isRecord(value)) return false;
    if (value.type === 'next' || value.type === 'rematch') return true;
    return value.type === 'letter' && typeof value.letter === 'string' && /^[A-Z]$/.test(value.letter);
  },

  view(state, { viewer, names }) {
    if (state.winner !== null) {
      const line = state.winner === 'draw' ? 'A perfect tie.' : `${seatLabel(names, state.winner, viewer)} knows the movies better.`;
      return `${scoreboard(names, state.scores, viewer, undefined, 'points')}${statusBar(line, 'win')}`;
    }
    const movie = movieOf(state);
    const over = state.solved || state.revealed;
    const needed = lettersOf(movie.title);
    const open = (l: string) => over || state.given.includes(l) || state.tried.includes(l);
    const words = movie.title
      .toUpperCase()
      .split(/\s+/)
      .map((word) => {
        const tiles = [...word]
          .map((ch) => {
            if (!/[A-Z]/.test(ch)) return `<span class="mv-tile mv-tile--mark">${esc(ch)}</span>`;
            const shown = open(ch);
            const missed = state.revealed && !state.given.includes(ch) && !state.tried.includes(ch);
            return `<span class="mv-tile${shown ? ' is-open' : ''}${missed ? ' is-missed' : ''}" data-key="${ch}${shown ? 1 : 0}">${shown ? ch : ''}</span>`;
          })
          .join('');
        return `<span class="mv-word">${tiles}</span>`;
      })
      .join('');
    const spoken = movie.title
      .toUpperCase()
      .replace(/[A-Z]/g, (ch) => (open(ch) ? ch : '_'))
      .split('')
      .join(' ');

    const hintIndex = Math.min(movie.hints.length - 1, Math.floor((state.misses * movie.hints.length) / MAX_MISSES));
    const lives = Array.from({ length: MAX_MISSES }, (_, i) => `<i class="${i < MAX_MISSES - state.misses ? 'is-on' : ''}"></i>`).join('');
    const myGuess = !over && canAct(viewer, state.guesser);

    let status: string;
    if (state.solved) status = statusBar(`Yes! It was ${esc(movie.title)}.`, 'win');
    else if (state.revealed) status = statusBar(`Out of tries. It was ${esc(movie.title)}.`, 'info');
    else if (state.lastGuess && !needed.includes(state.lastGuess)) status = statusBar(`No ${state.lastGuess} in this one.`, 'info');
    else if (state.lastGuess) status = statusBar(`${state.lastGuess} is in the title!`, 'turn');
    else status = statusBar(`${seatLabel(names, state.guesser, viewer)}, guess the missing letters.`, 'turn');
    if (!over && !myGuess) status = statusBar(`${seatLabel(names, state.guesser, viewer)} is guessing letters.`, 'wait');

    const keys = over
      ? ''
      : `<div class="mv-keys" role="group" aria-label="Letters">${ALPHABET.map((l) => {
          const used = state.given.includes(l) || state.tried.includes(l);
          const cls = used ? (needed.includes(l) ? ' is-hit' : ' is-miss') : '';
          const attrs = myGuess && !used ? act({ type: 'letter', letter: l }, state.guesser) : 'disabled';
          return `<button type="button" class="mv-key${cls}" ${attrs}>${l}</button>`;
        }).join('')}</div>`;
    const next = over
      ? `<div class="g-actions"><button type="button" class="btn btn--primary" ${canAct(viewer, state.guesser) ? act({ type: 'next' }, state.guesser) : 'disabled'}>${state.round + 1 >= ROUNDS ? 'See results' : 'Next movie'}</button></div>`
      : '';

    return `${scoreboard(names, state.scores, viewer, over ? undefined : state.guesser, 'points')}
      ${status}
      <p class="g-progress">Movie ${state.round + 1} of ${ROUNDS}</p>
      <div class="mv-board" data-key="movie-${state.round}">
        <p class="mv-hint">Hint: ${esc(movie.hints[hintIndex]!)}</p>
        <div class="mv-title" role="img" aria-label="${esc(spoken)}">${words}</div>
        ${over ? '' : `<p class="mv-lives"><span class="mv-lives__dots" aria-hidden="true">${lives}</span>${MAX_MISSES - state.misses} ${MAX_MISSES - state.misses === 1 ? 'miss' : 'misses'} left</p>`}
      </div>
      ${keys}${next}`;
  },
};
