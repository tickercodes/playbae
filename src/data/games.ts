import type { GameSlug } from './game-slugs';
import { AFTER_DARK_GAMES } from './after-dark/catalog';

export type GameCategory = 'board' | 'cards' | 'questions' | 'quiz' | 'party' | 'afterdark';

export interface GameInfo {
  slug: GameSlug;
  title: string;
  emoji: string;
  category: GameCategory;
  /** One line for cards and listings. */
  tagline: string;
  seoTitle: string;
  description: string;
  /** Answer-first intro paragraph rendered under the H1. */
  intro: string;
  minutes: string;
  bestFor: string;
  howTo: string[];
  faq: Array<{ question: string; answer: string }>;
  related: GameSlug[];
}

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  board: 'Board games',
  cards: 'Card & party games',
  questions: 'Conversation decks',
  quiz: 'Couple quizzes',
  party: 'Party games',
  afterdark: 'After dark (18+)',
};

const REMOTE_FAQ = {
  question: 'Can we play on two different phones?',
  answer:
    'Yes. Tap "Two phones", send your partner the link or the 6 character code, and the game syncs live. The connection goes directly between your two browsers, and nothing is stored once you leave.',
};

export const GAMES: GameInfo[] = [
  {
    slug: 'connect-four',
    title: 'Four in a Row',
    emoji: '🔴',
    category: 'board',
    tagline: 'Drop discs, connect four, demand a rematch.',
    seoTitle: 'Four in a Row Online for Two: Free Connect 4 for Couples',
    description:
      'Play Four in a Row (Connect 4) online with your partner for free. One phone or two, live sync with a private code, no signup and nothing stored.',
    intro:
      'Four in a Row is the classic two player strategy game: take turns dropping discs into a 7×6 grid, and the first to line up four horizontally, vertically or diagonally wins. Games take about five minutes, which makes it the ultimate "best of three" game for couples.',
    minutes: '3 to 8 min',
    bestFor: 'Competitive couples, quick rematches',
    howTo: [
      'Choose "One phone" to pass the device, or "Two phones" to invite your partner with a code.',
      'Take turns tapping a column to drop your disc to the lowest free slot.',
      'Connect four of your discs in a straight line (across, up or diagonal) to win.',
      'If the board fills with no line, the round is a draw. Tap Rematch; the starting player alternates.',
    ],
    faq: [
      { question: 'Who should go first in Four in a Row?', answer: 'The first player has an advantage with perfect play, so PlayBae alternates the starting player every rematch to keep it fair.' },
      { question: 'What is the best opening move?', answer: 'The center column. It is part of the most possible winning lines, so controlling it early gives you more ways to connect four.' },
      REMOTE_FAQ,
    ],
    related: ['tic-tac-toe', 'dots-and-boxes', 'memory-match'],
  },
  {
    slug: 'tic-tac-toe',
    title: 'Tic Tac Toe',
    emoji: '❌',
    category: 'board',
    tagline: 'Thirty seconds of pure rivalry.',
    seoTitle: 'Tic Tac Toe for Two Players Online: Free, No Signup',
    description:
      'Play Tic Tac Toe online with your partner on one phone or two. Live sync with a private code, running score, alternating starts. Free and nothing stored.',
    intro:
      'Tic Tac Toe is the fastest two player game there is: take turns placing ✕ and ◯ on a 3×3 grid and get three in a row to win. With perfect play every game is a draw, so the real contest is who blinks first.',
    minutes: '1 to 2 min',
    bestFor: 'Warm ups, waiting rooms, quick tie breakers',
    howTo: [
      'Start on one phone or invite your partner to play from theirs.',
      'Take turns tapping an empty square to place your mark.',
      'Three in a row, horizontal, vertical or diagonal, wins the round.',
      'The score carries across rematches and the starting player alternates.',
    ],
    faq: [
      { question: 'Can you always win Tic Tac Toe?', answer: 'No. If both players play perfectly the game always ends in a draw. You win by spotting forks: moves that create two threats at once.' },
      { question: 'Where should I place my first move?', answer: 'A corner gives your opponent the most chances to make a mistake; the center is the safest reply when you move second.' },
      REMOTE_FAQ,
    ],
    related: ['connect-four', 'dots-and-boxes', 'memory-match'],
  },
  {
    slug: 'dots-and-boxes',
    title: 'Dots and Boxes',
    emoji: '🟦',
    category: 'board',
    tagline: 'Close a box, steal a turn.',
    seoTitle: 'Dots and Boxes Online for Two: Free Couple Game',
    description:
      'Play Dots and Boxes online with your partner. Draw lines, close boxes, take extra turns. One phone or two phones with a code. Free, no signup.',
    intro:
      'Dots and Boxes is a pen and paper classic: players take turns drawing a line between two dots, and whoever completes the fourth side of a box claims it and moves again. The player with more boxes when the grid is full wins.',
    minutes: '5 to 10 min',
    bestFor: 'Strategic couples who like a slow burn',
    howTo: [
      'Pick one phone or invite your partner with a code.',
      'On your turn, tap the gap between two dots to draw a line.',
      'Complete the fourth side of a box to claim it, then take another turn.',
      'When all 16 boxes are claimed, the player with more boxes wins.',
    ],
    faq: [
      { question: 'What is the main strategy in Dots and Boxes?', answer: 'Avoid drawing the third side of a box, which hands your partner a free box. Late in the game, control who has to open the long chains.' },
      { question: 'Do you get another turn after making a box?', answer: 'Yes. Completing a box always earns an extra move, which can chain into several boxes at once.' },
      REMOTE_FAQ,
    ],
    related: ['connect-four', 'tic-tac-toe', 'memory-match'],
  },
  {
    slug: 'memory-match',
    title: 'Memory Match',
    emoji: '🃏',
    category: 'board',
    tagline: 'Flip two cards, find the pairs, prove your memory.',
    seoTitle: 'Memory Match Game for Two Players: Free Online Pairs Game',
    description:
      'A two player memory card game for couples. Flip cards, find matching pairs and keep your turn. Play on one phone or two with a private code.',
    intro:
      'Memory Match (also called Concentration or Pairs) lays out 16 face down cards. On your turn flip two: a matching pair scores a point and you go again; a miss passes the turn. Most pairs wins.',
    minutes: '4 to 6 min',
    bestFor: 'Light competition, all ages',
    howTo: [
      'Start on one phone or send your partner a code to play on two.',
      'Tap two face down cards to flip them.',
      'Matching pair? You keep it and play again. No match? The cards flip back and it is your partner’s turn.',
      'When every pair is found, the player with the most pairs wins.',
    ],
    faq: [
      { question: 'Can my partner see the hidden cards on their phone?', answer: 'No. In two phone mode only revealed card faces are ever sent to your partner, so nobody can peek.' },
      { question: 'How many cards are there?', answer: 'Sixteen cards: eight pairs drawn at random from a larger set of symbols, so every game is different.' },
      REMOTE_FAQ,
    ],
    related: ['connect-four', 'dots-and-boxes', 'tic-tac-toe'],
  },
  {
    slug: 'truth-or-dare',
    title: 'Truth or Dare',
    emoji: '🎯',
    category: 'cards',
    tagline: 'Sweet, funny, deep or flirty. You pick the vibe.',
    seoTitle: 'Truth or Dare for Couples Online: 120 Free Cards by Level',
    description:
      'Play Truth or Dare for couples online: 60 truths and 60 dares across sweet, funny, deep and flirty levels. Works on one phone or two, even long distance.',
    intro:
      'Truth or Dare for couples is simple: take turns choosing to answer an honest question (truth) or complete a playful challenge (dare). PlayBae’s deck has 120 original cards in four levels, and every dare works at home or over a video call.',
    minutes: '15 to 45 min',
    bestFor: 'Date nights, laughing together, long distance calls',
    howTo: [
      'Choose a level (sweet, funny, deep or flirty) or mix them all.',
      'The active player taps Truth or Dare to draw a card.',
      'Answer honestly or complete the dare, then tap Done (or Pass if it is a no).',
      'Turns alternate automatically and completed cards are tallied for each of you.',
    ],
    faq: [
      { question: 'Is this version safe for long distance?', answer: 'Yes. Every dare can be done at home or on camera, so it works just as well over FaceTime or a video call.' },
      { question: 'What if a card makes one of us uncomfortable?', answer: 'Tap Pass. There is no penalty. The best Truth or Dare is the one where both of you are having fun.' },
      REMOTE_FAQ,
    ],
    related: ['never-have-i-ever', 'would-you-rather', 'flirty-questions-for-couples'],
  },
  {
    slug: 'would-you-rather',
    title: 'Would You Rather',
    emoji: '🤔',
    category: 'quiz',
    tagline: 'Pick in secret, reveal together, see your match %.',
    seoTitle: 'Would You Rather for Couples: Play Online & See Your Match %',
    description:
      'Play Would You Rather with your partner: both pick in secret, then reveal and see how often you match. 80 original dilemmas, one phone or two.',
    intro:
      'In PlayBae’s Would You Rather, you and your partner answer the same dilemma at the same time without seeing each other’s pick. Then both answers are revealed. After 10 questions you get a match percentage and a recap to argue about.',
    minutes: '5 to 10 min',
    bestFor: 'Getting to know you dates, texting across time zones',
    howTo: [
      'Start on one phone (you will hand it over between picks) or connect two phones.',
      'Each of you secretly picks one of the two options.',
      'When both have answered, the picks are revealed and matches are counted.',
      'After 10 dilemmas, see your match percentage and a full recap table.',
    ],
    faq: [
      { question: 'Can my partner see my answer before choosing?', answer: 'No. Your pick stays on your device until both of you have answered.' },
      { question: 'What is a good match percentage?', answer: 'Anything above 50% means you mostly think alike, but the mismatches usually make the best conversations.' },
      REMOTE_FAQ,
    ],
    related: ['never-have-i-ever', 'couple-quiz', 'truth-or-dare'],
  },
  {
    slug: 'never-have-i-ever',
    title: 'Never Have I Ever',
    emoji: '🙋',
    category: 'quiz',
    tagline: 'Confess together. No drinks required.',
    seoTitle: 'Never Have I Ever for Couples: Free Online Game (No Drinking)',
    description:
      'Play Never Have I Ever with your partner online. Answer "I have" or "Never" in secret, reveal together and learn something new. Free, one phone or two.',
    intro:
      'Never Have I Ever for couples swaps shots for secrets: each statement starts "Never have I ever…", you both answer "I have" or "Never" privately, and the answers are revealed together. Twelve statements per round, with a tally of who has done more.',
    minutes: '8 to 12 min',
    bestFor: 'New couples, storytelling, low key nights in',
    howTo: [
      'Start on one phone or invite your partner to play on theirs.',
      'Read the statement and secretly answer "I have" or "Never".',
      'When you have both answered, reveal and ask for the story behind every "I have".',
      'After 12 statements, see who has done more and where you matched.',
    ],
    faq: [
      { question: 'Do we need to drink to play?', answer: 'Not at all. PlayBae keeps score automatically, so the game works with tea, water or nothing.' },
      { question: 'Is it appropriate for new relationships?', answer: 'Yes. Statements range from sweet to playfully flirty, and none are explicit.' },
      REMOTE_FAQ,
    ],
    related: ['would-you-rather', 'truth-or-dare', 'couple-quiz'],
  },
  {
    slug: 'couple-quiz',
    title: 'How Well Do You Know Me?',
    emoji: '🧠',
    category: 'quiz',
    tagline: 'One answers, one guesses. Who knows who best?',
    seoTitle: 'How Well Do You Know Me? Couple Quiz: Free Online for Two',
    description:
      'Take the "How well do you know me" couple quiz together: one of you answers, the other guesses, roles swap each round. Free, one phone or two.',
    intro:
      'The couple quiz tests how well you really know each other. Each round one partner answers a question about themself while the other secretly guesses; roles swap every question. After 10 questions you see each person’s score.',
    minutes: '6 to 10 min',
    bestFor: 'Anniversaries, new couples, friendly bragging rights',
    howTo: [
      'Start on one phone or two.',
      'The subject picks their real answer; the partner picks their guess, both in secret.',
      'Reveal: a correct guess scores a point for the guesser.',
      'Roles alternate each question. After 10, compare scores.',
    ],
    faq: [
      { question: 'How is the score calculated?', answer: 'Each correct guess earns the guesser one point. Since roles alternate, both partners get five chances to guess.' },
      { question: 'Can we play again with different questions?', answer: 'Yes. Each round deals 10 questions at random from a larger set.' },
      REMOTE_FAQ,
    ],
    related: ['love-language-quiz', 'would-you-rather', '36-questions'],
  },
  {
    slug: '36-questions',
    title: '36 Questions',
    emoji: '💞',
    category: 'questions',
    tagline: 'Three sets that slowly turn small talk into closeness.',
    seoTitle: '36 Questions to Fall in Love: Play the Couples Version Online',
    description:
      'Work through 36 escalating questions with your partner, inspired by the famous 1997 closeness study. Turn based on one phone or two, free and private.',
    intro:
      'The 36 Questions format comes from psychologist Arthur Aron’s 1997 study on generating closeness: partners take turns answering three sets of increasingly personal questions. PlayBae’s deck is written in our own words and follows the same escalating structure.',
    minutes: '45 to 90 min',
    bestFor: 'Slow, meaningful date nights',
    howTo: [
      'Find a quiet hour and open the deck on one phone, or on two phones if you are apart.',
      'Take turns: one answers first, then the other; the app alternates who starts.',
      'Move through Set 1, Set 2 and Set 3 in order; they deepen gradually.',
      'Finish with four minutes of eye contact, as in the original study.',
    ],
    faq: [
      { question: 'Do the 36 questions really make people fall in love?', answer: 'The 1997 study found that the structured, escalating self disclosure increased feelings of closeness between strangers in a lab setting. It is a powerful conversation format, not a guarantee.' },
      { question: 'Can existing couples use them?', answer: 'Yes. Long term couples often find the later sets surface things they have never discussed.' },
      REMOTE_FAQ,
    ],
    related: ['deep-questions-for-couples', 'love-language-quiz', 'couple-quiz'],
  },
  {
    slug: 'love-language-quiz',
    title: 'Love Language Quiz',
    emoji: '💌',
    category: 'quiz',
    tagline: 'Find each other’s love language, side by side.',
    seoTitle: 'Couples Love Language Quiz: Take It Together, Free',
    description:
      'Take a free love language quiz together and compare results: words, quality time, gifts, acts of service and touch. 20 quick questions, one phone or two.',
    intro:
      'This quiz is inspired by Gary Chapman’s five love languages: words of affirmation, quality time, receiving gifts, acts of service and physical touch. You both answer 20 either or questions privately, then see your results side by side.',
    minutes: '5 to 8 min',
    bestFor: 'Understanding how each of you feels appreciated',
    howTo: [
      'Start on one phone or two.',
      'For each pair, secretly pick the statement that feels more like love to you.',
      'Reveal each answer as you go, and note where you differ.',
      'After 20 questions, compare your scores across all five love languages.',
    ],
    faq: [
      { question: 'Is the love language quiz scientifically validated?', answer: 'Research support for love languages is mixed. Treat the results as a starting point for conversation rather than a diagnosis.' },
      { question: 'How are results calculated?', answer: 'Each language appears in 8 of the 20 questions; your score is how often you picked it, from 0 to 8.' },
      REMOTE_FAQ,
    ],
    related: ['couple-quiz', '36-questions', 'deep-questions-for-couples'],
  },
  {
    slug: 'deep-questions-for-couples',
    title: 'Deep Questions',
    emoji: '🌊',
    category: 'questions',
    tagline: 'Sixty questions that go past “how was your day?”',
    seoTitle: 'Deep Questions for Couples: 60 Cards to Play Together',
    description:
      'Shuffle a deck of 60 deep questions for couples and take turns answering. Values, dreams, fears and memories, on one phone or two.',
    intro:
      'Deep questions help couples talk about values, memories, fears and the future. Shuffle the deck, take turns answering first, and skip anything that does not feel right tonight.',
    minutes: '20 to 60 min',
    bestFor: 'Quiet evenings, long drives, long distance calls',
    howTo: [
      'Open the deck on one phone or connect two phones.',
      'The app shows who answers first; the other answers second.',
      'Tap Next card when you are ready. No rush.',
      'Shuffle again any time for a new order.',
    ],
    faq: [
      { question: 'How many deep questions should we do at once?', answer: 'Five to ten is plenty. Depth beats volume: follow up on interesting answers instead of racing through the deck.' },
      REMOTE_FAQ,
    ],
    related: ['36-questions', 'flirty-questions-for-couples', 'love-language-quiz'],
  },
  {
    slug: 'flirty-questions-for-couples',
    title: 'Flirty Questions',
    emoji: '😘',
    category: 'questions',
    tagline: 'Playful, romantic, a little cheeky, never explicit.',
    seoTitle: 'Flirty Questions for Couples: 60 Playful Cards (PG 13)',
    description:
      'A deck of 60 flirty, playful questions for couples. Take turns answering on one phone or two. Romantic, cheeky and PG 13.',
    intro:
      'Flirty questions bring back the butterflies: compliments, crushes, first impressions and playful hypotheticals. Every card is PG 13, so it works for new and long term couples alike.',
    minutes: '15 to 30 min',
    bestFor: 'Date nights, texting, rekindling the spark',
    howTo: [
      'Open the deck on one phone or two.',
      'Take turns answering first as the app alternates.',
      'Tap Next card to keep going, or Back to revisit one.',
      'Shuffle to reset the deck in a new order.',
    ],
    faq: [
      { question: 'Are the flirty questions explicit?', answer: 'No. They are romantic and playful, written to be comfortable for most couples.' },
      REMOTE_FAQ,
    ],
    related: ['truth-or-dare', 'deep-questions-for-couples', 'would-you-rather'],
  },
  {
    slug: 'date-night-ideas',
    title: 'Date Night Match',
    emoji: '🍷',
    category: 'cards',
    tagline: 'Swipe on date ideas together and see your matches.',
    seoTitle: 'Date Night Ideas Generator for Couples: Swipe & Match',
    description:
      'Can’t decide what to do tonight? Swipe yes, maybe or nope on 12 date ideas together and get a shortlist you both like. At home, out, outdoors and long distance.',
    intro:
      'Date Night Match ends the "I don’t know, what do you want to do?" loop. You both rate 12 date ideas in secret (yes, maybe or nope) and PlayBae shows only the ideas you both said yes or maybe to.',
    minutes: '3 to 5 min',
    bestFor: 'Indecisive couples, planning the weekend',
    howTo: [
      'Start on one phone or connect two phones.',
      'For each idea, secretly pick Yes, Maybe or Nope.',
      'After 12 ideas, see your shortlist, mutual yeses first.',
      'Play another round for a fresh set of ideas.',
    ],
    faq: [
      { question: 'What kinds of date ideas are included?', answer: 'Sixty ideas across at home, going out, outdoors and long distance dates, from free to splurge.' },
      REMOTE_FAQ,
    ],
    related: ['would-you-rather', 'deep-questions-for-couples', 'truth-or-dare'],
  },
  {
    slug: 'battleship',
    title: 'Battleship',
    emoji: '🚢',
    category: 'board',
    tagline: 'Hide a fleet, then hunt theirs.',
    seoTitle: 'Battleship for Two Online: Place Your Fleet, Free',
    description:
      'Play Battleship online with your partner. Place your fleet in secret, then take turns firing. One phone or two, private code, nothing stored.',
    intro:
      'Battleship is the hide and seek of board games. Each of you places five ships on a 10×10 ocean, then you take turns calling shots. A hit lets you fire again. Sink the whole fleet to win.',
    minutes: '10 to 20 min',
    bestFor: 'Strategy nights, long distance calls',
    howTo: [
      'Each player places ships of 5, 4, 3, 3 and 2 squares. Rotate, undo, or let the game place them.',
      'Lock your fleet. Ships stay hidden from your partner.',
      'Take turns firing at their ocean. A hit earns another shot.',
      'The first to sink every enemy ship wins.',
    ],
    faq: [
      { question: 'Can my partner see my ships?', answer: 'No. Unhit ships stay on your device. Only hits, misses and sunk ships are revealed.' },
      REMOTE_FAQ,
    ],
    related: ['checkers', 'connect-four', 'tic-tac-toe'],
  },
  {
    slug: 'checkers',
    title: 'Checkers',
    emoji: '⚫',
    category: 'board',
    tagline: 'Jump, crown a king, clear the board.',
    seoTitle: 'Checkers for Two Players Online: Free Draughts for Couples',
    description:
      'Play checkers online with your partner. Forced captures, kings and rematches, on one phone or two. Free, no signup, nothing stored.',
    intro:
      'Checkers, also called draughts, is a diagonal duel on the dark squares. Men move forward, kings move both ways, and a jump is mandatory when one is available. Clear your partner’s pieces, or leave them with no legal move.',
    minutes: '10 to 20 min',
    bestFor: 'Slow strategy, best of series',
    howTo: [
      'Dark pieces start at the bottom and move first.',
      'Tap a piece, then tap a highlighted square.',
      'If a jump is open, you must take it, and keep jumping with the same piece when you can.',
      'Reach the far row to crown a king. The player who cannot move loses.',
    ],
    faq: [
      { question: 'Do you use forced captures?', answer: 'Yes. If any of your pieces can jump, that turn must be a jump. Crowning a king ends the turn.' },
      REMOTE_FAQ,
    ],
    related: ['battleship', 'connect-four', 'dots-and-boxes'],
  },
  {
    slug: 'darts',
    title: 'Darts',
    emoji: '🎯',
    category: 'party',
    tagline: 'Seven throws each. The pointer keeps speeding up.',
    seoTitle: 'Darts Game Online for Two: Tap the Moving Pointer',
    description:
      'Play a two player darts game in the browser. A pointer sweeps the board, you tap to throw, and each throw is faster. Seven tries each.',
    intro:
      'This darts game is about timing. A pointer slides across the board and you tap to throw. The bull scores 50, the outer rings score less, and every throw moves faster than the last. Seven throws each, highest total wins the leg.',
    minutes: '3 to 6 min',
    bestFor: 'Quick rematches, competitive couples',
    howTo: [
      'Watch the pointer sweep across the dartboard.',
      'Tap the board to throw. Where the pointer is decides the score.',
      'You each get seven throws, alternating turns.',
      'The pointer speeds up after every throw. Highest total wins.',
    ],
    faq: [
      { question: 'How many throws do we get?', answer: 'Seven each. The bull is worth 50, then 25, 15, 10, 5 and 2 toward the edge. A throw that misses the board scores nothing.' },
      REMOTE_FAQ,
    ],
    related: ['tap-battle', 'tic-tac-toe', 'connect-four'],
  },
  {
    slug: 'guess-the-number',
    title: 'Guess the Number',
    emoji: '🔢',
    category: 'party',
    tagline: 'Both pick a secret number. First to find the other wins.',
    seoTitle: 'Guess the Number for Two: Secret Pick, Higher or Lower',
    description:
      'Both of you secretly pick a number from 1 to 100, then take turns guessing. Higher or lower after every miss. One phone or two.',
    intro:
      'Guess the Number is a race of deduction. You each lock in a secret number from 1 to 100. Then you take turns guessing your partner’s number and hear “too low” or “too high” until someone lands it.',
    minutes: '3 to 8 min',
    bestFor: 'Warm ups, car rides, video calls',
    howTo: [
      'Each player privately picks a number from 1 to 100.',
      'Take turns guessing the other person’s number.',
      'After a miss you are told too low or too high.',
      'The first correct guess wins the round.',
    ],
    faq: [
      { question: 'Can my partner see my number?', answer: 'Not until the round ends. On two phones the secret stays on the device that picked it.' },
      REMOTE_FAQ,
    ],
    related: ['guess-the-movie', 'couple-quiz', 'tic-tac-toe'],
  },
  {
    slug: 'guess-the-movie',
    title: 'Guess the Movie',
    emoji: '🎬',
    category: 'party',
    tagline: 'A new hint every time the guess is wrong.',
    seoTitle: 'Guess the Movie with Hints: Two Player Film Game',
    description:
      'Guess the movie from hints. Every wrong answer unlocks a kinder clue. Six films a match, on one phone or two.',
    intro:
      'Guess the Movie gives you a vague clue and asks for the title. Miss, and the next hint is more generous. You get four misses before the title is revealed. Fewer misses score more, and you swap who guesses after each film.',
    minutes: '8 to 12 min',
    bestFor: 'Film fans, sofa nights',
    howTo: [
      'Read the first hint and type the movie title.',
      'A wrong guess unlocks the next hint.',
      'Solve it early for more points. After four misses the title is shown.',
      'Play six movies, swapping who guesses each round.',
    ],
    faq: [
      { question: 'Does spelling have to be perfect?', answer: 'Capitals and punctuation are ignored, and a leading “The” is optional. The rest of the title needs to match.' },
      REMOTE_FAQ,
    ],
    related: ['guess-the-number', 'draw-and-guess', 'couple-quiz'],
  },
  {
    slug: 'tap-battle',
    title: 'Tap Battle',
    emoji: '👆',
    category: 'party',
    tagline: 'Ten seconds. Whoever taps more wins.',
    seoTitle: 'Tap Battle for Two: Who Can Tap Faster?',
    description:
      'A ten second tap battle for two. Tap as fast as you can. Most taps wins. Play on one phone in turns, or both tap live on two phones.',
    intro:
      'Tap Battle is pure speed. You get ten seconds and one big button. Count every tap. On two phones you both go at once. On one phone you take turns, then compare.',
    minutes: '1 to 2 min',
    bestFor: 'Tie breakers, silly dares',
    howTo: [
      'Tap Start when you are ready. The ten second clock begins.',
      'Hit the pad as many times as you can before time runs out.',
      'On one phone, pass it over and let your partner take their turn.',
      'Most taps wins the round.',
    ],
    faq: [
      { question: 'Can we tap at the same time?', answer: 'Yes, when you play on two phones. On one phone the turns are separate so the count stays fair.' },
      REMOTE_FAQ,
    ],
    related: ['darts', 'draw-and-guess', 'tic-tac-toe'],
  },
  {
    slug: 'draw-and-guess',
    title: 'Draw and Guess',
    emoji: '✏️',
    category: 'party',
    tagline: 'One of you sketches. The other guesses the word.',
    seoTitle: 'Draw and Guess for Couples: Sketch a Word, Partner Guesses',
    description:
      'A Skribbl style drawing game for two. One partner draws a secret word, the other guesses. Four rounds, roles swap, free in the browser.',
    intro:
      'Draw and Guess is the couple version of a sketch party. One player sees a word and draws it. The other watches the lines appear and types guesses. A correct guess scores for both of you, then you swap roles.',
    minutes: '8 to 15 min',
    bestFor: 'Laughs, long distance date nights',
    howTo: [
      'The drawer sees the secret word. The guesser does not.',
      'Draw on the pad. Your partner sees each line as you finish it.',
      'The guesser types the word. Wrong guesses stay on screen.',
      'A correct guess scores a point for both. Play four words, swapping who draws.',
    ],
    faq: [
      { question: 'Does the guesser see the word?', answer: 'Not until it is guessed. On two phones the word never leaves the drawer’s device until the round ends.' },
      REMOTE_FAQ,
    ],
    related: ['guess-the-movie', 'tap-battle', 'memory-match'],
  },
  {
    slug: 'dot-count',
    title: 'Dot Count',
    emoji: '🔵',
    category: 'party',
    tagline: 'Dots flash. Guess how many. Closer count wins.',
    seoTitle: 'Dot Count for Two: Flash Count Perception Game',
    description: 'A two player dot counting game. Dots flash on screen, both of you guess the count, and the closer answer wins the round.',
    intro: 'Dot Count is a quick eye test for two. A field of dots appears for a moment, then vanishes. You each lock a count. The closer guess takes the round.',
    minutes: '3 to 5 min',
    bestFor: 'Quick challenges, warming up',
    howTo: ['Watch the dots while they are on screen.', 'When they vanish, type how many you saw.', 'Your partner does the same.', 'The closer count wins the round. Play five rounds.'],
    faq: [{ question: 'Can we count out loud?', answer: 'You can, but the dots leave quickly. Most people estimate instead of counting one by one.' }, REMOTE_FAQ],
    related: ['ball-landing', 'set-the-angle', 'split-the-line'],
  },
  {
    slug: 'ball-landing',
    title: 'Ball Landing',
    emoji: '⚪',
    category: 'party',
    tagline: 'The ball vanishes. Tap where it will land.',
    seoTitle: 'Ball Landing for Two: Predict Where the Ball Drops',
    description: 'A two player prediction game. A ball flies and disappears, then you tap where it will land. Closer tap wins the round.',
    intro: 'Ball Landing tests whether you can follow a path you can no longer see. The ball flies, slips out of sight, and you tap the ground where it should come down.',
    minutes: '3 to 5 min',
    bestFor: 'Competitive couples, short rounds',
    howTo: ['Watch the ball cross the sky.', 'It disappears before it lands.', 'Tap the ground where you think it will hit.', 'The closer tap wins the round. Play five rounds.'],
    faq: [{ question: 'When can we tap?', answer: 'After the ball disappears. An early tap is ignored until the flight finishes.' }, REMOTE_FAQ],
    related: ['dot-count', 'darts', 'set-the-angle'],
  },
  {
    slug: 'set-the-angle',
    title: 'Set the Angle',
    emoji: '📐',
    category: 'party',
    tagline: 'Turn the arm to the angle. Closer wins.',
    seoTitle: 'Set the Angle for Two: Guess and Turn the Angle',
    description: 'A two player angle game. You get a target angle, turn the arm by eye, and the closer angle wins the round.',
    intro: 'Set the Angle gives you a number of degrees and a blank dial. Turn the arm until it matches, then lock it. No protractor, just your eye.',
    minutes: '3 to 5 min',
    bestFor: 'Quiet challenges, taking turns',
    howTo: ['Read the target angle.', 'Drag the arm around the dial.', 'Lock it when it looks right.', 'The closer angle wins the round. Play five rounds.'],
    faq: [{ question: 'Which way does the arm turn?', answer: 'Zero sits on the right. The arm rises counterclockwise toward 180 degrees on the left.' }, REMOTE_FAQ],
    related: ['split-the-line', 'dot-count', 'ball-landing'],
  },
  {
    slug: 'keep-the-beat',
    title: 'Keep the Beat',
    emoji: '🥁',
    category: 'party',
    tagline: 'Hear four beats, then keep tapping the same tempo.',
    seoTitle: 'Keep the Beat for Two: Hold the Tempo by Ear',
    description: 'A two player rhythm game. Four beats play, then you keep tapping the same tempo. The steadier, closer beat wins.',
    intro: 'Keep the Beat plays four clicks, then goes quiet. You tap six times at the same pace. The average gap is compared with the original beat.',
    minutes: '3 to 5 min',
    bestFor: 'Music lovers, phone speakers on',
    howTo: ['Listen to the four clicks.', 'When the pad says Tap, hit it six times.', 'Keep the same spacing you just heard.', 'The closer tempo wins the round. Play five rounds.'],
    faq: [{ question: 'Do we need sound on?', answer: 'Yes. The beat is a short click. Turn the volume up before the round starts.' }, REMOTE_FAQ],
    related: ['tap-battle', 'dot-count', 'split-the-line'],
  },
  {
    slug: 'split-the-line',
    title: 'Split the Line',
    emoji: '✂️',
    category: 'party',
    tagline: 'Mark the fraction on the line. Closer mark wins.',
    seoTitle: 'Split the Line for Two: Mark the Fraction by Eye',
    description: 'A two player proportion game. A fraction is named, you tap the line at that spot, and the closer mark wins the round.',
    intro: 'Split the Line asks you to place a fraction by eye. You might need 3/7 of the way across. Tap the line, and the closer mark takes the round.',
    minutes: '3 to 5 min',
    bestFor: 'Quick rounds, sharp eyes',
    howTo: ['Read the fraction.', 'Tap the line where that fraction sits.', 'Your partner marks the same line.', 'The closer mark wins the round. Play five rounds.'],
    faq: [{ question: 'Is the fraction always from the left?', answer: 'Yes. 1/4 is a quarter of the way from the left end.' }, REMOTE_FAQ],
    related: ['set-the-angle', 'dot-count', 'guess-the-number'],
  },
  ...AFTER_DARK_GAMES.map((game) => ({ ...game, faq: [...game.faq, REMOTE_FAQ] })),
];

export const GAME_BY_SLUG = Object.fromEntries(GAMES.map((g) => [g.slug, g])) as Record<GameSlug, GameInfo>;
