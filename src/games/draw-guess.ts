import { DRAW_WORDS } from '../data/draw-words';
import type { GameDefinition, PlayerId, Rng } from './types';
import { isInt, isRecord, other, rematchButton, scoreboard, seatLabel, statusBar, turnBanner, esc } from './ui';
import { cleanGuess, normalizeGuess } from './shared/text';

const ROUNDS = 4;
const MAX_STROKES = 160;
const MAX_POINTS = 240;

export interface Stroke {
  points: number[];
}

export interface DrawGuessState {
  words: number[];
  round: number;
  drawer: PlayerId;
  strokes: Stroke[];
  solved: boolean;
  lastGuess: string | null;
  misses: number;
  scores: [number, number];
  winner: PlayerId | 'draw' | null;
  /** One phone: the drawer has passed the device, so the word stays hidden. */
  passed: boolean;
}

export type DrawGuessAction =
  | { type: 'stroke'; points: number[] }
  | { type: 'clear' }
  | { type: 'guess'; text: string }
  | { type: 'pass' }
  | { type: 'next' }
  | { type: 'rematch' };

function pickWords(rng: Rng): number[] {
  const ids = DRAW_WORDS.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, ROUNDS);
}

function fresh(rng: Rng, drawer: PlayerId, scores: [number, number]): DrawGuessState {
  return { words: pickWords(rng), round: 0, drawer, strokes: [], solved: false, lastGuess: null, misses: 0, scores, winner: null, passed: false };
}

function wordOf(state: DrawGuessState): string {
  return DRAW_WORDS[state.words[state.round]!]!;
}

function validPoints(points: unknown): points is number[] {
  if (!Array.isArray(points) || points.length < 4 || points.length > MAX_POINTS * 2 || points.length % 2 !== 0) return false;
  return points.every((n) => isInt(n, 0, 1000));
}

export const drawGuess: GameDefinition<DrawGuessState, DrawGuessAction> = {
  setup: (rng) => fresh(rng, 0, [0, 0]),

  reduce(state, action, player, rng) {
    if (action.type === 'rematch') {
      if (state.winner === null) return state;
      return fresh(rng, other(state.drawer), state.scores);
    }
    if (action.type === 'next') {
      if (!state.solved) return state;
      if (state.round + 1 >= ROUNDS) {
        const winner = state.scores[0] === state.scores[1] ? 'draw' : state.scores[0] > state.scores[1] ? 0 : 1;
        return { ...state, winner };
      }
      return { ...state, round: state.round + 1, drawer: other(state.drawer), strokes: [], solved: false, lastGuess: null, misses: 0, passed: false };
    }
    if (state.winner !== null || state.solved) return state;
    if (action.type === 'stroke') {
      if (player !== state.drawer || state.strokes.length >= MAX_STROKES) return state;
      return { ...state, strokes: [...state.strokes, { points: action.points }] };
    }
    if (action.type === 'clear') {
      if (player !== state.drawer || state.strokes.length === 0 || state.passed) return state;
      return { ...state, strokes: [] };
    }
    if (action.type === 'pass') {
      if (player !== state.drawer || state.passed || state.strokes.length === 0) return state;
      return { ...state, passed: true };
    }
    if (player === state.drawer) return state;
    const word = wordOf(state);
    if (normalizeGuess(action.text) === normalizeGuess(word)) {
      const scores: [number, number] = [...state.scores];
      scores[player] += 1;
      scores[state.drawer] += 1;
      return { ...state, solved: true, lastGuess: action.text, scores };
    }
    return { ...state, lastGuess: action.text, misses: state.misses + 1 };
  },

  redact(state, viewer) {
    if (viewer === state.drawer || state.solved || state.winner !== null) return state;
    return { ...state, words: state.words.map((id, i) => (i === state.round ? -1 : id)) };
  },

  isAction(value): value is DrawGuessAction {
    if (!isRecord(value)) return false;
    if (value.type === 'clear' || value.type === 'pass' || value.type === 'next' || value.type === 'rematch') return true;
    if (value.type === 'guess') return cleanGuess(value.text) !== null;
    return value.type === 'stroke' && validPoints(value.points);
  },

  view(state, { viewer, names }) {
    if (state.winner !== null) {
      const line = state.winner === 'draw' ? 'Tied sketch artists.' : `${seatLabel(names, state.winner, viewer)} takes the sketch off.`;
      return `${scoreboard(names, state.scores, viewer, undefined, 'points')}${statusBar(line, 'win')}${rematchButton(0)}`;
    }
    const local = viewer === 'both';
    const drawing = local ? !state.passed : viewer === state.drawer;
    const word = state.words[state.round] === -1 ? '' : wordOf(state);
    const strokes = esc(JSON.stringify(state.strokes));
    let status: string;
    if (state.solved) status = statusBar(`Guessed it: ${esc(wordOf(state))}.`, 'win');
    else if (state.lastGuess) status = statusBar(`“${esc(state.lastGuess)}” is not it. Keep going.`, 'info');
    else if (drawing) status = turnBanner(state.drawer, viewer, names, local ? `Draw this, then pass the phone: ${word}` : `Draw this: ${word}`);
    else if (local) status = turnBanner(other(state.drawer), viewer, names, 'Guess the drawing. The word stays hidden.');
    else status = turnBanner(state.drawer, viewer, names, 'Drawing…', 'Drawing. Guess the word.');

    const tools =
      drawing && !state.solved
        ? `<div class="g-actions"><button type="button" class="btn" data-act='{"type":"clear"}' data-as="${state.drawer}">Clear</button>${
            local ? `<button type="button" class="btn btn--primary" data-act='{"type":"pass"}' data-as="${state.drawer}" ${state.strokes.length ? '' : 'disabled'}>Pass the phone</button>` : ''
          }</div>`
        : '';
    const guess =
      !state.solved && (local ? state.passed : viewer !== state.drawer)
        ? `<form class="g-form" data-game-form="guess" data-as="${local ? other(state.drawer) : viewer}">
            <label>Your guess <input name="text" maxlength="48" autocomplete="off" required /></label>
            <button type="submit" class="btn btn--primary">Guess</button>
          </form>`
        : '';
    const next = state.solved
      ? `<div class="g-actions"><button type="button" class="btn btn--primary" data-act='{"type":"next"}'>Next word</button></div>`
      : '';

    return `${scoreboard(names, state.scores, viewer, state.solved ? undefined : state.drawer, 'points')}
      ${status}
      <p class="g-muted">Word ${state.round + 1} of ${ROUNDS}</p>
      <canvas class="draw-pad" data-draw data-key="pad-${state.round}" data-strokes="${strokes}" data-live="${drawing && !state.solved ? '1' : '0'}" data-as="${state.drawer}" width="640" height="420" aria-label="Drawing pad"></canvas>
      ${tools}${guess}${next}`;
  },
};
