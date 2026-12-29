export interface TuneMood {
  id: string;
  title: string;
  blurb: string;
  /** Each melody step is an eighth note. */
  bpm: number;
  /** MIDI note of the key's root in the melody octave. */
  root: number;
  /** Semitone offsets from the root, lowest first. */
  scale: readonly number[];
  /** Semitone offsets for the bass, lowest first. */
  bass: readonly number[];
  titles: readonly [string, string, string];
}

const MAJOR = [0, 2, 4, 7, 9, 12] as const;
const MINOR = [0, 3, 5, 7, 10, 12] as const;

export const TUNE_MOODS: readonly TuneMood[] = [
  {
    id: 'rainy',
    title: 'Rainy Sunday',
    blurb: 'Slow and soft, like staying in.',
    bpm: 72,
    root: 72,
    scale: MAJOR,
    bass: [0, 5, 7, 9],
    titles: ['Puddles for Two', 'Stay Inside', 'Window Seat'],
  },
  {
    id: 'first-date',
    title: 'First Date',
    blurb: 'Bright, a little nervous, very sweet.',
    bpm: 96,
    root: 74,
    scale: MAJOR,
    bass: [0, 4, 5, 7],
    titles: ['Butterflies', 'Hello Again', 'Coffee for Two'],
  },
  {
    id: 'stargazing',
    title: 'Stargazing',
    blurb: 'Dreamy and wide open.',
    bpm: 80,
    root: 69,
    scale: MINOR,
    bass: [0, 3, 5, 7],
    titles: ['Our Constellation', 'Midnight Sky', 'Wish Upon Us'],
  },
  {
    id: 'road-trip',
    title: 'Road Trip',
    blurb: 'Bouncy, with the windows down.',
    bpm: 112,
    root: 67,
    scale: MAJOR,
    bass: [0, 5, 7, 9],
    titles: ['Windows Down', 'Are We There Yet', 'The Long Way Home'],
  },
];
