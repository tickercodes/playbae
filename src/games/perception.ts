import type { GameDefinition, PlayerId, Rng } from './types';
import { canAct, isInt, isRecord, other, rematchButton, scoreboard, seatLabel, statusBar, esc } from './ui';

const ROUNDS = 5;

export type SenseKind = 'dots' | 'land' | 'angle' | 'beat' | 'split';

export interface SenseRound {
  kind: SenseKind;
  /** Dot positions in 0..1000, landing flight, angle, beat gap, or split target. */
  dots?: Array<[number, number]>;
  count?: number;
  flight?: { x0: number; vx: number; hide: number; land: number };
  angle?: number;
  gap?: number;
  target?: number;
  label?: string;
}

export interface SenseState {
  kind: SenseKind;
  rounds: SenseRound[];
  round: number;
  answers: [number | null, number | null];
  scores: [number, number];
  winner: PlayerId | 'draw' | null;
  seat: PlayerId;
}

export type SenseAction = { type: 'answer'; value: number } | { type: 'rematch' };

function rand(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function makeRound(kind: SenseKind, rng: Rng): SenseRound {
  if (kind === 'dots') {
    const count = rand(rng, 16, 36);
    const dots: Array<[number, number]> = [];
    for (let i = 0; i < count; i++) dots.push([rand(rng, 60, 940), rand(rng, 60, 940)]);
    return { kind, dots, count };
  }
  if (kind === 'land') {
    const x0 = rand(rng, 80, 280);
    const vx = rand(rng, 18, 34);
    const hide = rand(rng, 8, 14);
    const land = Math.max(80, Math.min(920, x0 + vx * rand(rng, 22, 34)));
    return { kind, flight: { x0, vx, hide, land } };
  }
  if (kind === 'angle') return { kind, angle: rand(rng, 25, 155) };
  if (kind === 'beat') return { kind, gap: rand(rng, 380, 720) };
  const denom = rand(rng, 3, 8);
  const numer = rand(rng, 1, denom - 1);
  return { kind, target: Math.round((numer / denom) * 1000), label: `${numer}/${denom}` };
}

function fresh(kind: SenseKind, rng: Rng, scores: [number, number]): SenseState {
  return {
    kind,
    rounds: Array.from({ length: ROUNDS }, () => makeRound(kind, rng)),
    round: 0,
    answers: [null, null],
    scores,
    winner: null,
    seat: 0,
  };
}

function errorOf(round: SenseRound, value: number): number {
  if (round.kind === 'dots') return Math.abs(value - (round.count ?? 0));
  if (round.kind === 'land') return Math.abs(value - (round.flight?.land ?? 0));
  if (round.kind === 'angle') return Math.abs(value - (round.angle ?? 0));
  if (round.kind === 'beat') return Math.abs(value - (round.gap ?? 0));
  return Math.abs(value - (round.target ?? 0));
}

function settle(state: SenseState): SenseState {
  const round = state.rounds[state.round]!;
  const a = state.answers[0];
  const b = state.answers[1];
  if (a === null || b === null) return state;
  const scores: [number, number] = [...state.scores];
  const ea = errorOf(round, a);
  const eb = errorOf(round, b);
  if (ea < eb) scores[0] += 1;
  else if (eb < ea) scores[1] += 1;
  if (state.round + 1 >= ROUNDS) {
    const winner = scores[0] === scores[1] ? 'draw' : scores[0] > scores[1] ? 0 : 1;
    return { ...state, scores, winner };
  }
  return { ...state, scores, round: state.round + 1, answers: [null, null], seat: 0 };
}

function answerLimit(kind: SenseKind): [number, number] {
  if (kind === 'dots') return [0, 80];
  if (kind === 'angle') return [0, 180];
  if (kind === 'beat') return [120, 2000];
  return [0, 1000];
}

function prompt(kind: SenseKind, round: SenseRound): string {
  if (kind === 'dots') return 'Count the dots before they vanish.';
  if (kind === 'land') return 'Watch the ball, then tap where it will land.';
  if (kind === 'angle') return `Turn the arm to ${round.angle}°.`;
  if (kind === 'beat') return 'Listen to the beat, then keep tapping it.';
  return `Mark ${round.label} of the way along the line.`;
}

function board(state: SenseState, live: boolean, seat: PlayerId): string {
  const round = state.rounds[state.round]!;
  const as = ` data-as="${seat}"`;
  const on = live ? '1' : '0';
  if (state.kind === 'dots') {
    const dots = esc(JSON.stringify(round.dots ?? []));
    return `<div class="sense-board" data-dots data-key="dots-${state.round}-${seat}" data-spots="${dots}" data-live="${on}"${as}>
      <canvas class="sense-canvas" width="420" height="280" aria-label="Dot field"></canvas>
      <form class="g-form" data-game-form="sense" ${live ? '' : 'hidden'}>
        <label>How many dots? <input name="value" type="number" min="0" max="80" inputmode="numeric" required /></label>
        <button type="submit" class="btn btn--primary">Lock count</button>
      </form>
    </div>`;
  }
  if (state.kind === 'land') {
    const flight = esc(JSON.stringify(round.flight));
    return `<button type="button" class="sense-board sense-land" data-land data-key="land-${state.round}-${seat}" data-flight="${flight}" data-live="${on}"${as} ${live ? '' : 'disabled'}>
      <span class="sense-sky" data-land-sky></span>
      <span class="sense-ground"></span>
      <span class="sense-hint">Tap the landing spot</span>
    </button>`;
  }
  if (state.kind === 'angle') {
    return `<div class="sense-board" data-angle data-key="angle-${state.round}-${seat}" data-target="${round.angle}" data-live="${on}"${as}>
      <div class="sense-dial" data-angle-dial>
        <span class="sense-base"></span>
        <span class="sense-arm" data-angle-arm></span>
      </div>
      <p class="sense-read" data-angle-read>0°</p>
      <button type="button" class="btn btn--primary" data-angle-lock ${live ? '' : 'disabled'}>Lock angle</button>
    </div>`;
  }
  if (state.kind === 'beat') {
    return `<button type="button" class="sense-board tap-pad" data-beat data-key="beat-${state.round}-${seat}" data-gap="${round.gap}" data-live="${on}"${as} ${live ? '' : 'disabled'}>
      <strong data-beat-label>Listen</strong>
      <span data-beat-count>0 / 6</span>
    </button>`;
  }
  return `<button type="button" class="sense-board sense-split" data-split data-key="split-${state.round}-${seat}" data-live="${on}"${as} ${live ? '' : 'disabled'}>
    <span class="sense-track"><span class="sense-mark" data-split-mark></span></span>
    <span class="sense-hint">Tap ${esc(round.label ?? '')} along the line</span>
  </button>`;
}

function makeGame(kind: SenseKind): GameDefinition<SenseState, SenseAction> {
  return {
    setup: (rng) => fresh(kind, rng, [0, 0]),
    reduce(state, action, player, rng) {
      if (action.type === 'rematch') {
        if (state.winner === null) return state;
        return fresh(kind, rng, state.scores);
      }
      if (state.winner !== null || state.answers[player] !== null) return state;
      const answers: [number | null, number | null] = [...state.answers];
      answers[player] = action.value;
      const next: SenseState = { ...state, answers, seat: answers[0] === null ? 0 : 1 };
      if (answers[0] !== null && answers[1] !== null) return settle(next);
      return next;
    },
    redact(state, viewer) {
      if (state.winner !== null) return state;
      const answers: [number | null, number | null] = [...state.answers];
      const foe = other(viewer);
      if (answers[viewer] === null) answers[foe] = answers[foe] === null ? null : -1;
      return { ...state, answers };
    },
    isAction(value): value is SenseAction {
      if (!isRecord(value)) return false;
      if (value.type === 'rematch') return true;
      const [min, max] = answerLimit(kind);
      return value.type === 'answer' && isInt(value.value, min, max);
    },
    view(state, { viewer, names }) {
      if (state.winner !== null) {
        const line = state.winner === 'draw' ? 'Same eye. It is a draw.' : `${seatLabel(names, state.winner, viewer)} read it closer.`;
        return `${scoreboard(names, state.scores, viewer, undefined, 'rounds')}${statusBar(line, 'win')}${rematchButton(0)}`;
      }
      const seat: PlayerId = viewer === 'both' ? state.seat : viewer;
      const mine = state.answers[seat];
      const waiting = mine !== null;
      const live = !waiting && canAct(viewer, seat);
      let status: string;
      if (waiting) status = statusBar('Locked in. Waiting for the other answer.', 'wait');
      else status = statusBar(viewer === 'both' ? `${seatLabel(names, seat, viewer)}: ${prompt(kind, state.rounds[state.round]!)}` : prompt(kind, state.rounds[state.round]!), 'turn');
      const pass = viewer === 'both' && waiting && state.answers[other(seat)] === null
        ? statusBar(`Pass the phone to ${seatLabel(names, other(seat), viewer)}.`, 'info')
        : '';
      return `${scoreboard(names, state.scores, viewer, waiting ? undefined : seat, 'rounds')}
        ${status}${pass}
        <p class="g-muted">Round ${state.round + 1} of ${ROUNDS}</p>
        ${board(state, live, seat)}`;
    },
  };
}

export const dotCount = makeGame('dots');
export const ballLanding = makeGame('land');
export const setTheAngle = makeGame('angle');
export const keepTheBeat = makeGame('beat');
export const splitTheLine = makeGame('split');

export function senseError(round: SenseRound, value: number): number {
  return errorOf(round, value);
}
