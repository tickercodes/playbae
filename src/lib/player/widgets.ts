import type { PlayerId } from '../../games/types';
import type { GameSession } from '../multiplayer/session';

/**
 * Games whose interaction is continuous (a moving dart pointer, a tap clock,
 * a drawing pad) cannot live entirely inside the string view. The view marks
 * the widget; this module drives it and dispatches the resulting action.
 */

let dartFrame = 0;
let dartX = 0.5;
let dartDir = 1;
let tapTimer = 0;
let drawing = false;
let senseKey = '';
let senseTimer = 0;
let senseFrame = 0;
let beatTimes: number[] = [];
let angleValue = 0;
let beatCtx: AudioContext | null = null;

export function stopWidgets(): void {
  cancelAnimationFrame(dartFrame);
  dartFrame = 0;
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
  const board = stage.querySelector<HTMLButtonElement>('[data-darts]');
  if (board) runDarts(board);
  else {
    cancelAnimationFrame(dartFrame);
    dartFrame = 0;
  }

  const canvas = stage.querySelector<HTMLCanvasElement>('[data-draw]');
  if (canvas && !drawing) paintDrawing(canvas);

  const pad = stage.querySelector<HTMLButtonElement>('[data-tap-pad]');
  if (!pad && tapTimer) {
    window.clearInterval(tapTimer);
    tapTimer = 0;
  }
  hydrateSense(stage, session);
}

function runDarts(board: HTMLButtonElement): void {
  const pointer = board.querySelector<HTMLElement>('[data-dart-pointer]');
  if (!pointer) return;
  const speed = Number(board.dataset.speed) || 0.4;
  const live = board.dataset.live === '1' && !board.disabled;
  cancelAnimationFrame(dartFrame);
  if (!live || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dartX = 0.5;
    pointer.style.left = '50%';
    return;
  }
  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    dartX += dartDir * speed * dt;
    if (dartX >= 0.98) {
      dartX = 0.98;
      dartDir = -1;
    } else if (dartX <= 0.02) {
      dartX = 0.02;
      dartDir = 1;
    }
    pointer.style.left = `${dartX * 100}%`;
    dartFrame = requestAnimationFrame(tick);
  };
  dartFrame = requestAnimationFrame(tick);
}

function paintDrawing(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let strokes: Array<{ points: number[] }> = [];
  try {
    strokes = JSON.parse(canvas.dataset.strokes || '[]') as Array<{ points: number[] }>;
  } catch {
    strokes = [];
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f7f4ea';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#1a1f12';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    if (stroke.points.length < 4) continue;
    ctx.beginPath();
    ctx.moveTo((stroke.points[0]! / 1000) * canvas.width, (stroke.points[1]! / 1000) * canvas.height);
    for (let i = 2; i < stroke.points.length; i += 2) {
      ctx.lineTo((stroke.points[i]! / 1000) * canvas.width, (stroke.points[i + 1]! / 1000) * canvas.height);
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

    const dart = target.closest<HTMLButtonElement>('[data-darts]');
    if (dart && dart.dataset.live === '1') {
      session.dispatch({ type: 'throw', x: Number(dartX.toFixed(4)) }, seatOf(dart));
      return;
    }

    const arm = target.closest<HTMLElement>('[data-tap-arm]');
    if (arm) {
      session.dispatch({ type: 'arm' }, seatOf(arm));
      return;
    }

    const pad = target.closest<HTMLButtonElement>('[data-tap-pad]:not([data-beat])');
    if (pad) startTapRound(pad, session);

    const land = target.closest<HTMLButtonElement>('[data-land]');
    if (land && land.dataset.live === '1' && land.dataset.ready === '1') {
      const rect = land.getBoundingClientRect();
      const value = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 1000);
      session.dispatch({ type: 'answer', value: Math.max(0, Math.min(1000, value)) }, seatOf(land));
      return;
    }

    const split = target.closest<HTMLButtonElement>('[data-split]');
    if (split && split.dataset.live === '1') {
      const rect = split.getBoundingClientRect();
      const value = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 1000);
      session.dispatch({ type: 'answer', value: Math.max(0, Math.min(1000, value)) }, seatOf(split));
      return;
    }

    const lock = target.closest<HTMLButtonElement>('[data-angle-lock]');
    const dial = lock?.closest<HTMLElement>('[data-angle]');
    if (lock && dial && dial.dataset.live === '1') {
      session.dispatch({ type: 'answer', value: angleValue }, seatOf(dial));
      return;
    }

    const beat = target.closest<HTMLButtonElement>('[data-beat]');
    if (beat && beat.dataset.live === '1' && beat.dataset.ready === '1') tapBeat(beat, session);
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
    const canvas = e.target instanceof HTMLCanvasElement && e.target.matches('[data-draw]') ? e.target : null;
    const session = getSession();
    if (!canvas || !session || canvas.dataset.live !== '1' || drawing) return;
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
  ctx.strokeStyle = '#1a1f12';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo((points[0]! / 1000) * canvas.width, (points[1]! / 1000) * canvas.height);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo((points[i]! / 1000) * canvas.width, (points[i + 1]! / 1000) * canvas.height);
  ctx.stroke();
}

function startTapRound(pad: HTMLButtonElement, session: GameSession): void {
  if (pad.dataset.running === '1') {
    const count = pad.querySelector('[data-tap-count]');
    if (count) count.textContent = String(Number(count.textContent || '0') + 1);
    return;
  }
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
  const key = dots?.dataset.key || land?.dataset.key || angle?.dataset.key || beat?.dataset.key || '';
  if (!key) {
    senseKey = '';
    return;
  }
  if (key === senseKey) return;
  senseKey = key;
  window.clearTimeout(senseTimer);
  cancelAnimationFrame(senseFrame);
  beatTimes = [];
  if (dots) runDots(dots);
  if (land) runLand(land);
  if (angle) runAngle(angle);
  if (beat) runBeat(beat, session);
}

function runDots(board: HTMLElement): void {
  const canvas = board.querySelector<HTMLCanvasElement>('canvas');
  const form = board.querySelector<HTMLFormElement>('form');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx || !form) return;
  let spots: Array<[number, number]> = [];
  try {
    spots = JSON.parse(board.dataset.spots || '[]') as Array<[number, number]>;
  } catch {
    spots = [];
  }
  ctx.fillStyle = '#12160c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#d6ff3d';
  for (const [x, y] of spots) {
    ctx.beginPath();
    ctx.arc((x / 1000) * canvas.width, (y / 1000) * canvas.height, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  form.hidden = true;
  if (board.dataset.live !== '1') return;
  senseTimer = window.setTimeout(() => {
    ctx.fillStyle = '#12160c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    form.hidden = false;
    form.querySelector('input')?.focus();
  }, 2200);
}

function runLand(board: HTMLElement): void {
  const sky = board.querySelector<HTMLElement>('[data-land-sky]');
  if (!sky) return;
  let flight = { x0: 120, vx: 24, hide: 10, land: 700 };
  try {
    flight = JSON.parse(board.dataset.flight || '') as typeof flight;
  } catch {
    // Keep the fallback flight if the round data is missing.
  }
  board.dataset.ready = '0';
  const ball = document.createElement('span');
  ball.className = 'sense-ball';
  sky.replaceChildren(ball);
  if (board.dataset.live !== '1') return;
  const started = performance.now();
  const tick = (now: number) => {
    const t = (now - started) / 40;
    const x = flight.x0 + flight.vx * t;
    const y = 40 + t * 8 + t * t * 0.35;
    ball.style.left = `${x / 10}%`;
    ball.style.top = `${Math.min(86, y / 4)}%`;
    ball.hidden = t >= flight.hide;
    if (t < flight.hide + 8) senseFrame = requestAnimationFrame(tick);
    else board.dataset.ready = '1';
  };
  senseFrame = requestAnimationFrame(tick);
}

function runAngle(board: HTMLElement): void {
  const dial = board.querySelector<HTMLElement>('[data-angle-dial]');
  const arm = board.querySelector<HTMLElement>('[data-angle-arm]');
  const read = board.querySelector<HTMLElement>('[data-angle-read]');
  if (!dial || !arm || !read) return;
  angleValue = 0;
  arm.style.transform = 'rotate(0deg)';
  read.textContent = '0°';
  if (board.dataset.live !== '1') return;
  const setFrom = (ev: PointerEvent) => {
    const rect = dial.getBoundingClientRect();
    const dx = ev.clientX - (rect.left + rect.width / 2);
    const dy = ev.clientY - (rect.top + rect.height / 2);
    const deg = Math.round((Math.atan2(-dy, dx) * 180) / Math.PI);
    angleValue = Math.max(0, Math.min(180, deg < 0 ? 0 : deg));
    arm.style.transform = `rotate(${-angleValue}deg)`;
    read.textContent = `${angleValue}°`;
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
