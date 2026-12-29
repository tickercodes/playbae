import type { GameDefinition, PlayerId } from './types';
import { canAct, isInt, isRecord, other, scoreboard, seatLabel, statusBar, turnBanner } from './ui';

export const NUMBER_MIN = 1;
export const NUMBER_MAX = 100;

export interface NumberGuess {
  by: PlayerId;
  value: number;
  hint: 'low' | 'high' | 'correct';
}

export interface GuessNumberState {
  secrets: [number | null, number | null];
  phase: 'pick' | 'guess' | 'over';
  turn: PlayerId;
  starter: PlayerId;
  history: NumberGuess[];
  winner: PlayerId | null;
  scores: [number, number];
}

export type GuessNumberAction = { type: 'pick'; value: number } | { type: 'guess'; value: number } | { type: 'rematch' };

function fresh(starter: PlayerId, scores: [number, number]): GuessNumberState {
  return { secrets: [null, null], phase: 'pick', turn: starter, starter, history: [], winner: null, scores };
}

export const guessNumber: GameDefinition<GuessNumberState, GuessNumberAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.phase !== 'over') return state;
      return fresh(other(state.starter), state.scores);
    }
    if (action.type === 'pick') {
      if (state.phase !== 'pick' || state.secrets[player] !== null) return state;
      const secrets: [number | null, number | null] = [...state.secrets];
      secrets[player] = action.value;
      const both = secrets[0] !== null && secrets[1] !== null;
      return { ...state, secrets, phase: both ? 'guess' : 'pick', turn: both ? state.starter : state.turn };
    }
    if (state.phase !== 'guess' || player !== state.turn) return state;
    const target = state.secrets[other(player)];
    if (target === null) return state;
    const hint: NumberGuess['hint'] = action.value === target ? 'correct' : action.value < target ? 'low' : 'high';
    const history = [...state.history, { by: player, value: action.value, hint }];
    if (hint !== 'correct') return { ...state, history, turn: other(player) };
    const scores: [number, number] = [...state.scores];
    scores[player] += 1;
    return { ...state, history, winner: player, phase: 'over', scores };
  },

  redact(state, viewer) {
    const secrets: [number | null, number | null] = [...state.secrets];
    if (state.phase !== 'over') secrets[other(viewer)] = null;
    return { ...state, secrets };
  },

  isAction(value): value is GuessNumberAction {
    if (!isRecord(value)) return false;
    if (value.type === 'rematch') return true;
    if (value.type === 'pick' || value.type === 'guess') return isInt(value.value, NUMBER_MIN, NUMBER_MAX);
    return false;
  },

  view(state, { viewer, names }) {
    const seat: PlayerId = viewer === 'both' ? (state.phase === 'pick' ? (state.secrets[0] === null ? 0 : 1) : state.turn) : viewer;
    const scores = scoreboard(names, state.scores, viewer, state.phase === 'guess' ? state.turn : undefined, 'wins');

    if (state.phase === 'pick') {
      const picked = state.secrets[seat] !== null;
      const status = picked
        ? statusBar(`Number locked. Waiting for ${seatLabel(names, other(seat), viewer)}…`, 'wait')
        : statusBar(`${viewer === 'both' ? `${seatLabel(names, seat, viewer)}, pick` : 'Pick'} a secret number from ${NUMBER_MIN} to ${NUMBER_MAX}.`, 'turn');
      const form = picked
        ? ''
        : `<form class="g-form" data-game-form="pick" data-as="${seat}">
            <label>Secret number <input name="value" type="number" min="${NUMBER_MIN}" max="${NUMBER_MAX}" inputmode="numeric" required /></label>
            <button type="submit" class="btn btn--primary">Lock it in</button>
          </form>`;
      const board = `<div class="num-board" data-key="pick-${seat}"><strong class="num-board__range">${NUMBER_MIN}–${NUMBER_MAX}</strong><p>${picked ? 'Your number is locked.' : 'Choose a number for your partner to find.'}</p></div>`;
      return `${scores}${status}${board}${form}`;
    }

    const rows = state.history
      .map((g) => {
        const hint = g.hint === 'correct' ? 'correct' : g.hint === 'low' ? 'too low' : 'too high';
        return `<li><strong>${seatLabel(names, g.by, viewer)}</strong> guessed ${g.value} · ${hint}</li>`;
      })
      .join('');
    const myTurn = state.phase === 'guess' && canAct(viewer, state.turn);
    const status =
      state.winner !== null
        ? statusBar(`${seatLabel(names, state.winner, viewer)} found the number. It was ${state.secrets[other(state.winner)]}.`, 'win')
        : turnBanner(state.turn, viewer, names, `Guess ${seatLabel(names, other(state.turn), viewer)}'s number.`);
    const form = myTurn
      ? `<form class="g-form" data-game-form="guess" data-as="${state.turn}">
          <label>Your guess <input name="value" type="number" min="${NUMBER_MIN}" max="${NUMBER_MAX}" inputmode="numeric" required /></label>
          <button type="submit" class="btn btn--primary">Guess</button>
        </form>`
      : '';
    const secret = state.secrets[seat];
    const own = secret !== null && state.phase !== 'over' ? `<p>Your secret number is ${secret}.</p>` : '';
    let low = NUMBER_MIN;
    let high = NUMBER_MAX;
    for (const g of state.history) {
      if (g.by !== seat) continue;
      if (g.hint === 'low') low = Math.max(low, g.value + 1);
      if (g.hint === 'high') high = Math.min(high, g.value - 1);
    }
    const head =
      state.winner !== null
        ? `<strong class="num-board__range">${state.secrets[other(state.winner)]}</strong>`
        : `<strong class="num-board__range">${low}–${high}</strong><p>${myTurn ? `Find ${seatLabel(names, other(seat), viewer)}'s number in this range.` : `${seatLabel(names, state.turn, viewer)} is guessing.`}</p>`;
    return `${scores}${status}<div class="num-board">${head}${own}${rows ? `<ol class="g-list">${rows}</ol>` : ''}</div>${form}`;
  },
};