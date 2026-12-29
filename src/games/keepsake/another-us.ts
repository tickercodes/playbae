import { TEMPER_ENDINGS, UNIVERSES, type Chapter, type Temper } from '../../data/keepsake/universes';
import type { GameDefinition, PlayerId, Rng } from '../types';
import { act, esc, isInt, isRecord, statusBar } from '../ui';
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

export interface AnotherUsState {
  phase: 'intro' | 'pick' | 'reveal' | 'over';
  universe: number;
  daily: boolean;
  chapter: number;
  picks: Pair<number | null>;
  history: Pair<number>[];
  passed: boolean;
}

export type AnotherUsAction =
  | { type: 'start' }
  | { type: 'reroll' }
  | { type: 'daily'; day: number }
  | { type: 'pick'; option: number; chapter: number }
  | { type: 'pass'; step: number }
  | { type: 'next'; chapter: number }
  | { type: 'rematch' };

const randomUniverse = (rng: Rng, avoid = -1): number => {
  const pool = UNIVERSES.map((_, i) => i).filter((i) => i !== avoid);
  return pool[Math.floor(rng() * pool.length)]!;
};

const fresh = (universe: number, daily = false): AnotherUsState => ({
  phase: 'intro',
  universe,
  daily,
  chapter: 0,
  picks: [null, null],
  history: [],
  passed: false,
});

export function outcome(chapter: Chapter, picks: Readonly<Pair<number>>): string {
  if (picks[0] !== picks[1]) return chapter.mixed;
  return picks[0] === 0 ? chapter.first : chapter.second;
}

export function ending(state: AnotherUsState): { title: string; line: string; matches: number } {
  const chapters = UNIVERSES[state.universe]!.chapters;
  const tally = new Map<Temper, number>();
  state.history.forEach((picks, i) => {
    for (const pick of picks) {
      const temper = chapters[i]!.choices[pick]!.temper;
      tally.set(temper, (tally.get(temper) ?? 0) + 1);
    }
  });
  let top: Temper = 'sweet';
  let best = -1;
  for (const [temper, count] of tally) {
    if (count > best) [top, best] = [temper, count];
  }
  return { ...TEMPER_ENDINGS[top], matches: state.history.filter((p) => p[0] === p[1]).length };
}

const usGame: GameDefinition<AnotherUsState, AnotherUsAction> = {
  images: artUrls(UNIVERSES.map((universe) => `universe-${universe.id}`)),
  setup: (rng) => fresh(randomUniverse(rng)),

  reduce(state, action, player, rng) {
    const chapters = UNIVERSES[state.universe]!.chapters;
    switch (action.type) {
      case 'rematch':
        return state.phase === 'over' ? fresh(randomUniverse(rng, state.universe)) : state;
      case 'reroll':
        return state.phase === 'intro' ? fresh(randomUniverse(rng, state.universe)) : state;
      case 'daily':
        return state.phase === 'intro' ? fresh(action.day % UNIVERSES.length, true) : state;
      case 'start':
        return state.phase === 'intro' ? { ...state, phase: 'pick' } : state;
      case 'pass':
        if (state.phase !== 'pick' || action.step !== state.chapter || state.passed || state.picks[0] === null) return state;
        return { ...state, passed: true };
      case 'pick': {
        if (state.phase !== 'pick' || action.chapter !== state.chapter || state.picks[player] !== null) return state;
        const picks = setAt(state.picks, player, action.option);
        if (!bothIn(picks)) return { ...state, picks };
        return { ...state, picks, phase: 'reveal', history: [...state.history, picks as Pair<number>] };
      }
      case 'next': {
        if (state.phase !== 'reveal' || action.chapter !== state.chapter) return state;
        const chapter = state.chapter + 1;
        if (chapter >= chapters.length) return { ...state, phase: 'over' };
        return { ...state, phase: 'pick', chapter, picks: [null, null], passed: false };
      }
    }
  },

  redact(state, viewer) {
    return state.phase === 'pick' ? { ...state, picks: hideOther(state.picks, viewer, SECRET) } : state;
  },

  isAction(v): v is AnotherUsAction {
    if (!isRecord(v)) return false;
    switch (v.type) {
      case 'start':
      case 'reroll':
      case 'rematch':
        return true;
      case 'daily':
        return isDay(v.day);
      case 'pick':
        return isInt(v.option, 0, 1) && isInt(v.chapter, 0, 20);
      case 'pass':
        return isInt(v.step, 0, 20);
      case 'next':
        return isInt(v.chapter, 0, 20);
      default:
        return false;
    }
  },

  view(state, { viewer, names }) {
    const universe = UNIVERSES[state.universe]!;
    const scene = `universe-${universe.id}`;
    const tone = `ks-board--${universe.id} ks-board--us`;
    const picture = (className: string, key?: string) => {
      const image = art(scene, className, key);
      return image ? `<div class="ks-frame">${image}${art(scene, 'ks-scene ks-scene--blur')}</div>` : '';
    };

    if (state.phase === 'intro') {
      return `${statusBar(state.daily ? 'Today’s universe' : 'Your new universe', 'info')}
        <section class="ks-board ${tone}" data-key="intro-${universe.id}">
          ${picture('ks-scene', universe.id)}
          <p class="ks-tag">${esc(universe.place)}</p>
          <h3>${esc(universe.title)}</h3>
          <p class="ks-copy">${esc(universe.premise)}</p>
          ${actions(button('Live this life', { type: 'start' }, { primary: true }))}
          ${actions(button('Another universe', { type: 'reroll' }), state.daily ? '' : button('Today’s universe', { type: 'daily', day: today() }))}
        </section>`;
    }

    if (state.phase === 'over') {
      const end = ending(state);
      const total = universe.chapters.length;
      const timeline = state.history
        .map((picks, i) => {
          const chapter = universe.chapters[i]!;
          return `<li style="--i:${i}"><strong>${esc(chapter.title)}</strong><span>${esc(outcome(chapter, picks))}</span></li>`;
        })
        .join('');
      const highlight = outcome(universe.chapters[total - 1]!, state.history[total - 1]!);
      return `${statusBar(`You matched ${end.matches} of ${total} times`, 'win')}
        <section class="ks-board ks-result ${tone}" data-key="over-${universe.id}">
          ${picture('ks-scene', 'over')}
          <p class="ks-tag">${esc(universe.title)}</p>
          <h3>${esc(end.title)}</h3>
          <p class="ks-copy">${esc(end.line)}</p>
          <ol class="ks-timeline">${timeline}</ol>
          ${actions(
            saveButton({
              game: 'Another Us',
              title: end.title,
              subtitle: `${couple(names)} · ${universe.title}`,
              lines: [end.line, highlight, `Matched ${end.matches} of ${total} choices`],
              art: artUrl(scene),
              tone: universe.id,
            }),
            button('New life', { type: 'rematch' }, { primary: true }),
          )}
        </section>`;
    }

    const chapter = universe.chapters[state.chapter]!;
    const progress = steps(state.chapter, universe.chapters.length, 'Chapter');

    if (state.phase === 'reveal') {
      const picks = state.picks as Pair<number>;
      const matched = picks[0] === picks[1];
      const last = state.chapter + 1 >= universe.chapters.length;
      return `${statusBar(matched ? 'Same choice!' : 'A little compromise', matched ? 'win' : 'info')}
        <section class="ks-board ${tone}" data-key="reveal-${state.chapter}">
          ${progress}
          <div class="ks-picks">${([0, 1] as const).map((p) => pickCard(p, names, viewer, esc(chapter.choices[picks[p]]!.label))).join('')}</div>
          <p class="ks-story">${esc(outcome(chapter, picks))}</p>
          ${actions(button(last ? 'See your life' : 'Next chapter', { type: 'next', chapter: state.chapter }, { primary: true }))}
        </section>`;
    }

    if (needsHandoff(viewer, state.picks[0] !== null, state.picks[1] !== null, state.passed)) return handoff(names, state.chapter);

    const seat: PlayerId = seatFor(viewer, state.picks[0] !== null);
    const mine = state.picks[seat];
    const open = mine === null;
    const choices = chapter.choices
      .map((choice, option) => {
        const picked = mine === option;
        const attrs = open ? act({ type: 'pick', option, chapter: state.chapter }, seat) : 'disabled';
        return `<button type="button" class="ks-choice${picked ? ' is-picked' : ''}" ${attrs} aria-pressed="${picked}">${esc(choice.label)}</button>`;
      })
      .join('');
    return `${open ? turnLine(seat, viewer, names, 'Choose in secret') : waitLine(seat, names)}
      <section class="ks-board ${tone}" data-key="pick-${state.chapter}-${seat}">
        ${progress}
        ${picture('ks-scene ks-scene--short')}
        <p class="ks-tag">${esc(chapter.title)}</p>
        <p class="ks-prompt">${esc(chapter.prompt)}</p>
        <div class="ks-choices">${choices}</div>
      </section>`;
  },
};

export const anotherUs = withPlayers(usGame, (s, viewer) => (s.phase === 'pick' ? seatFor(viewer, s.picks[0] !== null) : undefined));
