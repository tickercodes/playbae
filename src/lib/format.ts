const dateFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export const formatDate = (date: Date) => dateFormat.format(date);

const WORDS_PER_MINUTE = 230;

/** Word count of Markdown source, ignoring code, link targets and table/markup syntax. */
export function countWords(markdown: string): number {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/[#>*_|`[\]-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

export const readingMinutes = (words: number) => Math.max(1, Math.round(words / WORDS_PER_MINUTE));
