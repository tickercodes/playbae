import type { GameDefinition, PlayerId, ViewContext } from '../types';
import cardsArt from '../../assets/3d/after-dark/strip-high-low.webp?url';
import candleArt from '../../assets/3d/after-dark/slow-burn.webp?url';
import ribbonArt from '../../assets/3d/after-dark/ribbon-pull.webp?url';
import cherryArt from '../../assets/3d/after-dark/dirty-minds.webp?url';
import featherArt from '../../assets/3d/after-dark/keep-a-straight-face.webp?url';
import { BIG_DARES, RIDDLES, SMALL_TEASES, STRAIGHT_FACE_TACTICS } from '../../data/after-dark/prompts';
import { shuffledIndices } from '../../lib/random';
import { act, canAct, esc, isInt, isRecord, other, scoreboard, seatLabel, statusBar, turnBanner } from '../ui';
import { again, art, button, doneOrSkip, draw, type Pair, promptCard, roll, setAt } from './shared';

const wins = (winner: PlayerId, { viewer, names }: ViewContext, prize: string) =>
  statusBar(`${seatLabel(names, winner, viewer)} ${viewer === winner ? 'win' : 'wins'} ${prize}`, 'win');

/* ---------- Strip High Low ---------- */

export const LAYERS = 5;
export const STREAK = 3;
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;

export interface StripState {
  turn: PlayerId;
  card: number;
  deals: number;
  streak: number;
  last: 'right' | 'wrong' | null;
  layers: Pair<number>;
  /** Who has to pay up, and the dare they chose instead of a layer. */
  loser: PlayerId | null;
  dare: number | null;
  seen: number[];
}
export type StripAction = { type: 'guess'; higher: boolean } | { type: 'strip' } | { type: 'dare' } | { type: 'done' } | { type: 'skip' } | { type: 'again' };

const stripOver = (s: StripState) => s.layers[0] === 0 || s.layers[1] === 0;

export const stripHighLow: GameDefinition<StripState, StripAction> = {
  setup: (rng) => ({ turn: 0, card: roll(RANKS.length, rng), deals: 0, streak: 0, last: null, layers: [LAYERS, LAYERS], loser: null, dare: null, seen: [] }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') return stripOver(state) ? { ...stripHighLow.setup(rng), turn: state.turn } : state;
    if (stripOver(state)) return state;
    if (action.type === 'guess') {
      if (state.loser !== null || player !== state.turn) return state;
      const card = roll(RANKS.length, rng);
      const right = card === state.card || card > state.card === action.higher;
      const streak = right ? state.streak + 1 : 0;
      const base = { ...state, card, deals: state.deals + 1, last: right ? ('right' as const) : ('wrong' as const) };
      if (right && streak < STREAK) return { ...base, streak };
      return { ...base, streak: 0, loser: right ? other(player) : player, turn: other(player) };
    }
    if (state.loser === null) return state;
    if (action.type === 'done' || action.type === 'skip') return state.dare === null ? state : { ...state, loser: null, dare: null, last: null };
    // Only the player who lost decides how to pay.
    if (player !== state.loser || state.dare !== null) return state;
    if (action.type === 'strip') return { ...state, layers: setAt(state.layers, player, state.layers[player] - 1), loser: null, last: null };
    const picked = draw(BIG_DARES.length, state.seen, rng);
    return { ...state, dare: picked.card, seen: picked.seen };
  },

  redact: (state) => state,
  isAction: (v): v is StripAction =>
    isRecord(v) && (v.type === 'strip' || v.type === 'dare' || v.type === 'done' || v.type === 'skip' || v.type === 'again' || (v.type === 'guess' && typeof v.higher === 'boolean')),

  view(state, ctx) {
    const { viewer, names } = ctx;
    const over = stripOver(state);
    const scores = scoreboard(names, state.layers, viewer, over || state.loser !== null ? undefined : state.turn, 'layers left');
    const layers = ([0, 1] as const).map((p) => `<div class="ad-layers" aria-label="${esc(names[p])}: ${state.layers[p]} layers left">${Array.from({ length: LAYERS }, (_, i) => `<i class="ad-layer ad-layer--p${p}${i < state.layers[p] ? '' : ' is-off'}"></i>`).join('')}</div>`).join('');
    const card = `<div class="ad-highlow"><div class="ad-playing-card${state.last ? ` is-${state.last}` : ''}" data-key="${state.deals}"><span>${RANKS[state.card]}</span>${art(cardsArt, '')}<span>${RANKS[state.card]}</span></div></div>`;
    const board = (extra = '') => `<div class="ad-board">${card}${extra}<div class="ad-layer-rows">${layers}</div></div>`;

    if (over) return `${scores}${wins(state.layers[0] === 0 ? 1 : 0, ctx, 'the view')}${board()}${again()}`;
    if (state.loser !== null) {
      const { loser } = state;
      if (state.dare !== null) return `${scores}${turnBanner(loser, viewer, names, 'Dare instead', 'Taking a dare')}${board(promptCard('Dare', BIG_DARES[state.dare]!, state.dare))}${doneOrSkip()}`;
      const mine = canAct(viewer, loser);
      const reason = state.last === 'right' ? 'Three in a row. Pay up.' : 'Wrong guess. Pay up.';
      return `${scores}${turnBanner(loser, viewer, names, reason, 'Has to pay up')}${board()}<div class="g-actions">${button('Lose a layer', { type: 'strip' }, { as: loser, primary: true, enabled: mine })}${button('Take a dare', { type: 'dare' }, { as: loser, enabled: mine })}</div>`;
    }
    const mine = canAct(viewer, state.turn);
    const pips = `<p class="ad-hint">${state.streak} of ${STREAK} in a row</p>`;
    return `${scores}${turnBanner(state.turn, viewer, names, 'Higher or lower?', 'Guessing the next card')}${board(pips)}<div class="g-actions">${button('Higher', { type: 'guess', higher: true }, { as: state.turn, primary: true, enabled: mine })}${button('Lower', { type: 'guess', higher: false }, { as: state.turn, primary: true, enabled: mine })}</div>`;
  },
};

/* ---------- Slow Burn ---------- */

export const HEAT_GOAL = 20;
/** Chance of a burn on the next stoke, after `stokes` safe ones. */
export const burnChance = (stokes: number): number => Math.min(0.9, 0.06 + 0.08 * stokes);

export interface SlowBurnState {
  turn: PlayerId;
  pot: number;
  stokes: number;
  tease: number | null;
  dare: number | null;
  /** Who got burned. Set while the dare is open. */
  burned: PlayerId | null;
  scores: Pair<number>;
  winner: PlayerId | null;
  seenTeases: number[];
  seenDares: number[];
}
export type SlowBurnAction = { type: 'stoke' } | { type: 'bank' } | { type: 'done' } | { type: 'skip' } | { type: 'again' };

export const slowBurn: GameDefinition<SlowBurnState, SlowBurnAction> = {
  setup: () => ({ turn: 0, pot: 0, stokes: 0, tease: null, dare: null, burned: null, scores: [0, 0], winner: null, seenTeases: [], seenDares: [] }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') return state.winner === null ? state : { ...slowBurn.setup(rng), turn: other(state.winner) };
    if (state.winner !== null) return state;
    if (action.type === 'done' || action.type === 'skip') return state.burned === null ? state : { ...state, burned: null, dare: null };
    if (state.burned !== null || player !== state.turn) return state;
    const cooled = { pot: 0, stokes: 0, tease: null, turn: other(player) };
    if (action.type === 'bank') {
      if (state.pot === 0) return state;
      const scores = setAt(state.scores, player, state.scores[player] + state.pot);
      return { ...state, ...cooled, scores, winner: scores[player] >= HEAT_GOAL ? player : null };
    }
    if (rng() < burnChance(state.stokes)) {
      const picked = draw(BIG_DARES.length, state.seenDares, rng);
      return { ...state, ...cooled, burned: player, dare: picked.card, seenDares: picked.seen };
    }
    const picked = draw(SMALL_TEASES.length, state.seenTeases, rng);
    return { ...state, pot: state.pot + 1 + roll(3, rng), stokes: state.stokes + 1, tease: picked.card, seenTeases: picked.seen };
  },

  redact: (state) => state,
  isAction: (v): v is SlowBurnAction => isRecord(v) && ['stoke', 'bank', 'done', 'skip', 'again'].includes(v.type as string),

  view(state, ctx) {
    const { viewer, names } = ctx;
    const scores = scoreboard(names, state.scores, viewer, state.winner === null ? state.turn : undefined, 'heat');
    const candle = (cls: string) => `<div class="ad-candle ${cls}" style="--heat:${Math.min(1, state.stokes / 7)}">${art(candleArt, '')}${state.pot ? `<strong data-key="${state.pot}">+${state.pot}</strong>` : ''}</div>`;
    if (state.winner !== null) return `${scores}${wins(state.winner, ctx, 'a wish')}<div class="ad-board">${candle('ad-win')}<p class="ad-big">You kept your cool. Now lose it.</p></div>${again()}`;
    if (state.burned !== null) {
      return `${scores}${turnBanner(state.burned, viewer, names, 'Burned! The pot is gone.', 'Got burned')}<div class="ad-board">${candle('is-out')}${promptCard('Dare', BIG_DARES[state.dare!]!, state.dare!)}</div>${doneOrSkip()}`;
    }
    const mine = canAct(viewer, state.turn);
    const risk = Math.round(burnChance(state.stokes) * 100);
    const line = state.tease === null ? '<p class="ad-hint">First to 20 wins a wish</p>' : promptCard('Tease', SMALL_TEASES[state.tease]!, state.stokes, 'ad-prompt--slim');
    return `${scores}${turnBanner(state.turn, viewer, names, state.pot ? 'Push on or bank it?' : 'Light it up', 'Playing with fire')}
      <div class="ad-board">${candle('')}<div class="ad-risk"><span style="width:${risk}%"></span></div><p class="ad-hint">${risk}% chance of a burn</p>${line}</div>
      <div class="g-actions">${button('Stoke', { type: 'stoke' }, { as: state.turn, primary: true, enabled: mine })}${button(`Bank ${state.pot}`, { type: 'bank' }, { as: state.turn, enabled: mine && state.pot > 0 })}</div>`;
  },
};

/* ---------- Ribbon Pull ---------- */

export const RIBBONS = 10;

export interface RibbonState {
  turn: PlayerId;
  starter: PlayerId;
  /** Hidden until someone pulls it (-1 on the wire). */
  knot: number;
  pulled: boolean[];
  tease: number | null;
  loser: PlayerId | null;
  dare: number | null;
  scores: Pair<number>;
  seenTeases: number[];
  seenDares: number[];
}
export type RibbonAction = { type: 'pull'; ribbon: number } | { type: 'skip' } | { type: 'again' };

export const ribbonPull: GameDefinition<RibbonState, RibbonAction> = {
  setup: (rng) => ({ turn: 0, starter: 0, knot: roll(RIBBONS, rng), pulled: Array<boolean>(RIBBONS).fill(false), tease: null, loser: null, dare: null, scores: [0, 0], seenTeases: [], seenDares: [] }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') {
      if (state.loser === null) return state;
      const starter = other(state.starter);
      return { ...ribbonPull.setup(rng), starter, turn: starter, scores: state.scores, seenTeases: state.seenTeases, seenDares: state.seenDares };
    }
    if (action.type === 'skip') {
      if (state.loser === null) return state.tease === null ? state : { ...state, tease: null };
      return state.dare === null ? state : { ...state, dare: null };
    }
    if (state.loser !== null || player !== state.turn || state.pulled[action.ribbon] !== false) return state;
    const pulled = state.pulled.map((p, i) => p || i === action.ribbon);
    if (action.ribbon === state.knot) {
      const picked = draw(BIG_DARES.length, state.seenDares, rng);
      const winner = other(player);
      return { ...state, pulled, tease: null, loser: player, dare: picked.card, seenDares: picked.seen, scores: setAt(state.scores, winner, state.scores[winner] + 1) };
    }
    const picked = draw(SMALL_TEASES.length, state.seenTeases, rng);
    return { ...state, pulled, tease: picked.card, seenTeases: picked.seen, turn: other(player) };
  },

  redact: (state) => (state.loser === null ? { ...state, knot: -1 } : state),
  isAction: (v): v is RibbonAction => isRecord(v) && (v.type === 'skip' || v.type === 'again' || (v.type === 'pull' && isInt(v.ribbon, 0, RIBBONS - 1))),

  view(state, { viewer, names }) {
    const over = state.loser !== null;
    const mine = canAct(viewer, state.turn) && !over;
    const left = state.pulled.filter((p) => !p).length;
    const ribbons = state.pulled
      .map((pulled, i) => {
        const knot = over && i === state.knot;
        return `<button type="button" class="ad-ribbon${knot ? ' is-knot' : pulled ? ' is-pulled' : ''}" aria-label="Ribbon ${i + 1}${pulled ? ', pulled' : ''}" ${mine && !pulled ? act({ type: 'pull', ribbon: i }, state.turn) : 'disabled'}>${art(ribbonArt, '')}</button>`;
      })
      .join('');
    const scores = scoreboard(names, state.scores, viewer, over ? undefined : state.turn, 'rounds won');
    if (over) {
      const who = seatLabel(names, state.loser!, viewer);
      const prompt = state.dare === null ? '<p class="ad-hint">Skipped. No hard feelings.</p>' : promptCard('The knot', BIG_DARES[state.dare]!, `d${state.dare}`);
      return `${scores}${statusBar(`${who} pulled the knot`, 'win')}<div class="ad-board"><div class="ad-ribbons">${ribbons}</div>${prompt}</div><div class="g-actions">${button('Tie them up again', { type: 'again' }, { primary: true })}${state.dare === null ? '' : button('Skip dare', { type: 'skip' })}</div>`;
    }
    // The tease belongs to whoever just pulled, which is the player not on turn.
    const tease = state.tease === null ? `<p class="ad-hint">One of these ${left} is knotted</p>` : promptCard(`${viewer === other(state.turn) ? 'You' : names[other(state.turn)]}, before the next pull`, SMALL_TEASES[state.tease]!, `t${left}`, 'ad-prompt--slim');
    return `${scores}${turnBanner(state.turn, viewer, names, `Pull a ribbon. ${left} left.`, 'Choosing a ribbon')}<div class="ad-board"><div class="ad-ribbons">${ribbons}</div>${tease}</div>${state.tease === null ? '' : `<div class="g-actions">${button('Skip tease', { type: 'skip' })}</div>`}`;
  },
};

/* ---------- Dirty Minds ---------- */

export const RIDDLE_ROUNDS = 8;

export interface DirtyMindsState {
  order: number[];
  round: number;
  turn: PlayerId;
  wrong: number[];
  solver: PlayerId | null;
  scores: Pair<number>;
}
export type DirtyMindsAction = { type: 'answer'; option: number } | { type: 'next' } | { type: 'again' };

const riddleClosed = (s: DirtyMindsState) => s.solver !== null || s.wrong.length === 2;

export const dirtyMinds: GameDefinition<DirtyMindsState, DirtyMindsAction> = {
  setup: (rng) => ({ order: shuffledIndices(RIDDLES.length, rng).slice(0, RIDDLE_ROUNDS), round: 0, turn: 0, wrong: [], solver: null, scores: [0, 0] }),

  reduce(state, action, player, rng) {
    const over = state.round >= RIDDLE_ROUNDS;
    if (action.type === 'again') return over ? dirtyMinds.setup(rng) : state;
    if (over) return state;
    if (action.type === 'next') {
      if (!riddleClosed(state)) return state;
      const round = state.round + 1;
      return { ...state, round, wrong: [], solver: null, turn: round % 2 === 0 ? 0 : 1 };
    }
    if (riddleClosed(state) || player !== state.turn || state.wrong.includes(action.option)) return state;
    if (action.option === RIDDLES[state.order[state.round]!]!.answer) return { ...state, solver: player, scores: setAt(state.scores, player, state.scores[player] + 1) };
    return { ...state, wrong: [...state.wrong, action.option], turn: other(player) };
  },

  redact: (state) => state,
  isAction: (v): v is DirtyMindsAction => isRecord(v) && (v.type === 'next' || v.type === 'again' || (v.type === 'answer' && isInt(v.option, 0, 3))),

  view(state, ctx) {
    const { viewer, names } = ctx;
    const [a, b] = state.scores;
    if (state.round >= RIDDLE_ROUNDS) {
      const status = a === b ? statusBar('A tie. Equally filthy.', 'win') : wins(a > b ? 0 : 1, ctx, 'a kiss anywhere');
      return `${scoreboard(names, state.scores, viewer)}${status}<div class="ad-board">${art(cherryArt, 'ad-art--hero ad-win', 'win')}<p class="ad-big">Your minds are officially in the gutter.</p></div>${again('More riddles')}`;
    }
    const riddle = RIDDLES[state.order[state.round]!]!;
    const closed = riddleClosed(state);
    const mine = canAct(viewer, state.turn) && !closed;
    const options = riddle.options
      .map((label, i) => {
        const cls = state.wrong.includes(i) ? ' is-wrong' : closed && i === riddle.answer ? ' is-right' : '';
        return `<button type="button" class="ad-option${cls}" ${mine && !state.wrong.includes(i) ? act({ type: 'answer', option: i }, state.turn) : 'disabled'}>${esc(label)}</button>`;
      })
      .join('');
    let status = turnBanner(state.turn, viewer, names, state.wrong.length ? 'Steal it!' : 'Find the innocent answer', state.wrong.length ? 'Trying to steal it' : 'Thinking dirty');
    if (closed) status = state.solver === null ? statusBar('Nobody? You two are hopeless.', 'info') : statusBar(`${seatLabel(names, state.solver, viewer)} got it. How innocent.`, 'win');
    return `${scoreboard(names, state.scores, viewer, closed ? undefined : state.turn)}<p class="g-progress">Riddle ${state.round + 1} of ${RIDDLE_ROUNDS}</p>${status}
      <div class="ad-board">${art(cherryArt, 'ad-art--small ad-float')}${promptCard('What am I?', riddle.clue, state.round)}<div class="ad-options">${options}</div></div>
      ${closed ? `<div class="g-actions">${button(state.round + 1 === RIDDLE_ROUNDS ? 'See who won' : 'Next riddle', { type: 'next' }, { primary: true })}</div>` : ''}`;
  },
};

/* ---------- Keep a Straight Face ---------- */

export const FACE_GOAL = 5;
export const FACE_MS = 20_000;

export interface StraightFaceState {
  /** The one doing the teasing. */
  turn: PlayerId;
  round: number;
  phase: 'ready' | 'live' | 'result';
  tactic: number;
  seen: number[];
  cracked: boolean;
  scores: Pair<number>;
}
export type StraightFaceAction = { type: 'start' } | { type: 'swap' } | { type: 'cracked' } | { type: 'survived' } | { type: 'next' } | { type: 'again' };

const faceWinner = (s: StraightFaceState): PlayerId | null => (s.scores[0] >= FACE_GOAL ? 0 : s.scores[1] >= FACE_GOAL ? 1 : null);

export const keepAStraightFace: GameDefinition<StraightFaceState, StraightFaceAction> = {
  setup(rng) {
    const first = draw(STRAIGHT_FACE_TACTICS.length, [], rng);
    return { turn: 0, round: 0, phase: 'ready', tactic: first.card, seen: first.seen, cracked: false, scores: [0, 0] };
  },

  reduce(state, action, player, rng) {
    if (action.type === 'again') return faceWinner(state) === null ? state : keepAStraightFace.setup(rng);
    if (faceWinner(state) !== null) return state;
    const picked = () => {
      const next = draw(STRAIGHT_FACE_TACTICS.length, state.seen, rng);
      return { tactic: next.card, seen: next.seen };
    };
    switch (action.type) {
      case 'start':
        return state.phase === 'ready' && player === state.turn ? { ...state, phase: 'live' } : state;
      case 'swap':
        return state.phase === 'ready' ? { ...state, ...picked() } : state;
      case 'cracked':
      case 'survived': {
        if (state.phase !== 'live') return state;
        const cracked = action.type === 'cracked';
        const scorer = cracked ? state.turn : other(state.turn);
        return { ...state, phase: 'result', cracked, scores: setAt(state.scores, scorer, state.scores[scorer] + 1) };
      }
      case 'next':
        return state.phase === 'result' ? { ...state, ...picked(), phase: 'ready', turn: other(state.turn), round: state.round + 1 } : state;
    }
  },

  redact: (state) => state,
  isAction: (v): v is StraightFaceAction => isRecord(v) && ['start', 'swap', 'cracked', 'survived', 'next', 'again'].includes(v.type as string),

  view(state, ctx) {
    const { viewer, names } = ctx;
    const winner = faceWinner(state);
    const scores = scoreboard(names, state.scores, viewer);
    if (winner !== null) return `${scores}${wins(winner, ctx, 'a wish')}<div class="ad-board">${art(featherArt, 'ad-art--hero ad-win', 'win')}<p class="ad-big">Total self control. Until now.</p></div>${again()}`;
    const teaser = state.turn;
    const target = other(teaser);
    const card = promptCard('Tactic', STRAIGHT_FACE_TACTICS[state.tactic]!, `${state.round}:${state.tactic}`);
    if (state.phase === 'ready') {
      return `${scores}${turnBanner(teaser, viewer, names, 'You tease', 'Is about to tease you')}<div class="ad-board">${art(featherArt, 'ad-art--medium ad-sway')}${card}<p class="ad-hint">No smiling, squirming or sounds for 20 seconds</p></div>
        <div class="g-actions">${button('Start the clock', { type: 'start' }, { as: teaser, primary: true, enabled: canAct(viewer, teaser) })}${button('Skip tactic', { type: 'swap' })}</div>`;
    }
    if (state.phase === 'live') {
      return `${scores}${turnBanner(target, viewer, names, 'Do not crack', 'Must not crack')}<div class="ad-board">${art(featherArt, 'ad-art--medium ad-tickle')}${card}<div class="ad-clock" data-key="${state.round}"><span style="animation-duration:${FACE_MS}ms"></span></div><span hidden data-auto="${FACE_MS}" ${act({ type: 'survived' })}></span></div>
        <div class="g-actions">${button('Cracked!', { type: 'cracked' }, { primary: true })}</div>`;
    }
    const scorer = state.cracked ? teaser : target;
    return `${scores}${statusBar(state.cracked ? `Cracked! Point to ${seatLabel(names, scorer, viewer)}` : `Stone cold. Point to ${seatLabel(names, scorer, viewer)}`, 'win')}<div class="ad-board">${art(featherArt, 'ad-art--medium ad-win', `r${state.round}`)}<p class="ad-big">${state.cracked ? 'You never stood a chance.' : 'Not even a twitch.'}</p></div><div class="g-actions">${button('Swap roles', { type: 'next' }, { primary: true })}</div>`;
  },
};
