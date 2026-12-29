import { TUNE_MOODS } from '../../data/keepsake/tunes';
import type { Keepsake } from '../../games/keepsake/shared';
import { decodeTune, isTune, MELODY_STEPS, stepSeconds, type Tune } from '../music-box';
import { audioContext, loadSamples, playTune, previewNote, renderTune, stopTune } from './music-box-audio';

const TONES: Record<string, [string, string]> = {
  moon: ['#4b32d6', '#1a0f5c'],
  lighthouse: ['#2873bc', '#0d2d55'],
  bakery: ['#c64e33', '#6a2218'],
  treehouse: ['#338139', '#16451c'],
  seaside: ['#0c7d8b', '#0a4a58'],
  snowglobe: ['#4c68d7', '#24306e'],
  market: ['#ce3f4f', '#7a1830'],
  hatch: ['#8449f4', '#3a1a7a'],
  music: ['#b841b7', '#5a1860'],
};

let playing: { board: HTMLElement; frame: number; label: string } | null = null;
let autoplayed = '';
let token = 0;

function readTune(board: HTMLElement): Tune | null {
  try {
    const value: unknown = JSON.parse(board.dataset.tune ?? '');
    return isTune(value) ? value : null;
  } catch {
    return null;
  }
}

function setLabel(board: HTMLElement, text: string): void {
  const label = board.querySelector('[data-tune-label]');
  if (label) label.textContent = text;
}

function clearHead(board: HTMLElement): void {
  board.querySelectorAll('.is-head').forEach((el) => el.classList.remove('is-head'));
}

export function stopKeepsake(): void {
  token += 1;
  stopTune();
  if (!playing) return;
  cancelAnimationFrame(playing.frame);
  clearHead(playing.board);
  setLabel(playing.board, playing.label);
  playing.board.classList.remove('is-playing');
  playing = null;
}

async function start(board: HTMLElement): Promise<void> {
  const tune = readTune(board);
  if (!tune) return;
  stopKeepsake();
  const mine = token;
  const label = board.querySelector('[data-tune-label]')?.textContent ?? 'Play';
  try {
    const run = await playTune(tune);
    const audio = audioContext();
    if (!run || !audio) return;
    if (mine !== token || !board.isConnected) {
      stopTune();
      return;
    }
    const step = stepSeconds(tune.mood);
    playing = { board, frame: 0, label };
    board.classList.add('is-playing');
    setLabel(board, 'Stop');
    let shown = -1;
    const tick = () => {
      if (!playing || playing.board !== board) return;
      const t = audio.currentTime - run.start;
      if (t >= run.length || !board.isConnected) {
        stopKeepsake();
        return;
      }
      const head = Math.max(0, Math.floor(t / step)) % MELODY_STEPS;
      if (head !== shown || !board.querySelector('.is-head')) {
        shown = head;
        clearHead(board);
        board.querySelectorAll(`.ks-grid--melody [data-step="${head}"], .ks-grid--bass [data-step="${head - (head % 2)}"]`).forEach((el) => el.classList.add('is-head'));
      }
      playing.frame = requestAnimationFrame(tick);
    };
    tick();
  } catch {
    setLabel(board, 'Audio unavailable');
  }
}

export function hydrateKeepsake(stage: HTMLElement): void {
  const board = stage.querySelector<HTMLElement>('[data-tune]');
  if (playing && playing.board !== board) stopKeepsake();
  if (!board) {
    autoplayed = '';
    return;
  }
  if (playing) {
    board.classList.add('is-playing');
    setLabel(board, 'Stop');
  }
  const auto = board.querySelector<HTMLElement>('[data-autoplay]')?.dataset.autoplay ?? '';
  if (auto && auto !== autoplayed) {
    autoplayed = auto;
    void start(board);
  } else if (!auto) {
    autoplayed = '';
  }
}

function flash(button: HTMLElement, text: string): void {
  const idle = button.dataset.idle ?? button.textContent ?? '';
  button.dataset.idle = idle;
  button.textContent = text;
  window.setTimeout(() => {
    button.textContent = idle;
  }, 1800);
}

async function deliver(blob: Blob, name: string, title: string): Promise<void> {
  const file = new File([blob], name, { type: blob.type });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'keepsake';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

interface CardRow {
  text: string;
  font: string;
  color: string;
  advance: number;
}

function layoutCardText(
  g: CanvasRenderingContext2D,
  card: Keepsake,
  width: number,
  font: (weight: number, size: number) => string,
  k: number,
): { rows: CardRow[]; height: number } {
  const rows: CardRow[] = [];
  const block = (text: string, weight: number, size: number, lead: number, color: string, inset: number, after: number) => {
    const f = font(weight, Math.round(size * k));
    g.font = f;
    const lines = wrap(g, text, width - inset);
    lines.forEach((line, i) => {
      rows.push({ text: line, font: f, color, advance: (lead + (i === lines.length - 1 ? after : 0)) * k });
    });
  };
  block(card.title, 800, 84, 96, '#ffffff', 160, 14);
  block(card.subtitle, 600, 42, 56, 'rgba(255,255,255,0.75)', 160, 30);
  for (const entry of card.lines) block(entry, 500, 40, 54, '#ffffff', 200, 18);
  return { rows, height: rows.reduce((sum, row) => sum + row.advance, 0) };
}

async function drawCard(card: Keepsake): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const [top, bottom] = TONES[card.tone] ?? TONES.music!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, top);
  bg.addColorStop(1, bottom);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const font = (weight: number, size: number) => `${weight} ${size}px "Figtree Variable", system-ui, sans-serif`;
  g.textAlign = 'center';

  const img = card.art ? await loadImage(card.art) : null;
  g.fillStyle = '#cffd51';
  g.font = font(800, 40);
  g.fillText(card.game, W / 2, 150);

  const contentTop = 200;
  const floor = H - 150;
  const minArt = 280;
  const artGap = 40;
  const available = floor - contentTop - (img ? minArt + artGap : 0);

  let text = layoutCardText(g, card, W, font, 1);
  for (let k = 0.95; text.height > available && k > 0.6; k -= 0.05) text = layoutCardText(g, card, W, font, k);

  let artH = 0;
  let artW = 0;
  if (img) {
    const room = Math.min(560, floor - contentTop - artGap - text.height);
    const scale = Math.min((W - 200) / img.width, room / img.height);
    artW = img.width * scale;
    artH = img.height * scale;
  }
  let y = contentTop + Math.max(0, (floor - contentTop - (img ? artH + artGap : 0) - text.height) / 2);
  if (img) {
    g.save();
    g.beginPath();
    g.roundRect((W - artW) / 2, y, artW, artH, 40);
    g.clip();
    g.drawImage(img, (W - artW) / 2, y, artW, artH);
    g.restore();
    y += artH + artGap;
  }
  g.textBaseline = 'top';
  for (const row of text.rows) {
    g.fillStyle = row.color;
    g.font = row.font;
    g.fillText(row.text, W / 2, y);
    y += row.advance;
  }
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#cffd51';
  g.font = font(800, 36);
  g.fillText('playbae.online', W / 2, H - 80);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw card'))), 'image/png'));
}

async function shareLink(button: HTMLElement, board: HTMLElement): Promise<void> {
  const tune = readTune(board);
  if (!tune) return;
  const url = new URL('/games/music-box/', location.origin);
  url.hash = `tune=${button.dataset.tuneLink}`;
  const title = TUNE_MOODS[tune.mood]!.titles[tune.title]!;
  if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text: `Listen to our song “${title}”`, url: url.toString() });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url.toString());
    flash(button, 'Link copied');
  } catch {
    flash(button, 'Could not copy');
  }
}

export function bindKeepsake(root: HTMLElement): void {
  // Capture runs before the stage dispatches the note action.
  root.addEventListener(
    'click',
    (e) => {
      const note = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-note]') : null;
      const board = note?.closest<HTMLElement>('[data-tune]');
      const tune = board ? readTune(board) : null;
      if (!note || !tune || note.getAttribute('aria-pressed') === 'true') return;
      const [part, row] = note.dataset.note!.split(':') as ['melody' | 'bass', string];
      previewNote(tune.mood, part, Number(row));
    },
    true,
  );
  root.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const save = target.closest<HTMLButtonElement>('[data-keepsake]');
    if (save) {
      const card = JSON.parse(save.dataset.keepsake!) as Keepsake;
      save.disabled = true;
      void drawCard(card)
        .then((blob) => deliver(blob, `playbae-${slug(card.game)}.png`, card.title))
        .then(() => flash(save, 'Saved'))
        .catch(() => flash(save, 'Could not save'))
        .finally(() => (save.disabled = false));
      return;
    }

    const board = target.closest<HTMLElement>('[data-tune]');
    if (!board) return;
    const tune = readTune(board);
    if (!tune) return;

    if (target.closest('[data-tune-play]')) {
      if (playing?.board === board) stopKeepsake();
      else void start(board);
      return;
    }
    const audio = target.closest<HTMLButtonElement>('[data-tune-save]');
    if (audio) {
      const title = TUNE_MOODS[tune.mood]!.titles[tune.title]!;
      audio.disabled = true;
      void renderTune(tune)
        .then((blob) => deliver(blob, `${slug(title)}.wav`, title))
        .then(() => flash(audio, 'Saved'))
        .catch(() => flash(audio, 'Could not save'))
        .finally(() => (audio.disabled = false));
      return;
    }
    const link = target.closest<HTMLButtonElement>('[data-tune-link]');
    if (link) void shareLink(link, board);
  });

  // Warm the samples on the first touch so the first note is not late.
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target instanceof Element && e.target.closest('[data-tune], .ks-mood')) void loadSamples().catch(() => {});
    },
    { passive: true },
  );
}

export function mountSharedTune(player: HTMLElement): void {
  const match = /^#tune=([0-9x]+)$/.exec(location.hash);
  const tune = match ? decodeTune(match[1]!) : null;
  const lobby = player.querySelector('[data-lobby]');
  if (!tune || !lobby || player.querySelector('[data-shared-tune]')) return;
  const mood = TUNE_MOODS[tune.mood]!;
  const box = document.createElement('section');
  box.className = 'ks-board ks-board--music ks-shared';
  box.dataset.sharedTune = '';
  box.dataset.tune = JSON.stringify(tune);
  const tag = document.createElement('p');
  tag.className = 'ks-tag';
  tag.textContent = `A song for you · ${mood.title}`;
  const title = document.createElement('h3');
  title.textContent = mood.titles[tune.title]!;
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'btn btn--primary ks-play';
  play.dataset.tunePlay = '';
  const label = document.createElement('span');
  label.dataset.tuneLabel = '';
  label.textContent = 'Play song';
  play.append(label);
  box.append(tag, title, play);
  lobby.prepend(box);
  bindKeepsake(box);
}
