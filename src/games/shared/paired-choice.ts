import type { GameDefinition, PlayerId, Rng, ViewContext } from '../types';
import { shuffledIndices } from '../../lib/random';
import { act, canAct, esc, isInt, isRecord, other, playerCards, scoreboard, statusBar } from '../ui';

/** A pick the viewer may not see yet (partner has answered, not revealed). */
export const HIDDEN = -1;

export interface PairedRound {
  item: number;
  picks: [number, number];
  /** Seat answering about themself in `roles` mode. */
  subject: PlayerId;
}

export interface PairedState {
  order: number[];
  round: number;
  picks: [number | null, number | null];
  revealed: boolean;
  history: PairedRound[];
  finished: boolean;
}

export type PairedAction = { type: 'pick'; option: number } | { type: 'next' } | { type: 'again' };

export interface PromptContext extends ViewContext {
  /** In `roles` mode, the partner being asked about; null in `match` mode. */
  subject: PlayerId | null;
}

export interface PairedConfig {
  itemCount: number;
  rounds: number;
  /**
   * `match`: both answer the same prompt and compare.
   * `roles`: the subject answers about themself and the partner guesses; roles alternate.
   */
  mode: 'match' | 'roles';
  shuffle?: boolean;
  options(item: number): readonly string[];
  /** Must return escaped HTML. */
  prompt(item: number, ctx: PromptContext): string;
  /** Must return escaped HTML. */
  summary(history: readonly PairedRound[], ctx: ViewContext): string;
  /** Picks that count as a "match" for the reveal badge. Defaults to equality. */
  isMatch?(item: number, picks: [number, number]): boolean;
  /** Labels for the two answer slots on reveal; defaults to the players' names. */
  revealLabels?(round: PairedRound, ctx: ViewContext): [string, string];
}

const subjectFor = (round: number): PlayerId => (round % 2 === 0 ? 0 : 1);

const pickingSeat = (state: PairedState): PlayerId | undefined => {
  if (state.finished || state.revealed) return undefined;
  if (state.picks[0] === null) return 0;
  if (state.picks[1] === null) return 1;
  return undefined;
};

export function createPairedGame(config: PairedConfig): GameDefinition<PairedState, PairedAction> {
  const rounds = Math.min(config.rounds, config.itemCount);
  const isMatch = config.isMatch ?? ((_item: number, p: [number, number]) => p[0] === p[1]);

  const deal = (rng: Rng): PairedState => ({
    order: config.shuffle === false ? Array.from({ length: config.itemCount }, (_, i) => i) : shuffledIndices(config.itemCount, rng),
    round: 0,
    picks: [null, null],
    revealed: false,
    history: [],
    finished: false,
  });

  return {
    setup: deal,

    reduce(state, action, player, rng) {
      if (action.type === 'again') return state.finished ? deal(rng) : state;
      if (state.finished) return state;

      if (action.type === 'pick') {
        const item = state.order[state.round]!;
        if (state.revealed || state.picks[player] !== null) return state;
        if (action.option >= config.options(item).length) return state;
        const picks: [number | null, number | null] = [...state.picks];
        picks[player] = action.option;
        return { ...state, picks, revealed: picks[0] !== null && picks[1] !== null };
      }

      if (!state.revealed) return state;
      const history = [
        ...state.history,
        { item: state.order[state.round]!, picks: state.picks as [number, number], subject: subjectFor(state.round) },
      ];
      const round = state.round + 1;
      return { ...state, history, round, picks: [null, null], revealed: false, finished: round >= rounds };
    },

    redact(state, viewer) {
      if (state.revealed) return state;
      const hidden = other(viewer);
      const picks: [number | null, number | null] = [...state.picks];
      if (picks[hidden] !== null) picks[hidden] = HIDDEN;
      return { ...state, picks };
    },

    isAction: (v): v is PairedAction =>
      isRecord(v) && (v.type === 'next' || v.type === 'again' || (v.type === 'pick' && isInt(v.option, 0, 15))),

    view(state, ctx) {
      const { viewer, names } = ctx;
      // Only `roles` mode is scored: the guesser earns a point for each correct guess.
      const players = (active?: PlayerId) => {
        if (config.mode !== 'roles') return playerCards(names, viewer, active);
        const played: PairedRound[] = state.revealed
          ? [...state.history, { item: state.order[state.round]!, picks: state.picks as [number, number], subject: subjectFor(state.round) }]
          : state.history;
        const score = (guesser: PlayerId) => countMatches(played, (r) => r.subject !== guesser && isMatch(r.item, r.picks));
        return scoreboard(names, [score(0), score(1)], viewer, active, 'points');
      };

      if (state.finished) {
        return `${players()}${config.summary(state.history, ctx)}<div class="g-actions"><button type="button" class="btn btn--primary" ${act({ type: 'again' })}>Play another round</button></div>`;
      }

      const item = state.order[state.round]!;
      const subject = config.mode === 'roles' ? subjectFor(state.round) : null;
      const options = config.options(item);
      const progress = `<p class="g-progress">Question ${state.round + 1} of ${rounds}</p>`;

      if (state.revealed) {
        const picks = state.picks as [number, number];
        const labels = config.revealLabels?.({ item, picks, subject: subjectFor(state.round) }, ctx) ?? [esc(names[0]), esc(names[1])];
        const matched = isMatch(item, picks);
        return `${players()}${progress}<div class="pc-prompt" data-key="${state.round}">${config.prompt(item, { ...ctx, subject })}</div>
          <div class="pc-reveal">
            ${([0, 1] as const).map((p) => `<div class="pc-answer pc-answer--p${p}"><span>${labels[p]}</span><strong>${esc(options[picks[p]] ?? '')}</strong></div>`).join('')}
          </div>
          <p class="pc-badge ${matched ? 'is-match' : 'is-miss'}">${matched ? (config.mode === 'roles' ? 'Nailed it!' : "It's a match!") : config.mode === 'roles' ? 'Not quite' : 'Talk it out!'}</p>
          <div class="g-actions"><button type="button" class="btn btn--primary" ${act({ type: 'next' })}>${state.round + 1 >= rounds ? 'See results' : 'Next question'}</button></div>`;
      }

      const seat: PlayerId | null = viewer === 'both' ? (state.picks[0] === null ? 0 : 1) : viewer;
      const waitingOnMe = seat !== null && canAct(viewer, seat) && state.picks[seat] === null;
      const promptCtx = { ...ctx, viewer: viewer === 'both' ? seat : viewer, subject };

      let status: string;
      if (waitingOnMe) {
        const role = subject === null ? 'pick your answer' : seat === subject ? 'answer about yourself' : `guess ${esc(names[subject])}'s answer`;
        status = statusBar(viewer === 'both' ? `${esc(names[seat])}, ${role} (no peeking!)` : `Your turn: ${role}`, 'turn');
      } else {
        status = statusBar(`Locked in. Waiting for ${esc(names[other(seat ?? 0)])}…`, 'wait');
      }

      const mine = viewer === 'both' ? null : state.picks[viewer];
      const buttons = options
        .map((label, i) => {
          const picked = mine === i;
          const attrs = waitingOnMe ? act({ type: 'pick', option: i }, seat!) : 'disabled';
          return `<button type="button" class="pc-option${picked ? ' is-picked' : ''}" ${attrs} aria-pressed="${picked}">${esc(label)}</button>`;
        })
        .join('');

      return `${players(pickingSeat(state))}${progress}<div class="pc-prompt" data-key="${state.round}">${config.prompt(item, promptCtx as PromptContext)}</div>${status}
        <div class="pc-options pc-options--${options.length}">${buttons}</div>`;
    },
  };
}

export function countMatches(history: readonly PairedRound[], isMatch: (r: PairedRound) => boolean = (r) => r.picks[0] === r.picks[1]): number {
  return history.filter(isMatch).length;
}
