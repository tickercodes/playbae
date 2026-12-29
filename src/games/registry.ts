import type { GameSlug } from '../data/game-slugs';
import { SEAT_AVATARS } from '../data/players';
import { preloadImages, releaseImages } from '../lib/preload-images';
import type { AnyGame } from './types';

const LOADERS: Record<GameSlug, () => Promise<AnyGame>> = {
  'tic-tac-toe': () => import('./tic-tac-toe').then((m) => m.ticTacToe),
  'dots-and-boxes': () => import('./dots-and-boxes').then((m) => m.dotsAndBoxes),
  'memory-match': () => import('./memory-match').then((m) => m.memoryMatch),
  'truth-or-dare': () => import('./truth-or-dare').then((m) => m.truthOrDareGame),
  'would-you-rather': () => import('./paired-games').then((m) => m.wouldYouRatherGame),
  'never-have-i-ever': () => import('./paired-games').then((m) => m.neverHaveIEverGame),
  'couple-quiz': () => import('./paired-games').then((m) => m.coupleQuizGame),
  'love-language-quiz': () => import('./paired-games').then((m) => m.loveLanguageGame),
  'date-night-ideas': () => import('./paired-games').then((m) => m.dateNightGame),
  '36-questions': () => import('./question-decks').then((m) => m.thirtySixGame),
  'deep-questions-for-couples': () => import('./question-decks').then((m) => m.deepQuestionsGame),
  'flirty-questions-for-couples': () => import('./question-decks').then((m) => m.flirtyQuestionsGame),
  battleship: () => import('./battleship').then((m) => m.battleship),
  checkers: () => import('./checkers').then((m) => m.checkers),
  'guess-the-number': () => import('./guess-number').then((m) => m.guessNumber),
  'guess-the-movie': () => import('./guess-movie').then((m) => m.guessMovie),
  'tap-battle': () => import('./tap-battle').then((m) => m.tapBattle),
  'draw-and-guess': () => import('./draw-guess').then((m) => m.drawGuess),
  'love-dice': () => import('./after-dark/chance').then((m) => m.loveDice),
  'strip-high-low': () => import('./after-dark/duels').then((m) => m.stripHighLow),
  'fantasy-match': () => import('./after-dark/secrets').then((m) => m.fantasyMatch),
  'scratch-and-tease': () => import('./after-dark/chance').then((m) => m.scratchAndTease),
  'ribbon-pull': () => import('./after-dark/duels').then((m) => m.ribbonPull),
  'dirty-minds': () => import('./after-dark/duels').then((m) => m.dirtyMinds),
  'roleplay-roulette': () => import('./after-dark/chance').then((m) => m.roleplayRoulette),
  'keep-a-straight-face': () => import('./after-dark/duels').then((m) => m.keepAStraightFace),
  'midnight-menu': () => import('./after-dark/secrets').then((m) => m.midnightMenu),
  'dot-count': () => import('./perception').then((m) => m.dotCount),
  'ball-landing': () => import('./perception').then((m) => m.ballLanding),
  'set-the-angle': () => import('./perception').then((m) => m.setTheAngle),
  'split-the-line': () => import('./perception').then((m) => m.splitTheLine),
  'another-us': () => import('./keepsake/another-us').then((m) => m.anotherUs),
  'gift-market': () => import('./keepsake/gift-market').then((m) => m.giftMarket),
  'hatch-day': () => import('./keepsake/hatch-day').then((m) => m.hatchDay),
  'music-box': () => import('./keepsake/music-box').then((m) => m.musicBox),
};

export const GAME_LOADERS = Object.fromEntries(
  Object.entries(LOADERS).map(([slug, load]) => [
    slug,
    async () => {
      const game = await load();
      const images = [...SEAT_AVATARS, ...(game.images ?? [])];
      releaseImages(images);
      preloadImages(images);
      return game;
    },
  ]),
) as Record<GameSlug, () => Promise<AnyGame>>;
