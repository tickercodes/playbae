import type { GameInfo } from '../games';

const SAVE_FAQ = {
  question: 'Can we keep our result?',
  answer: 'Yes. Tap Save card at the end to save an image to your phone. It is made on your device and nothing is uploaded.',
};

/** Keepsake games. `games.ts` appends the shared two phone FAQ to each entry. */
export const KEEPSAKE_GAMES: GameInfo[] = [
  {
    slug: 'another-us',
    title: 'Another Us',
    category: 'keepsake',
    tagline: 'Live a silly lifetime together in another universe.',
    seoTitle: 'Another Us: A Lifetime Story Game for Couples',
    description: 'Live a whimsical lifetime with your partner in another universe. Choose in secret, see what happens, and save the story of your life together.',
    intro: 'Another Us drops you both into a new universe, from a garden on the Moon to a village inside a snow globe. In each of five chapters you choose in secret, and your two choices decide what happens next.',
    minutes: '5 to 8 min',
    bestFor: 'Cozy nights, laughing together',
    howTo: [
      'Meet your new universe, or pick another one.',
      'Read the chapter and secretly choose what you would do.',
      'See both choices and the story they create.',
      'After five chapters, save the card of the life you lived.',
    ],
    faq: [
      { question: 'What happens if we choose differently?', answer: 'The story finds a compromise that mixes both choices. Every life has a happy ending.' },
      { question: 'What is Today’s universe?', answer: 'Every couple who picks it on the same day gets the same universe, so you can compare stories with friends.' },
      SAVE_FAQ,
    ],
    related: ['hatch-day', 'music-box', 'gift-market'],
  },
  {
    slug: 'gift-market',
    title: 'Gift Market',
    category: 'keepsake',
    tagline: 'Bid hearts on the gifts your partner secretly wants.',
    seoTitle: 'Gift Market: A Gift Bidding Game for Couples',
    description: 'A couple bidding game. Pick three secret dream gifts, then bid hearts to fill your partner’s gift box with the things they would love.',
    intro: 'Gift Market is an auction where you shop for each other. You each secretly pick three dream gifts, then spend 20 hearts bidding on presents for your partner. The unwrapping shows who knows who best.',
    minutes: '8 to 12 min',
    bestFor: 'Playful rivalry, anniversaries',
    howTo: [
      'Secretly pick the three gifts you would love most.',
      'For each gift, secretly bid some of your 20 hearts to buy it for your partner.',
      'The higher bid wins the gift. A tie wraps one for each of you. Each box holds five gifts.',
      'Unwrap your box. Dream gifts score 3 points and any other gift you love scores 1.',
    ],
    faq: [
      { question: 'Do I lose hearts if I am outbid?', answer: 'No. You only pay for gifts you win.' },
      { question: 'Can my partner see my wishlist?', answer: 'Not until the bidding is over and the gifts are unwrapped.' },
      SAVE_FAQ,
    ],
    related: ['another-us', 'hatch-day', 'couple-quiz'],
  },
  {
    slug: 'hatch-day',
    title: 'Hatch Day',
    category: 'keepsake',
    tagline: 'Raise one egg together and meet what hatches.',
    seoTitle: 'Hatch Day: Raise a Pet Together as a Couple',
    description: 'Care for a mystery egg with your partner. Your choices shape the little creature that hatches, and you can name it and save its card.',
    intro: 'Hatch Day gives you one mystery egg to raise together. Over four days you each secretly choose how to care for it, and the mix of your choices decides which of six creatures hatches.',
    minutes: '3 to 5 min',
    bestFor: 'Quick dates, cute keepsakes',
    howTo: [
      'Read what the egg needs today.',
      'Each of you secretly picks a way to care for it.',
      'See how the egg reacts to both of your choices.',
      'After four days the egg hatches. Name your creature and save its card.',
    ],
    faq: [
      { question: 'How is the creature chosen?', answer: 'Every choice adds to one of four traits: snug, playful, curious or dreamy. The two strongest traits decide what hatches.' },
      SAVE_FAQ,
    ],
    related: ['another-us', 'music-box', 'gift-market'],
  },
  {
    slug: 'music-box',
    title: 'Music Box',
    category: 'keepsake',
    tagline: 'Write half a song each, then hear it together.',
    seoTitle: 'Music Box: Make a Song Together as a Couple',
    description: 'Make a song with your partner. One writes the melody and one writes the bass in secret, then you hear it together and save or share it.',
    intro: 'Music Box splits a song in two. One of you writes the melody and the other writes the bass line without hearing each other. Then the music box plays both parts together for the first time.',
    minutes: '4 to 8 min',
    bestFor: 'Creative dates, long distance',
    howTo: [
      'Pick a mood for your song.',
      'Tap squares to place notes for your part. No music skills needed.',
      'Lock in your part and listen to the whole song together.',
      'Tweak it, give it a title, then save the audio or share a link.',
    ],
    faq: [
      { question: 'Do we need to know music?', answer: 'No. Every note in a mood fits the same key, so any pattern sounds pleasant. Inspire me can fill in a part for you.' },
      { question: 'How does the share link work?', answer: 'The notes are stored inside the link itself. Anyone who opens it can play your song, and nothing is saved on a server.' },
    ],
    related: ['hatch-day', 'another-us', 'draw-and-guess'],
  },
];
