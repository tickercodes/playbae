import type { GameDefinition, PlayerId } from './types';
import { isRecord, other, rematchButton, scoreboard, seatLabel, statusBar, turnBanner } from './ui';

export const THROWS_EACH = 7;

export interface DartsState {
  scores: [number, number];
  thrown: [number, number];
  turn: PlayerId;
  starter: PlayerId;
  winner: PlayerId | 'draw' | null;
  last: { player: PlayerId; points: number; x: number } | null;
  match: [number, number];
}

export type DartsAction = { type: 'throw'; x: number } | { type: 'rematch' };

/** Pointer speed rises after every throw. Units are board-widths per second. */
export function dartSpeed(thrownTotal: number): number {
  return 0.42 + thrownTotal * 0.07;
}

/** `x` is 0 to 1 across the board. The pointer travels on the horizontal midline. */
export function dartPoints(x: number): number {
  const dx = x - 0.5;
  const dist = Math.abs(dx);
  if (dist > 0.48) return 0;
  if (dist < 0.035) return 50;
  if (dist < 0.08) return 25;
  if (dist < 0.18) return 15;
  if (dist < 0.3) return 10;
  if (dist < 0.42) return 5;
  return 2;
}

function fresh(starter: PlayerId, match: [number, number]): DartsState {
  return { scores: [0, 0], thrown: [0, 0], turn: starter, starter, winner: null, last: null, match };
}

export const darts: GameDefinition<DartsState, DartsAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.winner === null) return state;
      return fresh(other(state.starter), state.match);
    }
    if (state.winner !== null || player !== state.turn || state.thrown[player] >= THROWS_EACH) return state;
    const points = dartPoints(action.x);
    const scores: [number, number] = [...state.scores];
    scores[player] += points;
    const thrown: [number, number] = [...state.thrown];
    thrown[player] += 1;
    const done = thrown[0] >= THROWS_EACH && thrown[1] >= THROWS_EACH;
    let winner: DartsState['winner'] = null;
    const match: [number, number] = [...state.match];
    if (done) {
      winner = scores[0] === scores[1] ? 'draw' : scores[0] > scores[1] ? 0 : 1;
      if (winner !== 'draw') match[winner] += 1;
    }
    const next: PlayerId = thrown[other(player)] < THROWS_EACH ? other(player) : player;
    return { ...state, scores, thrown, winner, match, turn: done ? state.turn : next, last: { player, points, x: action.x } };
  },

  redact: (state) => state,

  isAction: (v): v is DartsAction =>
    isRecord(v) && (v.type === 'rematch' || (v.type === 'throw' && typeof v.x === 'number' && Number.isFinite(v.x) && v.x >= 0 && v.x <= 1)),

  view(state, { viewer, names }) {
    const totalThrows = state.thrown[0] + state.thrown[1];
    const myTurn = state.winner === null && (viewer === 'both' || viewer === state.turn);
    let status: string;
    if (state.winner === 'draw') status = statusBar(`Tied at ${state.scores[0]}. Throw again!`, 'info');
    else if (state.winner !== null) status = statusBar(`${seatLabel(names, state.winner, viewer)} wins the leg, ${Math.max(...state.scores)} to ${Math.min(...state.scores)}.`, 'win');
    else if (state.last) {
      const scored = `${seatLabel(names, state.last.player, viewer)} scored ${state.last.points}.`;
      status = `${statusBar(scored, 'info')}${turnBanner(state.turn, viewer, names, 'Tap when the pointer is on the board.')}`;
    } else {
      status = turnBanner(state.turn, viewer, names, 'Tap when the moving pointer is where you want it.');
    }

    return `${scoreboard(names, state.match, viewer, state.winner === null ? state.turn : undefined, 'legs')}
      ${status}
      <p class="g-muted">Throw ${Math.min(THROWS_EACH, state.thrown[state.turn] + (state.winner === null ? 1 : 0))} of ${THROWS_EACH} · ${state.scores[0]} to ${state.scores[1]}</p>
      <button type="button" class="dart-board" data-darts data-speed="${dartSpeed(totalThrows).toFixed(3)}" data-live="${myTurn ? '1' : '0'}" ${myTurn ? '' : 'disabled'} aria-label="Dart board. Tap to throw.">
        <span class="dart-board__face" aria-hidden="true"></span>
        <span class="dart-pointer" data-dart-pointer aria-hidden="true"></span>
      </button>
      ${state.winner !== null ? rematchButton(state.starter) : ''}`;
  },
};
