import {
  DOT_COUNTDOWN_MS,
  DOT_FLASH_MS,
  generateTrackFlight,
  positionAt,
  type TrackFlight,
} from '../perceptle-track';
import type { PlayerId } from '../../games/types';
import type { GameSession } from '../multiplayer/session';

/**
 * Games whose interaction is continuous (a tap clock, a drawing pad, etc.)
 * cannot live entirely inside the string view. The view marks the widget; this
 * module drives it and dispatches the resulting action.
 */

let tapTimer = 0;
let drawing = false;
let senseKey = '';
let senseTimer = 0;
let senseFrame = 0;
let beatTimes: number[] = [];
let angleValue = 0;
let slideValue = 500;
let beatCtx: AudioContext | null = null;
let keepsake: Promise<typeof import('./keepsake')> | null = null;
const keepsakeStages = new WeakSet<HTMLElement>();

const loadKeepsake = () => (keepsake ??= import('./keepsake'));

function hydrateKeepsake(stage: HTMLElement): void {
  if (!keepsake && !stage.querySelector('.ks-board')) return;
  void loadKeepsake().then((mod) => {
    if (!keepsakeStages.has(stage)) {
      keepsakeStages.add(stage);
      mod.bindKeepsake(stage);
    }
    mod.hydrateKeepsake(stage);
  });
}

export function stopWidgets(): void {
  void keepsake?.then((mod) => mod.stopKeepsake());
  window.clearInterval(tapTimer);
  tapTimer = 0;
  drawing = false;
  senseKey = '';
  window.clearTimeout(senseTimer);
  senseTimer = 0;
  cancelAnimationFrame(senseFrame);
  senseFrame = 0;
  beatTimes = [];
}

export function hydrateWidgets(stage: HTMLElement, session: GameSession): void {
  const canvas = stage.querySelector<HTMLCanvasElement>('[data-draw]');
  if (canvas && !drawing) {
    fitDrawCanvas(canvas);
    paintDrawing(canvas);
  }

  const pad = stage.querySelector<HTMLButtonElement>('[data-tap-pad]');
  if (!pad && tapTimer) {
    window.clearInterval(tapTimer);
    tapTimer = 0;
  }
  hydrateSense(stage, session);
  hydrateKeepsake(stage);
}

const DOT_PALETTE = ['#ff5c5c', '#5cadff', '#58e87a', '#ffd24a', '#c77dff', '#ff9f43'];

function fitDrawCanvas(canvas: HTMLCanvasElement): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(canvas.getBoundingClientRect().width) || Number(canvas.getAttribute('width')) || 640);
  const h = Math.max(1, Math.round(canvas.getBoundingClientRect().height) || Number(canvas.getAttribute('height')) || 420);
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas.dataset.drawW = String(w);
  canvas.dataset.drawH = String(h);
}

function drawSpace(canvas: HTMLCanvasElement): { w: number; h: number } {
  return {
    w: Number(canvas.dataset.drawW) || canvas.getBoundingClientRect().width || 640,
    h: Number(canvas.dataset.drawH) || canvas.getBoundingClientRect().height || 420,
  };
}

function paintDrawing(canvas: HTMLCanvasElement): void {
  fitDrawCanvas(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { w, h } = drawSpace(canvas);
  let strokes: Array<{ points: number[] }> = [];
  try {
    strokes = JSON.parse(canvas.dataset.strokes || '[]') as Array<{ points: number[] }>;
  } catch {
    strokes = [];
  }
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f7f4ea';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1a1f12';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    if (stroke.points.length < 4) continue;
    ctx.beginPath();
    ctx.moveTo((stroke.points[0]! / 1000) * w, (stroke.points[1]! / 1000) * h);
    for (let i = 2; i < stroke.points.length; i += 2) {
      ctx.lineTo((stroke.points[i]! / 1000) * w, (stroke.points[i + 1]! / 1000) * h);
    }
    ctx.stroke();
  }
}

function seatOf(el: HTMLElement): PlayerId | undefined {
  return el.dataset.as ? (Number(el.dataset.as) as PlayerId) : undefined;
}

export function bindWidgets(stage: HTMLElement, getSession: () => GameSession | null): void {
  stage.addEventListener('click', (e) => {
    const session = getSession();
    const target = e.target instanceof Element ? e.target : null;
    if (!session || !target) return;

    const arm = target.closest<HTMLElement>('[data-tap-arm]');
    if (arm) {
      session.dispatch({ type: 'arm' }, seatOf(arm));
      return;
    }

    const lock = target.closest<HTMLButtonElement>('[data-angle-lock]');
    const dial = lock?.closest<HTMLElement>('[data-angle]');
    if (lock && dial && dial.dataset.live === '1') {
      session.dispatch({ type: 'answer', value: angleValue }, seatOf(dial));
      return;
    }

    const slideLock = target.closest<HTMLButtonElement>('[data-sense-lock]');
    const slideBoard = slideLock?.closest<HTMLElement>('[data-land], [data-split]');
    if (slideLock && slideBoard && slideBoard.dataset.live === '1' && !slideLock.disabled) {
      session.dispatch({ type: 'answer', value: slideValue }, seatOf(slideBoard));
      return;
    }

    const beat = target.closest<HTMLButtonElement>('[data-beat]');
    if (beat && beat.dataset.live === '1' && beat.dataset.ready === '1') tapBeat(beat, session);
  });

  stage.addEventListener('input', (e) => {
    const input = e.target instanceof HTMLInputElement && e.target.matches('[data-sense-slider]') ? e.target : null;
    const board = input?.closest<HTMLElement>('[data-land], [data-split]');
    if (input && board && board.dataset.live === '1') setSlide(board, Number(input.value));
  });

  stage.addEventListener('submit', (e) => {
    const form = e.target instanceof HTMLFormElement ? e.target : null;
    const session = getSession();
    if (!form || !session || !form.dataset.gameForm) return;
    e.preventDefault();
    const data = new FormData(form);
    const seat = seatOf(form);
    if (form.dataset.gameForm === 'sense') {
      const value = Number(String(data.get('value') ?? ''));
      if (!Number.isInteger(value)) return;
      const host = form.closest<HTMLElement>('[data-as]');
      session.dispatch({ type: 'answer', value }, host ? seatOf(host) : undefined);
      return;
    }
    if (form.dataset.gameForm === 'pick' || form.dataset.gameForm === 'guess') {
      const raw = String(data.get('value') ?? data.get('text') ?? '');
      if (form.querySelector('input[type="number"]')) {
        const value = Number(raw);
        if (!Number.isInteger(value)) return;
        session.dispatch({ type: form.dataset.gameForm, value }, seat);
      } else {
        const text = raw.trim();
        if (!text) return;
        session.dispatch({ type: 'guess', text }, seat);
      }
    }
  });

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const session = getSession();
    const target = e.target instanceof Element ? e.target : null;
    if (!session || !target) return;

    const pad = target.closest<HTMLButtonElement>('[data-tap-pad]:not([data-beat])');
    if (pad && pad.dataset.live !== '0') {
      e.preventDefault();
      bumpTap(pad, session);
      return;
    }

    const field = target.closest<HTMLElement>('[data-sense-field]');
    const slideBoard = field?.closest<HTMLElement>('[data-land], [data-split]');
    if (field && slideBoard && slideBoard.dataset.live === '1') {
      e.preventDefault();
      bindHorizontalSlide(e, field, field.querySelector<HTMLElement>('.sense-track') ?? field, slideBoard);
      return;
    }

    const canvas = e.target instanceof HTMLCanvasElement && e.target.matches('[data-draw]') ? e.target : null;
    if (!canvas || canvas.dataset.live !== '1' || drawing) return;
    e.preventDefault();
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    let points: number[] = [];
    const pointOf = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = Math.round(((ev.clientX - rect.left) / Math.max(1, rect.width)) * 1000);
      const y = Math.round(((ev.clientY - rect.top) / Math.max(1, rect.height)) * 1000);
      return [Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y))] as const;
    };
    const add = (ev: PointerEvent) => {
      const [cx, cy] = pointOf(ev);
      if (points.length >= 2) {
        const dx = cx - points[points.length - 2]!;
        const dy = cy - points[points.length - 1]!;
        if (dx * dx + dy * dy < 16) return;
      }
      points.push(cx, cy);
      paintLive(canvas, points);
      // A long scribble is saved as several strokes so the line never hits the cap and vanishes.
      if (points.length >= 200) {
        session.dispatch({ type: 'stroke', points }, seatOf(canvas));
        points = [cx, cy];
      }
    };
    add(e);
    const move = (ev: PointerEvent) => {
      if (!drawing) return;
      const events = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : [ev];
      for (const item of events) add(item);
    };
    const up = () => {
      if (!drawing) return;
      drawing = false;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (points.length >= 4) session.dispatch({ type: 'stroke', points }, seatOf(canvas));
      else paintDrawing(canvas);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}

function paintLive(canvas: HTMLCanvasElement, points: number[]): void {
  paintDrawing(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx || points.length < 2) return;
  const { w, h } = drawSpace(canvas);
  ctx.strokeStyle = '#1a1f12';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo((points[0]! / 1000) * w, (points[1]! / 1000) * h);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo((points[i]! / 1000) * w, (points[i + 1]! / 1000) * h);
  ctx.stroke();
}

function xAlong(el: HTMLElement, clientX: number): number {
  const rect = el.getBoundingClientRect();
  return Math.max(0, Math.min(1000, Math.round(((clientX - rect.left) / Math.max(1, rect.width)) * 1000)));
}

function setSlide(board: HTMLElement, value: number): void {
  slideValue = Math.max(0, Math.min(1000, Math.round(value)));
  const at = `${slideValue / 10}%`;
  const marker = board.querySelector<HTMLElement>('[data-sense-marker]');
  if (marker) marker.style.left = at;
  board.querySelector<HTMLElement>('.sense-track')?.style.setProperty('--at', at);
  const input = board.querySelector<HTMLInputElement>('[data-sense-slider]');
  if (input) input.value = String(slideValue);
}

function bindHorizontalSlide(start: PointerEvent, field: HTMLElement, measureEl: HTMLElement, board: HTMLElement): void {
  const move = (ev: PointerEvent) => setSlide(board, xAlong(measureEl, ev.clientX));
  const end = (ev: PointerEvent) => {
    field.removeEventListener('pointermove', move);
    field.removeEventListener('pointerup', end);
    field.removeEventListener('pointercancel', end);
    try {
      field.releasePointerCapture(ev.pointerId);
    } catch {}
  };
  field.setPointerCapture(start.pointerId);
  move(start);
  field.addEventListener('pointermove', move);
  field.addEventListener('pointerup', end);
  field.addEventListener('pointercancel', end);
}

function bumpTap(pad: HTMLButtonElement, session: GameSession): void {
  if (pad.dataset.running === '1') {
    const count = pad.querySelector('[data-tap-count]');
    if (count) count.textContent = String(Number(count.textContent || '0') + 1);
    return;
  }
  startTapRound(pad, session);
}

function startTapRound(pad: HTMLButtonElement, session: GameSession): void {
  pad.dataset.running = '1';
  const countEl = pad.querySelector('[data-tap-count]');
  const leftEl = pad.querySelector('[data-tap-left]');
  if (countEl) countEl.textContent = '1';
  const ends = performance.now() + (Number(pad.dataset.ms) || 10_000);
  window.clearInterval(tapTimer);
  tapTimer = window.setInterval(() => {
    const left = Math.max(0, ends - performance.now());
    if (leftEl) leftEl.textContent = `${(left / 1000).toFixed(1)}s`;
    if (left > 0) return;
    window.clearInterval(tapTimer);
    tapTimer = 0;
    const taps = Number(countEl?.textContent || '0');
    session.dispatch({ type: 'report', taps }, seatOf(pad));
  }, 100);
}

function hydrateSense(stage: HTMLElement, session: GameSession): void {
  const dots = stage.querySelector<HTMLElement>('[data-dots]');
  const land = stage.querySelector<HTMLElement>('[data-land]');
  const angle = stage.querySelector<HTMLElement>('[data-angle]');
  const beat = stage.querySelector<HTMLElement>('[data-beat]');
  const split = stage.querySelector<HTMLElement>('[data-split]');
  const key = dots?.dataset.key || land?.dataset.key || angle?.dataset.key || beat?.dataset.key || split?.dataset.key || '';
  if (!key) {
    senseKey = '';
    return;
  }
  if (key === senseKey) {
    const slider = land ?? split;
    if (slider?.dataset.live === '1') setSlide(slider, slideValue);
    return;
  }
  senseKey = key;
  window.clearTimeout(senseTimer);
  cancelAnimationFrame(senseFrame);
  beatTimes = [];
  if (dots) runDots(dots);
  if (land) runLand(land);
  if (split?.dataset.live === '1') setSlide(split, 500);
  if (angle) runAngle(angle);
  if (beat) runBeat(beat, session);
}

function paintDotField(canvas: HTMLCanvasElement, spots: Array<[number, number, number]>): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const box = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(box.width) || 800);
  const h = Math.max(1, Math.round(box.height) || 500);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#12160c';
  ctx.fillRect(0, 0, w, h);
  if (!spots.length) return;

  const r = Math.max(5, Math.min(14, Math.sqrt((w * h) / (spots.length * 12))));
  const pad = r + 4;
  const balls = spots.map(([x, y, ci]) => ({
    x: pad + ((x - 48) / 904) * (w - pad * 2),
    y: pad + ((y - 48) / 904) * (h - pad * 2),
    color: DOT_PALETTE[ci % DOT_PALETTE.length]!,
  }));
  const gap = r * 2.15;
  for (let pass = 0; pass < 12; pass++) {
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]!;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= gap) continue;
        const push = (gap - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
      a.x = Math.max(pad, Math.min(w - pad, a.x));
      a.y = Math.max(pad, Math.min(h - pad, a.y));
    }
  }
  for (const { x, y, color } of balls) {
    const shade = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
    shade.addColorStop(0, '#ffffff');
    shade.addColorStop(0.28, color);
    shade.addColorStop(1, color);
    ctx.fillStyle = 'rgb(0 0 0 / 35%)';
    ctx.beginPath();
    ctx.arc(x + r * 0.12, y + r * 0.18, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    const rim = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.4, x, y, r);
    rim.addColorStop(0, 'rgb(0 0 0 / 0%)');
    rim.addColorStop(1, 'rgb(0 0 0 / 38%)');
    ctx.fillStyle = rim;
    ctx.fill();
  }
}

function holdAnswer(form: HTMLFormElement, held: boolean): void {
  form.classList.toggle('is-held', held);
  form.inert = held;
}

function runDots(board: HTMLElement): void {
  const canvas = board.querySelector<HTMLCanvasElement>('canvas');
  const form = board.querySelector<HTMLFormElement>('form');
  const countdown = board.querySelector<HTMLElement>('[data-dots-countdown]');
  const progress = board.querySelector<HTMLElement>('[data-dots-progress]');
  const bar = progress?.querySelector('span');
  if (!canvas || !form) return;
  let spots: Array<[number, number, number]> = [];
  try {
    spots = JSON.parse(board.dataset.spots || '[]') as Array<[number, number, number]>;
  } catch {
    spots = [];
  }
  if (progress) progress.hidden = true;
  if (countdown) countdown.textContent = '';
  paintDotField(canvas, []);
  if (board.dataset.live !== '1') {
    paintDotField(canvas, spots);
    form.hidden = true;
    return;
  }
  holdAnswer(form, true);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flashMs = reduceMotion ? 1200 : DOT_FLASH_MS;
  const countdownMs = reduceMotion ? 0 : DOT_COUNTDOWN_MS;

  const beginFlash = () => {
    if (countdown) countdown.textContent = '';
    paintDotField(canvas, spots);
    if (progress && bar) {
      progress.hidden = false;
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(1)';
      requestAnimationFrame(() => {
        bar.style.transition = `transform ${flashMs}ms linear`;
        bar.style.transform = 'scaleX(0)';
      });
    }
    senseTimer = window.setTimeout(() => {
      paintDotField(canvas, []);
      if (progress) progress.hidden = true;
      holdAnswer(form, false);
      if (window.matchMedia('(hover: hover)').matches) form.querySelector('input')?.focus();
    }, flashMs);
  };

  if (countdownMs === 0) {
    beginFlash();
    return;
  }
  const ends = performance.now() + countdownMs;
  const tick = () => {
    const left = ends - performance.now();
    const step = Math.ceil(left / 1000);
    if (countdown) countdown.textContent = step > 0 ? String(step) : '';
    if (left > 0) senseTimer = window.setTimeout(tick, 120);
    else beginFlash();
  };
  tick();
}

function runLand(board: HTMLElement): void {
  const sky = board.querySelector<HTMLElement>('[data-land-sky]');
  const hint = board.querySelector<HTMLElement>('[data-land-hint]');
  const lock = board.querySelector<HTMLButtonElement>('[data-sense-lock]');
  const ball = sky?.querySelector<HTMLElement>('.sense-ball');
  if (!sky || !ball) return;
  let flight: TrackFlight = generateTrackFlight(Math.random);
  try {
    flight = JSON.parse(board.dataset.flight || '') as TrackFlight;
  } catch {}
  ball.hidden = false;
  ball.style.left = `${(flight.x0 / 1000) * 100}%`;
  ball.style.bottom = '0%';
  ball.style.top = 'auto';
  if (board.dataset.live !== '1') return;
  setSlide(board, 500);
  if (lock) lock.disabled = true;
  const started = performance.now();
  const tick = (now: number) => {
    const tSec = (now - started) / 1000;
    const { x, y } = positionAt(flight, tSec);
    const lift = flight.peakY > 0 ? (y / flight.peakY) * 88 : 0;
    ball.style.left = `${(x / 1000) * 100}%`;
    ball.style.bottom = `${lift}%`;
    ball.hidden = tSec >= flight.hideAt;
    if (tSec < flight.tLand + 0.2) {
      senseFrame = requestAnimationFrame(tick);
      return;
    }
    if (lock) lock.disabled = false;
    if (hint) hint.textContent = 'Slide the marker to where it lands';
  };
  senseFrame = requestAnimationFrame(tick);
}

function runAngle(board: HTMLElement): void {
  const dial = board.querySelector<HTMLElement>('[data-angle-dial]');
  const arm = board.querySelector<HTMLElement>('[data-angle-arm]');
  if (!dial || !arm) return;
  angleValue = 0;
  arm.style.transform = `rotate(${-Math.max(0, Number(board.dataset.value) || 0)}deg)`;
  if (board.dataset.live !== '1') return;
  const setFrom = (ev: PointerEvent) => {
    const rect = dial.getBoundingClientRect();
    const dx = ev.clientX - (rect.left + rect.width / 2);
    const dy = ev.clientY - (rect.top + rect.height / 2);
    const deg = Math.round((Math.atan2(-dy, dx) * 180) / Math.PI);
    angleValue = Math.max(0, Math.min(180, deg < 0 ? 0 : deg));
    arm.style.transform = `rotate(${-angleValue}deg)`;
  };
  dial.onpointerdown = (ev) => {
    dial.setPointerCapture(ev.pointerId);
    setFrom(ev);
  };
  dial.onpointermove = (ev) => {
    if (ev.buttons) setFrom(ev);
  };
}

function runBeat(board: HTMLElement, session: GameSession): void {
  const label = board.querySelector<HTMLElement>('[data-beat-label]');
  const count = board.querySelector<HTMLElement>('[data-beat-count]');
  const gap = Number(board.dataset.gap) || 500;
  board.dataset.ready = '0';
  beatTimes = [];
  if (label) label.textContent = 'Listen';
  if (count) count.textContent = '0 / 6';
  if (board.dataset.live !== '1') return;
  let played = 0;
  const click = () => {
    beep();
    played += 1;
    if (played < 4) senseTimer = window.setTimeout(click, gap);
    else {
      board.dataset.ready = '1';
      if (label) label.textContent = 'Tap';
    }
  };
  senseTimer = window.setTimeout(click, 350);
  void session;
}

function tapBeat(board: HTMLButtonElement, session: GameSession): void {
  beatTimes.push(performance.now());
  const count = board.querySelector<HTMLElement>('[data-beat-count]');
  if (count) count.textContent = `${beatTimes.length} / 6`;
  beep();
  if (beatTimes.length < 6) return;
  const gaps = beatTimes.slice(1).map((time, i) => time - beatTimes[i]!);
  const avg = Math.round(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length);
  session.dispatch({ type: 'answer', value: Math.max(120, Math.min(2000, avg)) }, seatOf(board));
}

function beep(): void {
  const Ctor = window.AudioContext;
  if (!Ctor) return;
  beatCtx ??= new Ctor();
  if (beatCtx.state === 'suspended') void beatCtx.resume();
  const osc = beatCtx.createOscillator();
  const gain = beatCtx.createGain();
  osc.frequency.value = 880;
  gain.gain.value = 0.05;
  osc.connect(gain);
  gain.connect(beatCtx.destination);
  osc.start();
  osc.stop(beatCtx.currentTime + 0.06);
}
