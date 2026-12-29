import type { ChatLine } from '../multiplayer/visit';

export const CHAT_LINGER_MS = 8000;

/** Survives repaints and page swaps, so a message keeps its original age. */
const seenAt = new WeakMap<ChatLine, number>();

export function createChatLog(log: HTMLOListElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shown: readonly ChatLine[] = [];

  const expire = () => {
    clearTimeout(timer);
    const now = Date.now();
    let next = Infinity;
    shown.forEach((line, i) => {
      const left = (seenAt.get(line) ?? now) + CHAT_LINGER_MS - now;
      log.children[i]?.classList.toggle('is-stale', left <= 0);
      if (left > 0) next = Math.min(next, left);
    });
    if (next !== Infinity) timer = setTimeout(expire, next);
  };

  const paint = (lines: readonly ChatLine[]) => {
    const unchanged = lines.length === shown.length && lines.every((line, i) => line === shown[i]);
    if (!unchanged) {
      const now = Date.now();
      const appended = shown.every((line, i) => line === lines[i]);
      if (!appended) log.replaceChildren();
      for (const line of lines.slice(appended ? shown.length : 0)) {
        if (!seenAt.has(line)) seenAt.set(line, now);
        const li = document.createElement('li');
        li.className = `chat__msg chat__msg--${line.from}`;
        li.textContent = line.text;
        log.append(li);
      }
      shown = [...lines];
      expire();
    }
    log.scrollTop = log.scrollHeight;
  };

  return { paint, destroy: () => clearTimeout(timer) };
}
