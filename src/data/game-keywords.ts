import type { GameSlug } from './game-slugs';

/**
 * Playful search phrases couples actually type. Shown on each game page and
 * merged into that page's keyword list. Keep them specific to the game.
 */
export const GAME_KEYWORDS: Record<GameSlug, readonly string[]> = {
  'tic-tac-toe': ['noughts and crosses', 'xs and os', 'quick couple game', 'tic tac toe for two'],
  'dots-and-boxes': ['boxes game online', 'dots and dashes', 'strategy game for couples'],
  'memory-match': ['pairs card game', 'concentration for two', 'memory game for couples'],
  'truth-or-dare': ['truth or dare for couples', 'flirty truth or dare', 'date night dares'],
  'would-you-rather': ['would you rather for couples', 'couple dilemmas', 'this or that for two'],
  'never-have-i-ever': ['never have i ever for couples', 'no drinking never have i ever'],
  'couple-quiz': ['how well do you know me', 'couple quiz online', 'who knows who better'],
  '36-questions': ['36 questions to fall in love', 'questions that make you closer'],
  'love-language-quiz': ['love language quiz for couples', 'five love languages together'],
  'deep-questions-for-couples': ['deep questions for couples', 'late night questions'],
  'flirty-questions-for-couples': ['flirty questions for couples', 'cute questions to ask'],
  'date-night-ideas': ['date night ideas generator', 'what should we do tonight'],
  battleship: ['sea battle for two', 'sink the fleet', 'battleship online with partner'],
  checkers: ['draughts for two', 'checkers online with partner'],
  'guess-the-number': ['higher or lower game', 'secret number game for two'],
  'guess-the-movie': ['guess the movie title', 'film quiz for couples'],
  'tap-battle': ['who taps faster', 'quick tap game for two'],
  'draw-and-guess': ['skribbl for couples', 'drawing game for two'],
  'love-dice': ['love dice online', 'couples dice game 18+'],
  'strip-high-low': ['higher or lower cards', 'adult card game for two'],
  'fantasy-match': ['private couple quiz', 'yes curious or no'],
  'scratch-and-tease': ['scratch card game for couples', 'foil tile game'],
  'ribbon-pull': ['ribbon dare game', 'who pulls the knot'],
  'dirty-minds': ['riddles with innocent answers', 'funny adult riddles for two'],
  'roleplay-roulette': ['scene generator for couples', 'roleplay game for two'],
  'keep-a-straight-face': ['do not smile game', 'teasing timer for couples'],
  'midnight-menu': ['intimate menu game', 'order the night together'],
  'dot-count': ['flash count game', 'how many balls did you see'],
  'ball-landing': ['predict where it lands', 'ball drop game for two'],
  'set-the-angle': ['guess the angle', 'eye test game for two'],
  'split-the-line': ['mark the fraction', 'split the line game'],
  'another-us': ['lifetime story game', 'another universe couple game'],
  'gift-market': ['gift bidding game', 'who knows the wishlist'],
  'hatch-day': ['raise an egg together', 'virtual pet for couples'],
  'music-box': ['make a song together', 'couple music game'],
};
