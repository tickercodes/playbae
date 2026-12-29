export type Trait = 'snug' | 'playful' | 'curious' | 'dreamy';

export const TRAITS: readonly Trait[] = ['snug', 'playful', 'curious', 'dreamy'];

export const TRAIT_LABELS: Record<Trait, string> = {
  snug: 'Snug',
  playful: 'Playful',
  curious: 'Curious',
  dreamy: 'Dreamy',
};

export interface Care {
  id: string;
  label: string;
  trait: Trait;
  reaction: string;
}

export interface CareRound {
  prompt: string;
  options: readonly Care[];
}

/** Every round offers one option per trait, so each hatchling is equally reachable. */
export const CARE_ROUNDS: readonly CareRound[] = [
  {
    prompt: 'The egg is a little chilly. How do you warm it up?',
    options: [
      { id: 'blanket', label: 'Wrap it in a blanket', trait: 'snug', reaction: 'The egg snuggles into the blanket.' },
      { id: 'drum', label: 'Dance it warm', trait: 'playful', reaction: 'The egg wiggles to the beat.' },
      { id: 'sunlamp', label: 'Set it in the sunshine', trait: 'curious', reaction: 'The egg leans toward the light.' },
      { id: 'cocoa', label: 'Share a warm cocoa', trait: 'dreamy', reaction: 'The egg sighs happily in the steam.' },
    ],
  },
  {
    prompt: 'Something inside is tapping. How do you answer?',
    options: [
      { id: 'teddy', label: 'Give it a plush friend', trait: 'snug', reaction: 'The egg cuddles up to its new friend.' },
      { id: 'maracas', label: 'Shake a rattle back', trait: 'playful', reaction: 'The egg rattles along in rhythm.' },
      { id: 'magnifier', label: 'Take a closer look', trait: 'curious', reaction: 'You spot a tiny shadow waving.' },
      { id: 'lullaby', label: 'Play a lullaby', trait: 'dreamy', reaction: 'The egg sways to your tune.' },
    ],
  },
  {
    prompt: 'Time for the egg’s first outing.',
    options: [
      { id: 'picnic', label: 'A picnic in the park', trait: 'snug', reaction: 'The egg settles in on the picnic rug.' },
      { id: 'kite', label: 'Chase a kite', trait: 'playful', reaction: 'The egg bounces after the kite.' },
      { id: 'map', label: 'Follow a treasure map', trait: 'curious', reaction: 'The egg rolls eagerly toward the X.' },
      { id: 'balloon', label: 'A balloon ride', trait: 'dreamy', reaction: 'The egg floats and wobbles with joy.' },
    ],
  },
  {
    prompt: 'A crack appears. What is the last thing you do?',
    options: [
      { id: 'scarf', label: 'Knit it a tiny scarf', trait: 'snug', reaction: 'The egg warms right up.' },
      { id: 'confetti', label: 'Throw a party', trait: 'playful', reaction: 'The egg wiggles with excitement.' },
      { id: 'storybook', label: 'Read it one more story', trait: 'curious', reaction: 'The egg goes still to listen.' },
      { id: 'nightlight', label: 'Make a wish on a star', trait: 'dreamy', reaction: 'The egg glows softly under the stars.' },
    ],
  },
];

export interface Hatchling {
  id: string;
  species: string;
  traits: readonly [Trait, Trait];
  personality: string;
  loves: string;
  quirk: string;
  names: readonly [string, string, string];
}

/** One hatchling for every pair of traits. */
export const HATCHLINGS: readonly Hatchling[] = [
  {
    id: 'mochi',
    species: 'Cloudpuff',
    traits: ['snug', 'dreamy'],
    personality: 'A soft, sleepy daydreamer who naps on sunbeams.',
    loves: 'Warm blankets and slow mornings',
    quirk: 'Snores in tiny bubbles',
    names: ['Mochi', 'Puff', 'Dumpling'],
  },
  {
    id: 'biscuit',
    species: 'Honeybun',
    traits: ['snug', 'playful'],
    personality: 'A cuddly rascal who wants hugs and then a game of chase.',
    loves: 'Pillow forts and belly rubs',
    quirk: 'Hides in the laundry basket',
    names: ['Biscuit', 'Bean', 'Waffle'],
  },
  {
    id: 'pip',
    species: 'Acornling',
    traits: ['snug', 'curious'],
    personality: 'A gentle explorer who always comes home for tea.',
    loves: 'Pockets, maps and cocoa',
    quirk: 'Collects shiny buttons',
    names: ['Pip', 'Hazel', 'Trinket'],
  },
  {
    id: 'zippy',
    species: 'Sparkfizz',
    traits: ['playful', 'curious'],
    personality: 'A bouncy inventor who is always up to something.',
    loves: 'Puddles, puzzles and races',
    quirk: 'Hiccups sparkles when excited',
    names: ['Zippy', 'Fizz', 'Noodle'],
  },
  {
    id: 'luma',
    species: 'Glimmerwing',
    traits: ['playful', 'dreamy'],
    personality: 'A cheerful performer who dances whenever music plays.',
    loves: 'Music, glitter and spinning',
    quirk: 'Leaves a trail of twinkles',
    names: ['Luma', 'Twinkle', 'Disco'],
  },
  {
    id: 'orbit',
    species: 'Stargazer',
    traits: ['curious', 'dreamy'],
    personality: 'A thoughtful little wonderer who counts the stars.',
    loves: 'Telescopes, books and the night sky',
    quirk: 'Asks why about everything',
    names: ['Orbit', 'Comet', 'Nova'],
  },
];
