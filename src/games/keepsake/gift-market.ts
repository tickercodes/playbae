import { GIFTS } from '../../data/keepsake/gifts';
import { seededRng, shuffledIndices } from '../../lib/random';
import type { GameDefinition, PlayerId, Rng } from '../types';
import { act, esc, isInt, isRecord, other, scoreboard, statusBar, winnerBanner } from '../ui';
import { art, artUrl, artUrls } from './art';
import {
  actions,
  bothIn,
  button,
  couple,
  handoff,
  hideOther,
  isDay,
  needsHandoff,
  pickCard,
  saveButton,
  seatFor,
  SECRET,
  setAt,
  steps,
  today,
  turnLine,
  waitLine,
  withPlayers,
  type Pair,
} from './shared';

export const LOTS = GIFTS.length;
export const DREAMS = 3;
export const BUDGET = 20;
export const BOX = 5;
export const DREAM_POINTS = 3;
export const LOVED_POINTS = 1;

export interface Lot {
  /** Index into GIFTS. */
  gift: number;
  bids: Pair<number>;
  /** Seats that won this gift. A tie wraps one for each. */
  winners: PlayerId[];
}

export interface GiftMarketState {
  phase: 'wish' | 'bid' | 'sold' | 'unwrap' | 'over';
  daily: boolean;
  catalog: number[];
  wishes: Pair<number[]>;
  wished: Pair<boolean>;
  hearts: Pair<number>;
  draft: Pair<number>;
  bids: Pair<number | null>;
  sold: Lot[];
  /** Gifts each recipient loved from the box made for them. */
  loved: Pair<number[]>;
  unwrapped: Pair<boolean>;
  passed: boolean;
}

export type GiftMarketAction =
  | { type: 'daily'; day: number }
  | { type: 'wish'; gift: number }
  | { type: 'wished' }
  | { type: 'draft'; value: number; lot: number }
  | { type: 'bid'; value: number; lot: number }
  | { type: 'next'; lot: number }
  | { type: 'love'; gift: number }
  | { type: 'unwrapped' }
  | { type: 'pass'; step: number }
  | { type: 'rematch' };

const WISH_STEP = 100;
const UNWRAP_STEP = 101;

function fresh(rng: Rng, daily = false): GiftMarketState {
  return {
    phase: 'wish',
    daily,
    catalog: shuffledIndices(GIFTS.length, rng),
    wishes: [[], []],
    wished: [false, false],
    hearts: [BUDGET, BUDGET],
    draft: [1, 1],
    bids: [null, null],
    sold: [],
    loved: [[], []],
    unwrapped: [false, false],
    passed: false,
  };
}

/** Gifts `giver` won for their partner. */
export const boxFrom = (state: GiftMarketState, giver: PlayerId): Lot[] => state.sold.filter((lot) => lot.winners.includes(giver));

export const canBid = (state: GiftMarketState, p: PlayerId): boolean => state.hearts[p] > 0 && boxFrom(state, p).length < BOX;

export function score(state: GiftMarketState, giver: PlayerId): number {
  const to = other(giver);
  return boxFrom(state, giver).reduce((sum, lot) => {
    if (state.wishes[to].includes(lot.gift)) return sum + DREAM_POINTS;
    return sum + (state.loved[to].includes(lot.gift) ? LOVED_POINTS : 0);
  }, 0);
}

const rateable = (state: GiftMarketState, to: PlayerId): Lot[] => boxFrom(state, other(to)).filter((lot) => !state.wishes[to].includes(lot.gift));

function settle(state: GiftMarketState, bids: Pair<number>): GiftMarketState {
  const gift = state.catalog[state.sold.length]!;
  const top = Math.max(bids[0], bids[1]);
  const winners = top === 0 ? [] : ([0, 1] as const).filter((p) => bids[p] === top);
  const hearts: Pair<number> = [...state.hearts];
  for (const p of winners) hearts[p] -= top;
  return { ...state, phase: 'sold', hearts, bids, sold: [...state.sold, { gift, bids, winners }] };
}

function openLot(state: GiftMarketState): GiftMarketState {
  if (state.sold.length >= LOTS || (!canBid(state, 0) && !canBid(state, 1))) return startUnwrap(state);
  const bids: Pair<number | null> = [canBid(state, 0) ? null : 0, canBid(state, 1) ? null : 0];
  const draft: Pair<number> = [Math.min(1, state.hearts[0]), Math.min(1, state.hearts[1])];
  return { ...state, phase: 'bid', bids, draft, passed: false };
}

function startUnwrap(state: GiftMarketState): GiftMarketState {
  const unwrapped: Pair<boolean> = [rateable(state, 0).length === 0, rateable(state, 1).length === 0];
  const phase = unwrapped[0] && unwrapped[1] ? 'over' : 'unwrap';
  return { ...state, phase, unwrapped, bids: [null, null], passed: false };
}

const toggle = (list: readonly number[], value: number): number[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

const marketGame: GameDefinition<GiftMarketState, GiftMarketAction> = {
  images: artUrls(['gift-box', 'heart-coin', ...GIFTS.map((gift) => `gift-${gift.id}`)]),
  setup: (rng) => fresh(rng),

  reduce(state, action, player, rng) {
    const lot = state.sold.length;
    switch (action.type) {
      case 'rematch':
        return state.phase === 'over' ? fresh(rng) : state;
      case 'daily': {
        const untouched = state.phase === 'wish' && !state.daily && state.wishes.every((w) => w.length === 0);
        return untouched ? fresh(seededRng(action.day), true) : state;
      }
      case 'wish': {
        if (state.phase !== 'wish' || state.wished[player] || !state.catalog.includes(action.gift)) return state;
        const mine = state.wishes[player];
        if (!mine.includes(action.gift) && mine.length >= DREAMS) return state;
        return { ...state, wishes: setAt(state.wishes, player, toggle(mine, action.gift)) };
      }
      case 'wished': {
        if (state.phase !== 'wish' || state.wished[player] || state.wishes[player].length !== DREAMS) return state;
        const wished = setAt(state.wished, player, true);
        const next = { ...state, wished };
        return wished[0] && wished[1] ? openLot(next) : next;
      }
      case 'draft':
        if (state.phase !== 'bid' || action.lot !== lot || state.bids[player] !== null) return state;
        if (action.value > state.hearts[player] || action.value === state.draft[player]) return state;
        return { ...state, draft: setAt(state.draft, player, action.value) };
      case 'bid': {
        if (state.phase !== 'bid' || action.lot !== lot || state.bids[player] !== null || action.value > state.hearts[player]) return state;
        const bids = setAt(state.bids, player, action.value);
        return bothIn(bids) ? settle(state, bids as Pair<number>) : { ...state, bids };
      }
      case 'next':
        return state.phase === 'sold' && action.lot === lot ? openLot(state) : state;
      case 'love': {
        if (state.phase !== 'unwrap' || state.unwrapped[player]) return state;
        if (!rateable(state, player).some((l) => l.gift === action.gift)) return state;
        return { ...state, loved: setAt(state.loved, player, toggle(state.loved[player], action.gift)) };
      }
      case 'unwrapped': {
        if (state.phase !== 'unwrap' || state.unwrapped[player]) return state;
        const unwrapped = setAt(state.unwrapped, player, true);
        return { ...state, unwrapped, phase: unwrapped[0] && unwrapped[1] ? 'over' : 'unwrap' };
      }
      case 'pass': {
        if (state.passed) return state;
        const ok =
          (state.phase === 'wish' && action.step === WISH_STEP && state.wished[0]) ||
          (state.phase === 'bid' && action.step === lot && state.bids[0] !== null) ||
          (state.phase === 'unwrap' && action.step === UNWRAP_STEP && state.unwrapped[0]);
        return ok ? { ...state, passed: true } : state;
      }
    }
  },

  redact(state, viewer) {
    const them = other(viewer);
    if (state.phase === 'over') return state;
    const revealed = state.phase === 'unwrap';
    return {
      ...state,
      wishes: revealed ? state.wishes : setAt(state.wishes, them, state.wishes[them].map(() => SECRET)),
      draft: setAt(state.draft, them, 0),
      bids: state.phase === 'bid' ? hideOther(state.bids, viewer, SECRET) : state.bids,
      loved: setAt(state.loved, them, []),
    };
  },

  isAction(v): v is GiftMarketAction {
    if (!isRecord(v)) return false;
    switch (v.type) {
      case 'wished':
      case 'unwrapped':
      case 'rematch':
        return true;
      case 'daily':
        return isDay(v.day);
      case 'wish':
      case 'love':
        return isInt(v.gift, 0, GIFTS.length - 1);
      case 'draft':
      case 'bid':
        return isInt(v.value, 0, BUDGET) && isInt(v.lot, 0, LOTS);
      case 'next':
        return isInt(v.lot, 0, LOTS);
      case 'pass':
        return isInt(v.step, 0, UNWRAP_STEP);
      default:
        return false;
    }
  },

  view(state, { viewer, names }) {
    const giftArt = (gift: number, cls = 'ks-gift__art') => art(`gift-${GIFTS[gift]!.id}`, cls);
    const giftName = (gift: number) => esc(GIFTS[gift]!.name);
    const forName = (p: PlayerId) => (viewer === p ? 'you' : esc(names[p]));
    const wallet = (active?: PlayerId) =>
      scoreboard(names, state.hearts, viewer, active, 'hearts', undefined, ['hearts left', 'hearts left']);

    const tile = (gift: number, on: boolean, attrs: string, note = '') =>
      `<button type="button" class="ks-gift${on ? ' is-picked' : ''}" ${attrs} aria-pressed="${on}">${giftArt(gift)}<span>${giftName(gift)}</span>${note ? `<em>${note}</em>` : ''}</button>`;

    if (state.phase === 'wish') {
      if (needsHandoff(viewer, state.wished[0], state.wished[1], state.passed)) return handoff(names, WISH_STEP);
      const seat = seatFor(viewer, state.wished[0]);
      const mine = state.wishes[seat];
      if (state.wished[seat]) {
        return `${waitLine(seat, names)}<section class="ks-board ks-board--market" data-key="wish-wait">${art('gift-box', 'ks-hero')}<h3>Wishlist sealed</h3><p class="ks-copy">Your three dream gifts stay secret until the unwrapping.</p></section>`;
      }
      const full = mine.length >= DREAMS;
      const tiles = state.catalog
        .map((gift) => {
          const on = mine.includes(gift);
          return tile(gift, on, on || !full ? act({ type: 'wish', gift }, seat) : 'disabled');
        })
        .join('');
      const untouched = !state.daily && state.wishes.every((w) => w.length === 0);
      return `${turnLine(seat, viewer, names, `Pick ${DREAMS} gifts you would love`)}
        <section class="ks-board ks-board--market" data-key="wish-${seat}">
          <p class="ks-copy">Your partner will try to guess these. Keep them secret.</p>
          <div class="ks-gifts">${tiles}</div>
          ${actions(
            button(full ? 'Seal my wishlist' : `${mine.length} of ${DREAMS} picked`, { type: 'wished' }, { as: seat, primary: true, enabled: full }),
            untouched ? button('Today’s market', { type: 'daily', day: today() }) : '',
          )}
        </section>`;
    }

    if (state.phase === 'bid') {
      const lot = state.sold.length;
      if (canBid(state, 0) && needsHandoff(viewer, state.bids[0] !== null, state.bids[1] !== null, state.passed)) return handoff(names, lot);
      const seat = seatFor(viewer, state.bids[0] !== null);
      const gift = state.catalog[lot]!;
      const mine = state.bids[seat];
      const head = `${steps(lot, LOTS, 'Gift')}<div class="ks-lot">${giftArt(gift, 'ks-lot__art')}<h3>${giftName(gift)}</h3><p class="ks-copy">${esc(GIFTS[gift]!.blurb)}</p></div>`;
      if (mine !== null) {
        const why = canBid(state, seat) ? (mine === 0 ? 'You passed on this one.' : `You bid ${mine} ${mine === 1 ? 'heart' : 'hearts'}.`) : 'You are out of bids for this market.';
        return `${wallet()}${waitLine(seat, names)}<section class="ks-board ks-board--market" data-key="bid-${lot}-${seat}">${head}<p class="ks-hint">${why}</p></section>`;
      }
      const value = state.draft[seat];
      const max = state.hearts[seat];
      const step = (label: string, to: number, aria: string) =>
        `<button type="button" class="ks-step" aria-label="${aria}" ${to >= 0 && to <= max ? act({ type: 'draft', value: to, lot }, seat) : 'disabled'}>${label}</button>`;
      const quick = [0, 1, 3, 5, 10]
        .filter((n) => n <= max)
        .map((n) => `<button type="button" class="ks-chip${n === value ? ' is-picked' : ''}" ${act({ type: 'draft', value: n, lot }, seat)} aria-pressed="${n === value}">${n === 0 ? 'Pass' : n}</button>`)
        .join('');
      return `${wallet(seat)}${turnLine(seat, viewer, names, `Bid on this gift for ${names[other(seat)]}`)}
        <section class="ks-board ks-board--market" data-key="bid-${lot}-${seat}">
          ${head}
          <p class="ks-hint">Their box has ${boxFrom(state, seat).length} of ${BOX} gifts</p>
          <div class="ks-bid">
            ${step('−', value - 1, 'Lower bid')}
            <output class="ks-bid__value" aria-live="polite">${art('heart-coin', 'ks-coin')}<strong data-key="${value}">${value}</strong></output>
            ${step('+', value + 1, 'Raise bid')}
          </div>
          <div class="ks-chips">${quick}</div>
          ${actions(button(value === 0 ? 'Pass' : `Bid ${value} ${value === 1 ? 'heart' : 'hearts'}`, { type: 'bid', value, lot }, { as: seat, primary: true }))}
        </section>`;
    }

    if (state.phase === 'sold') {
      const lot = state.sold.at(-1)!;
      const [winner] = lot.winners;
      const verdict =
        lot.winners.length === 0
          ? 'Nobody bid. It goes back on the shelf.'
          : lot.winners.length === 2
            ? 'A tie! The shop wraps one for each of you.'
            : `Wrapped up for ${forName(other(winner!))}.`;
      const done = state.sold.length >= LOTS || (!canBid(state, 0) && !canBid(state, 1));
      return `${wallet()}${statusBar(verdict, lot.winners.length ? 'win' : 'info')}
        <section class="ks-board ks-board--market" data-key="sold-${state.sold.length}">
          ${steps(state.sold.length - 1, LOTS, 'Gift')}
          <div class="ks-lot">${giftArt(lot.gift, 'ks-lot__art')}<h3>${giftName(lot.gift)}</h3></div>
          <div class="ks-picks">${([0, 1] as const).map((p) => pickCard(p, names, viewer, lot.bids[p] === 0 ? 'Passed' : `${lot.bids[p]} ${lot.bids[p] === 1 ? 'heart' : 'hearts'}`)).join('')}</div>
          ${actions(button(done ? 'Unwrap the gifts' : 'Next gift', { type: 'next', lot: state.sold.length }, { primary: true }))}
        </section>`;
    }

    if (state.phase === 'unwrap') {
      if (rateable(state, 0).length > 0 && needsHandoff(viewer, state.unwrapped[0], state.unwrapped[1], state.passed)) return handoff(names, UNWRAP_STEP);
      const seat = seatFor(viewer, state.unwrapped[0]);
      if (state.unwrapped[seat]) {
        return `${waitLine(seat, names)}<section class="ks-board ks-board--market" data-key="unwrap-wait">${art('gift-box', 'ks-hero')}<h3>Almost there</h3><p class="ks-copy">The scores appear once you have both unwrapped.</p></section>`;
      }
      const box = boxFrom(state, other(seat));
      const tiles = box
        .map((lot) => {
          if (state.wishes[seat].includes(lot.gift)) return `<div class="ks-gift is-dream">${giftArt(lot.gift)}<span>${giftName(lot.gift)}</span><em>Dream gift</em></div>`;
          const on = state.loved[seat].includes(lot.gift);
          return tile(lot.gift, on, act({ type: 'love', gift: lot.gift }, seat), on ? 'Loved it' : 'Tap if you love it');
        })
        .join('');
      return `${turnLine(seat, viewer, names, 'Unwrap your gifts')}
        <section class="ks-board ks-board--market" data-key="unwrap-${seat}">
          <p class="ks-copy">Tap any surprise you loved. Dream gifts score ${DREAM_POINTS}, loved ones score ${LOVED_POINTS}.</p>
          <div class="ks-gifts">${tiles}</div>
          ${actions(button('Done unwrapping', { type: 'unwrapped' }, { as: seat, primary: true }))}
        </section>`;
    }

    const scores: Pair<number> = [score(state, 0), score(state, 1)];
    const winner: PlayerId | 'draw' = scores[0] === scores[1] ? 'draw' : scores[0] > scores[1] ? 0 : 1;
    const banner = winner === 'draw' ? 'Equally thoughtful' : `${viewer === winner ? 'You are' : `${esc(names[winner])} is`} the top gift giver`;
    const boxes = ([0, 1] as const)
      .map((giver) => {
        const to = other(giver);
        const box = boxFrom(state, giver);
        const items = box
          .map((lot) => {
            const dream = state.wishes[to].includes(lot.gift);
            const loved = state.loved[to].includes(lot.gift);
            return `<li class="${dream ? 'is-dream' : loved ? 'is-loved' : ''}">${giftArt(lot.gift, 'ks-mini')}<span>${giftName(lot.gift)}</span><em>${dream ? `+${DREAM_POINTS}` : loved ? `+${LOVED_POINTS}` : ''}</em></li>`;
          })
          .join('');
        const missed = state.wishes[to].filter((g) => !box.some((l) => l.gift === g)).map(giftName);
        return `<div class="ks-box ks-box--p${giver}"><h4>For ${forName(to)}</h4>${items ? `<ul>${items}</ul>` : '<p class="ks-hint">An empty box and a lot of love.</p>'}${missed.length ? `<p class="ks-hint">Also wished for: ${missed.join(', ')}</p>` : ''}</div>`;
      })
      .join('');
    const dreams = ([0, 1] as const).reduce<number>((n, g) => n + boxFrom(state, g).filter((l) => state.wishes[other(g)].includes(l.gift)).length, 0);
    return `${scoreboard(names, scores, viewer, undefined, 'points', winner, ['points', 'points'])}${winnerBanner(banner, winner)}
      <section class="ks-board ks-board--market ks-result" data-key="market-over">
        <div class="ks-boxes">${boxes}</div>
        ${actions(
          saveButton({
            game: 'Gift Market',
            title: winner === 'draw' ? 'Equally thoughtful' : `${names[winner]} wins`,
            subtitle: couple(names),
            lines: [`${names[0]} ${scores[0]} · ${names[1]} ${scores[1]}`, `${dreams} of ${DREAMS * 2} dream gifts found`],
            art: artUrl('gift-box'),
            tone: 'market',
          }),
          button('New market', { type: 'rematch' }, { primary: true }),
        )}
      </section>`;
  },
};

export const giftMarket = withPlayers(marketGame, (s, viewer) =>
  s.phase === 'wish' ? seatFor(viewer, s.wished[0]) : s.phase === 'unwrap' ? seatFor(viewer, s.unwrapped[0]) : s.phase === 'bid' ? seatFor(viewer, s.bids[0] !== null) : undefined,
);
