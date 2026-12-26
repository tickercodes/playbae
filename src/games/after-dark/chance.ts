import type { GameDefinition, PlayerId } from '../types';
import diceArt from '../../assets/3d/after-dark/love-dice.webp?url';
import bottleArt from '../../assets/3d/after-dark/spin-the-bottle.webp?url';
import slotArt from '../../assets/3d/after-dark/roleplay-roulette.webp?url';
import lipsArt from '../../assets/3d/after-dark/secret-spots.webp?url';
import candleArt from '../../assets/3d/after-dark/slow-burn.webp?url';
import cherryArt from '../../assets/3d/after-dark/dirty-minds.webp?url';
import maskArt from '../../assets/3d/after-dark/fantasy-match.webp?url';
import { BOTTLE_THEMES, DICE_ACTIONS, DICE_PLACES, DICE_TIMES, FAVORS, SCENE_TWIST, SCENE_WHERE, SCENE_WHO } from '../../data/after-dark/prompts';
import { shuffle, shuffledIndices } from '../../lib/random';
import { act, canAct, esc, isInt, isRecord, other, scoreboard, seatLabel, statusBar, turnBanner } from '../ui';
import { again, art, button, doneOrSkip, draw, type Pair, promptCard, roll, setAt } from './shared';

type Triple<T> = [T, T, T];

/* ---------- Love Dice ---------- */

export const DICE_GOAL = 5;
const DICE = [DICE_ACTIONS, DICE_PLACES, DICE_TIMES] as const;

export interface LoveDiceState {
  turn: PlayerId;
  dice: Triple<number> | null;
  rerolled: boolean;
  /** Throws per die, so only the die that moved tumbles again. */
  throws: Triple<number>;
  scores: Pair<number>;
  winner: PlayerId | null;
}
export type LoveDiceAction = { type: 'roll' } | { type: 'reroll'; die: number } | { type: 'done' } | { type: 'skip' } | { type: 'again' };

export const loveDice: GameDefinition<LoveDiceState, LoveDiceAction> = {
  setup: () => ({ turn: 0, dice: null, rerolled: false, throws: [0, 0, 0], scores: [0, 0], winner: null }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') return state.winner === null ? state : { ...loveDice.setup(rng), turn: other(state.winner) };
    if (state.winner !== null) return state;
    if (action.type === 'roll') {
      if (state.dice || player !== state.turn) return state;
      return { ...state, dice: [roll(6, rng), roll(6, rng), roll(6, rng)], throws: state.throws.map((n) => n + 1) as Triple<number> };
    }
    if (!state.dice) return state;
    if (action.type === 'reroll') {
      if (state.rerolled || player !== state.turn) return state;
      const dice = [...state.dice] as Triple<number>;
      const throws = [...state.throws] as Triple<number>;
      // Always lands on a different face, so a reroll is never wasted.
      dice[action.die] = (dice[action.die]! + 1 + roll(5, rng)) % 6;
      throws[action.die]! += 1;
      return { ...state, dice, throws, rerolled: true };
    }
    const scores = action.type === 'done' ? setAt(state.scores, state.turn, state.scores[state.turn] + 1) : state.scores;
    return { ...state, scores, dice: null, rerolled: false, turn: other(state.turn), winner: scores[state.turn] >= DICE_GOAL ? state.turn : null };
  },

  redact: (state) => state,

  isAction: (v): v is LoveDiceAction =>
    isRecord(v) && (v.type === 'roll' || v.type === 'done' || v.type === 'skip' || v.type === 'again' || (v.type === 'reroll' && isInt(v.die, 0, 2))),

  view(state, { viewer, names }) {
    const scores = scoreboard(names, state.scores, viewer, state.winner === null ? state.turn : undefined);
    if (state.winner !== null) {
      const who = seatLabel(names, state.winner, viewer);
      return `${scores}${statusBar(`${who} ${viewer === state.winner ? 'win' : 'wins'} a wish`, 'win')}<div class="ad-board">${art(diceArt, 'ad-art--hero ad-win', 'win')}<p class="ad-big">One wish. Anything you both like.</p></div>${again()}`;
    }
    const mine = canAct(viewer, state.turn);
    if (!state.dice) {
      return `${scores}${turnBanner(state.turn, viewer, names, 'Roll the dice', 'About to roll')}
        <div class="ad-board"><button type="button" class="ad-tap" aria-label="Roll the dice" ${mine ? act({ type: 'roll' }, state.turn) : 'disabled'}>${art(diceArt, 'ad-art--hero ad-float')}</button><p class="ad-hint">Tap the dice to roll</p></div>`;
    }
    const canReroll = mine && !state.rerolled;
    const faces = state.dice
      .map((face, die) => `<button type="button" class="ad-die" data-key="${die}:${state.throws[die]}" ${canReroll ? act({ type: 'reroll', die }, state.turn) : 'disabled'}><strong>${esc(DICE[die]![face]!)}</strong>${canReroll ? '<span>Tap to reroll</span>' : ''}</button>`)
      .join('');
    return `${scores}${turnBanner(state.turn, viewer, names, state.rerolled ? 'No rerolls left. Do it.' : 'Reroll one, or do it', 'Your move is coming')}
      <div class="ad-board">${art(diceArt, 'ad-art--small ad-tumble', state.throws.join('.'))}<div class="ad-dice">${faces}</div></div>${doneOrSkip()}`;
  },
};

/* ---------- Spin the Bottle ---------- */

const WEDGE = 360 / BOTTLE_THEMES.length;

export interface BottleState {
  turn: PlayerId;
  /** Total rotation. It only grows, so the bottle always spins forward. */
  angle: number;
  theme: number | null;
  prompt: number;
  /** Seen prompts per theme. */
  seen: number[][];
  scores: Pair<number>;
}
export type BottleAction = { type: 'spin' } | { type: 'done' } | { type: 'skip' };

export const spinTheBottle: GameDefinition<BottleState, BottleAction> = {
  setup: () => ({ turn: 0, angle: 0, theme: null, prompt: 0, seen: BOTTLE_THEMES.map(() => []), scores: [0, 0] }),

  reduce(state, action, player, rng) {
    if (action.type === 'spin') {
      if (state.theme !== null || player !== state.turn) return state;
      const theme = roll(BOTTLE_THEMES.length, rng);
      const picked = draw(BOTTLE_THEMES[theme]!.prompts.length, state.seen[theme]!, rng);
      const forward = (theme * WEDGE - (state.angle % 360) + 360) % 360;
      return { ...state, theme, prompt: picked.card, seen: state.seen.map((s, i) => (i === theme ? picked.seen : s)), angle: state.angle + 1440 + forward };
    }
    if (state.theme === null) return state;
    const scores = action.type === 'done' ? setAt(state.scores, state.turn, state.scores[state.turn] + 1) : state.scores;
    return { ...state, theme: null, scores, turn: other(state.turn) };
  },

  redact: (state) => state,
  isAction: (v): v is BottleAction => isRecord(v) && (v.type === 'spin' || v.type === 'done' || v.type === 'skip'),

  view(state, { viewer, names }) {
    const spinning = state.theme !== null;
    const mine = canAct(viewer, state.turn);
    const labels = BOTTLE_THEMES.map((t, i) => `<span class="ad-wheel__label${state.theme === i ? ' is-hit' : ''}" style="--at:${i * WEDGE}deg"><b>${esc(t.name)}</b></span>`).join('');
    const theme = spinning ? BOTTLE_THEMES[state.theme!]! : null;
    return `${scoreboard(names, state.scores, viewer, state.turn, 'prompts done')}${turnBanner(state.turn, viewer, names, spinning ? 'See where it lands' : 'Tap the bottle to spin', spinning ? 'See where it lands' : 'About to spin')}
      <div class="ad-board"><div class="ad-wheel">${labels}<button type="button" class="ad-wheel__bottle" aria-label="Spin the bottle" style="--spin:${state.angle}deg" ${mine && !spinning ? act({ type: 'spin' }, state.turn) : 'disabled'}>${art(bottleArt, '')}</button></div>
      ${theme ? promptCard(theme.name, theme.prompts[state.prompt]!, state.angle, 'ad-after-spin') : '<p class="ad-hint">Eight ways to land. No way out.</p>'}</div>
      ${spinning ? doneOrSkip('ad-after-spin') : ''}`;
  },
};

/* ---------- Roleplay Roulette ---------- */

export const MAX_PULLS = 3;
const REELS = [
  { label: 'You are', items: SCENE_WHO },
  { label: 'You meet', items: SCENE_WHERE },
  { label: 'The twist', items: SCENE_TWIST },
] as const;

export interface RouletteState {
  turn: PlayerId;
  phase: 'spin' | 'offer' | 'scene';
  reels: Triple<number> | null;
  held: Triple<boolean>;
  pulls: number;
  /** Spins per reel, so held reels stay still. */
  spins: Triple<number>;
  scores: Pair<number>;
}
export type RouletteAction = { type: 'pull' } | { type: 'hold'; reel: number } | { type: 'offer' } | { type: 'answer'; yes: boolean } | { type: 'done' };

export const roleplayRoulette: GameDefinition<RouletteState, RouletteAction> = {
  setup: () => ({ turn: 0, phase: 'spin', reels: null, held: [false, false, false], pulls: 0, spins: [0, 0, 0], scores: [0, 0] }),

  reduce(state, action, player, rng) {
    const fresh = { phase: 'spin' as const, reels: null, held: [false, false, false] as Triple<boolean>, pulls: 0, turn: other(state.turn) };
    if (action.type === 'answer') {
      // Only the partner can accept a scene, never the player who offered it.
      if (state.phase !== 'offer' || player === state.turn) return state;
      return action.yes ? { ...state, phase: 'scene', scores: setAt(state.scores, state.turn, state.scores[state.turn] + 1) } : { ...state, ...fresh };
    }
    if (action.type === 'done') return state.phase === 'scene' ? { ...state, ...fresh } : state;
    if (state.phase !== 'spin' || player !== state.turn) return state;
    if (action.type === 'pull') {
      if (state.pulls >= MAX_PULLS || state.held.every(Boolean)) return state;
      const reels = REELS.map((r, i) => (state.held[i] && state.reels ? state.reels[i]! : roll(r.items.length, rng))) as Triple<number>;
      return { ...state, reels, pulls: state.pulls + 1, spins: state.spins.map((n, i) => (state.held[i] ? n : n + 1)) as Triple<number> };
    }
    if (!state.reels) return state;
    if (action.type === 'hold') return { ...state, held: state.held.map((h, i) => (i === action.reel ? !h : h)) as Triple<boolean> };
    return { ...state, phase: 'offer' };
  },

  redact: (state) => state,
  isAction: (v): v is RouletteAction =>
    isRecord(v) && (v.type === 'pull' || v.type === 'offer' || v.type === 'done' || (v.type === 'hold' && isInt(v.reel, 0, 2)) || (v.type === 'answer' && typeof v.yes === 'boolean')),

  view(state, { viewer, names }) {
    const mine = canAct(viewer, state.turn);
    const partner = other(state.turn);
    const canHold = mine && state.phase === 'spin' && state.pulls < MAX_PULLS;
    const reels = REELS.map((reel, i) => {
      const text = state.reels ? reel.items[state.reels[i]!]! : '?';
      const held = state.held[i]!;
      const note = held ? 'Held' : canHold && state.reels ? 'Tap to hold' : '';
      return `<button type="button" class="ad-reel${held ? ' is-held' : ''}" aria-pressed="${held}" ${canHold && state.reels ? act({ type: 'hold', reel: i }, state.turn) : 'disabled'}><span>${reel.label}</span><strong data-key="${state.spins[i]}" style="--i:${i}">${esc(text)}</strong><em>${note}</em></button>`;
    }).join('');
    let status = turnBanner(state.turn, viewer, names, state.reels ? `${MAX_PULLS - state.pulls} pulls left` : 'Pull the lever', 'Building a scene');
    let actions = '';
    if (state.phase === 'offer') {
      status = turnBanner(partner, viewer, names, 'Are you in?', 'Deciding if they are in');
      const enabled = canAct(viewer, partner);
      actions = `<div class="g-actions">${button('I am in', { type: 'answer', yes: true }, { as: partner, primary: true, enabled })}${button('Not this one', { type: 'answer', yes: false }, { as: partner, enabled })}</div>`;
    } else if (state.phase === 'scene') {
      status = statusBar('Scene on. Stay in character.', 'win');
      actions = `<div class="g-actions">${button('End scene', { type: 'done' }, { primary: true })}</div>`;
    } else if (mine) {
      const canPull = state.pulls < MAX_PULLS && !state.held.every(Boolean);
      actions = `<div class="g-actions">${canPull ? button(state.reels ? 'Pull again' : 'Pull the lever', { type: 'pull' }, { as: state.turn, primary: !state.reels }) : ''}${state.reels ? button('Offer this scene', { type: 'offer' }, { as: state.turn, primary: true }) : ''}</div>`;
    }
    return `${scoreboard(names, state.scores, viewer, state.phase === 'scene' ? undefined : state.turn, 'scenes')}${status}
      <div class="ad-board">${art(slotArt, 'ad-art--medium ad-jolt', state.pulls + ':' + state.turn)}<div class="ad-reels">${reels}</div></div>${actions}`;
  },
};

/* ---------- Scratch and Tease ---------- */

const SYMBOLS = [lipsArt, candleArt, cherryArt, maskArt] as const;
const SYMBOL_NAMES = ['Lips', 'Candle', 'Cherries', 'Mask'] as const;
export const SET_SIZE = 3;

export interface ScratchState {
  turn: PlayerId;
  /** Symbol under each tile. Unscratched tiles are -1 on the wire. */
  tiles: number[];
  open: boolean[];
  /** Favor behind each symbol, shown from the start so you know what to hope for. */
  favors: number[];
  owners: (PlayerId | null)[];
  pending: number | null;
}
export type ScratchAction = { type: 'scratch'; tile: number } | { type: 'done' } | { type: 'skip' } | { type: 'again' };

const scratchOver = (s: ScratchState) => s.pending === null && s.open.every(Boolean);

export const scratchAndTease: GameDefinition<ScratchState, ScratchAction> = {
  setup: (rng) => ({
    turn: 0,
    tiles: shuffle(SYMBOLS.flatMap((_, i) => Array<number>(SET_SIZE).fill(i)), rng),
    open: Array<boolean>(SYMBOLS.length * SET_SIZE).fill(false),
    favors: shuffledIndices(FAVORS.length, rng).slice(0, SYMBOLS.length),
    owners: SYMBOLS.map(() => null),
    pending: null,
  }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') return scratchOver(state) ? { ...scratchAndTease.setup(rng), turn: state.turn } : state;
    if (action.type === 'done' || action.type === 'skip') return state.pending === null ? state : { ...state, pending: null };
    if (state.pending !== null || player !== state.turn || state.open[action.tile] !== false) return state;
    const open = state.open.map((o, i) => o || i === action.tile);
    const symbol = state.tiles[action.tile]!;
    const complete = state.tiles.every((s, i) => s !== symbol || open[i]);
    return {
      ...state,
      open,
      turn: other(player),
      owners: complete ? state.owners.map((o, i) => (i === symbol ? player : o)) : state.owners,
      pending: complete ? symbol : null,
    };
  },

  redact: (state) => ({ ...state, tiles: state.tiles.map((s, i) => (state.open[i] ? s : -1)) }),
  isAction: (v): v is ScratchAction =>
    isRecord(v) && (v.type === 'done' || v.type === 'skip' || v.type === 'again' || (v.type === 'scratch' && isInt(v.tile, 0, SYMBOLS.length * SET_SIZE - 1))),

  view(state, { viewer, names }) {
    const count = (p: PlayerId) => state.owners.filter((o) => o === p).length;
    const scores: Pair<number> = [count(0), count(1)];
    const over = scratchOver(state);
    const mine = canAct(viewer, state.turn) && state.pending === null && !over;
    const tiles = state.open
      .map((open, i) => {
        const symbol = state.tiles[i]!;
        const face = open ? art(SYMBOLS[symbol]!, '') : '';
        const label = open ? SYMBOL_NAMES[symbol]! : `Foil tile ${i + 1}`;
        return `<button type="button" class="ad-scratch${open ? ' is-open' : ''}${open && state.owners[symbol] !== null ? ' is-set' : ''}" aria-label="${label}" ${mine && !open ? act({ type: 'scratch', tile: i }, state.turn) : 'disabled'}>${face}<i aria-hidden="true"></i></button>`;
      })
      .join('');
    const legend = SYMBOLS.map((src, i) => {
      const found = state.tiles.filter((s, t) => s === i && state.open[t]).length;
      const owner = state.owners[i] ?? null;
      return `<li class="${owner === null ? '' : 'is-won'}">${art(src, '')}<span>${esc(FAVORS[state.favors[i]!]!)}</span><b>${owner === null ? `${found}/${SET_SIZE}` : seatLabel(names, owner, viewer)}</b></li>`;
    }).join('');

    let status = turnBanner(state.turn, viewer, names, 'Scratch a tile', 'About to scratch');
    let actions = '';
    if (state.pending !== null) {
      const owner = state.owners[state.pending]!;
      status = statusBar(`${seatLabel(names, owner, viewer)} ${viewer === owner ? 'claim' : 'claims'}: ${esc(FAVORS[state.favors[state.pending]!]!)}`, 'win');
      actions = doneOrSkip('', 'Claimed');
    } else if (over) {
      status = statusBar(scores[0] === scores[1] ? 'Even. You both got lucky.' : `${seatLabel(names, scores[0] > scores[1] ? 0 : 1, viewer)} got luckier`, 'win');
      actions = again('New card');
    }
    return `${scoreboard(names, scores, viewer, over ? undefined : state.turn, 'favors')}${status}<div class="ad-board"><div class="ad-scratches">${tiles}</div><ul class="ad-legend">${legend}</ul></div>${actions}`;
  },
};
