import type { GameDefinition, PlayerId, Viewer } from '../types';
import maskArt from '../../assets/3d/after-dark/fantasy-match.webp?url';
import menuArt from '../../assets/3d/after-dark/midnight-menu.webp?url';
import { COURSES, FANTASIES } from '../../data/after-dark/prompts';
import { shuffledIndices } from '../../lib/random';
import { act, esc, isInt, isRecord, other, scoreboard, seatLabel, statusBar } from '../ui';
import { again, art, button, type Pair, promptCard, setAt } from './shared';

/** Stands in for a partner's answer that this device must not know. */
export const SECRET = -1;

/** Shared phone: the first player finishes everything, then hands it over. */
const activeSeat = (viewer: Viewer, firstDone: boolean): PlayerId => (viewer === 'both' ? (firstDone ? 1 : 0) : viewer);

const secretBanner = (seat: PlayerId, viewer: Viewer, names: readonly [string, string], hint: string) =>
  statusBar(viewer === 'both' ? `${esc(names[seat])} only. ${hint}` : hint, 'turn');

/* ---------- Fantasy Match ---------- */

export const FANTASY_ROUNDS = 12;
const ANSWERS = ['No', 'Curious', 'Yes'] as const;

export interface FantasyState {
  cards: number[];
  /** 0 no, 1 curious, 2 yes. The partner's list holds SECRET until it may be shown. */
  answers: Pair<number[]>;
}
export type FantasyAction = { type: 'answer'; value: number; card: number } | { type: 'again' };

const fantasyDone = (s: FantasyState) => s.answers.every((a) => a.length === s.cards.length);
export const sharedFantasies = (s: FantasyState): number[] => s.cards.map((_, i) => i).filter((i) => s.answers[0][i]! > 0 && s.answers[1][i]! > 0);

export const fantasyMatch: GameDefinition<FantasyState, FantasyAction> = {
  setup: (rng) => ({ cards: shuffledIndices(FANTASIES.length, rng).slice(0, FANTASY_ROUNDS), answers: [[], []] }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') return fantasyDone(state) ? fantasyMatch.setup(rng) : state;
    const mine = state.answers[player];
    // The card index stops a double tap from answering a card nobody has read yet.
    if (action.card !== mine.length || mine.length >= state.cards.length) return state;
    return { ...state, answers: setAt(state.answers, player, [...mine, action.value]) };
  },

  redact(state, viewer) {
    const them = other(viewer);
    const shared = fantasyDone(state) ? sharedFantasies(state) : [];
    // Even at the end, an answer that did not match never leaves the host.
    return { ...state, answers: setAt(state.answers, them, state.answers[them].map((a, i) => (shared.includes(i) ? a : SECRET))) };
  },

  isAction: (v): v is FantasyAction => isRecord(v) && (v.type === 'again' || (v.type === 'answer' && isInt(v.value, 0, 2) && isInt(v.card, 0, FANTASY_ROUNDS - 1))),

  view(state, { viewer, names }) {
    const seat = activeSeat(viewer, state.answers[0].length === state.cards.length);
    const scores = scoreboard(
      names,
      [state.answers[0].length, state.answers[1].length],
      viewer,
      fantasyDone(state) ? undefined : seat,
      'cards',
    );
    if (fantasyDone(state)) {
      const shared = sharedFantasies(state).sort((a, b) => state.answers[0][b]! + state.answers[1][b]! - state.answers[0][a]! - state.answers[1][a]!);
      const list = shared.map((i, n) => `<li style="--i:${n}"><span>${esc(FANTASIES[state.cards[i]!]!)}</span><b>${state.answers[0][i] === 2 && state.answers[1][i] === 2 ? 'Both yes' : 'Curious'}</b></li>`).join('');
      return `${scores}${statusBar(shared.length ? `${shared.length} in common` : 'No overlap this time', 'win')}<div class="ad-board">${art(maskArt, 'ad-art--medium ad-win', 'win')}${shared.length ? `<ul class="ad-list">${list}</ul>` : '<p class="ad-big">Deal again. There are plenty more.</p>'}<p class="ad-hint">Only ideas you both liked are shown</p></div>${again('Deal a new set')}`;
    }
    const card = state.answers[seat].length;
    if (card === state.cards.length) return `${scores}${statusBar(`All answered. Waiting for ${seatLabel(names, other(seat), viewer)}…`, 'wait')}<div class="ad-board">${art(maskArt, 'ad-art--hero ad-float')}<p class="ad-hint">${state.answers[other(seat)].length} of ${state.cards.length} answered</p></div>`;
    const options = ANSWERS.map((label, value) => button(label, { type: 'answer', value, card }, { as: seat, primary: value === 2 })).join('');
    return `${scores}<p class="g-progress">Card ${card + 1} of ${state.cards.length}</p>${secretBanner(seat, viewer, names, 'Answer honestly. They will not see a no.')}
      <div class="ad-board">${art(maskArt, 'ad-art--medium ad-float')}${promptCard('Would you?', FANTASIES[state.cards[card]!]!, `${seat}:${card}`)}</div><div class="g-actions">${options}</div>`;
  },
};

/* ---------- Midnight Menu ---------- */

export const DISHES_PER_COURSE = 4;

export interface MenuState {
  /** Dishes on offer tonight, per course. */
  menu: number[][];
  /** Position on the menu that each player ordered, per course. */
  orders: Pair<number[]>;
}
export type MenuAction = { type: 'order'; course: number; dish: number } | { type: 'again' };

const menuDone = (s: MenuState) => s.orders.every((o) => o.length === COURSES.length);

export const midnightMenu: GameDefinition<MenuState, MenuAction> = {
  setup: (rng) => ({ menu: COURSES.map((c) => shuffledIndices(c.dishes.length, rng).slice(0, DISHES_PER_COURSE)), orders: [[], []] }),

  reduce(state, action, player, rng) {
    if (action.type === 'again') return menuDone(state) ? midnightMenu.setup(rng) : state;
    const mine = state.orders[player];
    if (action.course !== mine.length || mine.length >= COURSES.length) return state;
    return { ...state, orders: setAt(state.orders, player, [...mine, action.dish]) };
  },

  redact(state, viewer) {
    if (menuDone(state)) return state;
    const them = other(viewer);
    return { ...state, orders: setAt(state.orders, them, state.orders[them].map(() => SECRET)) };
  },

  isAction: (v): v is MenuAction =>
    isRecord(v) && (v.type === 'again' || (v.type === 'order' && isInt(v.course, 0, COURSES.length - 1) && isInt(v.dish, 0, DISHES_PER_COURSE - 1))),

  view(state, { viewer, names }) {
    const dishName = (course: number, dish: number) => esc(COURSES[course]!.dishes[state.menu[course]![dish]!]!);
    const seat = activeSeat(viewer, state.orders[0].length === COURSES.length);
    const scores = scoreboard(
      names,
      [state.orders[0].length, state.orders[1].length],
      viewer,
      menuDone(state) ? undefined : seat,
      'courses',
    );
    if (menuDone(state)) {
      const matches = COURSES.filter((_, c) => state.orders[0][c] === state.orders[1][c]).length;
      const rows = COURSES.map((course, c) => {
        const [a, b] = [state.orders[0][c]!, state.orders[1][c]!];
        const body = a === b ? `<strong>${dishName(c, a)}</strong><em>House special. You both ordered it.</em>` : `<strong>${dishName(c, a)}</strong><em>for ${viewer === 0 ? 'you' : esc(names[0])}</em><strong>${dishName(c, b)}</strong><em>for ${viewer === 1 ? 'you' : esc(names[1])}</em>`;
        return `<li class="${a === b ? 'is-special' : ''}" style="--i:${c}"><span>${course.name}</span><div>${body}</div></li>`;
      }).join('');
      return `${scores}${statusBar(matches === 0 ? 'Dinner is served' : `Dinner is served. ${matches} house special${matches === 1 ? '' : 's'}.`, 'win')}<div class="ad-board">${art(menuArt, 'ad-art--medium ad-win', 'win')}<ul class="ad-menu ad-menu--row">${rows}</ul></div>${again('New menu')}`;
    }
    const course = state.orders[seat].length;
    if (course === COURSES.length) return `${scores}${statusBar(`Order in. Waiting for ${seatLabel(names, other(seat), viewer)}…`, 'wait')}<div class="ad-board">${art(menuArt, 'ad-art--hero ad-float')}</div>`;
    const dishes = state.menu[course]!.map((_, dish) => `<button type="button" class="ad-option" ${act({ type: 'order', course, dish }, seat)}>${dishName(course, dish)}</button>`).join('');
    return `${scores}<p class="g-progress">Course ${course + 1} of ${COURSES.length}</p>${secretBanner(seat, viewer, names, `Order your ${COURSES[course]!.name.toLowerCase()}`)}
      <div class="ad-board">${art(menuArt, 'ad-art--medium ad-float')}<h3 data-key="${seat}:${course}" class="ad-course">${COURSES[course]!.name}</h3><div class="ad-options" data-key="o${seat}:${course}">${dishes}</div></div>`;
  },
};
