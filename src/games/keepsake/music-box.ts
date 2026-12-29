import { TUNE_MOODS } from '../../data/keepsake/tunes';
import { BASS_ROWS, BASS_STEPS, encodeTune, harmony, MELODY_ROWS, MELODY_STEPS, REST, type Tune } from '../../lib/music-box';
import type { GameDefinition, PlayerId, Rng, Viewer } from '../types';
import { act, esc, isInt, isRecord, other, statusBar } from '../ui';
import { art, artUrl, artUrls } from './art';
import { actions, button, couple, handoff, needsHandoff, saveButton, seatFor, setAt, turnLine, waitLine, withPlayers, type Names, type Pair } from './shared';

export type Part = 'melody' | 'bass';

export interface MusicBoxState {
  phase: 'mood' | 'compose' | 'together' | 'over';
  mood: number;
  title: number;
  /** The seat writing the melody. Swaps on every rematch. */
  lead: PlayerId;
  melody: number[];
  bass: number[];
  done: Pair<boolean>;
  passed: boolean;
}

export type MusicBoxAction =
  | { type: 'mood'; index: number }
  | { type: 'note'; step: number; row: number }
  | { type: 'inspire' }
  | { type: 'clear' }
  | { type: 'done' }
  | { type: 'pass'; step: number }
  | { type: 'title'; index: number }
  | { type: 'finish' }
  | { type: 'rematch' };

const SIZE: Record<Part, { steps: number; rows: number }> = {
  melody: { steps: MELODY_STEPS, rows: MELODY_ROWS },
  bass: { steps: BASS_STEPS, rows: BASS_ROWS },
};

const empty = (part: Part): number[] => Array.from({ length: SIZE[part].steps }, () => REST);

export const partOf = (state: MusicBoxState, p: PlayerId): Part => (p === state.lead ? 'melody' : 'bass');

const fresh = (lead: PlayerId): MusicBoxState => ({
  phase: 'mood',
  mood: 0,
  title: 0,
  lead,
  melody: empty('melody'),
  bass: empty('bass'),
  done: [false, false],
  passed: false,
});

export function inspire(part: Part, rng: Rng): number[] {
  const { steps, rows } = SIZE[part];
  let row = Math.floor(rng() * rows);
  return Array.from({ length: steps }, (_, i) => {
    if (i === steps - 1) return 0;
    if (part === 'melody' && i > 0 && rng() < 0.15) return REST;
    const move = part === 'melody' ? Math.floor(rng() * 5) - 2 : Math.floor(rng() * rows) - row;
    row = Math.max(0, Math.min(rows - 1, row + move));
    return row;
  });
}

export const tuneOf = (state: MusicBoxState): Tune => ({ mood: state.mood, title: state.title, melody: state.melody, bass: state.bass });

const hasNotes = (notes: readonly number[]) => notes.some((n) => n !== REST);

function grid(part: Part, notes: readonly number[], owner: PlayerId, editable: boolean): string {
  const { steps, rows } = SIZE[part];
  const cells: string[] = [];
  for (let row = rows - 1; row >= 0; row--) {
    for (let step = 0; step < steps; step++) {
      const on = notes[step] === row;
      const label = `${part === 'melody' ? 'Melody' : 'Bass'} beat ${step + 1}, note ${row + 1}`;
      const cls = `ks-note${on ? ' is-on' : ''}`;
      const attrs = `class="${cls}" data-step="${part === 'melody' ? step : step * 2}"`;
      cells.push(
        editable
          ? `<button type="button" ${attrs} data-note="${part}:${row}" ${act({ type: 'note', step, row }, owner)} aria-pressed="${on}" aria-label="${label}"></button>`
          : `<span ${attrs} aria-hidden="true"></span>`,
      );
    }
  }
  return `<div class="ks-grid ks-grid--${part} ks-grid--p${owner}" role="group" aria-label="${part === 'melody' ? 'Melody' : 'Bass'}">${cells.join('')}</div>`;
}

function player(tune: Tune, label: string, autoplay = ''): string {
  const enabled = hasNotes(tune.melody) || hasNotes(tune.bass);
  return `<button type="button" class="btn ks-play" data-tune-play${autoplay ? ` data-autoplay="${esc(autoplay)}"` : ''} ${enabled ? '' : 'disabled'}><span data-tune-label>${esc(label)}</span></button>`;
}

const tuneAttr = (tune: Tune) => `data-tune="${esc(JSON.stringify(tune))}"`;

function verdict(score: number): string {
  if (score >= 70) return 'In perfect harmony';
  if (score >= 40) return 'Sweetly in tune';
  return 'Charmingly jazzy';
}

function partHead(part: Part, owner: PlayerId, viewer: Viewer, names: Names): string {
  const who = viewer === owner ? 'You' : esc(names[owner]);
  return `<p class="ks-part ks-part--p${owner}"><strong>${part === 'melody' ? 'Melody' : 'Bass'}</strong><span>${who}</span></p>`;
}

const musicGame: GameDefinition<MusicBoxState, MusicBoxAction> = {
  images: artUrls(['music-box', ...TUNE_MOODS.map((mood) => `mood-${mood.id}`)]),
  setup: () => fresh(0),

  reduce(state, action, player, rng) {
    const part = partOf(state, player);
    const editing = state.phase === 'together' || (state.phase === 'compose' && !state.done[player]);
    switch (action.type) {
      case 'rematch':
        return state.phase === 'over' ? fresh(other(state.lead)) : state;
      case 'mood':
        return state.phase === 'mood' ? { ...state, phase: 'compose', mood: action.index } : state;
      case 'note': {
        if (!editing) return state;
        const { steps, rows } = SIZE[part];
        if (action.step >= steps || action.row >= rows) return state;
        const notes = state[part].slice();
        notes[action.step] = notes[action.step] === action.row ? REST : action.row;
        return { ...state, [part]: notes };
      }
      case 'inspire':
        return editing ? { ...state, [part]: inspire(part, rng) } : state;
      case 'clear':
        return editing && hasNotes(state[part]) ? { ...state, [part]: empty(part) } : state;
      case 'done': {
        if (state.phase !== 'compose' || state.done[player] || !hasNotes(state[part])) return state;
        const done = setAt(state.done, player, true);
        return { ...state, done, phase: done[0] && done[1] ? 'together' : 'compose' };
      }
      case 'pass':
        return state.phase === 'compose' && state.done[0] && !state.passed ? { ...state, passed: true } : state;
      case 'title':
        return (state.phase === 'together' || state.phase === 'over') && action.index !== state.title ? { ...state, title: action.index } : state;
      case 'finish':
        return state.phase === 'together' && hasNotes(state.melody) && hasNotes(state.bass) ? { ...state, phase: 'over' } : state;
    }
  },

  redact(state, viewer) {
    if (state.phase !== 'compose') return state;
    const hidden = partOf(state, other(viewer));
    return { ...state, [hidden]: empty(hidden) };
  },

  isAction(v): v is MusicBoxAction {
    if (!isRecord(v)) return false;
    switch (v.type) {
      case 'inspire':
      case 'clear':
      case 'done':
      case 'finish':
      case 'rematch':
        return true;
      case 'mood':
        return isInt(v.index, 0, TUNE_MOODS.length - 1);
      case 'note':
        return isInt(v.step, 0, MELODY_STEPS - 1) && isInt(v.row, 0, MELODY_ROWS - 1);
      case 'pass':
        return isInt(v.step, 0, 0);
      case 'title':
        return isInt(v.index, 0, 2);
      default:
        return false;
    }
  },

  view(state, { viewer, names }) {
    if (state.phase === 'mood') {
      const moods = TUNE_MOODS.map(
        (m, index) =>
          `<button type="button" class="ks-mood ks-mood--${m.id}" ${act({ type: 'mood', index })}>${art(`mood-${m.id}`, 'ks-mood__art')}<strong>${esc(m.title)}</strong><span>${esc(m.blurb)}</span></button>`,
      ).join('');
      return `${statusBar('Pick a mood for your song', 'turn')}<section class="ks-board ks-board--music" data-key="moods"><div class="ks-moods">${moods}</div></section>`;
    }

    const mood = TUNE_MOODS[state.mood]!;
    const tone = `ks-board--music ks-board--${mood.id}`;
    const bassSeat = other(state.lead);

    if (state.phase === 'compose') {
      if (needsHandoff(viewer, state.done[0], state.done[1], state.passed)) return handoff(names, 0);
      const seat = seatFor(viewer, state.done[0]);
      const part = partOf(state, seat);
      const notes = state[part];
      const solo: Tune = { mood: state.mood, title: 0, melody: part === 'melody' ? notes : empty('melody'), bass: part === 'bass' ? notes : empty('bass') };
      const open = !state.done[seat];
      const hint = part === 'melody' ? 'Write the melody' : 'Write the bass line';
      return `${open ? turnLine(seat, viewer, names, hint) : waitLine(seat, names)}
        <section class="ks-board ${tone}" data-key="compose-${seat}" ${tuneAttr(solo)}>
          <p class="ks-tag">${esc(mood.title)}</p>
          <p class="ks-copy">Tap a square to place a note. Higher squares sound higher. Your partner can’t hear this yet.</p>
          ${partHead(part, seat, viewer, names)}
          ${grid(part, notes, seat, open)}
          ${open ? actions(player(solo, 'Listen'), button('Inspire me', { type: 'inspire' }, { as: seat }), button('Clear', { type: 'clear' }, { as: seat, enabled: hasNotes(notes) })) : actions(player(solo, 'Listen'))}
          ${open ? actions(button('Lock in my part', { type: 'done' }, { as: seat, primary: true, enabled: hasNotes(notes) })) : ''}
        </section>`;
    }

    const tune = tuneOf(state);
    const score = harmony(tune);
    const titles = mood.titles
      .map((t, index) => `<button type="button" class="ks-chip${index === state.title ? ' is-picked' : ''}" ${act({ type: 'title', index })} aria-pressed="${index === state.title}">${esc(t)}</button>`)
      .join('');

    if (state.phase === 'together') {
      const canEdit = (p: PlayerId) => viewer === 'both' || viewer === p;
      const ready = hasNotes(state.melody) && hasNotes(state.bass);
      return `${statusBar(verdict(score), 'win')}
        <section class="ks-board ${tone}" data-key="together" ${tuneAttr(tune)}>
          ${actions(player(tune, 'Play our song', 'reveal'))}
          <p class="ks-copy">Here it is together. Tweak ${viewer === 'both' ? 'either part' : 'your part'} if you like.</p>
          ${partHead('melody', state.lead, viewer, names)}${grid('melody', state.melody, state.lead, canEdit(state.lead))}
          ${partHead('bass', bassSeat, viewer, names)}${grid('bass', state.bass, bassSeat, canEdit(bassSeat))}
          <div class="ks-chips" role="group" aria-label="Song title">${titles}</div>
          ${actions(button('Finish song', { type: 'finish' }, { primary: true, enabled: ready }))}
        </section>`;
    }

    const title = mood.titles[state.title]!;
    return `${statusBar(verdict(score), 'win')}
      <section class="ks-board ${tone} ks-result" data-key="song" ${tuneAttr(tune)}>
        ${art('music-box', 'ks-hero')}
        <p class="ks-tag">${esc(mood.title)}</p>
        <h3>${esc(title)}</h3>
        <p class="ks-copy">Melody by ${esc(names[state.lead])}, bass by ${esc(names[bassSeat])}. ${score}% in harmony.</p>
        ${grid('melody', state.melody, state.lead, false)}
        ${grid('bass', state.bass, bassSeat, false)}
        ${actions(player(tune, 'Play our song'), `<button type="button" class="btn" data-tune-save>Save audio</button>`, `<button type="button" class="btn" data-tune-link="${encodeTune(tune)}">Share link</button>`)}
        ${actions(
          saveButton({
            game: 'Music Box',
            title,
            subtitle: `Composed by ${couple(names)}`,
            lines: [mood.title, `${verdict(score)} · ${score}% in harmony`],
            art: artUrl('music-box'),
            tone: 'music',
          }),
          button('New song', { type: 'rematch' }, { primary: true }),
        )}
      </section>`;
  },
};

export const musicBox = withPlayers(musicGame, (s, viewer) => (s.phase === 'compose' ? seatFor(viewer, s.done[0]) : undefined));
