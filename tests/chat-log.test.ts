// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatLine } from '../src/lib/multiplayer/visit';
import { CHAT_LINGER_MS, createChatLog } from '../src/lib/player/chat-log';

describe('chat log', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('appends new messages without repainting old ones', () => {
    const log = document.createElement('ol');
    const chat = createChatLog(log);
    const first: ChatLine = { from: 'me', text: 'You: hi' };
    chat.paint([first]);
    const node = log.firstElementChild;
    chat.paint([first, { from: 'them', text: 'Sam: hey' }]);
    expect(log.firstElementChild).toBe(node);
    expect(log.lastElementChild?.className).toBe('chat__msg chat__msg--them');
    chat.destroy();
  });

  it('marks each message stale once it has lingered, across repaints', () => {
    const log = document.createElement('ol');
    const chat = createChatLog(log);
    const first: ChatLine = { from: 'me', text: 'You: hi' };
    const second: ChatLine = { from: 'them', text: 'Sam: hey' };
    chat.paint([first]);
    vi.advanceTimersByTime(CHAT_LINGER_MS / 2);
    chat.paint([first, second]);
    vi.advanceTimersByTime(CHAT_LINGER_MS / 2);
    expect([...log.children].map((li) => li.classList.contains('is-stale'))).toEqual([true, false]);
    chat.destroy();

    const next = document.createElement('ol');
    const remounted = createChatLog(next);
    remounted.paint([first, second]);
    expect(next.firstElementChild?.classList.contains('is-stale')).toBe(true);
    remounted.destroy();
  });

  it('clears when the conversation resets', () => {
    const log = document.createElement('ol');
    const chat = createChatLog(log);
    chat.paint([{ from: 'system', text: 'Sam joined.' }]);
    chat.paint([]);
    expect(log.children).toHaveLength(0);
    chat.destroy();
  });
});
