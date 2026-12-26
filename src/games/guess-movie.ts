import { MOVIES } from '../data/movies';
import type { GameDefinition, PlayerId, Rng } from './types';
import { canAct, isRecord, other, rematchButton, scoreboard, seatLabel, statusBar, turnBanner, esc } from './ui';
import { cleanGuess, normalizeGuess } from './shared/text';

const ROUNDS = 6;
const MAX_MISSES = 4;

export interface GuessMovieState {
  order: number[];
  round: number;
  guesser: PlayerId;
  misses: number;
  solved: boolean;
  revealed: boolean;
  lastGuess: string | null;
  scores: [number, number];
  winner: PlayerId | 'draw' | null;
}

export type GuessMovieAction = { type: 'guess'; text: string } | { type: 'next' } | { type: 'rematch' };

function pickOrder(rng: Rng): number[] {
  const ids = MOVIES.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, ROUNDS);
}

function fresh(rng: Rng, guesser: PlayerId, scores: [number, number]): GuessMovieState {
  return { order: pickOrder(rng), round: 0, guesser, misses: 0, solved: false, revealed: false, lastGuess: null, scores, winner: null };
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
      return { ...state, round: state.round + 1, guesser: other(state.guesser), misses: 0, solved: false, revealed: false, lastGuess: null };
    }
    if (state.winner !== null || state.solved || state.revealed || player !== state.guesser) return state;
    const movie = movieOf(state);
    if (normalizeGuess(action.text) === normalizeGuess(movie.title)) {
      const scores: [number, number] = [...state.scores];
      scores[player] += Math.max(1, MAX_MISSES - state.misses);
      return { ...state, solved: true, lastGuess: action.text, scores };
    }
    const misses = state.misses + 1;
    return { ...state, misses, revealed: misses >= MAX_MISSES, lastGuess: action.text };
  },

  redact(state, viewer) {
    if (viewer === state.guesser || state.solved || state.revealed || state.winner !== null) return state;
    // The partner setting the pace still should not see the title early on a shared screen;
    // online, the non-guesser may watch, so the title stays hidden until the round ends.
    return state;
  },

  isAction(value): value is GuessMovieAction {
    if (!isRecord(value)) return false;
    if (value.type === 'next' || value.type === 'rematch') return true;
    return value.type === 'guess' && cleanGuess(value.text) !== null;
  },

  view(state, { viewer, names }) {
    if (state.winner !== null) {
      const line = state.winner === 'draw' ? 'A perfect tie.' : `${seatLabel(names, state.winner, viewer)} knows the movies better.`;
      return `${scoreboard(names, state.scores, viewer, undefined, 'points')}${statusBar(line, 'win')}${rematchButton(0)}`;
    }
    const movie = movieOf(state);
    const over = state.solved || state.revealed;
    const shown = Math.min(movie.hints.length, state.misses + 1);
    const hints = movie.hints
      .slice(0, shown)
      .map((hint, i) => `<li>Hint ${i + 1}: ${esc(hint)}</li>`)
      .join('');
    const myGuess = !over && canAct(viewer, state.guesser);
    let status: string;
    if (state.solved) status = statusBar(`Yes! It was ${esc(movie.title)}.`, 'win');
    else if (state.revealed) status = statusBar(`Out of hints. It was ${esc(movie.title)}.`, 'info');
    else if (state.lastGuess) status = `${statusBar(`“${esc(state.lastGuess)}” is not it. A new hint is open.`, 'info')}${turnBanner(state.guesser, viewer, names, 'Guess the movie.')}`;
    else status = turnBanner(state.guesser, viewer, names, 'Guess the movie.');

    const form = myGuess
      ? `<form class="g-form" data-game-form="guess" data-as="${state.guesser}">
          <label>Movie title <input name="text" maxlength="48" autocomplete="off" required /></label>
          <button type="submit" class="btn btn--primary">Guess</button>
        </form>`
      : '';
    const next = over ? `<div class="g-actions"><button type="button" class="btn btn--primary" ${canAct(viewer, state.guesser) || viewer === 'both' ? `data-act='{"type":"next"}' data-as="${state.guesser}"` : 'disabled'}>Next movie</button></div>` : '';

    return `${scoreboard(names, state.scores, viewer, over ? undefined : state.guesser, 'points')}
      ${status}
      <p class="g-muted">Movie ${state.round + 1} of ${ROUNDS}</p>
      <ol class="g-list">${hints}</ol>
      ${form}${next}`;
  },
};
