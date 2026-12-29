import type { ImageMetadata } from 'astro';
import type { GameSlug } from './game-slugs';
import disc from '../assets/3d/char-disc.png';
import heart from '../assets/3d/char-heart.png';
import card from '../assets/3d/char-card.png';
import xo from '../assets/3d/char-xo.png';
import controller from '../assets/3d/char-controller.png';
import question from '../assets/3d/char-monster-yellow.png';
import loveDice from '../assets/3d/after-dark/love-dice.webp';
import stripHighLow from '../assets/3d/after-dark/strip-high-low.webp';
import fantasyMatch from '../assets/3d/after-dark/fantasy-match.webp';
import scratchAndTease from '../assets/3d/after-dark/scratch-and-tease.webp';
import ribbonPull from '../assets/3d/after-dark/ribbon-pull.webp';
import dirtyMinds from '../assets/3d/after-dark/dirty-minds.webp';
import roleplayRoulette from '../assets/3d/after-dark/roleplay-roulette.webp';
import keepAStraightFace from '../assets/3d/after-dark/keep-a-straight-face.webp';
import midnightMenu from '../assets/3d/after-dark/midnight-menu.webp';

export interface Character {
  image: ImageMetadata;
  alt: string;
}

export const CHARACTERS = {
  disc: { image: disc, alt: 'A cream monster giving two thumbs up' },
  heart: { image: heart, alt: 'A pink heart shaped monster waving' },
  card: { image: card, alt: 'A cream fluffy monster hugging a red heart' },
  xo: { image: xo, alt: 'A red monster and a blue monster holding hands' },
  controller: { image: controller, alt: 'A purple monster cheering with both arms up' },
  question: { image: question, alt: 'A yellow monster waving and giving a thumbs up' },
} satisfies Record<string, Character>;

const keepsakeCovers = import.meta.glob<ImageMetadata>('../assets/3d/keepsake/cover-*.webp', { import: 'default', eager: true });

function keepsakeCover(slug: string, alt: string, fallback: Character): Character {
  const image = keepsakeCovers[`../assets/3d/keepsake/cover-${slug}.webp`];
  return image ? { image, alt } : fallback;
}

export const GAME_CHARACTER: Record<GameSlug, Character> = {
  'tic-tac-toe': CHARACTERS.xo,
  'dots-and-boxes': CHARACTERS.controller,
  'memory-match': CHARACTERS.card,
  'truth-or-dare': CHARACTERS.controller,
  'would-you-rather': CHARACTERS.question,
  'never-have-i-ever': CHARACTERS.heart,
  'couple-quiz': CHARACTERS.controller,
  '36-questions': CHARACTERS.card,
  'love-language-quiz': CHARACTERS.heart,
  'deep-questions-for-couples': CHARACTERS.question,
  'flirty-questions-for-couples': CHARACTERS.xo,
  'date-night-ideas': CHARACTERS.heart,
  battleship: CHARACTERS.controller,
  checkers: CHARACTERS.disc,
  'guess-the-number': CHARACTERS.question,
  'guess-the-movie': CHARACTERS.card,
  'tap-battle': CHARACTERS.heart,
  'draw-and-guess': CHARACTERS.question,
  'dot-count': CHARACTERS.controller,
  'ball-landing': CHARACTERS.xo,
  'set-the-angle': CHARACTERS.disc,
  'split-the-line': CHARACTERS.question,
  'another-us': keepsakeCover('another-us', 'A red monster and a blue monster sitting together on a crescent moon', CHARACTERS.xo),
  'gift-market': keepsakeCover('gift-market', 'A red monster and a blue monster swapping wrapped gifts', CHARACTERS.heart),
  'hatch-day': keepsakeCover('hatch-day', 'A red monster and a blue monster hugging a hatching egg', CHARACTERS.card),
  'music-box': keepsakeCover('music-box', 'A red monster and a blue monster listening to a music box', CHARACTERS.controller),
  'love-dice': { image: loveDice, alt: 'Two ruby glass dice with gold heart, lips and flame' },
  'strip-high-low': { image: stripHighLow, alt: 'Red playing cards wrapped in a black satin bow tie' },
  'fantasy-match': { image: fantasyMatch, alt: 'A red satin and black lace mask with a gold heart lock' },
  'scratch-and-tease': { image: scratchAndTease, alt: 'A ruby scratch card with a gold coin' },
  'ribbon-pull': { image: ribbonPull, alt: 'A red satin bow coming undone' },
  'dirty-minds': { image: dirtyMinds, alt: 'Two glossy cherries, one with a crooked halo' },
  'roleplay-roulette': { image: roleplayRoulette, alt: 'A ruby slot machine showing a heart, lips and a key' },
  'keep-a-straight-face': { image: keepAStraightFace, alt: 'Red feather ticklers crossed over an hourglass' },
  'midnight-menu': { image: midnightMenu, alt: 'A gold cloche over a chocolate dipped strawberry' },
};
