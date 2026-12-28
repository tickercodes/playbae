import { describe, expect, it } from 'vitest';
import { createRoomCode, parseRoomCode, CODE_ALPHABET } from '../src/lib/multiplayer/room-code';
import { parseGuestMessage, parseHostMessage, MAX_CHAT } from '../src/lib/multiplayer/protocol';
import { createGuestSession, createHostSession } from '../src/lib/multiplayer/session';
import type { Channel, HostTransport } from '../src/lib/multiplayer/transport';
import { GAME_SLUGS } from '../src/data/game-slugs';
import { wouldYouRatherGame } from '../src/games/paired-games';
import { ticTacToe, type TicTacToeState } from '../src/games/tic-tac-toe';
import { HIDDEN, type PairedState } from '../src/games/shared/paired-choice';
import { seededRng } from '../src/lib/random';

describe('room codes', () => {
  it('round-trips every game through its room code', () => {
    for (const slug of GAME_SLUGS) {
      const code = createRoomCode(slug);
      expect(code).toHaveLength(6);
      expect(parseRoomCode(code)).toEqual({ code, game: slug });
    }
  });

  it('accepts lowercase, spaces and dashes', () => {
    const code = createRoomCode('tic-tac-toe');
    expect(parseRoomCode(` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} `)?.code).toBe(code);
  });

  it('rejects malformed codes', () => {
    expect(parseRoomCode('ABC')).toBeNull();
    expect(parseRoomCode('A0O1IL')).toBeNull();
    // Last slot of the second bank, beyond the number of games.
    expect(parseRoomCode(`${CODE_ALPHABET.at(-1)}${CODE_ALPHABET.at(-2)}AAAA`)).toBeNull();
  });

  it('only uses unambiguous characters', () => {
    expect(CODE_ALPHABET).not.toMatch(/[01ILO]/);
  });
});

describe('protocol validation', () => {
  it('drops unknown or malformed messages', () => {
    expect(parseGuestMessage({ t: 'evil' })).toBeNull();
    expect(parseGuestMessage('hello')).toBeNull();
    expect(parseHostMessage({ t: 'welcome', v: 1, game: 'not-a-game', names: [] })).toBeNull();
    expect(parseHostMessage({ t: 'reject', reason: 'whatever' })).toBeNull();
    expect(parseGuestMessage({ t: 'switch', game: 'not-a-game' })).toBeNull();
    expect(parseHostMessage({ t: 'game', game: 'not-a-game' })).toBeNull();
  });

  it('accepts a game switch on the same room', () => {
    expect(parseGuestMessage({ t: 'switch', game: 'tic-tac-toe' })).toEqual({ t: 'switch', game: 'tic-tac-toe' });
    expect(parseHostMessage({ t: 'game', game: 'checkers' })).toEqual({ t: 'game', game: 'checkers' });
  });

  it('cleans and caps chat text and names', () => {
    const chat = parseGuestMessage({ t: 'chat', text: `  hi\u0000there${'x'.repeat(1000)}` });
    expect(chat).toMatchObject({ t: 'chat' });
    expect((chat as { text: string }).text.length).toBe(MAX_CHAT);
    expect((chat as { text: string }).text).not.toContain('\u0000');
    expect(parseGuestMessage({ t: 'chat', text: '   ' })).toBeNull();
    expect(parseGuestMessage({ t: 'hello', v: 1, name: 42 })).toEqual({ t: 'hello', v: 1, name: 'Muffin' });
  });
});

/** Two in-memory channel ends that JSON round-trip messages like a real data channel. */
function channelPair(): [Channel, Channel & { destroy(): void }] {
  type End = { handlers: Array<(m: unknown) => void>; close: Array<() => void> };
  const a: End = { handlers: [], close: [] };
  const b: End = { handlers: [], close: [] };
  const make = (self: End, peer: End) => ({
    remoteId: 'test-peer',
    send: (m: unknown) => peer.handlers.forEach((h) => h(JSON.parse(JSON.stringify(m)))),
    close: () => [...self.close, ...peer.close].forEach((h) => h()),
    onMessage: (h: (m: unknown) => void) => void self.handlers.push(h),
    onClose: (h: () => void) => void self.close.push(h),
  });
  return [make(a, b), { ...make(b, a), destroy: () => {} }];
}

function fakeTransport() {
  let onGuest: ((c: Channel) => void) | null = null;
  const transport: HostTransport = {
    onGuest: (h) => void (onGuest = h),
    voiceFor: () => ({ remoteId: 'test-peer', call: () => ({}) as never, onCall: () => () => {} }),
    close: () => {},
  };
  return { transport, connect: (c: Channel) => onGuest!(c) };
}

const noop = { onGuestJoined: () => {}, onGuestLeft: () => {}, onChat: () => {} };

describe('host-authoritative sessions', () => {
  it('syncs moves both ways and enforces turns on the host', () => {
    const { transport, connect } = fakeTransport();
    const host = createHostSession(ticTacToe, 'tic-tac-toe', transport, 'Sam', seededRng(1), noop);
    const [hostEnd, guestEnd] = channelPair();
    connect(hostEnd);
    const guest = createGuestSession('tic-tac-toe', guestEnd, 'Alex', { onWelcome: () => {}, onReject: () => {}, onChat: () => {}, onDisconnect: () => {} });

    expect(host.names()).toEqual(['Sam', 'Alex']);
    expect(guest.names()).toEqual(['Sam', 'Alex']);

    guest.dispatch({ type: 'mark', cell: 0 }); // not the guest's turn: ignored
    expect((host.current() as TicTacToeState).board.every((c) => c === null)).toBe(true);

    host.dispatch({ type: 'mark', cell: 4 });
    guest.dispatch({ type: 'mark', cell: 0 });
    const g = guest.current() as TicTacToeState;
    expect(g.board.filter((c) => c !== null)).toHaveLength(2);
    expect(g).toEqual(host.current());
  });

  it('keeps secret picks off the guest until both have answered', () => {
    const { transport, connect } = fakeTransport();
    const host = createHostSession(wouldYouRatherGame, 'would-you-rather', transport, 'Sam', seededRng(2), noop);
    const [hostEnd, guestEnd] = channelPair();
    const seen: unknown[] = [];
    guestEnd.onMessage((m) => seen.push(m));
    connect(hostEnd);
    const guest = createGuestSession('would-you-rather', guestEnd, 'Alex', { onWelcome: () => {}, onReject: () => {}, onChat: () => {}, onDisconnect: () => {} });

    host.dispatch({ type: 'pick', option: 1 });
    expect((guest.current() as PairedState).picks[0]).toBe(HIDDEN);
    // Nothing on the wire may contain the real pick before the reveal.
    expect(JSON.stringify(seen)).not.toContain('"picks":[1');

    guest.dispatch({ type: 'pick', option: 0 });
    const revealed = guest.current() as PairedState;
    expect(revealed.revealed).toBe(true);
    expect(revealed.picks).toEqual([1, 0]);
  });

  it('rejects a third device', () => {
    const { transport, connect } = fakeTransport();
    createHostSession(ticTacToe, 'tic-tac-toe', transport, 'Sam', seededRng(3), noop);
    const [h1, g1] = channelPair();
    connect(h1);
    createGuestSession('tic-tac-toe', g1, 'Alex', { onWelcome: () => {}, onReject: () => {}, onChat: () => {}, onDisconnect: () => {} });

    const [h2, g2] = channelPair();
    const rejections: string[] = [];
    connect(h2);
    createGuestSession('tic-tac-toe', g2, 'Mallory', { onWelcome: () => {}, onReject: (r) => rejections.push(r), onChat: () => {}, onDisconnect: () => {} });
    expect(rejections).toEqual(['full']);
  });

  it('restores a saved host snapshot so a refresh can keep the same board', () => {
    const { transport } = fakeTransport();
    const host = createHostSession(ticTacToe, 'tic-tac-toe', transport, 'Sam', seededRng(6), noop);
    host.dispatch({ type: 'mark', cell: 4 });
    const saved = host.snapshot();

    const again = fakeTransport();
    const restored = createHostSession(ticTacToe, 'tic-tac-toe', again.transport, 'Sam', seededRng(7), noop);
    restored.restore(saved);
    expect(restored.snapshot()).toEqual(saved);
    expect((restored.current() as TicTacToeState).board.some((cell) => cell !== null)).toBe(true);
  });

  it('lets a guest rejoin after disconnecting and resumes the same game', () => {
    const { transport, connect } = fakeTransport();
    const host = createHostSession(ticTacToe, 'tic-tac-toe', transport, 'Sam', seededRng(4), noop);
    const [h1, g1] = channelPair();
    connect(h1);
    createGuestSession('tic-tac-toe', g1, 'Alex', { onWelcome: () => {}, onReject: () => {}, onChat: () => {}, onDisconnect: () => {} });
    host.dispatch({ type: 'mark', cell: 2 });
    h1.close();

    const [h2, g2] = channelPair();
    connect(h2);
    const again = createGuestSession('tic-tac-toe', g2, 'Alex', { onWelcome: () => {}, onReject: () => {}, onChat: () => {}, onDisconnect: () => {} });
    expect((again.current() as TicTacToeState).board.filter((c) => c !== null)).toHaveLength(1);
  });

  it('switches games on the same connection', async () => {
    const { dotsAndBoxes } = await import('../src/games/dots-and-boxes');
    const { transport, connect } = fakeTransport();
    const host = createHostSession(ticTacToe, 'tic-tac-toe', transport, 'Sam', seededRng(5), {
      ...noop,
      onSwitch: (slug) => {
        if (slug === 'dots-and-boxes') host.switchGame(slug, dotsAndBoxes);
      },
    });
    const [hostEnd, guestEnd] = channelPair();
    connect(hostEnd);
    const games: string[] = [];
    const guest = createGuestSession('tic-tac-toe', guestEnd, 'Alex', {
      onWelcome: () => {},
      onGame: (slug) => games.push(slug),
      onReject: () => {},
      onChat: () => {},
      onDisconnect: () => {},
    });

    guest.switchGame('dots-and-boxes');
    expect(host.slug()).toBe('dots-and-boxes');
    expect(guest.slug()).toBe('dots-and-boxes');
    expect(games).toEqual(['dots-and-boxes']);
    host.dispatch({ type: 'line', dir: 'h', index: 0 });
    expect(guest.current()).toEqual(host.current());
  });
});
