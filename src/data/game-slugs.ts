/**
 * Stable game identifiers. The array order is part of the room-code format
 * (the first two code characters encode the index), so only ever append.
 */
export const GAME_SLUGS = [
  'connect-four',
  'tic-tac-toe',
  'dots-and-boxes',
  'memory-match',
  'truth-or-dare',
  'would-you-rather',
  'never-have-i-ever',
  'couple-quiz',
  '36-questions',
  'love-language-quiz',
  'deep-questions-for-couples',
  'flirty-questions-for-couples',
  'date-night-ideas',
  'battleship',
  'checkers',
  'darts',
  'guess-the-number',
  'guess-the-movie',
  'tap-battle',
  'draw-and-guess',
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
  'dot-count',
  'ball-landing',
  'set-the-angle',
  'keep-the-beat',
  'split-the-line',
] as const;

export type GameSlug = (typeof GAME_SLUGS)[number];

/** Games that ask both players to confirm they are 18 or older before the first round. */
const ADULT_GAMES: ReadonlySet<GameSlug> = new Set<GameSlug>([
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
]);

export const isAdultGame = (slug: GameSlug): boolean => ADULT_GAMES.has(slug);
