import type { GameDefinition, PlayerId } from './types';
import { winningLine, type Cell } from './shared/grid';
import { act, canAct, isInt, isRecord, other, rematchButton, scoreboard, seatSides, turnStatus } from './ui';

export const COLS = 7;
export const ROWS = 6;

export interface ConnectFourState {
  board: Cell[];
  turn: PlayerId;
  starter: PlayerId;
  winner: PlayerId | null;
  draw: boolean;
  line: number[];
  last: number | null;
  scores: [number, number];
}

export type ConnectFourAction = { type: 'drop'; col: number } | { type: 'rematch' };

function fresh(starter: PlayerId, scores: [number, number]): ConnectFourState {
  return { board: Array(COLS * ROWS).fill(null), turn: starter, starter, winner: null, draw: false, line: [], last: null, scores };
}

/** Lowest empty row index in a column, or -1 if full. */
export function landingIndex(board: readonly Cell[], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r * COLS + col] === null) return r * COLS + col;
  return -1;
}

/** The board alone; also used by the playable board on the home page. */
export function renderBoard(state: ConnectFourState, playable: boolean): string {
  const columns = Array.from({ length: COLS }, (_, c) => {
    const open = playable && landingIndex(state.board, c) >= 0;
    const cells = Array.from({ length: ROWS }, (_, r) => {
      const i = r * COLS + c;
      const v = state.board[i];
      const cls = ['c4-cell', v === null ? '' : `is-p${v}`, state.line.includes(i) ? 'is-win' : '', state.last === i ? 'is-last' : '']
        .filter(Boolean)
        .join(' ');
      return `<span class="${cls}"></span>`;
    }).join('');
    const turnClass = open ? ` c4-col--p${state.turn}` : '';
    return `<button type="button" class="c4-col${turnClass}" ${open ? act({ type: 'drop', col: c }, state.turn) : 'disabled'} aria-label="Drop in column ${c + 1}">${cells}</button>`;
  }).join('');
  return `<div class="c4-board" role="group" aria-label="Four in a Row board">${columns}</div>`;
}

export const connectFour: GameDefinition<ConnectFourState, ConnectFourAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.winner === null && !state.draw) return state;
      return fresh(other(state.starter), state.scores);
    }
    if (state.winner !== null || state.draw || player !== state.turn) return state;
    const index = landingIndex(state.board, action.col);
    if (index < 0) return state;

    const board = state.board.slice();
    board[index] = player;
    const line = winningLine(board, COLS, 4, index);
    const scores: [number, number] = [...state.scores];
    if (line) scores[player] += 1;
    return {
      ...state,
      board,
      last: index,
      line: line ?? [],
      winner: line ? player : null,
      draw: !line && board.every((c) => c !== null),
      turn: line ? state.turn : other(player),
      scores,
    };
  },

  redact: (state) => state,

  isAction: (v): v is ConnectFourAction =>
    isRecord(v) && ((v.type === 'drop' && isInt(v.col, 0, COLS - 1)) || v.type === 'rematch'),

  view(state, { viewer, names }) {
    const over = state.winner !== null || state.draw;
    const myTurn = !over && canAct(viewer, state.turn);
    const status = turnStatus(state, viewer, names, { hint: 'drop a disc', draw: "It's a draw: the board is full." });
    return `${scoreboard(names, state.scores, viewer, over ? undefined : state.turn)}${status}
      ${seatSides(viewer, names, ['red', 'yellow'])}
      ${renderBoard(state, myTurn)}
      ${over ? rematchButton(state.turn) : ''}`;
  },
};
