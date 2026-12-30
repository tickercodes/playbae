import { GAMES } from './games';
import type { GameSlug } from './game-slugs';

export interface Feature {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  points: Array<{ title: string; body: string }>;
  games: GameSlug[];
  faq: Array<{ question: string; answer: string }>;
}

export const FEATURES: Feature[] = [
  {
    slug: 'private-game-rooms',
    title: 'Private game rooms',
    seoTitle: 'Private Game Rooms for Couples: Play With a Code',
    description:
      'Create a private room, share a 6 character code and play live with your partner. Peer to peer connection, no accounts, no game data stored on any server.',
    intro:
      'Every two phone game on PlayBae runs in a private room that only exists while you are both in it. Share a short code or link, your partner taps it, and you are connected directly, browser to browser.',
    points: [
      { title: 'Short, unambiguous codes', body: 'Codes are 6 characters with no look alike letters (no O/0 or I/1), so they are easy to read out on a call.' },
      { title: 'Direct connection', body: 'Moves and chat travel over an encrypted WebRTC data channel between your two browsers. A signaling server only introduces the two devices.' },
      { title: 'Gone when you leave', body: 'There is no room database. Close the tab and the room, the game state and the chat disappear.' },
      { title: 'Exactly two players', body: 'A room accepts one partner. Anyone else who tries the code is turned away.' },
    ],
    games: ['tic-tac-toe', 'would-you-rather', 'truth-or-dare', 'couple-quiz'],
    faq: [
      { question: 'Is the connection encrypted?', answer: 'Yes. WebRTC data channels are encrypted end to end between the two browsers with DTLS.' },
      { question: 'What happens if my partner loses connection?', answer: 'Keep your tab open. They can rejoin with the same code and the game continues where you left off.' },
    ],
  },
  {
    slug: 'long-distance-mode',
    title: 'Long distance mode',
    seoTitle: 'Long Distance Couple Games: Play Live on Two Phones',
    description:
      'Play couple games across cities and time zones. Two phone mode syncs every move live, with built in chat and reactions. Free and works with any video call.',
    intro:
      'Two phone mode was built for couples who are apart. Start a game, send the link, and play while you are on FaceTime, WhatsApp or any video call, or just use the built in chat.',
    points: [
      { title: 'Works alongside any call', body: 'PlayBae runs in the browser, so you can keep your video call open in another app.' },
      { title: 'Secret picks stay secret', body: 'In games like Would You Rather, your answer never leaves your phone until both of you have chosen.' },
      { title: 'Ephemeral chat & reactions', body: 'Send messages and quick reactions during the game. They are never saved.' },
      { title: 'Light on data', body: 'Games send tiny updates, so they work fine on mobile data.' },
    ],
    games: ['would-you-rather', 'couple-quiz', 'deep-questions-for-couples', 'memory-match'],
    faq: [
      { question: 'Do we both need the same phone or app?', answer: 'No. Any modern browser on iPhone, Android or desktop works. No download needed.' },
      { question: 'Does it work across countries?', answer: 'Yes. Distance does not matter, though very strict corporate or school networks can block direct connections.' },
    ],
  },
  {
    slug: 'pass-and-play',
    title: 'One phone pass & play',
    seoTitle: 'Pass and Play Couple Games: Two Players, One Phone',
    description:
      'Play every PlayBae game on a single phone: hand it back and forth on the sofa. Secret answer games hide each pick until both of you have chosen.',
    intro:
      'Sitting together? Every game works on one device. Board games simply alternate turns; secret answer games ask each of you in turn and keep earlier picks hidden.',
    points: [
      { title: 'Zero setup', body: 'Tap "One phone" and start. No codes, no connection needed.' },
      { title: 'Fair secret picks', body: 'The first answer is hidden before the phone is handed over, so nobody is influenced.' },
      { title: 'Works offline once loaded', body: 'Pass & play never touches the network after the page loads.' },
    ],
    games: ['tic-tac-toe', 'memory-match', 'never-have-i-ever', 'date-night-ideas'],
    faq: [{ question: 'Can we add our names?', answer: 'Yes. Type both names before starting; they are only kept in memory for that game.' }],
  },
  {
    slug: 'no-signup',
    title: 'No signup, no tracking',
    seoTitle: 'Couple Games With No Signup: Free and Private',
    description:
      'PlayBae has no accounts, no cookies for tracking and no stored game history. Open a game and play; your relationship stays your business.',
    intro:
      'Most couple apps ask for an account before you can play. PlayBae does not: there is nothing to register, nothing to download and nothing saved about you or your answers.',
    points: [
      { title: 'No accounts', body: 'No email, phone number or password, ever.' },
      { title: 'No stored answers', body: 'Answers, scores and chat exist only in your browser tabs while you play.' },
      { title: 'Static, fast pages', body: 'The site is pre rendered HTML, so it loads quickly even on slow connections.' },
    ],
    games: ['truth-or-dare', '36-questions', 'love-language-quiz', 'flirty-questions-for-couples'],
    faq: [{ question: 'How is PlayBae free?', answer: 'The games are lightweight static pages that cost very little to host. There are no accounts to manage and no data to store.' }],
  },
];

export interface Comparison {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  verdict: string;
  rows: Array<{ feature: string; playbae: string; other: string }>;
  otherLabel: string;
  faq: Array<{ question: string; answer: string }>;
}

/**
 * Comparisons describe categories of products rather than making claims about
 * a named competitor's current features, which change and can't be verified here.
 */
export const COMPARISONS: Comparison[] = [
  {
    slug: 'browser-games-vs-couple-apps',
    title: 'Browser couple games vs couple apps',
    seoTitle: 'Browser Couple Games vs Couple Apps: Which to Use?',
    description:
      'Should you download a couple app or play couple games in the browser? An honest comparison of setup, privacy, cost and features.',
    verdict:
      'Choose browser games like PlayBae when you want to play right now with zero setup and nothing stored. Choose a dedicated couple app when you want ongoing features such as shared calendars, widgets, streaks or saved memories.',
    otherLabel: 'Typical couple app',
    rows: [
      { feature: 'Install required', playbae: 'No, it opens in any browser', other: 'Yes, from an app store' },
      { feature: 'Account required', playbae: 'No', other: 'Usually' },
      { feature: 'Game answers stored', playbae: 'Never', other: 'Often, to power history and stats' },
      { feature: 'Play on two phones', playbae: 'Yes, with a code', other: 'Yes, once both partners link accounts' },
      { feature: 'Home screen widgets & streaks', playbae: 'No', other: 'Often' },
      { feature: 'Price', playbae: 'Free', other: 'Free tier, often with paid upgrades' },
    ],
    faq: [
      { question: 'Can I use both?', answer: 'Of course. Many couples use an app for daily check ins and a browser game for spontaneous play.' },
      { question: 'Is a browser game less secure?', answer: 'Not inherently. PlayBae stores nothing and connects partners directly, so there is very little data to protect.' },
    ],
  },
  {
    slug: 'online-vs-board-games-for-couples',
    title: 'Online vs physical board games for couples',
    seoTitle: 'Online vs Physical Board Games for Couples: Pros & Cons',
    description:
      'Physical board games or online games for your next date night? Compare cost, setup, long distance support and atmosphere.',
    verdict:
      'Physical games win on atmosphere and screen free time; online games win on cost, variety and long distance play. Most couples enjoy a mix.',
    otherLabel: 'Physical board game',
    rows: [
      { feature: 'Cost', playbae: 'Free', other: 'Typically $15 to 60 per game' },
      { feature: 'Setup time', playbae: 'Seconds', other: 'A few minutes, plus tidying' },
      { feature: 'Long distance', playbae: 'Yes', other: 'No' },
      { feature: 'Screen free', playbae: 'No', other: 'Yes' },
      { feature: 'Variety', playbae: `${GAMES.length} games, growing`, other: 'One game per box' },
    ],
    faq: [{ question: 'What are good physical games for two?', answer: 'Classics like chess, backgammon, Connect Four and card games such as rummy all work well with two players.' }],
  },
];
