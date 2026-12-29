import { CARE_ROUNDS, HATCHLINGS, TRAIT_LABELS, TRAITS, type Hatchling, type Trait } from '../../data/keepsake/hatchlings';
import { shuffledIndices } from '../../lib/random';
import type { GameDefinition, PlayerId } from '../types';
import { act, esc, isInt, isRecord, statusBar } from '../ui';
import { art, artUrl, artUrls } from './art';
import {
  actions,
  bothIn,
  button,
  couple,
  handoff,
  hideOther,
  needsHandoff,
  pickCard,
  saveButton,
  seatFor,
  SECRET,
  setAt,
  steps,
  turnLine,
  waitLine,
  withPlayers,
  type Pair,
} from './shared';

export interface HatchDayState {
  phase: 'care' | 'reveal' | 'over';
  round: number;
  /** Display order of each round's options. */
  order: number[][];
  tiebreak: number[];
  picks: Pair<number | null>;
  history: Pair<number>[];
  name: number;
  passed: boolean;
}

export type HatchDayAction =
  | { type: 'care'; option: number; round: number }
  | { type: 'pass'; step: number }
  | { type: 'next'; round: number }
  | { type: 'name'; index: number }
  | { type: 'rematch' };

export function traitCounts(history: readonly Pair<number>[], seat?: PlayerId): Record<Trait, number> {
  const counts: Record<Trait, number> = { snug: 0, playful: 0, curious: 0, dreamy: 0 };
  history.forEach((picks, round) => {
    const chosen = seat === undefined ? picks : [picks[seat]];
    for (const pick of chosen) counts[CARE_ROUNDS[round]!.options[pick]!.trait] += 1;
  });
  return counts;
}

export function hatchlingFor(state: Pick<HatchDayState, 'history' | 'tiebreak'>): Hatchling {
  const counts = traitCounts(state.history);
  const ranked = state.tiebreak.map((i) => TRAITS[i]!).sort((a, b) => counts[b] - counts[a]);
  const [a, b] = ranked;
  return HATCHLINGS.find((h) => h.traits.includes(a!) && h.traits.includes(b!))!;
}

const topTrait = (counts: Record<Trait, number>): Trait => TRAITS.reduce((best, t) => (counts[t] > counts[best] ? t : best), TRAITS[0]!);

const eggFor = (round: number) => (round === 0 ? 'egg' : round < 3 ? 'egg-cracked' : 'egg-hatching');

const hatchGame: GameDefinition<HatchDayState, HatchDayAction> = {
  images: artUrls([
    'egg',
    'egg-cracked',
    'egg-hatching',
    ...CARE_ROUNDS.flatMap((round) => round.options.map((care) => `care-${care.id}`)),
    ...HATCHLINGS.map((pet) => `pet-${pet.id}`),
  ]),
  setup: (rng) => ({
    phase: 'care',
    round: 0,
    order: CARE_ROUNDS.map((r) => shuffledIndices(r.options.length, rng)),
    tiebreak: shuffledIndices(TRAITS.length, rng),
    picks: [null, null],
    history: [],
    name: 0,
    passed: false,
  }),

  reduce(state, action, player, rng) {
    switch (action.type) {
      case 'rematch':
        return state.phase === 'over' ? hatchGame.setup(rng) : state;
      case 'name':
        return state.phase === 'over' && action.index !== state.name ? { ...state, name: action.index } : state;
      case 'pass':
        if (state.phase !== 'care' || action.step !== state.round || state.passed || state.picks[0] === null) return state;
        return { ...state, passed: true };
      case 'care': {
        if (state.phase !== 'care' || action.round !== state.round || state.picks[player] !== null) return state;
        if (action.option >= CARE_ROUNDS[state.round]!.options.length) return state;
        const picks = setAt(state.picks, player, action.option);
        if (!bothIn(picks)) return { ...state, picks };
        return { ...state, picks, phase: 'reveal', history: [...state.history, picks as Pair<number>] };
      }
      case 'next': {
        if (state.phase !== 'reveal' || action.round !== state.round) return state;
        const round = state.round + 1;
        if (round >= CARE_ROUNDS.length) return { ...state, phase: 'over' };
        return { ...state, phase: 'care', round, picks: [null, null], passed: false };
      }
    }
  },

  redact(state, viewer) {
    return state.phase === 'care' ? { ...state, picks: hideOther(state.picks, viewer, SECRET) } : state;
  },

  isAction(v): v is HatchDayAction {
    if (!isRecord(v)) return false;
    switch (v.type) {
      case 'rematch':
        return true;
      case 'name':
        return isInt(v.index, 0, 2);
      case 'care':
        return isInt(v.option, 0, 3) && isInt(v.round, 0, CARE_ROUNDS.length);
      case 'pass':
        return isInt(v.step, 0, CARE_ROUNDS.length);
      case 'next':
        return isInt(v.round, 0, CARE_ROUNDS.length);
      default:
        return false;
    }
  },

  view(state, { viewer, names }) {
    const total = CARE_ROUNDS.length;
    if (state.phase === 'over') {
      const pet = hatchlingFor(state);
      const name = pet.names[state.name]!;
      const counts = traitCounts(state.history);
      const max = total * 2;
      const bars = TRAITS.map(
        (t) => `<li class="ks-trait ks-trait--${t}"><span>${TRAIT_LABELS[t]}</span><i style="--fill:${(counts[t] / max) * 100}%"></i><b>${counts[t]}</b></li>`,
      ).join('');
      const from = ([0, 1] as const).map((p) => pickCard(p, names, viewer, `Mostly ${TRAIT_LABELS[topTrait(traitCounts(state.history, p))].toLowerCase()}`)).join('');
      const naming = pet.names
        .map((n, index) => `<button type="button" class="ks-chip${index === state.name ? ' is-picked' : ''}" ${act({ type: 'name', index })} aria-pressed="${index === state.name}">${esc(n)}</button>`)
        .join('');
      return `${statusBar('It hatched!', 'win')}
        <section class="ks-board ks-board--hatch ks-result" data-key="hatched-${pet.id}">
          ${art(`pet-${pet.id}`, 'ks-hero ks-hatch', pet.id)}
          <p class="ks-tag">${esc(pet.species)}</p>
          <h3 data-key="${esc(name)}">${esc(name)}</h3>
          <div class="ks-chips" role="group" aria-label="Choose a name">${naming}</div>
          <p class="ks-copy">${esc(pet.personality)}</p>
          <dl class="ks-facts"><div><dt>Loves</dt><dd>${esc(pet.loves)}</dd></div><div><dt>Quirk</dt><dd>${esc(pet.quirk)}</dd></div></dl>
          <ul class="ks-traits">${bars}</ul>
          <div class="ks-picks">${from}</div>
          ${actions(
            saveButton({
              game: 'Hatch Day',
              title: `${name} the ${pet.species}`,
              subtitle: `Raised by ${couple(names)}`,
              lines: [pet.personality, `Loves: ${pet.loves}`, `Quirk: ${pet.quirk}`],
              art: artUrl(`pet-${pet.id}`),
              tone: 'hatch',
            }),
            button('New egg', { type: 'rematch' }, { primary: true }),
          )}
        </section>`;
    }

    const round = CARE_ROUNDS[state.round]!;
    const progress = steps(state.round, total, 'Day');

    if (state.phase === 'reveal') {
      const picks = state.picks as Pair<number>;
      const same = picks[0] === picks[1];
      const cards = ([0, 1] as const)
        .map((p) => {
          const care = round.options[picks[p]]!;
          return pickCard(p, names, viewer, `${art(`care-${care.id}`, 'ks-mini')}<strong>${esc(care.label)}</strong>${same ? '' : `<span>${esc(care.reaction)}</span>`}`);
        })
        .join('');
      const last = state.round + 1 >= total;
      return `${statusBar(same ? 'You had the same idea!' : 'A bit of both of you', same ? 'win' : 'info')}
        <section class="ks-board ks-board--hatch" data-key="reveal-${state.round}">
          ${progress}
          ${art(eggFor(state.round + 1), 'ks-egg ks-wobble', `egg-${state.round}`)}
          <div class="ks-picks">${cards}</div>
          ${same ? `<p class="ks-story">${esc(round.options[picks[0]]!.reaction)}</p>` : ''}
          ${actions(button(last ? 'Hatch the egg' : 'Next day', { type: 'next', round: state.round }, { primary: true }))}
        </section>`;
    }

    if (needsHandoff(viewer, state.picks[0] !== null, state.picks[1] !== null, state.passed)) return handoff(names, state.round);
    const seat = seatFor(viewer, state.picks[0] !== null);
    const mine = state.picks[seat];
    const open = mine === null;
    const options = state.order[state.round]!.map((option) => {
      const care = round.options[option]!;
      const picked = mine === option;
      const attrs = open ? act({ type: 'care', option, round: state.round }, seat) : 'disabled';
      return `<button type="button" class="ks-gift ks-care${picked ? ' is-picked' : ''}" ${attrs} aria-pressed="${picked}">${art(`care-${care.id}`, 'ks-gift__art')}<span>${esc(care.label)}</span></button>`;
    }).join('');
    return `${open ? turnLine(seat, viewer, names, 'Care for the egg') : waitLine(seat, names)}
      <section class="ks-board ks-board--hatch" data-key="care-${state.round}-${seat}">
        ${progress}
        ${art(eggFor(state.round), 'ks-egg')}
        <p class="ks-prompt">${esc(round.prompt)}</p>
        <div class="ks-gifts ks-gifts--two">${options}</div>
      </section>`;
  },
};

export const hatchDay = withPlayers(hatchGame, (s, viewer) => (s.phase === 'care' ? seatFor(viewer, s.picks[0] !== null) : undefined));
