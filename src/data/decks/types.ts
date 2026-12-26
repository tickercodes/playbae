/**
 * Content types shared by the playable games and the crawlable question lists
 * rendered on each game page. Every deck is plain data so it can be reviewed,
 * tested and translated without touching game logic.
 */

export type Level = 'sweet' | 'fun' | 'deep' | 'flirty';

export interface PromptCard {
  text: string;
  level: Level;
}

export interface TruthOrDareDeck {
  truths: PromptCard[];
  dares: PromptCard[];
}

/** Would You Rather: two options, no question mark or "Would you rather" prefix. */
export interface DilemmaCard {
  a: string;
  b: string;
  level: Level;
}

/** Never Have I Ever: the text completes "Never have I ever …". */
export type StatementCard = PromptCard;

/** "How well do you know me": the subject answers about themself, the partner guesses. */
export interface QuizQuestion {
  prompt: string;
  options: [string, string, string, string];
}

export type LoveLanguage = 'words' | 'time' | 'gifts' | 'acts' | 'touch';

export interface LoveLanguageItem {
  a: { text: string; lang: LoveLanguage };
  b: { text: string; lang: LoveLanguage };
}

export interface ThirtySixQuestion {
  set: 1 | 2 | 3;
  text: string;
}

export type DateCategory = 'at-home' | 'out' | 'long-distance' | 'outdoors';

export interface DateIdea {
  title: string;
  detail: string;
  category: DateCategory;
  cost: 'free' | '$' | '$$' | '$$$';
}
