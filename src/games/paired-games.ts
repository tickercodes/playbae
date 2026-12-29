import type { ViewContext } from './types';
import type { LoveLanguage } from '../data/decks/types';
import { wouldYouRather } from '../data/decks/would-you-rather';
import { neverHaveIEver } from '../data/decks/never-have-i-ever';
import { coupleQuiz } from '../data/decks/couple-quiz';
import { loveLanguageItems } from '../data/decks/love-language';
import { dateIdeas } from '../data/decks/date-night';
import { countMatches, createPairedGame, type PairedRound } from './shared/paired-choice';
import { esc, seatLabel } from './ui';

function percent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

function headline(title: string, detail: string): string {
  return `<div class="g-result"><h3>${title}</h3><p>${detail}</p></div>`;
}

function recapTable(history: readonly PairedRound[], ctx: ViewContext, question: (r: PairedRound) => string, answer: (r: PairedRound, p: 0 | 1) => string): string {
  const rows = history
    .map((r) => `<tr><td>${question(r)}</td><td>${answer(r, 0)}</td><td>${answer(r, 1)}</td></tr>`)
    .join('');
  return `<div class="table-wrap"><div class="table-wrap__scroll"><table class="g-table"><thead><tr><th>Question</th><th>${esc(ctx.names[0])}</th><th>${esc(ctx.names[1])}</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

export const wouldYouRatherGame = createPairedGame({
  itemCount: wouldYouRather.length,
  rounds: 10,
  mode: 'match',
  options: (i) => [wouldYouRather[i]!.a, wouldYouRather[i]!.b],
  prompt: () => '<h3>Would you rather…</h3>',
  summary(history, ctx) {
    const matches = countMatches(history);
    const pct = percent(matches, history.length);
    const verdict = pct >= 80 ? 'Basically the same person' : pct >= 50 ? 'Great minds (mostly) think alike' : 'Opposites attract. Plenty to debate!';
    return (
      headline(`${pct}% match`, `You picked the same option ${matches} of ${history.length} times. ${verdict}`) +
      recapTable(
        history,
        ctx,
        (r) => `${esc(wouldYouRather[r.item]!.a)} <em>or</em> ${esc(wouldYouRather[r.item]!.b)}`,
        (r, p) => esc(r.picks[p] === 0 ? wouldYouRather[r.item]!.a : wouldYouRather[r.item]!.b),
      )
    );
  },
});

const NHIE_OPTIONS = ['I have', 'Never'] as const;

export const neverHaveIEverGame = createPairedGame({
  itemCount: neverHaveIEver.length,
  rounds: 12,
  mode: 'match',
  options: () => NHIE_OPTIONS,
  prompt: (i) => `<h3>Never have I ever ${esc(neverHaveIEver[i]!.text)}</h3>`,
  summary(history, ctx) {
    const haveCount = (p: 0 | 1) => history.filter((r) => r.picks[p] === 0).length;
    const [a, b] = [haveCount(0), haveCount(1)];
    const bolder = a === b ? 'You are equally adventurous' : `${seatLabel(ctx.names, a > b ? 0 : 1, ctx.viewer)} ${ctx.viewer === (a > b ? 0 : 1) ? 'have' : 'has'} done more`;
    return (
      headline(`${esc(ctx.names[0])}: ${a} · ${esc(ctx.names[1])}: ${b}`, `${bolder}. You answered the same way ${countMatches(history)} of ${history.length} times.`) +
      recapTable(history, ctx, (r) => `Never have I ever ${esc(neverHaveIEver[r.item]!.text)}`, (r, p) => NHIE_OPTIONS[r.picks[p]]!)
    );
  },
});

export const coupleQuizGame = createPairedGame({
  itemCount: coupleQuiz.length,
  rounds: 10,
  mode: 'roles',
  options: (i) => coupleQuiz[i]!.options,
  prompt(i, ctx) {
    const q = esc(coupleQuiz[i]!.prompt);
    if (ctx.subject === null || ctx.viewer === 'both' || ctx.viewer === ctx.subject) {
      return `<p class="g-eyebrow">About ${ctx.subject === null ? 'you' : ctx.viewer === ctx.subject ? 'you' : esc(ctx.names[ctx.subject])}</p><h3>${q}</h3>`;
    }
    return `<p class="g-eyebrow">Guess for ${esc(ctx.names[ctx.subject])}</p><h3>${q}</h3>`;
  },
  revealLabels: (r, ctx) => {
    const guesser = r.subject === 0 ? 1 : 0;
    const labels: [string, string] = ['', ''];
    labels[r.subject] = `${esc(ctx.names[r.subject])}'s answer`;
    labels[guesser] = `${esc(ctx.names[guesser])}'s guess`;
    return labels;
  },
  summary(history, ctx) {
    const score = (guesser: 0 | 1) => history.filter((r) => r.subject !== guesser && r.picks[0] === r.picks[1]).length;
    const asked = (guesser: 0 | 1) => history.filter((r) => r.subject !== guesser).length;
    const total = score(0) + score(1);
    const pct = percent(total, history.length);
    const verdict = pct >= 80 ? 'Soulmate level knowledge' : pct >= 50 ? 'You know each other well, with a few surprises' : 'Lots left to discover (the fun part!)';
    return headline(
      `${pct}% correct`,
      `${esc(ctx.names[0])} guessed ${score(0)}/${asked(0)} · ${esc(ctx.names[1])} guessed ${score(1)}/${asked(1)}. ${verdict}`,
    );
  },
});

const LANGUAGE_LABELS: Record<LoveLanguage, string> = {
  words: 'Words of affirmation',
  time: 'Quality time',
  gifts: 'Receiving gifts',
  acts: 'Acts of service',
  touch: 'Physical touch',
};
const LANGUAGES = Object.keys(LANGUAGE_LABELS) as LoveLanguage[];

export function loveLanguageTally(history: readonly PairedRound[], player: 0 | 1): Record<LoveLanguage, number> {
  const tally = Object.fromEntries(LANGUAGES.map((l) => [l, 0])) as Record<LoveLanguage, number>;
  for (const r of history) {
    const item = loveLanguageItems[r.item]!;
    tally[(r.picks[player] === 0 ? item.a : item.b).lang] += 1;
  }
  return tally;
}

export const loveLanguageGame = createPairedGame({
  itemCount: loveLanguageItems.length,
  rounds: loveLanguageItems.length,
  mode: 'match',
  options: (i) => [loveLanguageItems[i]!.a.text, loveLanguageItems[i]!.b.text],
  prompt: () => '<h3>Which feels more like love to you?</h3>',
  isMatch: (i, p) => (p[0] === 0 ? loveLanguageItems[i]!.a : loveLanguageItems[i]!.b).lang === (p[1] === 0 ? loveLanguageItems[i]!.a : loveLanguageItems[i]!.b).lang,
  summary(history, ctx) {
    const tallies = [loveLanguageTally(history, 0), loveLanguageTally(history, 1)] as const;
    const top = (t: Record<LoveLanguage, number>) => LANGUAGES.reduce((best, l) => (t[l] > t[best] ? l : best), LANGUAGES[0]!);
    const rows = LANGUAGES.map((l) => `<tr><th scope="row">${LANGUAGE_LABELS[l]}</th><td>${tallies[0][l]}</td><td>${tallies[1][l]}</td></tr>`).join('');
    return (
      headline(
        'Your love languages',
        `${esc(ctx.names[0])}: <strong>${LANGUAGE_LABELS[top(tallies[0])]}</strong> · ${esc(ctx.names[1])}: <strong>${LANGUAGE_LABELS[top(tallies[1])]}</strong>`,
      ) +
      `<div class="table-wrap"><div class="table-wrap__scroll"><table class="g-table"><thead><tr><th>Love language</th><th>${esc(ctx.names[0])}</th><th>${esc(ctx.names[1])}</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <p class="g-muted">Each language appears 8 times, so scores run 0 to 8. Use this as a conversation starter, not a diagnosis.</p>`
    );
  },
});

const DATE_OPTIONS = ['Yes!', 'Maybe', 'Nope'] as const;

export const dateNightGame = createPairedGame({
  itemCount: dateIdeas.length,
  rounds: 12,
  mode: 'match',
  options: () => DATE_OPTIONS,
  prompt: (i) => `<p class="g-eyebrow">${esc(dateIdeas[i]!.category.replace('-', ' '))} · ${esc(dateIdeas[i]!.cost)}</p><h3>${esc(dateIdeas[i]!.title)}</h3><p>${esc(dateIdeas[i]!.detail)}</p>`,
  isMatch: (_i, p) => p[0] <= 1 && p[1] <= 1,
  summary(history) {
    const matches = history.filter((r) => r.picks[0] <= 1 && r.picks[1] <= 1).sort((a, b) => a.picks[0] + a.picks[1] - (b.picks[0] + b.picks[1]));
    if (matches.length === 0) return headline('No matches this time', 'Shuffle a new set. Your perfect date is in there somewhere.');
    const list = matches
      .map((r) => {
        const idea = dateIdeas[r.item]!;
        const both = r.picks[0] === 0 && r.picks[1] === 0;
        const tag = both ? '<span class="g-tag">Both yes</span> ' : '';
        return `<li>${tag}<strong>${esc(idea.title)}</strong>: ${esc(idea.detail)}</li>`;
      })
      .join('');
    return headline(`${matches.length} date ${matches.length === 1 ? 'match' : 'matches'}`, 'Ideas you both said yes or maybe to:') + `<ol class="g-list">${list}</ol>`;
  },
});
