import type { GameSlug } from './game-slugs';

export type MoodId = 'versus' | 'together' | 'know' | 'heat';

export interface Mood {
  id: MoodId;
  label: string;
  blurb: string;
  games: readonly GameSlug[];
}

/**
 * The four ways to start from the games page. A click picks one game at random
 * from the matching list, so every slug belongs to exactly one mood.
 */
export const MOODS: readonly Mood[] = [
  {
    id: 'versus',
    label: '1 vs 1',
    blurb: 'Challenge each other and keep score.',
    games: [
      'connect-four',
      'tic-tac-toe',
      'dots-and-boxes',
      'memory-match',
      'battleship',
      'checkers',
      'darts',
      'guess-the-number',
      'guess-the-movie',
      'tap-battle',
      'dot-count',
      'ball-landing',
      'set-the-angle',
      'keep-the-beat',
      'split-the-line',
    ],
  },
  {
    id: 'together',
    label: '1 + 1',
    blurb: 'Draw, guess and solve it as a pair.',
    games: ['draw-and-guess', 'date-night-ideas'],
  },
  {
    id: 'know',
    label: '1 on 1',
    blurb: 'Questions that help you know each other.',
    games: [
      'truth-or-dare',
      'would-you-rather',
      'never-have-i-ever',
      'couple-quiz',
      '36-questions',
      'love-language-quiz',
      'deep-questions-for-couples',
      'flirty-questions-for-couples',
    ],
  },
  {
    id: 'heat',
    label: '1 in 1',
    blurb: 'Tease, touch and dare. Adults only.',
    games: [
      'love-dice',
      'spin-the-bottle',
      'secret-spots',
      'strip-high-low',
      'fantasy-match',
      'scratch-and-tease',
      'slow-burn',
      'ribbon-pull',
      'dirty-minds',
      'roleplay-roulette',
      'keep-a-straight-face',
      'midnight-menu',
    ],
  },
];
