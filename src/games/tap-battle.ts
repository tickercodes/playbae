import type { GameDefinition, PlayerId } from './types';
import { isInt, isRecord, other, rematchButton, scoreboard, seatLabel, statusBar } from './ui';

export const TAP_MS = 10_000;
/** A human cannot honestly clear this many taps in one round. */
export const TAP_CAP = 180;

export interface TapBattleState {
  phase: 'ready' | 'live' | 'over';
  taps: [number | null, number | null];
  armed: [boolean, boolean];
  /** Whose turn it is on a shared phone. Online both tap together. */
  seat: PlayerId;
  winner: PlayerId | 'draw' | null;
  scores: [number, number];
}

export type TapBattleAction = { type: 'arm' } | { type: 'report'; taps: number } | { type: 'rematch' };

function fresh(scores: [number, number]): TapBattleState {
  return { phase: 'ready', taps: [null, null], armed: [false, false], seat: 0, winner: null, scores };
}

function finish(state: TapBattleState, taps: [number, number]): TapBattleState {
  const winner: TapBattleState['winner'] = taps[0] === taps[1] ? 'draw' : taps[0] > taps[1] ? 0 : 1;
  const scores: [number, number] = [...state.scores];
  if (winner !== 'draw') scores[winner] += 1;
  return { ...state, phase: 'over', taps, winner, scores };
}

export const tapBattle: GameDefinition<TapBattleState, TapBattleAction> = {
  setup: () => fresh([0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.phase !== 'over') return state;
      return fresh(state.scores);
    }
    if (action.type === 'arm') {
      if (state.phase === 'over' || state.armed[player] || state.taps[player] !== null) return state;
      const armed: [boolean, boolean] = [...state.armed];
      armed[player] = true;
      return { ...state, armed, phase: 'live', seat: player };
    }
    if (state.phase !== 'live' || !state.armed[player] || state.taps[player] !== null) return state;
    const taps: [number | null, number | null] = [...state.taps];
    taps[player] = action.taps;
    if (taps[0] !== null && taps[1] !== null) return finish(state, [taps[0], taps[1]]);
    // Stay live so the other phone can keep tapping. A shared screen uses `seat`
    // to hand the pad to whoever has not reported yet.
    return { ...state, taps, seat: taps[0] === null ? 0 : 1 };
  },

  redact: (state) => state,

  isAction: (v): v is TapBattleAction =>
    isRecord(v) && (v.type === 'arm' || v.type === 'rematch' || (v.type === 'report' && isInt(v.taps, 0, TAP_CAP))),

  view(state, { viewer, names }) {
    const scores = scoreboard(names, state.scores, viewer, undefined, 'wins');
    if (state.phase === 'over') {
      const a = state.taps[0] ?? 0;
      const b = state.taps[1] ?? 0;
      const line = state.winner === 'draw' ? `Tie, ${a} taps each.` : `${seatLabel(names, state.winner ?? 0, viewer)} wins, ${Math.max(a, b)} to ${Math.min(a, b)}.`;
      return `${scores}${statusBar(line, 'win')}${rematchButton(0)}`;
    }
    const seat: PlayerId = viewer === 'both' ? state.seat : viewer;
    if (state.taps[seat] === null && !state.armed[seat]) {
      const passing = state.taps[0] !== null || state.taps[1] !== null;
      const who = viewer === 'both' ? seatLabel(names, seat, viewer) : 'You';
      const note = passing ? `Pass the phone to ${seatLabel(names, seat, viewer)}.` : 'Ten seconds. Most taps wins.';
      return `${scores}${statusBar(note, 'info')}
        <button type="button" class="btn btn--primary tap-start" data-tap-arm data-as="${seat}">${who}, start tapping</button>`;
    }

    const already = state.taps[seat] !== null;
    if (already) return `${scores}${statusBar(`Locked in ${state.taps[seat]} taps. Waiting for ${seatLabel(names, other(seat), viewer)}…`, 'wait')}`;
    return `${scores}${statusBar('Tap as fast as you can!', 'turn')}
      <button type="button" class="tap-pad" data-tap-pad data-as="${seat}" data-ms="${TAP_MS}">
        <strong data-tap-count>0</strong>
        <span data-tap-left>10.0s</span>
      </button>`;
  },
};
