import type { GameDefinition, PlayerId, Rng } from './types';
import { shuffle } from '../lib/random';
import { GIFTS } from '../data/keepsake/gifts';
import { art, artUrls } from './keepsake/art';
import { act, canAct, esc, isInt, isRecord, other, scoreboard, seatSides, turnStatus } from './ui';

const FACES = new Map<string, string>([
  ...GIFTS.map((gift): [string, string] => [`gift-${gift.id}`, gift.name]),
  ['care-balloon', 'Hot air balloon'],
  ['care-drum', 'Drum'],
  ['care-kite', 'Kite'],
  ['care-map', 'Treasure map'],
  ['care-nightlight', 'Star nightlight'],
  ['care-picnic', 'Picnic basket'],
]);
const SYMBOLS = [...FACES.keys()];
const PAIRS = 18;
const CARD_COUNT = PAIRS * 2;

export interface MemoryState {
  /** Card faces. Redacted to '' for cards the viewer is not allowed to see. */
  cards: string[];
  matched: Array<PlayerId | null>;
  flipped: number[];
  turn: PlayerId;
  starter: PlayerId;
  points: [number, number];
  winner: PlayerId | null;
  draw: boolean;
  scores: [number, number];
}

export type MemoryAction = { type: 'flip'; card: number } | { type: 'continue' } | { type: 'rematch' };

function deal(rng: Rng, starter: PlayerId, scores: [number, number]): MemoryState {
  const faces = shuffle(SYMBOLS, rng).slice(0, PAIRS);
  return {
    cards: shuffle([...faces, ...faces], rng),
    matched: Array(PAIRS * 2).fill(null),
    flipped: [],
    turn: starter,
    starter,
    points: [0, 0],
    winner: null,
    draw: false,
    scores,
  };
}

const isMismatch = (s: MemoryState) => s.flipped.length === 2 && s.cards[s.flipped[0]!] !== s.cards[s.flipped[1]!];

export const memoryMatch: GameDefinition<MemoryState, MemoryAction> = {
  images: artUrls(SYMBOLS),
  setup: (rng) => deal(rng, 0, [0, 0]),

  reduce(state, action, player, rng) {
    if (action.type === 'rematch') {
      if (state.winner === null && !state.draw) return state;
      return deal(rng, other(state.starter), state.scores);
    }
    if (state.winner !== null || state.draw || player !== state.turn) return state;

    if (action.type === 'continue') {
      if (!isMismatch(state)) return state;
      return { ...state, flipped: [], turn: other(player) };
    }

    const { card } = action;
    if (state.flipped.length >= 2 || state.flipped.includes(card) || state.matched[card] !== null) return state;
    const flipped = [...state.flipped, card];
    if (flipped.length < 2) return { ...state, flipped };

    const [a, b] = flipped as [number, number];
    if (state.cards[a] !== state.cards[b]) return { ...state, flipped };

    const matched = state.matched.slice();
    matched[a] = player;
    matched[b] = player;
    const points: [number, number] = [...state.points];
    points[player] += 1;
    const finished = matched.every((m) => m !== null);
    const winner = finished && points[0] !== points[1] ? (points[0] > points[1] ? 0 : 1) : null;
    const scores: [number, number] = [...state.scores];
    if (winner !== null) scores[winner] += 1;
    return { ...state, matched, flipped: [], points, winner, draw: finished && winner === null, scores };
  },

  redact(state) {
    const visible = (i: number) => state.matched[i] !== null || state.flipped.includes(i);
    return { ...state, cards: state.cards.map((face, i) => (visible(i) ? face : '')) };
  },

  isAction: (v): v is MemoryAction =>
    isRecord(v) && (v.type === 'continue' || v.type === 'rematch' || (v.type === 'flip' && isInt(v.card, 0, CARD_COUNT - 1))),

  view(state, { viewer, names }) {
    const over = state.winner !== null || state.draw;
    const myTurn = !over && canAct(viewer, state.turn);
    const mismatch = isMismatch(state);
    const cards = state.cards
      .map((face, i) => {
        const owner = state.matched[i];
        const up = owner !== null || state.flipped.includes(i);
        const playable = myTurn && !up && !mismatch;
        const cls = `mm-card${up ? ' is-up' : ''}${owner !== null && owner !== undefined ? ` is-p${owner}` : ''}`;
        const name = FACES.get(face) ?? face;
        const picture = up ? art(face, 'mm-card__art') || esc(name) : '';
        return `<button type="button" class="${cls}" ${playable ? act({ type: 'flip', card: i }, state.turn) : 'disabled'} aria-label="${up ? esc(name) : `Hidden card ${i + 1}`}"><span class="mm-card__inner" aria-hidden="true"><span class="mm-card__back"></span><span class="mm-card__face">${picture}</span></span></button>`;
      })
      .join('');

    // The host schedules this automatically so the mismatched pair stays visible briefly.
    const auto = mismatch ? `<span hidden data-auto="900" ${act({ type: 'continue' }, state.turn)}></span>` : '';
    const status = mismatch
      ? turnStatus({ ...state, winner: null, draw: false }, viewer, names, { hint: 'no match, flipping back…', draw: '' })
      : turnStatus(state, viewer, names, { hint: 'flip two cards', draw: 'Even split. A draw!' });

    return `${scoreboard(names, state.points, viewer, over ? undefined : state.turn, 'points', undefined, ['red', 'blue'])}${status}
      ${seatSides(viewer, names, ['red', 'blue'])}
      <div class="mm-board" role="group" aria-label="Memory cards">${cards}</div>${auto}
      `;
  },
};
