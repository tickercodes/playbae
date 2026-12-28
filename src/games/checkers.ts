import type { GameDefinition, PlayerId } from './types';
import { act, canAct, isInt, isRecord, other, rematchButton, scoreboard, seatSides, turnStatus } from './ui';

/** 0 empty, 1 and 2 are men, 3 and 4 are kings. Index = row * 8 + col. Player 0 starts at the bottom. */
export type Checker = 0 | 1 | 2 | 3 | 4;

export interface CheckersState {
  board: Checker[];
  turn: PlayerId;
  starter: PlayerId;
  selected: number | null;
  /** After a jump, the same piece must keep jumping if it can. */
  chain: number | null;
  winner: PlayerId | null;
  scores: [number, number];
}

export type CheckersAction = { type: 'pick'; cell: number } | { type: 'move'; to: number } | { type: 'rematch' };

const SIZE = 8;

const ownerOf = (piece: Checker): PlayerId | null => (piece === 0 ? null : piece === 1 || piece === 3 ? 0 : 1);
const isKing = (piece: Checker) => piece === 3 || piece === 4;
const king = (player: PlayerId): Checker => (player === 0 ? 3 : 4);

function startBoard(): Checker[] {
  const board = Array<Checker>(64).fill(0);
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if ((row + col) % 2 === 0) continue;
      const i = row * SIZE + col;
      if (row < 3) board[i] = 2;
      if (row > 4) board[i] = 1;
    }
  }
  return board;
}

function fresh(starter: PlayerId, scores: [number, number]): CheckersState {
  return { board: startBoard(), turn: starter, starter, selected: null, chain: null, winner: null, scores };
}

interface Step {
  to: number;
  jump: number | null;
}

function dirs(piece: Checker): Array<[number, number]> {
  const player = ownerOf(piece);
  if (player === null) return [];
  if (isKing(piece)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return player === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function stepsFrom(board: Checker[], from: number, capturesOnly: boolean): Step[] {
  const piece = board[from]!;
  const player = ownerOf(piece);
  if (player === null) return [];
  const row = Math.floor(from / SIZE);
  const col = from % SIZE;
  const steps: Step[] = [];
  for (const [dr, dc] of dirs(piece)) {
    const r1 = row + dr;
    const c1 = col + dc;
    if (r1 < 0 || r1 > 7 || c1 < 0 || c1 > 7) continue;
    const mid = r1 * SIZE + c1;
    if (board[mid] === 0) {
      if (!capturesOnly) steps.push({ to: mid, jump: null });
      continue;
    }
    if (ownerOf(board[mid]!) === player) continue;
    const r2 = row + dr * 2;
    const c2 = col + dc * 2;
    if (r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7) continue;
    const land = r2 * SIZE + c2;
    if (board[land] === 0) steps.push({ to: land, jump: mid });
  }
  return steps;
}

function sideHasCapture(board: Checker[], player: PlayerId): boolean {
  return board.some((piece, i) => ownerOf(piece) === player && stepsFrom(board, i, true).some((s) => s.jump !== null));
}

export function legalSteps(state: CheckersState, from: number): Step[] {
  if (ownerOf(state.board[from]!) !== state.turn) return [];
  if (state.chain !== null && state.chain !== from) return [];
  const mustCapture = state.chain !== null || sideHasCapture(state.board, state.turn);
  return stepsFrom(state.board, from, mustCapture).filter((s) => (mustCapture ? s.jump !== null : true));
}

function hasAnyMove(board: Checker[], player: PlayerId): boolean {
  const probe: CheckersState = { board, turn: player, starter: 0, selected: null, chain: null, winner: null, scores: [0, 0] };
  return board.some((piece, i) => ownerOf(piece) === player && legalSteps(probe, i).length > 0);
}

function crowned(piece: Checker, to: number): Checker {
  const player = ownerOf(piece);
  if (player === null || isKing(piece)) return piece;
  const row = Math.floor(to / SIZE);
  if ((player === 0 && row === 0) || (player === 1 && row === 7)) return king(player);
  return piece;
}

export const checkers: GameDefinition<CheckersState, CheckersAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.winner === null) return state;
      return fresh(other(state.starter), state.scores);
    }
    if (state.winner !== null || player !== state.turn) return state;

    if (action.type === 'pick') {
      if (state.chain !== null) return state;
      if (legalSteps(state, action.cell).length === 0) return state;
      return { ...state, selected: action.cell };
    }

    const from = state.selected ?? state.chain;
    if (from === null) return state;
    const step = legalSteps(state, from).find((s) => s.to === action.to);
    if (!step) return state;

    const board = state.board.slice();
    const moving = board[from]!;
    board[from] = 0;
    if (step.jump !== null) board[step.jump] = 0;
    const landed = crowned(moving, step.to);
    board[step.to] = landed;
    const justKinged = landed !== moving;

    // American rules: crowning ends the turn, even if another jump is open.
    const again = step.jump !== null && !justKinged && stepsFrom(board, step.to, true).some((s) => s.jump !== null);
    if (again) return { ...state, board, selected: step.to, chain: step.to };

    const next = other(player);
    const winner = hasAnyMove(board, next) ? null : player;
    const scores: [number, number] = [...state.scores];
    if (winner !== null) scores[winner] += 1;
    return { ...state, board, turn: winner === null ? next : state.turn, selected: null, chain: null, winner, scores };
  },

  redact: (state) => state,

  isAction: (v): v is CheckersAction =>
    isRecord(v) && (v.type === 'rematch' || ((v.type === 'pick' || v.type === 'move') && isInt(v.type === 'pick' ? v.cell : v.to, 0, 63))),

  view(state, { viewer, names }) {
    const myTurn = state.winner === null && canAct(viewer, state.turn);
    const focus = state.selected ?? state.chain;
    const targets = new Set(focus !== null && myTurn ? legalSteps(state, focus).map((s) => s.to) : []);
    // Online, player 1 sees the board from their side: their pieces sit at the bottom.
    const flip = viewer === 1;
    const squares = Array.from({ length: SIZE * SIZE }, (_, display) => {
      const i = flip ? SIZE * SIZE - 1 - display : display;
      const piece = state.board[i]!;
      const row = Math.floor(i / SIZE);
      const col = i % SIZE;
      const dark = (row + col) % 2 === 1;
      const movable = myTurn && legalSteps(state, i).length > 0 && state.chain === null;
      const target = targets.has(i);
      const owner = ownerOf(piece);
      const cls = `ck-sq${dark ? ' is-dark' : ''}${focus === i ? ' is-focus' : ''}${target ? ' is-target' : ''}`;
      const mark = piece === 0 ? '' : `<span class="ck-piece ck-piece--p${owner}${isKing(piece) ? ' is-king' : ''}"></span>`;
      const action = target ? act({ type: 'move', to: i }, state.turn) : movable ? act({ type: 'pick', cell: i }, state.turn) : '';
      const viewRow = Math.floor(display / SIZE) + 1;
      const viewCol = (display % SIZE) + 1;
      return `<button type="button" class="${cls}" ${action || 'disabled'} aria-label="Row ${viewRow}, column ${viewCol}">${mark}</button>`;
    }).join('');

    const hint = state.chain !== null ? 'keep jumping' : sideHasCapture(state.board, state.turn) ? 'a capture is required' : 'move a piece diagonally';
    return `${scoreboard(names, state.scores, viewer, state.winner === null ? state.turn : undefined, 'wins', undefined, ['red', 'cream'])}
      ${turnStatus({ winner: state.winner, draw: false, turn: state.turn }, viewer, names, { hint, draw: '' })}
      ${seatSides(viewer, names, ['red', 'cream'])}
      <div class="ck-board" role="grid" aria-label="Checkers board, your pieces at the bottom">${squares}</div>
      ${state.winner !== null ? rematchButton(state.starter) : ''}`;
  },
};
