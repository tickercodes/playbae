/**
 * One live partner connection for the current visit.
 * Client-side navigation keeps this module alive. A refresh rebuilds the
 * same room from tab storage, and the link ends only on Disconnect or when
 * the tab is closed.
 */
import { navigate } from 'astro:transitions/client';
import { GAME_SLUGS, type GameSlug } from '../../data/game-slugs';
import { GAME_LOADERS } from '../../games/registry';
import type { AnyGame } from '../../games/types';
import { cryptoRng } from '../random';
import { FALLBACK_NAME } from './protocol';
import { createGuestSession, createHostSession, type GameSession } from './session';
import { RoomError, joinHost, openHost, type HostTransport, type VoiceLink } from './transport';
import { createRoomCode } from './room-code';
import { GAME_BY_SLUG } from '../../data/games';

export class VisitReject extends Error {
  constructor(readonly reason: 'full' | 'version' | 'wrong-game') {
    super(reason);
    this.name = 'VisitReject';
  }
}

export { FALLBACK_NAME };

export interface ChatLine {
  from: 'me' | 'them' | 'system';
  text: string;
}

export interface VisitSnapshot {
  role: 'host' | 'guest' | null;
  connected: boolean;
  dropped: boolean;
  waiting: boolean;
  linked: boolean;
  partner: string;
  code: string | null;
  slug: GameSlug | null;
  banner: string | null;
}

type Listener = () => void;

const listeners = new Set<Listener>();
const chat: ChatLine[] = [];

let session: GameSession | null = null;
let role: 'host' | 'guest' | null = null;
let code: string | null = null;
let partner = FALLBACK_NAME;
let connected = false;
let dropped = false;
let linkedOnce = false;
let waiting = false;
let hostTransport: HostTransport | null = null;
let voiceLink: VoiceLink | null = null;
let banner: string | null = null;
let activeGame: AnyGame | null = null;
let activeGameSlug: GameSlug | null = null;
let unloadBound = false;
let myName = FALLBACK_NAME;
let restoreTask: Promise<void> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnecting = false;

const SAVE_KEY = 'playbae-visit';
const REOPEN_MS = 12_000;

interface SavedVisit {
  role: 'host' | 'guest';
  code: string;
  slug: GameSlug;
  name: string;
  partner: string;
  linked: boolean;
  state?: unknown;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readSavedVisit(): SavedVisit | null {
  try {
    const raw = sessionStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Partial<SavedVisit>;
    if ((saved.role !== 'host' && saved.role !== 'guest') || typeof saved.code !== 'string' || !GAME_SLUGS.includes(saved.slug as GameSlug)) {
      return null;
    }
    return {
      role: saved.role,
      code: saved.code,
      slug: saved.slug as GameSlug,
      name: typeof saved.name === 'string' && saved.name ? saved.name : FALLBACK_NAME,
      partner: typeof saved.partner === 'string' && saved.partner ? saved.partner : FALLBACK_NAME,
      linked: saved.linked === true,
      state: saved.state,
    };
  } catch {
    return null;
  }
}

function saveVisit(): void {
  if (!role || !code) return;
  const slug = session?.slug() ?? activeGameSlug;
  if (!slug) return;
  const saved: SavedVisit = {
    role,
    code,
    slug,
    name: myName,
    partner,
    linked: linkedOnce,
    state: role === 'host' ? session?.snapshot() ?? undefined : undefined,
  };
  try {
    sessionStorage.setItem(SAVE_KEY, JSON.stringify(saved));
  } catch {
    // Private mode can refuse storage. The live connection still works until refresh.
  }
}

function clearSavedVisit(): void {
  try {
    sessionStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage failures on teardown.
  }
}

function stopReconnect(): void {
  reconnecting = false;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = null;
}

function emit(): void {
  listeners.forEach((fn) => fn());
}

function addChat(from: ChatLine['from'], text: string): void {
  chat.push({ from, text });
  emit();
}

export function connectionLabel(name = partner): string {
  return `Connected to ${name || FALLBACK_NAME}`;
}

export function getVisit(): VisitSnapshot {
  return {
    role,
    connected,
    dropped,
    waiting,
    linked: linkedOnce,
    partner,
    code,
    slug: session?.slug() ?? null,
    banner,
  };
}

export function getSession(): GameSession | null {
  return session;
}

export function getVoiceLink(): VoiceLink | null {
  return connected ? voiceLink : null;
}

export function getGame(): AnyGame | null {
  // While a switch is loading, no game beats drawing the new state with the old game's view.
  return activeGameSlug === session?.slug() ? activeGame : null;
}

export function getChat(): readonly ChatLine[] {
  return chat;
}

export function subscribeVisit(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function onGamePage(): boolean {
  return /^\/games\/(?!long-distance-games\/?$)[^/]+\/?$/.test(location.pathname);
}

function showGame(slug: GameSlug): void {
  if (!onGamePage()) return;
  const path = `/games/${slug}/`;
  if (location.pathname === path || location.pathname === path.slice(0, -1)) return;
  void navigate(path);
}

async function loadGame(slug: GameSlug): Promise<AnyGame> {
  // The session's slug changes before the new code arrives, so it cannot tell which game is loaded.
  if (activeGame && activeGameSlug === slug) return activeGame;
  const game = await GAME_LOADERS[slug]();
  activeGame = game;
  activeGameSlug = slug;
  return game;
}

export async function followGame(slug: GameSlug): Promise<void> {
  if (!session || session.slug() === slug) {
    if (session) await loadGame(slug);
    return;
  }
  if (session.authoritative) {
    const game = await GAME_LOADERS[slug]();
    if (!session) return;
    activeGame = game;
    activeGameSlug = slug;
    session.switchGame(slug, game);
    addChat('system', `Switched to ${GAME_BY_SLUG[slug].title}.`);
  } else {
    session.switchGame(slug);
    const started = Date.now();
    while (session && session.slug() !== slug && Date.now() - started < 4000) {
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    if (session?.slug() === slug) await loadGame(slug);
  }
}

function bindUnload(): void {
  if (unloadBound) return;
  unloadBound = true;
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    saveVisit();
    disconnectVisit(false);
  });
}

export function disconnectVisit(forget = true): void {
  if (forget) {
    stopReconnect();
    clearSavedVisit();
  }
  const current = session;
  const hadLink = linkedOnce;
  session = null;
  role = null;
  code = null;
  partner = FALLBACK_NAME;
  connected = false;
  dropped = hadLink || dropped;
  linkedOnce = false;
  waiting = false;
  banner = null;
  activeGame = null;
  activeGameSlug = null;
  voiceLink = null;
  hostTransport = null;
  chat.length = 0;
  current?.dispose();
  emit();
}

async function openHostRoom(room: string, reopen: boolean): Promise<HostTransport> {
  const started = Date.now();
  while (true) {
    try {
      return await openHost(room);
    } catch (err) {
      const taken = err instanceof RoomError && err.kind === 'code-taken';
      if (!taken || !reopen || Date.now() - started > REOPEN_MS) throw err;
      await sleep(300);
    }
  }
}

export async function hostVisit(slug: GameSlug, game: AnyGame, hostName: string, resumeCode?: string, resumeState?: unknown): Promise<string> {
  if (session && role === 'host' && code) return code;
  disconnectVisit(!resumeCode);
  bindUnload();

  let room = resumeCode ?? '';
  let transport: HostTransport | null = null;
  if (resumeCode) {
    transport = await openHostRoom(resumeCode, true);
  } else {
    for (let attempt = 0; attempt < 3 && !transport; attempt++) {
      room = createRoomCode(slug);
      try {
        transport = await openHost(room);
      } catch (err) {
        if (!(err instanceof RoomError && err.kind === 'code-taken') || attempt === 2) throw err;
      }
    }
  }
  if (!transport) throw new RoomError('code-taken');

  hostTransport = transport;
  activeGame = game;
  activeGameSlug = slug;
  role = 'host';
  code = room;
  myName = hostName || FALLBACK_NAME;
  waiting = true;
  connected = false;
  if (!resumeCode) partner = FALLBACK_NAME;

  const hostSession = createHostSession(game, slug, transport, hostName || FALLBACK_NAME, cryptoRng, {
    onGuestJoined(name) {
      partner = name || FALLBACK_NAME;
      const rejoined = connected;
      connected = true;
      dropped = false;
      linkedOnce = true;
      waiting = false;
      banner = null;
      addChat('system', rejoined ? `${partner} rejoined.` : `${partner} joined. Say hi! Messages are never saved.`);
    },
    onGuestLeft() {
      if (linkedOnce || connected) dropped = true;
      connected = false;
      voiceLink = null;
      waiting = true;
      banner = `${partner} disconnected. They can rejoin with code ${code}.`;
      addChat('system', `${partner} left.`);
    },
    onChat(text) {
      addChat('them', `${partner}: ${text}`);
    },
    onSwitch(next) {
      void followGame(next).then(() => showGame(next));
    },
  });
  session = hostSession;
  if (resumeState !== undefined) hostSession.restore(resumeState);
  hostTransport.onGuest((channel) => {
    voiceLink = hostTransport?.voiceFor(channel.remoteId) ?? null;
  });
  hostSession.subscribe(() => {
    saveVisit();
    emit();
  });
  saveVisit();
  emit();
  return room;
}

export async function joinVisit(roomCode: string, slug: GameSlug, guestName: string, resume = false): Promise<void> {
  if (session && role === 'guest' && code === roomCode && connected) return;
  disconnectVisit(!resume);
  bindUnload();

  const channel = await joinHost(roomCode);
  voiceLink = channel;
  role = 'guest';
  code = roomCode;
  myName = guestName || FALLBACK_NAME;
  waiting = true;

  await new Promise<void>((resolve, reject) => {
    const guestSession = createGuestSession(slug, channel, guestName || FALLBACK_NAME, {
      onWelcome(names, welcomeGame) {
        partner = names[0] || FALLBACK_NAME;
        connected = true;
        dropped = false;
        linkedOnce = true;
        waiting = false;
        void loadGame(welcomeGame).then(() => {
          if (session !== guestSession) return;
          addChat('system', `${connectionLabel(partner)}. Messages are never saved.`);
          showGame(welcomeGame);
          resolve();
        }, reject);
      },
      onGame(next) {
        void loadGame(next).then(() => {
          if (session !== guestSession) return;
          showGame(next);
          emit();
        });
      },
      onReject(reason) {
        disconnectVisit();
        reject(new VisitReject(reason));
      },
      onChat(text) {
        addChat('them', `${partner}: ${text}`);
      },
      onDisconnect() {
        if (session !== guestSession) return;
        if (linkedOnce || connected) dropped = true;
        connected = false;
        voiceLink = null;
        banner = 'Reconnecting…';
        saveVisit();
        emit();
        void reconnectGuest();
      },
    });
    session = guestSession;
    guestSession.subscribe(() => {
      saveVisit();
      emit();
    });
    saveVisit();
  });
}

async function reconnectGuest(): Promise<void> {
  if (reconnecting || role !== 'guest' || !code) return;
  reconnecting = true;
  const room = code;
  const slug = session?.slug() ?? activeGameSlug;
  const name = myName;
  const started = Date.now();
  session?.dispose();
  session = null;
  while (reconnecting && Date.now() - started < REOPEN_MS) {
    try {
      if (!slug) break;
      await joinVisit(room, slug, name, true);
      reconnecting = false;
      return;
    } catch {
      await sleep(400);
    }
  }
  reconnecting = false;
  if (!connected) {
    dropped = true;
    banner = 'Connection lost.';
    emit();
  }
}

/** Rebuild the room saved for this tab after a refresh. */
export function restoreVisit(): Promise<void> {
  if (!restoreTask) restoreTask = runRestore();
  return restoreTask;
}

async function runRestore(): Promise<void> {
  if (session || typeof sessionStorage === 'undefined') return;
  const saved = readSavedVisit();
  if (!saved) return;
  bindUnload();
  try {
    const game = await loadGame(saved.slug);
    if (saved.role === 'host') {
      partner = saved.partner;
      linkedOnce = saved.linked;
      dropped = false;
      await hostVisit(saved.slug, game, saved.name, saved.code, saved.state);
      partner = saved.partner;
      linkedOnce = saved.linked;
      dropped = false;
      if (saved.linked) {
        waiting = true;
        banner = `${saved.partner} can rejoin in a moment.`;
        emit();
      }
      return;
    }
    partner = saved.partner;
    linkedOnce = saved.linked;
    const started = Date.now();
    while (Date.now() - started < REOPEN_MS) {
      try {
        await joinVisit(saved.code, saved.slug, saved.name, true);
        return;
      } catch (err) {
        if (err instanceof VisitReject) throw err;
        await sleep(400);
      }
    }
    throw new RoomError('not-found');
  } catch {
    disconnectVisit();
  }
}

if (typeof window !== 'undefined') void restoreVisit();

export function sendVisitChat(text: string): void {
  if (!session || !connected) return;
  session.sendChat(text);
  addChat('me', `You: ${text}`);
}

export function setVisitBanner(text: string | null): void {
  banner = text;
  emit();
}
