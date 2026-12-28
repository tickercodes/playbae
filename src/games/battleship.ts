import type { GameDefinition, PlayerId } from './types';
import { act, canAct, isInt, isRecord, other, rematchButton, scoreboard, seatLabel, statusBar, turnBanner } from './ui';

export const SEA = 10;
export const FLEET = [5, 4, 3, 3, 2] as const;

export type Shot = null | 'hit' | 'miss';

export interface BattleshipState {
  /** Ship cells per player. Empty until that player confirms their fleet. */
  fleets: [number[][], number[][]];
  ready: [boolean, boolean];
  shots: [Shot[], Shot[]];
  horizontal: [boolean, boolean];
  phase: 'place' | 'battle' | 'over';
  turn: PlayerId;
  starter: PlayerId;
  winner: PlayerId | null;
  last: { player: PlayerId; cell: number; result: 'hit' | 'miss' | 'sunk' } | null;
  scores: [number, number];
}

export type BattleshipAction =
  | { type: 'rotate' }
  | { type: 'place'; cell: number }
  | { type: 'auto' }
  | { type: 'undo' }
  | { type: 'ready' }
  | { type: 'fire'; cell: number }
  | { type: 'rematch' };

const CELLS = SEA * SEA;

function emptyShots(): Shot[] {
  return Array<Shot>(CELLS).fill(null);
}

function fresh(starter: PlayerId, scores: [number, number]): BattleshipState {
  return {
    fleets: [[], []],
    ready: [false, false],
    shots: [emptyShots(), emptyShots()],
    horizontal: [true, true],
    phase: 'place',
    turn: starter,
    starter,
    winner: null,
    last: null,
    scores,
  };
}

function shipCells(cell: number, length: number, horizontal: boolean): number[] | null {
  const row = Math.floor(cell / SEA);
  const col = cell % SEA;
  if (horizontal && col + length > SEA) return null;
  if (!horizontal && row + length > SEA) return null;
  return Array.from({ length }, (_, i) => (horizontal ? cell + i : cell + i * SEA));
}

function occupied(fleet: number[][]): Set<number> {
  return new Set(fleet.flat());
}

function canPlace(fleet: number[][], cell: number, horizontal: boolean): number[] | null {
  const length = FLEET[fleet.length];
  if (length === undefined) return null;
  const cells = shipCells(cell, length, horizontal);
  if (!cells) return null;
  const taken = occupied(fleet);
  return cells.every((c) => !taken.has(c)) ? cells : null;
}

function randomFleet(rng: () => number): number[][] {
  const fleet: number[][] = [];
  for (const length of FLEET) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const horizontal = rng() < 0.5;
      const cell = Math.floor(rng() * CELLS);
      const cells = shipCells(cell, length, horizontal);
      if (!cells) continue;
      const taken = occupied(fleet);
      if (cells.every((c) => !taken.has(c))) {
        fleet.push(cells);
        break;
      }
    }
  }
  return fleet;
}

function sunkCells(fleet: number[][], shots: Shot[]): Set<number> {
  const sunk = new Set<number>();
  for (const ship of fleet) {
    if (ship.every((c) => shots[c] === 'hit')) ship.forEach((c) => sunk.add(c));
  }
  return sunk;
}

function allSunk(fleet: number[][], shots: Shot[]): boolean {
  return fleet.length === FLEET.length && fleet.every((ship) => ship.every((c) => shots[c] === 'hit'));
}

function grid(
  label: string,
  cells: string,
): string {
  return `<div class="bs-board" role="grid" aria-label="${label}">${cells}</div>`;
}

function redactBattleship(state: BattleshipState, viewer: PlayerId): BattleshipState {
  const foe = other(viewer);
  // The opponent's unhit ships never leave the host. Sunk ships are revealed.
  if (!state.ready[foe]) {
    return { ...state, fleets: [viewer === 0 ? state.fleets[0] : [], viewer === 1 ? state.fleets[1] : []] as [number[][], number[][]] };
  }
  const revealed = sunkCells(state.fleets[foe], state.shots[viewer]);
  const visible = state.fleets[foe]
    .map((ship) => ship.filter((c) => revealed.has(c) || state.phase === 'over'))
    .filter((ship) => ship.length > 0);
  const fleets: [number[][], number[][]] = [state.fleets[0], state.fleets[1]];
  fleets[foe] = state.phase === 'over' ? state.fleets[foe] : visible;
  return { ...state, fleets };
}

export const battleship: GameDefinition<BattleshipState, BattleshipAction> = {
  setup: () => fresh(0, [0, 0]),

  reduce(state, action, player, rng) {
    if (action.type === 'rematch') {
      if (state.phase !== 'over') return state;
      return fresh(other(state.starter), state.scores);
    }
    if (state.phase === 'over') return state;

    if (state.phase === 'place') {
      if (state.ready[player]) return state;
      if (action.type === 'rotate') {
        const horizontal: [boolean, boolean] = [...state.horizontal];
        horizontal[player] = !horizontal[player];
        return { ...state, horizontal };
      }
      if (action.type === 'undo') {
        if (state.fleets[player].length === 0) return state;
        const fleets: [number[][], number[][]] = [state.fleets[0].slice(), state.fleets[1].slice()];
        fleets[player] = fleets[player].slice(0, -1);
        return { ...state, fleets };
      }
      if (action.type === 'auto') {
        const fleets: [number[][], number[][]] = [state.fleets[0].slice(), state.fleets[1].slice()];
        fleets[player] = randomFleet(rng);
        return { ...state, fleets };
      }
      if (action.type === 'place') {
        const cells = canPlace(state.fleets[player], action.cell, state.horizontal[player]);
        if (!cells) return state;
        const fleets: [number[][], number[][]] = [state.fleets[0].slice(), state.fleets[1].slice()];
        fleets[player] = [...fleets[player], cells];
        return { ...state, fleets };
      }
      if (action.type === 'ready') {
        if (state.fleets[player].length !== FLEET.length) return state;
        const ready: [boolean, boolean] = [...state.ready];
        ready[player] = true;
        const both = ready[0] && ready[1];
        return { ...state, ready, phase: both ? 'battle' : 'place', turn: both ? state.starter : state.turn };
      }
      return state;
    }

    if (action.type !== 'fire' || player !== state.turn) return state;
    if (state.shots[player][action.cell] !== null) return state;
    const foe = other(player);
    const hit = state.fleets[foe].some((ship) => ship.includes(action.cell));
    const shots: [Shot[], Shot[]] = [state.shots[0].slice(), state.shots[1].slice()];
    shots[player] = shots[player].slice();
    shots[player][action.cell] = hit ? 'hit' : 'miss';
    const ship = state.fleets[foe].find((s) => s.includes(action.cell));
    const sunk = Boolean(hit && ship && ship.every((c) => shots[player]![c] === 'hit'));
    const won = allSunk(state.fleets[foe], shots[player]!);
    const scores: [number, number] = [...state.scores];
    if (won) scores[player] += 1;
    return {
      ...state,
      shots,
      last: { player, cell: action.cell, result: sunk ? 'sunk' : hit ? 'hit' : 'miss' },
      winner: won ? player : null,
      phase: won ? 'over' : 'battle',
      turn: won || hit ? player : foe,
    };
  },

  redact: redactBattleship,

  isAction(value): value is BattleshipAction {
    if (!isRecord(value) || typeof value.type !== 'string') return false;
    if (value.type === 'rotate' || value.type === 'auto' || value.type === 'undo' || value.type === 'ready' || value.type === 'rematch') return true;
    return (value.type === 'place' || value.type === 'fire') && isInt(value.cell, 0, CELLS - 1);
  },

  view(state, { viewer, names }) {
    const seat: PlayerId = viewer === 'both' ? (state.phase === 'place' ? (state.ready[0] ? 1 : 0) : state.turn) : viewer;
    const passAndPlay = viewer === 'both';
    const visible = passAndPlay ? redactBattleship(state, seat) : state;
    const scores = scoreboard(names, state.scores, viewer, state.phase === 'battle' ? state.turn : undefined, 'wins');

    if (state.phase === 'place') {
      const fleet = visible.fleets[seat];
      const next = FLEET[fleet.length];
      const mine = occupied(fleet);
      const cells = Array.from({ length: CELLS }, (_, i) => {
        const ship = mine.has(i);
        const playable = canAct(viewer, seat) && !state.ready[seat] && next !== undefined;
        return `<button type="button" class="bs-cell${ship ? ' is-ship' : ''}" ${playable ? act({ type: 'place', cell: i }, seat) : 'disabled'} aria-label="Place on square ${i + 1}"></button>`;
      }).join('');
      const waiting = state.ready[seat]
        ? statusBar(`Fleet locked. Waiting for ${seatLabel(names, other(seat), viewer)}…`, 'wait')
        : turnBanner(
            seat,
            viewer,
            names,
            next
              ? `Place a ${next} cell ship ${state.horizontal[seat] ? 'across' : 'down'}`
              : 'All ships placed. Lock your fleet.',
          );
      const controls = state.ready[seat]
        ? ''
        : `<div class="g-actions">
            <button type="button" class="btn" ${act({ type: 'rotate' }, seat)}>Rotate</button>
            <button type="button" class="btn" ${act({ type: 'auto' }, seat)}>Place for me</button>
            <button type="button" class="btn" ${act({ type: 'undo' }, seat)}>Undo</button>
            <button type="button" class="btn btn--primary" ${fleet.length === FLEET.length ? act({ type: 'ready' }, seat) : 'disabled'}>Lock fleet</button>
          </div>`;
      return `${scores}${waiting}${grid('Your ocean', cells)}${controls}`;
    }

    const foe = other(seat);
    const incoming = state.shots[foe];
    const outgoing = state.shots[seat];
    const myShips = occupied(visible.fleets[seat]);
    const enemyShips = occupied(visible.fleets[foe]);
    const myTurn = state.phase === 'battle' && canAct(viewer, state.turn) && state.turn === seat;

    const own = Array.from({ length: CELLS }, (_, i) => {
      const shot = incoming[i];
      const sunk = shot === 'hit' && myShips.has(i);
      const cls = `bs-cell${myShips.has(i) ? ' is-ship' : ''}${shot === 'miss' ? ' is-miss' : ''}${sunk ? ' is-sunk' : shot === 'hit' ? ' is-hit' : ''}`;
      return `<span class="${cls}" aria-label="${shot ?? (myShips.has(i) ? 'ship' : 'water')}"></span>`;
    }).join('');

    const enemy = Array.from({ length: CELLS }, (_, i) => {
      const shot = outgoing[i];
      const sunk = shot === 'hit' && enemyShips.has(i);
      const cls = `bs-cell${shot === 'miss' ? ' is-miss' : ''}${sunk ? ' is-sunk' : shot === 'hit' ? ' is-hit' : ''}`;
      const playable = myTurn && shot === null;
      return `<button type="button" class="${cls}" ${playable ? act({ type: 'fire', cell: i }, seat) : 'disabled'} aria-label="Fire at square ${i + 1}"></button>`;
    }).join('');

    let status: string;
    if (state.winner !== null) {
      status = statusBar(`${seatLabel(names, state.winner, viewer)} sank the fleet!`, 'win');
    } else if (state.last) {
      const word = state.last.result === 'sunk' ? 'Sunk!' : state.last.result === 'hit' ? 'Hit! Shoot again.' : 'Miss.';
      status = turnBanner(state.turn, viewer, names, `${word} Tap their ocean.`, `${word} They are aiming…`);
    } else {
      status = turnBanner(state.turn, viewer, names, 'Tap their ocean.', 'They are aiming…');
    }

    if (passAndPlay) {
      return `${scores}${status}
      <div class="bs-pair bs-pair--pass">
        <div><p class="g-eyebrow">Their waters</p>${grid('Their waters', enemy)}</div>
      </div>
      ${state.phase === 'over' ? rematchButton(state.starter) : ''}`;
    }

  return `${scores}${status}
      <div class="bs-pair">
        <div><p class="g-eyebrow">Their waters</p>${grid('Their waters', enemy)}</div>
        <div><p class="g-eyebrow">Your fleet</p>${grid('Your fleet', own)}</div>
      </div>
      ${state.phase === 'over' ? rematchButton(state.starter) : ''}`;
  },
};
