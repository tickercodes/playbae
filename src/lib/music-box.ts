import { TUNE_MOODS } from '../data/keepsake/tunes';

export const MELODY_STEPS = 8;
export const MELODY_ROWS = 6;
export const BASS_STEPS = 4;
export const BASS_ROWS = 4;
export const REST = -1;

export interface Tune {
  mood: number;
  title: number;
  melody: number[];
  bass: number[];
}

const valid = (notes: unknown, steps: number, rows: number): notes is number[] =>
  Array.isArray(notes) && notes.length === steps && notes.every((n) => Number.isInteger(n) && n >= REST && n < rows);

export function isTune(v: unknown): v is Tune {
  if (typeof v !== 'object' || v === null) return false;
  const t = v as Record<string, unknown>;
  return (
    Number.isInteger(t.mood) &&
    (t.mood as number) >= 0 &&
    (t.mood as number) < TUNE_MOODS.length &&
    Number.isInteger(t.title) &&
    (t.title as number) >= 0 &&
    (t.title as number) < 3 &&
    valid(t.melody, MELODY_STEPS, MELODY_ROWS) &&
    valid(t.bass, BASS_STEPS, BASS_ROWS)
  );
}

/** Compact, URL safe form: one character per field. */
export function encodeTune(tune: Tune): string {
  const digit = (n: number) => (n === REST ? 'x' : String(n));
  return `${tune.mood}${tune.title}${tune.melody.map(digit).join('')}${tune.bass.map(digit).join('')}`;
}

export function decodeTune(code: string): Tune | null {
  if (!/^[0-9x]{14}$/.test(code)) return null;
  const values = [...code].map((ch) => (ch === 'x' ? REST : Number(ch)));
  const tune = { mood: values[0]!, title: values[1]!, melody: values.slice(2, 2 + MELODY_STEPS), bass: values.slice(2 + MELODY_STEPS) };
  return isTune(tune) ? tune : null;
}

export function noteMidi(mood: number, part: 'melody' | 'bass', row: number): number {
  const m = TUNE_MOODS[mood]!;
  return part === 'melody' ? m.root + 12 + m.scale[row]! : m.root - 12 + m.bass[row]!;
}

export const stepSeconds = (mood: number): number => 60 / TUNE_MOODS[mood]!.bpm / 2;

/** How often the melody lands on a note that sits well over the bass. */
export function harmony(tune: Tune): number {
  const m = TUNE_MOODS[tune.mood]!;
  let played = 0;
  let sweet = 0;
  tune.melody.forEach((row, i) => {
    const low = tune.bass[Math.floor(i / 2)]!;
    if (row === REST || low === REST) return;
    played += 1;
    const interval = (((m.scale[row]! - m.bass[low]!) % 12) + 12) % 12;
    if ([0, 3, 4, 7].includes(interval)) sweet += 1;
  });
  return played === 0 ? 0 : Math.round((sweet / played) * 100);
}
