import { GAME_SLUGS, isAdultGame, type GameSlug } from '../../data/game-slugs';
import { GAME_LOADERS } from '../../games/registry';
import type { AnyGame, PlayerId } from '../../games/types';
import { RESTART_ATTR, scoreboard } from '../../games/ui';
import { canRematch } from './rematch';
import { cryptoRng } from '../random';
import { layoutStage, paintStage, releaseStage, splitStageLayout } from './stage-layout';
import { createGameSwitch } from './game-switch';
import { createBanner } from './banner';
import { createChatLog } from './chat-log';
import { setLocalPlayLabel } from './local-play-label';
import { fitPlayBoard, prepareMobileStage, zoneMobilePlay } from './mobile-play';
import { bindWidgets, hydrateWidgets, stopWidgets } from './widgets';
import { cleanText, MAX_CHAT, MAX_NAME } from '../multiplayer/protocol';
import { parseRoomCode } from '../multiplayer/room-code';
import { DEFAULT_PLAYER_NAMES, SEAT_AVATARS } from '../../data/players';
import { preloadImages } from '../preload-images';
import { createLocalSession, type GameSession } from '../multiplayer/session';
import { RoomError } from '../multiplayer/transport';
import {
  disconnectVisit,
  FALLBACK_NAME,
  followGame,
  getChat,
  getGame,
  getSession,
  getVisit,
  hostVisit,
  joinVisit,
  restoreVisit,
  sendVisitChat,
  subscribeVisit,
  VisitReject,
} from '../multiplayer/visit';
import { acceptVoice, declineVoice, endVoice, getVoice, startVoice, subscribeVoice, toggleMute } from '../multiplayer/voice';

const ERROR_COPY: Record<string, string> = {
  'not-found': 'No room found for that code. Check it, and make sure your partner still has the game open.',
  timeout: 'Could not connect. Some strict networks block direct connections: try switching one phone to mobile data.',
  unsupported: 'This browser does not support live play. Try a recent Chrome, Safari, Firefox or Edge.',
  network: 'Connection problem. Check your internet and try again.',
  'code-taken': 'Could not create a room right now. Please try again.',
  full: 'That room already has two players.',
  version: 'Your partner is on a different version of PlayBae. Both of you should refresh the page.',
  'wrong-game': 'That code belongs to a different game.',
};

/** Each device confirms once per visit. Kept in memory only, like everything else. */
let adultConfirmed = false;

const ADULT_GATE = `<section class="ad-gate">
    <p class="g-eyebrow">After dark</p>
    <h3>Adults only</h3>
    <p>This game has sensual prompts for consenting couples. Continue only if you are 18 or older. Either of you can skip any prompt or stop at any time.</p>
    <button type="button" class="btn btn--primary" data-adult-ok>I am 18 or older</button>
  </section>`;

function q<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`PlayBae player is missing ${selector}`);
  return el;
}

function mount(root: HTMLElement): void {
  const slug = root.dataset.game as GameSlug;
  if (!GAME_SLUGS.includes(slug) || root.dataset.mounted === '1') return;
  root.dataset.mounted = '1';

  const ui = {
    lobby: q<HTMLElement>(root, '[data-lobby]'),
    invite: q<HTMLElement>(root, '[data-invite]'),
    inviteCode: q<HTMLElement>(root, '[data-invite-code]'),
    inviteLink: q<HTMLInputElement>(root, '[data-invite-link]'),
    inviteStatus: q<HTMLElement>(root, '[data-invite-status]'),
    copyStatus: q<HTMLElement>(root, '[data-copy-status]'),
    copyButtons: [...root.querySelectorAll<HTMLButtonElement>('[data-copy-code], [data-copy-link], [data-share-link]')],
    codeButton: q<HTMLButtonElement>(root, 'button[data-copy-code]'),
    area: q<HTMLElement>(root, '[data-game-area]'),
    leave: q<HTMLButtonElement>(root, '[data-leave]'),
    stage: q<HTMLElement>(root, '[data-stage]'),
    mode: q<HTMLElement>(root, '[data-mode]'),
    banner: q<HTMLElement>(root, '[data-banner]'),
    chat: q<HTMLElement>(root, '[data-chat]'),
    chatLog: q<HTMLOListElement>(root, '[data-chat-log]'),
    chatForm: q<HTMLFormElement>(root, '[data-chat-form]'),
    error: q<HTMLElement>(root, '[data-error]'),
    name: q<HTMLInputElement>(root, '[data-name]'),
    partnerName: q<HTMLInputElement>(root, '[data-partner-name]'),
    joinForm: q<HTMLFormElement>(root, '[data-join-form]'),
    playAgain: q<HTMLButtonElement>(root, '[data-play-again]'),
    changeGame: createGameSwitch(q(root, '[data-game-switch]')),
    leaveCard: q<HTMLElement>(root, '[data-leave-card]'),
    leaveConfirm: q<HTMLButtonElement>(root, '[data-leave-confirm]'),
    leaveCancel: q<HTMLButtonElement>(root, '[data-leave-cancel]'),
  };

  let local: GameSession | null = null;
  let game: AnyGame | null = null;
  let renderedSlug: GameSlug | null = null;
  let autoTimer: ReturnType<typeof setTimeout> | undefined;
  let busy = false;
  let stopVisit: (() => void) | null = null;

  const session = () => local ?? getSession();
  const nameOr = (input: HTMLInputElement, fallback: string) => cleanText(input.value, MAX_NAME) ?? fallback;

  const showCode = (code: string | null) => {
    ui.inviteCode.classList.toggle('is-pending', code === null);
    ui.inviteCode.setAttribute('aria-label', code ? `Room code ${code.split('').join(' ')}` : 'Creating room code');
    ui.codeButton.setAttribute('aria-label', code ? `Copy room code ${code.split('').join(' ')}` : 'Creating room code');
    ui.inviteCode.replaceChildren(
      ...Array.from({ length: 6 }, (_, i) => {
        const tile = document.createElement('span');
        tile.textContent = code?.[i] ?? '';
        tile.setAttribute('aria-hidden', 'true');
        return tile;
      }),
    );
    const ready = code !== null;
    ui.copyButtons.forEach((button) => {
      button.disabled = !ready;
    });
    ui.copyStatus.textContent = '';
  };

  const setPlayMode = (mode: 'local' | 'live') => {
    root.querySelectorAll<HTMLButtonElement>('[data-play-mode]').forEach((button) => {
      const on = button.dataset.playMode === mode;
      button.classList.toggle('is-selected', on);
      button.setAttribute('aria-checked', String(on));
      button.tabIndex = on ? 0 : -1;
    });
    root.querySelectorAll<HTMLElement>('[data-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.panel !== mode;
    });
    const names = root.querySelector<HTMLElement>('[data-names]');
    const partnerField = root.querySelector<HTMLElement>('[data-partner-field]');
    names?.classList.toggle('is-pair', mode === 'local');
    if (partnerField) partnerField.hidden = mode !== 'local';
  };

  const formatCodeInput = (input: HTMLInputElement) => {
    const start = input.selectionStart;
    const next = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (input.value !== next) {
      input.value = next;
      if (start !== null) input.setSelectionRange(next.length, next.length);
    }
  };

  const copyValue = async (value: string, button: HTMLButtonElement | null, done: string) => {
    if (!value) return;
    const idle = button?.dataset.idle;
    try {
      await navigator.clipboard.writeText(value);
      ui.copyStatus.textContent = done;
      if (button && idle) {
        button.textContent = done;
        button.classList.add('is-done');
        window.setTimeout(() => {
          button.textContent = idle;
          button.classList.remove('is-done');
        }, 2000);
      }
    } catch {
      ui.inviteLink.classList.remove('visually-hidden');
      ui.inviteLink.focus();
      ui.inviteLink.select();
      ui.copyStatus.textContent = 'Press Command or Ctrl+C to copy';
    }
  };

  const syncPlayShell = () => {
    const mobile = matchMedia('(max-width: 1079px)').matches;
    const active = !ui.area.hidden && mobile;
    document.documentElement.classList.toggle('is-playing', active);
    if (!active) {
      document.documentElement.style.removeProperty('--play-top');
      return;
    }
    const header = document.querySelector('.site-header');
    const top = header instanceof HTMLElement ? Math.round(header.getBoundingClientRect().height) : 65;
    document.documentElement.style.setProperty('--play-top', `${top}px`);
    window.scrollTo(0, 0);
  };

  const fitMobileBoards = () => {
    const squares = [...ui.stage.querySelectorAll<HTMLElement>('.ck-board, .ttt-board, .db-board, .mm-board, .tap-pad, .tap-start, .bs-board')];
    for (const board of squares) {
      board.style.removeProperty('width');
      board.style.removeProperty('height');
    }
    if (!document.documentElement.classList.contains('is-playing')) return;
    const stageBox = ui.stage.getBoundingClientRect();
    if (stageBox.height < 80 || stageBox.width < 80) return;
    const gap = 8;
    let reserved = 0;
    for (const child of ui.stage.children) {
      if (!(child instanceof HTMLElement) || child.hidden) continue;
      if (child.matches('.ck-board, .ttt-board, .db-board, .mm-board, .tap-pad, .tap-start, .bs-pair, .bs-board')) continue;
      reserved += child.getBoundingClientRect().height + gap;
    }
    const size = Math.floor(Math.min(stageBox.width, Math.max(140, stageBox.height - reserved)));
    const pair = ui.stage.querySelector<HTMLElement>('.bs-pair:not(.bs-pair--pass)');
    if (pair) {
      const boards = [...pair.querySelectorAll<HTMLElement>('.bs-board')];
      const each = Math.floor(Math.min(stageBox.width, Math.max(120, (stageBox.height - reserved - gap) / Math.max(1, boards.length))));
      for (const board of boards) {
        board.style.width = `${Math.min(each, stageBox.width)}px`;
        board.style.height = `${Math.min(each, stageBox.width)}px`;
      }
      return;
    }
    for (const board of squares) {
      board.style.width = `${size}px`;
      board.style.height = `${size}px`;
    }
  };

  const fitPlaySurface = () => {
    const on = document.documentElement.classList.contains('is-playing');
    zoneMobilePlay(ui.stage, on);
    fitMobileBoards();
    fitPlayBoard(ui.stage, on);
  };

  const paint = (html: string) => paintStage(ui.stage, splitStageLayout() ? html : prepareMobileStage(html));

  const show = (panel: 'lobby' | 'invite' | 'area') => {
    ui.lobby.hidden = panel !== 'lobby';
    ui.invite.hidden = panel !== 'invite';
    ui.area.hidden = panel !== 'area';
    setLocalPlayLabel(panel === 'area' && local ? ui.mode.textContent : null);
    syncPlayShell();
    fitPlaySurface();
  };

  const setError = (kind: string | null) => {
    ui.error.hidden = !kind;
    ui.error.textContent = kind ? (ERROR_COPY[kind] ?? ERROR_COPY.network!) : '';
  };

  const banner = createBanner(ui.banner);
  const setBanner = banner.set;

  let noticeTimer: ReturnType<typeof setTimeout> | undefined;
  const paintVoice = () => {
    const voice = getVoice();
    const start = root.querySelector<HTMLButtonElement>('[data-voice-start]');
    const accept = root.querySelector<HTMLButtonElement>('[data-voice-accept]');
    const decline = root.querySelector<HTMLButtonElement>('[data-voice-decline]');
    const mute = root.querySelector<HTMLButtonElement>('[data-voice-mute]');
    const end = root.querySelector<HTMLButtonElement>('[data-voice-end]');
    const status = root.querySelector<HTMLElement>('[data-voice-status]');
    if (!start || !accept || !decline || !mute || !end || !status) return;
    start.hidden = voice.phase !== 'idle' && voice.phase !== 'blocked';
    accept.hidden = voice.phase !== 'incoming';
    decline.hidden = voice.phase !== 'incoming';
    mute.hidden = voice.phase !== 'live';
    end.hidden = voice.phase !== 'live' && voice.phase !== 'calling';
    const muteLabel = voice.muted ? 'Unmute' : 'Mute';
    q<HTMLElement>(mute, '.chat__voice-label').textContent = muteLabel;
    mute.title = muteLabel;
    start.title = voice.phase === 'blocked' ? voice.detail : 'Start voice call';
    end.title = voice.phase === 'calling' ? `${voice.detail} End call` : 'End call';
    const box = q<HTMLElement>(root, '[data-voice]');
    box.dataset.phase = voice.phase;
    box.toggleAttribute('data-muted', voice.muted);
    if (status.textContent !== voice.detail) {
      clearTimeout(noticeTimer);
      const notice = voice.phase === 'idle' && voice.detail !== '';
      box.toggleAttribute('data-notice', notice);
      if (notice) noticeTimer = setTimeout(() => box.removeAttribute('data-notice'), 4000);
    }
    status.textContent = voice.detail;
  };

  const syncBarControls = () => {
    const current = session();
    const ready = current?.current() != null && canRematch(current.current());
    ui.playAgain.textContent = ready ? 'Rematch' : 'Play again';
    ui.playAgain.classList.toggle('btn--primary', ready);
  };

  const syncLeaveOrigin = () => {
    const card = ui.leaveCard;
    card.style.setProperty('--leave-w', `${ui.leave.offsetWidth}px`);
    card.style.setProperty('--leave-h', `${ui.leave.offsetHeight}px`);
    // Commit the button-sized start shape before the open transition begins.
    void getComputedStyle(card).clipPath;
  };

  const setLeaveOpen = (open: boolean) => {
    if (open) syncLeaveOrigin();
    ui.leaveCard.classList.toggle('is-open', open);
    ui.leaveCard.setAttribute('aria-hidden', open ? 'false' : 'true');
    ui.leave.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) ui.leaveCancel.focus();
    else ui.leave.focus();
  };

  const chatLog = createChatLog(ui.chatLog);
  const paintChat = () => chatLog.paint(getChat());

  const render = () => {
    const current = session();
    if (!current || !game) return;
    const state = current.current();
    clearTimeout(autoTimer);
    // Checked on render, so it also covers a partner switching the room to an adult game.
    if (isAdultGame(current.slug()) && !adultConfirmed) {
      const gateNames = current.names();
      paint(`${scoreboard(gateNames, [0, 0], current.viewer)}${ADULT_GATE}`);
      renderedSlug = null;
      fitPlaySurface();
      return;
    }
    if (state === null) {
      releaseStage(ui.stage);
      ui.stage.innerHTML = '<p class="g-status g-status--wait">Syncing with your partner…</p>';
      layoutStage(ui.stage);
      fitPlaySurface();
      return;
    }

    try {
      const activeSlug = current.slug();
      if (renderedSlug !== activeSlug) {
        preloadImages([...SEAT_AVATARS, ...(game.images ?? [])]);
        releaseStage(ui.stage);
        ui.stage.replaceChildren();
        renderedSlug = activeSlug;
      }
      paint(game.view(state, { viewer: current.viewer, names: current.names() }));
      syncBarControls();
      // Canvases measure their box, so the surface is sized before widgets start.
      fitPlaySurface();
      hydrateWidgets(ui.stage, current);
    } catch (err) {
      console.error(err);
      releaseStage(ui.stage);
      ui.stage.innerHTML = '<p class="g-status">Something went wrong displaying the game. Start a new game to continue.</p>';
      layoutStage(ui.stage);
      fitPlaySurface();
      return;
    }

    const auto = current.authoritative ? ui.stage.querySelector<HTMLElement>('[data-auto]') : null;
    if (auto?.dataset.act) {
      const action: unknown = JSON.parse(auto.dataset.act);
      const as = auto.dataset.as ? (Number(auto.dataset.as) as PlayerId) : undefined;
      autoTimer = setTimeout(() => session()?.dispatch(action, as), Number(auto.dataset.auto) || 800);
    }
  };

  const showLive = (modeLabel: string, withChat: boolean) => {
    ui.mode.textContent = modeLabel;
    ui.mode.classList.toggle('player__mode--local', !withChat);
    ui.chat.hidden = !withChat;
    ui.leave.textContent = withChat ? 'Disconnect' : 'Exit';
    ui.changeGame.value = session()?.slug() ?? slug;
    paintChat();
    setBanner(getVisit().banner);
    show('area');
    render();
  };

  const syncFromVisit = () => {
    if (local || !root.isConnected) return;
    const visit = getVisit();
    const current = getSession();
    if (!current) {
      clearTimeout(autoTimer);
      if (!ui.area.hidden || !ui.invite.hidden) show('lobby');
      return;
    }
    if (visit.waiting && !visit.connected && !visit.linked) {
      if (visit.code) {
        showCode(visit.code);
        const link = new URL(`/games/${visit.slug ?? slug}/`, location.origin);
        link.searchParams.set('join', visit.code);
        ui.inviteLink.value = link.toString();
        ui.inviteStatus.textContent = visit.banner ?? 'Waiting for your partner to join…';
        ui.copyButtons.forEach((button) => {
          button.disabled = false;
        });
      }
      show('invite');
      return;
    }
    game = getGame();
    if (!game) return;
    ui.changeGame.value = current.slug();
    paintChat();
    paintVoice();
    setBanner(visit.banner);
    ui.mode.textContent = `Playing live with ${visit.partner}`;
    ui.mode.classList.remove('player__mode--local');
    ui.chat.hidden = false;
    ui.leave.textContent = 'Disconnect';
    show('area');
    render();
  };

  const leave = () => {
    clearTimeout(autoTimer);
    stopWidgets();
    local?.dispose();
    local = null;
    game = null;
    renderedSlug = null;
    ui.changeGame.value = slug;
    setBanner(null);
    setError(null);
    disconnectVisit();
    show('lobby');
    const url = new URL(location.href);
    if (url.searchParams.has('join')) {
      url.searchParams.delete('join');
      history.replaceState(null, '', url);
    }
  };

  const guard = (task: () => Promise<void>) => async () => {
    if (busy) return;
    busy = true;
    setError(null);
    try {
      await task();
    } catch (err) {
      console.error(err);
      const kind = err instanceof VisitReject ? err.reason : err instanceof RoomError ? err.kind : 'network';
      setError(kind);
      if (!getSession()) show('lobby');
    } finally {
      busy = false;
    }
  };

  const startLocal = guard(async () => {
    disconnectVisit();
    game = await GAME_LOADERS[slug]();
    local = createLocalSession(
      game,
      [nameOr(ui.name, DEFAULT_PLAYER_NAMES[0]), nameOr(ui.partnerName, DEFAULT_PLAYER_NAMES[1])],
      cryptoRng,
      slug,
    );
    local.subscribe(render);
    showLive('Pass & play on this device', false);
  });

  const startHost = guard(async () => {
    local = null;
    game = await GAME_LOADERS[slug]();
    ui.inviteStatus.textContent = 'Creating a private room…';
    showCode(null);
    ui.inviteLink.value = '';
    show('invite');
    ui.invite.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const code = await hostVisit(slug, game, nameOr(ui.name, FALLBACK_NAME));
    const link = new URL(`/games/${slug}/`, location.origin);
    link.searchParams.set('join', code);
    showCode(code);
    ui.inviteLink.value = link.toString();
    ui.inviteStatus.textContent = 'Waiting for your partner to join…';
  });

  const startGuest = (rawCode: string) =>
    guard(async () => {
      const parsed = parseRoomCode(rawCode);
      if (!parsed) throw new RoomError('not-found');
      if (parsed.game !== slug && !getVisit().connected) {
        location.assign(`/games/${parsed.game}/?join=${parsed.code}`);
        return;
      }
      const joinButton = ui.joinForm.querySelector<HTMLButtonElement>('button')!;
      const joinLabel = joinButton.textContent;
      joinButton.textContent = 'Connecting…';
      joinButton.disabled = true;
      try {
        await joinVisit(parsed.code, parsed.game, nameOr(ui.name, FALLBACK_NAME));
      } finally {
        joinButton.textContent = joinLabel;
        joinButton.disabled = parseRoomCode(joinInput.value) === null;
      }
      game = getGame();
      if (getSession()) showLive(`Playing live with ${getVisit().partner}`, true);
    })();

  const resume = async () => {
    const visit = getVisit();
    if (!visit.role) return;
    if (visit.connected && visit.slug !== slug) await followGame(slug);
    game = getGame();
    syncFromVisit();
  };

  stopVisit = subscribeVisit(() => syncFromVisit());
  const stopVoice = subscribeVoice(() => paintVoice());
  paintVoice();

  const modeButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-play-mode]')];
  modeButtons.forEach((button, index) => {
    button.addEventListener('click', () => setPlayMode(button.dataset.playMode === 'local' ? 'local' : 'live'));
    button.addEventListener('keydown', (event) => {
      const next = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (!next) return;
      event.preventDefault();
      const target = modeButtons[(index + next + modeButtons.length) % modeButtons.length]!;
      setPlayMode(target.dataset.playMode === 'local' ? 'local' : 'live');
      target.focus();
    });
  });
  setPlayMode('live');

  q<HTMLButtonElement>(root, '[data-start-local]').addEventListener('click', () => void startLocal());
  q<HTMLButtonElement>(root, '[data-start-host]').addEventListener('click', () => void startHost());
  q<HTMLButtonElement>(root, '[data-cancel-invite]').addEventListener('click', leave);
  ui.leave.addEventListener('click', () => setLeaveOpen(true));
  ui.leaveCancel.addEventListener('click', () => setLeaveOpen(false));
  ui.leaveConfirm.addEventListener('click', () => {
    setLeaveOpen(false);
    leave();
  });
  ui.leaveCard.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setLeaveOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!ui.leaveCard.classList.contains('is-open')) return;
    const target = event.target instanceof Node ? event.target : null;
    if (target && !ui.leave.closest('.player__leave-anchor')?.contains(target)) setLeaveOpen(false);
  });
  ui.playAgain.addEventListener('click', () => {
    const current = session();
    if (!current) return;
    const state = current.current();
    if (canRematch(state)) {
      const as: PlayerId = current.viewer === 'both' ? 0 : current.viewer;
      current.dispatch({ type: 'rematch' }, as);
      return;
    }
    current.restart();
  });
  ui.changeGame.onChange(() => {
    const next = ui.changeGame.value as GameSlug;
    const current = session();
    if (!current || !GAME_SLUGS.includes(next) || next === current.slug()) {
      ui.changeGame.value = current?.slug() ?? slug;
      return;
    }
    if (local) {
      void GAME_LOADERS[next]().then((loaded) => {
        if (!local) return;
        game = loaded;
        local.switchGame(next, loaded);
        ui.changeGame.value = next;
        render();
      });
      return;
    }
    void followGame(next);
  });

  const joinInput = ui.joinForm.querySelector<HTMLInputElement>('input')!;
  const joinButton = ui.joinForm.querySelector<HTMLButtonElement>('button')!;
  const syncJoin = () => {
    formatCodeInput(joinInput);
    joinButton.disabled = parseRoomCode(joinInput.value) === null;
  };
  joinInput.addEventListener('input', syncJoin);
  syncJoin();
  ui.joinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    syncJoin();
    if (!joinButton.disabled) void startGuest(joinInput.value);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-copy-code]').forEach((button) => {
    button.addEventListener('click', () => {
      const code = ui.inviteCode.textContent?.replace(/\s/g, '') ?? '';
      void copyValue(code, button.dataset.idle ? button : null, 'Code copied');
    });
  });
  q<HTMLButtonElement>(root, '[data-copy-link]').addEventListener('click', (e) => {
    void copyValue(ui.inviteLink.value, e.currentTarget as HTMLButtonElement, 'Link copied');
  });

  const shareBtn = q<HTMLButtonElement>(root, '[data-share-link]');
  if (typeof navigator.share === 'function') {
    shareBtn.hidden = false;
    shareBtn.addEventListener('click', () => {
      const code = ui.inviteCode.textContent?.replace(/\s/g, '') ?? '';
      if (!code || !ui.inviteLink.value) return;
      void navigator
        .share({
          title: `Play ${root.dataset.title ?? 'a game'} with me on PlayBae`,
          text: `Join my game with code ${code}`,
          url: ui.inviteLink.value,
        })
        .catch(() => {});
    });
  }

  bindWidgets(ui.stage, () => session());
  if (slug === 'music-box' && location.hash.startsWith('#tune=')) {
    void import('./keepsake').then((mod) => mod.mountSharedTune(root));
  }

  ui.stage.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('[data-adult-ok]')) {
      adultConfirmed = true;
      render();
      return;
    }
    if (target?.closest(`[${RESTART_ATTR}]`)) {
      session()?.restart();
      return;
    }
    const el = target?.closest<HTMLElement>('[data-act]');
    if (!el || !session() || (el as HTMLButtonElement).disabled || el.hasAttribute('data-auto')) return;
    session()?.dispatch(JSON.parse(el.dataset.act!), el.dataset.as ? (Number(el.dataset.as) as PlayerId) : undefined);
    // A shared phone reuses the same buttons for the next player. Leaving focus
    // or a stuck hover on the tapped card would show what the first player picked.
    const active = document.activeElement;
    if (session()?.viewer === 'both' && active instanceof HTMLElement && ui.stage.contains(active)) active.blur();
  });

  ui.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = ui.chatForm.querySelector<HTMLInputElement>('input')!;
    const text = cleanText(input.value, MAX_CHAT);
    if (!text || !getSession()) return;
    sendVisitChat(text);
    input.value = '';
  });

  root.querySelectorAll<HTMLButtonElement>('[data-react]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (!getSession()) return;
      sendVisitChat(btn.dataset.react!);
    }),
  );

  root.querySelector('[data-voice-start]')?.addEventListener('click', () => void startVoice());
  root.querySelector('[data-voice-accept]')?.addEventListener('click', () => void acceptVoice());
  root.querySelector('[data-voice-decline]')?.addEventListener('click', () => declineVoice());
  root.querySelector('[data-voice-mute]')?.addEventListener('click', () => toggleMute());
  root.querySelector('[data-voice-end]')?.addEventListener('click', () => endVoice());

  const onViewportChange = () => {
    syncPlayShell();
    const current = session();
    if (!current) return;
    fitPlaySurface();
    hydrateWidgets(ui.stage, current);
  };
  matchMedia('(min-width: 1080px)').addEventListener('change', () => {
    syncPlayShell();
    if (!session()) return;
    releaseStage(ui.stage);
    ui.stage.replaceChildren();
    stopWidgets();
    render();
    paintChat();
  });
  window.addEventListener('resize', onViewportChange);

  const joinCode = new URL(location.href).searchParams.get('join');
  let warmTimer: ReturnType<typeof setTimeout> | undefined;
  void restoreVisit().then(() => {
    if (getVisit().role) void resume();
    else if (joinCode) void startGuest(joinCode);
    else if (!isAdultGame(slug) && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) {
      warmTimer = setTimeout(() => {
        if (!root.isConnected || session() || busy) return;
        GAME_LOADERS[slug]().catch(() => undefined);
      }, 600);
    }
  });

  document.addEventListener('astro:before-swap', () => {
    clearTimeout(autoTimer);
    stopWidgets();
    stopVisit?.();
    stopVoice();
    setLocalPlayLabel(null);
    document.documentElement.classList.remove('is-playing');
    document.documentElement.style.removeProperty('--play-top');
    window.removeEventListener('resize', onViewportChange);
    ui.changeGame.destroy();
    chatLog.destroy();
    clearTimeout(noticeTimer);
    clearTimeout(warmTimer);
    banner.destroy();
  }, { once: true });
}

export function mountPlayers(): void {
  document.querySelectorAll<HTMLElement>('[data-player]').forEach(mount);
}
