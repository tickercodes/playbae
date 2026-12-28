import type { GameDefinition, PlayerId } from './types';
import { winningLine, type Cell } from './shared/grid';
import { act, canAct, isInt, isRecord, other, rematchButton, scoreboard, seatSides, turnStatus } from './ui';

export interface TicTacToeState {
  board: Cell[];
  turn: PlayerId;
  starter: PlayerId;
  winner: PlayerId | null;
  draw: boolean;
  line: number[];
  scores: [number, number];
}

export type TicTacToeAction = { type: 'mark'; cell: number } | { type: 'rematch' };

const MARKS = ['✕', '◯'] as const;

/** Stroked paths (pathLength=1) so CSS can draw each mark in when it first appears. */
const MARK_SVG = [
  '<svg viewBox="0 0 40 40" aria-hidden="true"><path pathLength="1" d="M9 9 31 31"/><path pathLength="1" d="M31 9 9 31"/></svg>',
  '<svg viewBox="0 0 40 40" aria-hidden="true"><circle pathLength="1" cx="20" cy="20" r="12"/></svg>',
] as const;

function fresh(starter: PlayerId, scores: [number, number]): TicTacToeState {
  return { board: Array(9).fill(null), turn: starter, starter, winner: null, draw: false, line: [], scores };
}

export const ticTacToe: GameDefinition<TicTacToeState, TicTacToeAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.winner === null && !state.draw) return state;
      return fresh(other(state.starter), state.scores);
    }
    if (state.winner !== null || state.draw || player !== state.turn || state.board[action.cell] !== null) return state;
    const board = state.board.slice();
    board[action.cell] = player;
    const line = winningLine(board, 3, 3, action.cell);
    const scores: [number, number] = [...state.scores];
    if (line) scores[player] += 1;
    return {
      ...state,
      board,
      line: line ?? [],
      winner: line ? player : null,
      draw: !line && board.every((c) => c !== null),
      turn: line ? state.turn : other(player),
      scores,
    };
  },

  redact: (state) => state,

  isAction: (v): v is TicTacToeAction =>
    isRecord(v) && ((v.type === 'mark' && isInt(v.cell, 0, 8)) || v.type === 'rematch'),

  view(state, { viewer, names }) {
    const over = state.winner !== null || state.draw;
    const myTurn = !over && canAct(viewer, state.turn);
    const status = turnStatus(state, viewer, names, { hint: `place your ${MARKS[state.turn]}`, draw: "Cat's game: it's a draw." });

    const cells = state.board
      .map((v, i) => {
        const playable = myTurn && v === null;
        const cls = `ttt-cell${v === null ? '' : ` is-p${v}`}${state.line.includes(i) ? ' is-win' : ''}`;
        const label = v === null ? `Empty square ${i + 1}` : `${v === 0 ? 'X' : 'O'} in square ${i + 1}`;
        return `<button type="button" class="${cls}" ${playable ? act({ type: 'mark', cell: i }, state.turn) : 'disabled'} aria-label="${label}">${v === null ? '' : MARK_SVG[v]}</button>`;
      })
      .join('');

    return `${scoreboard(names, state.scores, viewer, over ? undefined : state.turn, 'points', undefined, ['✕', '◯'])}${status}
      ${seatSides(viewer, names, ['✕', '◯'])}
      <div class="ttt-board" role="group" aria-label="Tic Tac Toe board">${cells}</div>
      ${over ? rematchButton(state.turn) : ''}`;
  },
};
