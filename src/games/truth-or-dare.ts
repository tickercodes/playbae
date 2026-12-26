import type { GameDefinition, PlayerId, Rng } from './types';
import type { Level, PromptCard } from '../data/decks/types';
import { truthOrDare as deck } from '../data/decks/truth-or-dare';
import { shuffledIndices } from '../lib/random';
import { act, canAct, esc, isRecord, other, scoreboard, seatLabel, statusBar, turnBanner } from './ui';

export type LevelFilter = Level | 'all';
type Kind = 'truth' | 'dare';

export const LEVELS: ReadonlyArray<{ id: LevelFilter; label: string }> = [
  { id: 'all', label: 'Mix it up' },
  { id: 'sweet', label: 'Sweet' },
  { id: 'fun', label: 'Funny' },
  { id: 'deep', label: 'Deep' },
  { id: 'flirty', label: 'Flirty' },
];

export interface TruthOrDareState {
  level: LevelFilter;
  turn: PlayerId;
  card: { kind: Kind; text: string } | null;
  completed: [number, number];
  /** Shuffled deck order and read positions; stripped before sending to the guest. */
  order: Record<Kind, number[]>;
  cursor: Record<Kind, number>;
}

export type TruthOrDareAction =
  | { type: 'level'; level: LevelFilter }
  | { type: 'pick'; kind: Kind }
  | { type: 'done' }
  | { type: 'pass' };

const cardsOf = (kind: Kind): PromptCard[] => (kind === 'truth' ? deck.truths : deck.dares);

/** Next card at or after `cursor` matching the level, wrapping around the shuffled order. */
export function drawCard(order: number[], cursor: number, cards: PromptCard[], level: LevelFilter): { text: string; cursor: number } | null {
  for (let step = 0; step < order.length; step++) {
    const pos = (cursor + step) % order.length;
    const card = cards[order[pos]!]!;
    if (level === 'all' || card.level === level) return { text: card.text, cursor: pos + 1 };
  }
  return null;
}

function setup(rng: Rng): TruthOrDareState {
  return {
    level: 'all',
    turn: 0,
    card: null,
    completed: [0, 0],
    order: { truth: shuffledIndices(deck.truths.length, rng), dare: shuffledIndices(deck.dares.length, rng) },
    cursor: { truth: 0, dare: 0 },
  };
}

export const truthOrDareGame: GameDefinition<TruthOrDareState, TruthOrDareAction> = {
  setup,

  reduce(state, action, player) {
    switch (action.type) {
      case 'level':
        return state.card ? state : { ...state, level: action.level };
      case 'pick': {
        if (state.card || player !== state.turn) return state;
        const next = drawCard(state.order[action.kind], state.cursor[action.kind], cardsOf(action.kind), state.level);
        if (!next) return state;
        return { ...state, card: { kind: action.kind, text: next.text }, cursor: { ...state.cursor, [action.kind]: next.cursor } };
      }
      case 'done':
      case 'pass': {
        if (!state.card) return state;
        const completed: [number, number] = [...state.completed];
        if (action.type === 'done') completed[state.turn] += 1;
        return { ...state, card: null, completed, turn: other(state.turn) };
      }
    }
  },

  redact: (state) => ({ ...state, order: { truth: [], dare: [] } }),

  isAction: (v): v is TruthOrDareAction =>
    isRecord(v) &&
    ((v.type === 'level' && LEVELS.some((l) => l.id === v.level)) ||
      (v.type === 'pick' && (v.kind === 'truth' || v.kind === 'dare')) ||
      v.type === 'done' ||
      v.type === 'pass'),

  view(state, { viewer, names }) {
    const mine = canAct(viewer, state.turn);
    const who = seatLabel(names, state.turn, viewer);
    const levels = LEVELS.map(
      (l) =>
        `<button type="button" class="chip${state.level === l.id ? ' is-active' : ''}" ${state.card ? 'disabled' : act({ type: 'level', level: l.id })} aria-pressed="${state.level === l.id}">${l.label}</button>`,
    ).join('');

    let body: string;
    if (!state.card) {
      body = `${turnBanner(state.turn, viewer, names, 'Truth or dare?', 'Choosing truth or dare…')}
        <div class="tod-choices">
          <button type="button" class="tod-pick tod-pick--truth" ${mine ? act({ type: 'pick', kind: 'truth' }, state.turn) : 'disabled'}>Truth</button>
          <button type="button" class="tod-pick tod-pick--dare" ${mine ? act({ type: 'pick', kind: 'dare' }, state.turn) : 'disabled'}>Dare</button>
        </div>`;
    } else {
      // Either partner can confirm: the dare is usually judged by the other person.
      body = `${statusBar(`${who} picked ${state.card.kind}`, 'info')}
        <article class="deck-card deck-card--${state.card.kind}" data-key="${esc(state.card.text)}" aria-live="polite">
          <span class="deck-card__tag">${state.card.kind === 'truth' ? 'Truth' : 'Dare'}</span>
          <p>${esc(state.card.text)}</p>
        </article>
        <div class="g-actions">
          <button type="button" class="btn btn--primary" ${act({ type: 'done' })}>Done ✓</button>
          <button type="button" class="btn btn--ghost" ${act({ type: 'pass' })}>Pass</button>
        </div>`;
    }

    return `${scoreboard(names, state.completed, viewer, state.turn, 'cards completed')}
      <div class="chips" role="group" aria-label="Question level">${levels}</div>${body}`;
  },
};
