import type { GameDefinition, PlayerId } from './types';
import { act, canAct, esc, isInt, isRecord, other, rematchButton, scoreboard, seatSides, turnStatus } from './ui';

/** Boxes per side; the board has (N+1)² dots. */
export const N = 4;
const H_EDGES = (N + 1) * N;
const V_EDGES = N * (N + 1);

type Owner = PlayerId | null;

export interface DotsState {
  h: Owner[];
  v: Owner[];
  boxes: Owner[];
  turn: PlayerId;
  starter: PlayerId;
  points: [number, number];
  winner: PlayerId | null;
  draw: boolean;
  scores: [number, number];
}

export type DotsAction = { type: 'line'; dir: 'h' | 'v'; index: number } | { type: 'rematch' };

function fresh(starter: PlayerId, scores: [number, number]): DotsState {
  return {
    h: Array(H_EDGES).fill(null),
    v: Array(V_EDGES).fill(null),
    boxes: Array(N * N).fill(null),
    turn: starter,
    starter,
    points: [0, 0],
    winner: null,
    draw: false,
    scores,
  };
}

function boxClosed(h: Owner[], v: Owner[], r: number, c: number): boolean {
  return h[r * N + c] !== null && h[(r + 1) * N + c] !== null && v[r * (N + 1) + c] !== null && v[r * (N + 1) + c + 1] !== null;
}

/** Boxes that touch the given edge. */
function adjacentBoxes(dir: 'h' | 'v', index: number): Array<[number, number]> {
  if (dir === 'h') {
    const r = Math.floor(index / N);
    const c = index % N;
    return [
      [r - 1, c],
      [r, c],
    ].filter(([br]) => br! >= 0 && br! < N) as Array<[number, number]>;
  }
  const r = Math.floor(index / (N + 1));
  const c = index % (N + 1);
  return [
    [r, c - 1],
    [r, c],
  ].filter(([, bc]) => bc! >= 0 && bc! < N) as Array<[number, number]>;
}

export const dotsAndBoxes: GameDefinition<DotsState, DotsAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player) {
    if (action.type === 'rematch') {
      if (state.winner === null && !state.draw) return state;
      return fresh(other(state.starter), state.scores);
    }
    const over = state.winner !== null || state.draw;
    const edges = action.dir === 'h' ? state.h : state.v;
    if (over || player !== state.turn || edges[action.index] !== null) return state;

    const h = state.h.slice();
    const v = state.v.slice();
    (action.dir === 'h' ? h : v)[action.index] = player;

    const boxes = state.boxes.slice();
    const points: [number, number] = [...state.points];
    let claimed = 0;
    for (const [r, c] of adjacentBoxes(action.dir, action.index)) {
      if (boxes[r * N + c] === null && boxClosed(h, v, r, c)) {
        boxes[r * N + c] = player;
        points[player] += 1;
        claimed += 1;
      }
    }

    const finished = boxes.every((b) => b !== null);
    const winner = finished && points[0] !== points[1] ? (points[0] > points[1] ? 0 : 1) : null;
    const scores: [number, number] = [...state.scores];
    if (winner !== null) scores[winner] += 1;
    return {
      ...state,
      h,
      v,
      boxes,
      points,
      winner,
      draw: finished && winner === null,
      // Completing a box earns another move.
      turn: claimed > 0 || finished ? player : other(player),
      scores,
    };
  },

  redact: (state) => state,

  isAction: (v): v is DotsAction =>
    isRecord(v) &&
    (v.type === 'rematch' ||
      (v.type === 'line' && (v.dir === 'h' || v.dir === 'v') && isInt(v.index, 0, (v.dir === 'h' ? H_EDGES : V_EDGES) - 1))),

  view(state, { viewer, names }) {
    const over = state.winner !== null || state.draw;
    const myTurn = !over && canAct(viewer, state.turn);
    const size = 2 * N + 1;
    const cells: string[] = [];
    for (let gr = 0; gr < size; gr++) {
      for (let gc = 0; gc < size; gc++) {
        const evenR = gr % 2 === 0;
        const evenC = gc % 2 === 0;
        if (evenR && evenC) {
          cells.push('<span class="db-dot"></span>');
        } else if (evenR || evenC) {
          const dir = evenR ? 'h' : 'v';
          const index = evenR ? (gr / 2) * N + (gc - 1) / 2 : ((gr - 1) / 2) * (N + 1) + gc / 2;
          const owner = (dir === 'h' ? state.h : state.v)[index];
          const cls = `db-line db-line--${dir}${owner === null || owner === undefined ? '' : ` is-p${owner}`}`;
          const attrs = owner === null && myTurn ? act({ type: 'line', dir, index }, state.turn) : 'disabled';
          cells.push(`<button type="button" class="${cls}" ${attrs} aria-label="${dir === 'h' ? 'Horizontal' : 'Vertical'} line ${index + 1}"></button>`);
        } else {
          const owner = state.boxes[((gr - 1) / 2) * N + (gc - 1) / 2];
          cells.push(`<span class="db-box${owner === null || owner === undefined ? '' : ` is-p${owner}`}"></span>`);
        }
      }
    }

    const status = turnStatus(state, viewer, names, { hint: 'draw a line', draw: 'Tied on boxes. A draw!' });
    return `${scoreboard(names, state.points, viewer, over ? undefined : state.turn, 'points', undefined, ['red', 'blue'])}${status}
      ${seatSides(viewer, names, ['red', 'blue'])}
      <div class="db-board" style="--db-size:${size}" role="group" aria-label="Dots and Boxes board">${cells.join('')}</div>
      <p class="g-muted">Games won: ${esc(names[0])} ${state.scores[0]}, ${esc(names[1])} ${state.scores[1]}</p>
      ${over ? rematchButton(state.turn) : ''}`;
  },
};
