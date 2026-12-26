import type { GameSlug } from '../../data/game-slugs';
import type { AnyGame, PlayerId, Rng, Viewer } from '../../games/types';
import { FALLBACK_NAME, PROTOCOL_VERSION, parseGuestMessage, parseHostMessage } from './protocol';
import type { Channel, HostTransport } from './transport';

export interface GameSession {
  readonly viewer: Viewer;
  /** Whether this device runs timed `data-auto` actions (only the authority does). */
  readonly authoritative: boolean;
  names(): readonly [string, string];
  /** State as this viewer may see it, or null before the first sync. */
  current(): unknown | null;
  dispatch(action: unknown, as?: PlayerId): void;
  restart(): void;
  /** Current game. Changes when either player switches without leaving the room. */
  slug(): GameSlug;
  switchGame(slug: GameSlug, game?: AnyGame): void;
  subscribe(listener: () => void): () => void;
  sendChat(text: string): void;
  dispose(): void;
  /** Full host state, including secrets the current viewer cannot see. */
  snapshot(): unknown | null;
  /** Put a saved host snapshot back. Guests ignore this; the host resends state. */
  restore(state: unknown): void;
}

function listeners() {
  const set = new Set<() => void>();
  return {
    add(fn: () => void) {
      set.add(fn);
      return () => set.delete(fn);
    },
    emit: () => set.forEach((fn) => fn()),
  };
}

export function createLocalSession(game: AnyGame, names: [string, string], rng: Rng, slug: GameSlug): GameSession {
  let active = game;
  let activeSlug = slug;
  let state = active.setup(rng);
  const subs = listeners();
  return {
    viewer: 'both',
    authoritative: true,
    names: () => names,
    current: () => state,
    slug: () => activeSlug,
    dispatch(action, as = 0) {
      if (!active.isAction(action)) return;
      const next = active.reduce(state, action, as, rng);
      if (next !== state) {
        state = next;
        subs.emit();
      }
    },
    restart() {
      state = active.setup(rng);
      subs.emit();
    },
    switchGame(nextSlug, nextGame) {
      if (!nextGame) return;
      active = nextGame;
      activeSlug = nextSlug;
      state = active.setup(rng);
      subs.emit();
    },
    subscribe: subs.add,
    sendChat: () => {},
    dispose: () => {},
    snapshot: () => state,
    restore(next) {
      state = next as typeof state;
      subs.emit();
    },
  };
}

export interface HostEvents {
  onGuestJoined(name: string): void;
  onGuestLeft(): void;
  onChat(text: string): void;
  /** Guest asked to change games. Host loads it and calls `switchGame`. */
  onSwitch?(slug: GameSlug): void;
}

export function createHostSession(
  game: AnyGame,
  slug: GameSlug,
  transport: HostTransport,
  hostName: string,
  rng: Rng,
  events: HostEvents,
): GameSession {
  let active = game;
  let activeSlug = slug;
  let state = active.setup(rng);
  const names: [string, string] = [hostName, FALLBACK_NAME];
  let guest: Channel | null = null;
  const subs = listeners();

  const sync = () => {
    guest?.send({ t: 'state', s: active.redact(state, 1) });
    subs.emit();
  };

  const apply = (action: unknown, player: PlayerId) => {
    if (!active.isAction(action)) return;
    const next = active.reduce(state, action, player, rng);
    if (next !== state) {
      state = next;
      sync();
    }
  };

  const syncGame = () => {
    guest?.send({ t: 'game', game: activeSlug });
  };

  // Rejections are sent in reply to `hello`, when the other side is guaranteed to be listening.
  const reject = (channel: Channel, reason: 'full' | 'version') => {
    channel.send({ t: 'reject', reason });
    setTimeout(() => channel.close(), 250);
  };

  transport.onGuest((channel) => {
    channel.onMessage((raw) => {
      const msg = parseGuestMessage(raw);
      if (!msg) return;
      switch (msg.t) {
        case 'hello':
          if (msg.v !== PROTOCOL_VERSION) return reject(channel, 'version');
          if (guest && guest !== channel) return reject(channel, 'full');
          guest = channel;
          names[1] = msg.name;
          channel.send({ t: 'welcome', v: PROTOCOL_VERSION, game: activeSlug, names });
          events.onGuestJoined(msg.name);
          sync();
          break;
        case 'action':
          if (guest === channel) apply(msg.a, 1);
          break;
        case 'restart':
          if (guest === channel) {
            state = active.setup(rng);
            sync();
          }
          break;
        case 'switch':
          if (guest === channel) events.onSwitch?.(msg.game);
          break;
        case 'chat':
          if (guest === channel) events.onChat(msg.text);
          break;
      }
    });
    channel.onClose(() => {
      if (guest !== channel) return;
      guest = null;
      events.onGuestLeft();
    });
  });

  return {
    viewer: 0,
    authoritative: true,
    names: () => names,
    current: () => active.redact(state, 0),
    slug: () => activeSlug,
    dispatch: (action) => apply(action, 0),
    restart() {
      state = active.setup(rng);
      sync();
    },
    switchGame(nextSlug, nextGame) {
      if (!nextGame) return;
      active = nextGame;
      activeSlug = nextSlug;
      state = active.setup(rng);
      syncGame();
      sync();
    },
    subscribe: subs.add,
    sendChat: (text) => guest?.send({ t: 'chat', text }),
    dispose: () => transport.close(),
    snapshot: () => state,
    restore(next) {
      state = next as typeof state;
      sync();
    },
  };
}

export interface GuestEvents {
  onWelcome(names: readonly [string, string], game: GameSlug): void;
  onGame?(game: GameSlug): void;
  onReject(reason: 'full' | 'version' | 'wrong-game'): void;
  onChat(text: string): void;
  onDisconnect(): void;
}

export function createGuestSession(slug: GameSlug, channel: Channel & { destroy(): void }, guestName: string, events: GuestEvents): GameSession {
  let state: unknown | null = null;
  let activeSlug = slug;
  let names: [string, string] = [FALLBACK_NAME, guestName];
  const subs = listeners();

  channel.onMessage((raw) => {
    const msg = parseHostMessage(raw);
    if (!msg) return;
    switch (msg.t) {
      case 'welcome':
        names = msg.names;
        activeSlug = msg.game;
        events.onWelcome(names, msg.game);
        break;
      case 'game':
        activeSlug = msg.game;
        state = null;
        events.onGame?.(msg.game);
        subs.emit();
        break;
      case 'state':
        state = msg.s;
        subs.emit();
        break;
      case 'chat':
        events.onChat(msg.text);
        break;
      case 'reject':
        events.onReject(msg.reason);
        break;
    }
  });
  channel.onClose(events.onDisconnect);
  channel.send({ t: 'hello', v: PROTOCOL_VERSION, name: guestName });

  return {
    viewer: 1,
    authoritative: false,
    names: () => names,
    current: () => state,
    slug: () => activeSlug,
    dispatch: (action) => channel.send({ t: 'action', a: action }),
    restart: () => channel.send({ t: 'restart' }),
    switchGame: (next) => channel.send({ t: 'switch', game: next }),
    subscribe: subs.add,
    sendChat: (text) => channel.send({ t: 'chat', text }),
    dispose: () => channel.destroy(),
    snapshot: () => null,
    restore: () => {},
  };
}
