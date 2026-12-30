import type { GameDefinition, PlayerId, Rng } from './types';
import { DOT_MAX, DOT_MIN, generateTrackFlight, type TrackFlight } from '../lib/perceptle-track';
import { act, canAct, isInt, isRecord, other, roundWinBanner, scoreboard, seatLabel, statusBar, winnerBanner, esc } from './ui';

const ROUNDS = 5;

export type SenseKind = 'dots' | 'land' | 'angle' | 'beat' | 'split';

export interface SenseRound {
  kind: SenseKind;
  /** Dot positions in 0..1000 with a palette index, landing flight, angle, beat gap, or split target. */
  dots?: Array<[number, number, number]>;
  count?: number;
  flight?: TrackFlight;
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
  phase: 'play' | 'reveal';
  roundWinner: PlayerId | 'draw' | null;
}

export type SenseAction = { type: 'answer'; value: number } | { type: 'continue' } | { type: 'rematch' };

function rand(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function makeRound(kind: SenseKind, rng: Rng): SenseRound {
  if (kind === 'dots') {
    const count = rand(rng, DOT_MIN, DOT_MAX);
    const dots: Array<[number, number, number]> = [];
    for (let i = 0; i < count; i++) dots.push([rand(rng, 48, 952), rand(rng, 48, 952), rand(rng, 0, 5)]);
    return { kind, dots, count };
  }
  if (kind === 'land') {
    return { kind, flight: generateTrackFlight(rng) };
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
    phase: 'play',
    roundWinner: null,
  };
}

function roundOutcome(ea: number, eb: number): PlayerId | 'draw' {
  if (ea < eb) return 0;
  if (eb < ea) return 1;
  return 'draw';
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
  const roundWinner = roundOutcome(ea, eb);
  if (roundWinner === 0) scores[0] += 1;
  else if (roundWinner === 1) scores[1] += 1;
  const winner = state.round + 1 >= ROUNDS ? (scores[0] === scores[1] ? 'draw' : scores[0] > scores[1] ? 0 : 1) : null;
  return { ...state, scores, winner, phase: 'reveal', roundWinner };
}

function answerLimit(kind: SenseKind): [number, number] {
  if (kind === 'dots') return [0, 120];
  if (kind === 'angle') return [0, 180];
  if (kind === 'beat') return [120, 2000];
  return [0, 1000];
}

function prompt(kind: SenseKind, round: SenseRound): string {
  if (kind === 'dots') return 'Estimate the balls before they vanish.';
  if (kind === 'land') return 'Watch the arc, then slide the marker to where it lands.';
  if (kind === 'angle') return `Turn the arm to ${round.angle}°.`;
  if (kind === 'beat') return 'Listen to the beat, then keep tapping it.';
  return `Slide the marker ${round.label} of the way along the line.`;
}

function slider(label: string, lock: string, live: boolean, value: number, visible = true): string {
  const off = live ? '' : 'disabled';
  const input = `<input class="sense-slider${visible ? '' : ' visually-hidden'}" type="range" min="0" max="1000" step="1" value="${value}" data-sense-slider aria-label="${label}" ${off} />`;
  if (!visible && !live) return '';
  return `<div class="sense-controls">
    ${input}
    ${live ? `<button type="button" class="btn btn--primary sense-lock" data-sense-lock>${lock}</button>` : ''}
  </div>`;
}

function board(state: SenseState, live: boolean, seat: PlayerId): string {
  const round = state.rounds[state.round]!;
  const as = ` data-as="${seat}"`;
  const on = live ? '1' : '0';
  // The live flag is part of the key so a locked board is rebuilt with its saved answer.
  const key = `${state.kind}-${state.round}-${seat}-${on}`;
  const shown = Math.max(0, state.answers[seat] ?? 500);
  if (state.kind === 'dots') {
    const dots = esc(JSON.stringify(round.dots ?? []));
    return `<div class="sense-board sense-board--dots" data-dots data-key="${key}" data-spots="${dots}" data-live="${on}"${as}>
      <div class="sense-dots-stage">
        <canvas class="sense-canvas" width="800" height="500" aria-label="Ball field"></canvas>
        <p class="sense-countdown" data-dots-countdown aria-live="polite"></p>
        <div class="sense-progress" data-dots-progress aria-hidden="true"><span></span></div>
      </div>
      <form class="g-form" data-game-form="sense" ${live ? '' : 'hidden'}>
        <label>Your count <input name="value" type="number" min="0" max="120" inputmode="numeric" required /></label>
        <button type="submit" class="btn btn--primary">Lock in</button>
      </form>
    </div>`;
  }
  if (state.kind === 'land') {
    const flight = esc(JSON.stringify(round.flight));
    const x0 = round.flight?.x0 ?? 72;
    return `<div class="sense-board sense-board--land" data-land data-key="${key}" data-flight="${flight}" data-live="${on}"${as}>
      <div class="sense-land" data-sense-field>
        <span class="sense-sky" data-land-sky>
          <span class="sense-launch" style="left:${(x0 / 1000) * 100}%"></span>
          <span class="sense-ball" style="left:${(x0 / 1000) * 100}%;bottom:0"></span>
        </span>
        <span class="sense-ground"></span>
        <span class="sense-marker" data-sense-marker style="left:${shown / 10}%"></span>
        <span class="sense-hint" data-land-hint>${live ? 'Watch the ball…' : 'Locked in'}</span>
      </div>
      ${slider('Landing spot', 'Lock landing', live, shown)}
    </div>`;
  }
  if (state.kind === 'angle') {
    return `<div class="sense-board sense-board--angle" data-angle data-key="${key}" data-target="${round.angle}" data-value="${state.answers[seat] ?? 0}" data-live="${on}"${as}>
      <div class="sense-dial" data-angle-dial>
        <span class="sense-base"></span>
        <span class="sense-arm" data-angle-arm></span>
      </div>
      ${live ? '<button type="button" class="btn btn--primary sense-lock" data-angle-lock>Lock angle</button>' : ''}
    </div>`;
  }
  if (state.kind === 'beat') {
    return `<button type="button" class="sense-board tap-pad" data-beat data-key="${key}" data-gap="${round.gap}" data-live="${on}"${as} ${live ? '' : 'disabled'}>
      <strong data-beat-label>Listen</strong>
      <span data-beat-count>0 / 6</span>
    </button>`;
  }
  return `<div class="sense-board sense-split" data-split data-key="${key}" data-live="${on}"${as}>
    <div class="sense-split__field" data-sense-field>
      <strong class="sense-fraction">${esc(round.label ?? '')}</strong>
      <span class="sense-hint">of the way along the line</span>
      <span class="sense-track" style="--at:${shown / 10}%"><span class="sense-mark" data-sense-marker style="left:${shown / 10}%"></span></span>
    </div>
    ${slider('Marker position', 'Lock split', live, shown, false)}
  </div>`;
}

function makeGame(kind: SenseKind): GameDefinition<SenseState, SenseAction> {
  return {
    setup: (rng) => fresh(kind, rng, [0, 0]),
    reduce(state, action, player, rng) {
      if (action.type === 'rematch') {
        if (state.winner === null) return state;
        return fresh(kind, rng, state.scores);
      }
      if (action.type === 'continue') {
        if (state.phase !== 'reveal' || state.winner !== null) return state;
        return { ...state, phase: 'play', round: state.round + 1, answers: [null, null], seat: 0, roundWinner: null };
      }
      if (state.phase !== 'play' || state.winner !== null || state.answers[player] !== null) return state;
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
      if (value.type === 'rematch' || value.type === 'continue') return true;
      const [min, max] = answerLimit(kind);
      return value.type === 'answer' && isInt(value.value, min, max);
    },
    view(state, { viewer, names }) {
      if (state.phase === 'reveal' && state.roundWinner !== null) {
        const seat: PlayerId = viewer === 'both' ? 0 : viewer;
        const matchLine =
          state.winner === null
            ? ''
            : state.winner === 'draw'
              ? winnerBanner('Same eye. The match is a draw.', 'draw')
              : winnerBanner(`${seatLabel(names, state.winner, viewer)} read it closer.`, state.winner);
        const actions =
          state.winner !== null
            ? ''
            : `<div class="g-actions"><button type="button" class="btn btn--primary" ${act({ type: 'continue' }, 0)}>Next round</button></div><span hidden data-auto="2200" ${act({ type: 'continue' }, 0)}></span>`;
        return `${scoreboard(names, state.scores, viewer, undefined, 'rounds', state.roundWinner === 'draw' ? undefined : state.roundWinner)}
          ${roundWinBanner(state.roundWinner, viewer, names)}
          ${matchLine}
          <p class="g-progress">Round ${state.round + 1} of ${ROUNDS}</p>
          ${board(state, false, seat)}
          ${actions}`;
      }
      if (state.winner !== null) {
        const line = state.winner === 'draw' ? 'Same eye. It is a draw.' : `${seatLabel(names, state.winner, viewer)} read it closer.`;
        return `${scoreboard(names, state.scores, viewer, undefined, 'rounds', state.winner === 'draw' ? undefined : state.winner)}${winnerBanner(line, state.winner)}`;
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
        <p class="g-progress">Round ${state.round + 1} of ${ROUNDS}</p>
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
