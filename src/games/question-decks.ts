import type { GameDefinition, PlayerId } from './types';
import { thirtySixQuestions } from '../data/decks/thirty-six-questions';
import { deepQuestions } from '../data/decks/deep-questions';
import { flirtyQuestions } from '../data/decks/flirty-questions';
import { shuffledIndices } from '../lib/random';
import { act, esc, isRecord, other, scoreboard, seatLabel } from './ui';

export interface DeckState {
  order: number[];
  index: number;
  /** Who answers first for the current card; alternates every card. */
  first: PlayerId;
}

export type DeckAction = { type: 'next' } | { type: 'prev' } | { type: 'shuffle' };

interface DeckConfig {
  cards: ReadonlyArray<{ text: string; eyebrow?: string }>;
  shuffle: boolean;
  closing: string;
}

export function createQuestionDeck(config: DeckConfig): GameDefinition<DeckState, DeckAction> {
  const total = config.cards.length;
  const order = (rng: () => number) => (config.shuffle ? shuffledIndices(total, rng) : Array.from({ length: total }, (_, i) => i));

  return {
    setup: (rng) => ({ order: order(rng), index: 0, first: 0 }),

    // Either partner can advance: conversation decks are cooperative.
    reduce(state, action, _player, rng) {
      switch (action.type) {
        case 'next':
          return state.index >= total ? state : { ...state, index: state.index + 1, first: other(state.first) };
        case 'prev':
          return state.index === 0 ? state : { ...state, index: state.index - 1, first: other(state.first) };
        case 'shuffle':
          return { order: order(rng), index: 0, first: other(state.first) };
      }
    },

    redact: (state) => state,

    isAction: (v): v is DeckAction => isRecord(v) && (v.type === 'next' || v.type === 'prev' || v.type === 'shuffle'),

    view(state, { viewer, names }) {
      const cardsSeen: [number, number] = [state.index, state.index];
      if (state.index >= total) {
        return `${scoreboard(names, [total, total], viewer, undefined, 'cards')}<div class="g-result"><h3>You finished the deck</h3><p>${esc(config.closing)}</p></div>
          <div class="g-actions"><button type="button" class="btn btn--primary" ${act({ type: 'shuffle' })}>Start over</button></div>`;
      }
      const card = config.cards[state.order[state.index]!]!;
      const pct = Math.round((state.index / total) * 100);
      return `${scoreboard(names, cardsSeen, viewer, state.first, 'cards')}<div class="g-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${state.index}" aria-label="Deck progress"><span style="width:${pct}%"></span></div>
        <p class="g-progress">Card ${state.index + 1} of ${total}</p>
        <article class="deck-card" data-key="${state.order[state.index]}" aria-live="polite">
          ${card.eyebrow ? `<span class="deck-card__tag">${esc(card.eyebrow)}</span>` : ''}
          <p>${esc(card.text)}</p>
        </article>
        <p class="g-muted">${seatLabel(names, state.first, viewer)} ${viewer === state.first ? 'answer' : 'answers'} first, then switch.</p>
        <div class="g-actions">
          <button type="button" class="btn btn--ghost" ${state.index === 0 ? 'disabled' : act({ type: 'prev' })}>Back</button>
          <button type="button" class="btn btn--primary" ${act({ type: 'next' })}>Next card</button>
        </div>`;
    },
  };
}

export const thirtySixGame = createQuestionDeck({
  cards: thirtySixQuestions.map((q) => ({ text: q.text, eyebrow: `Set ${q.set} of 3` })),
  shuffle: false,
  closing: 'The original study ended with four minutes of eye contact. Put the phone down and try it. It is harder (and sweeter) than it sounds.',
});

export const deepQuestionsGame = createQuestionDeck({
  cards: deepQuestions,
  shuffle: true,
  closing: 'Pick the answer that surprised you most and talk about it a little longer.',
});

export const flirtyQuestionsGame = createQuestionDeck({
  cards: flirtyQuestions,
  shuffle: true,
  closing: 'Which answer made you blush? Tell each other.',
});
