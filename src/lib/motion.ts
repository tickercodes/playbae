/**
 * Page motion: letter-by-letter headings, scroll reveals and count-ups.
 * Everything is progressive: without JS (or with reduced motion) content
 * is simply visible.
 */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function countUp(el: HTMLElement): void {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix ?? '';
  if (!Number.isFinite(target) || reduced) {
    el.textContent = `${target}${suffix}`;
    return;
  }
  const start = performance.now();
  const duration = 1400;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 4);
    el.textContent = `${Math.round(target * eased).toLocaleString('en-US')}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%<>*+-';

function fillSplit(el: HTMLElement, text: string): void {
  const accent = new Set<string>();
  el.querySelectorAll('.split__word.is-accent').forEach((word) => {
    accent.add((word.textContent ?? '').toLowerCase());
  });
  let index = 0;
  const nodes: Node[] = [];
  text.split('\n').forEach((line, lineIndex) => {
    if (lineIndex > 0) nodes.push(document.createElement('br'));
    line.split(' ').forEach((word, wordIndex) => {
      if (wordIndex > 0) nodes.push(document.createTextNode(' '));
      const wrap = document.createElement('span');
      wrap.className = 'split__word';
      wrap.setAttribute('aria-hidden', 'true');
      if ([...accent].some((item) => item.replace(/[^\p{L}\p{N}]/gu, '') === word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))) {
        wrap.classList.add('is-accent');
      }
      for (const ch of word) {
        const span = document.createElement('span');
        span.className = 'split__char';
        span.style.setProperty('--i', String(index++));
        span.textContent = ch;
        wrap.append(span);
      }
      nodes.push(wrap);
    });
  });
  el.replaceChildren(...nodes);
}

function scramble(el: HTMLElement, text: string): void {
  fillSplit(el, text);
  const chars = [...el.querySelectorAll<HTMLElement>('.split__char')];
  const finals = chars.map((char) => char.textContent ?? '');
  // Lock each slot to the final glyph so the scramble cannot reflow the heading.
  chars.forEach((char) => {
    char.style.width = `${char.getBoundingClientRect().width}px`;
    char.style.textAlign = 'center';
  });
  const start = performance.now();
  const tick = (now: number) => {
    let pending = false;
    chars.forEach((char, i) => {
      const lockAt = 180 + i * 32;
      const final = finals[i] ?? '';
      if (now - start < lockAt) {
        pending = true;
        char.textContent = /[A-Za-z0-9]/.test(final) ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)]! : final;
      } else {
        char.textContent = final;
      }
    });
    if (pending) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function cycleHeading(el: HTMLElement): void {
  const raw = el.dataset.cycle;
  if (!raw) return;
  let phrases: string[] = [];
  try {
    phrases = JSON.parse(raw) as string[];
  } catch {
    return;
  }
  if (phrases.length < 2) return;
  let index = 0;
  const swap = () => {
    index = (index + 1) % phrases.length;
    scramble(el, phrases[index]!);
  };
  swap();
  const id = window.setInterval(swap, 30000);
  motionTimers.add(id);
}

let motionObserver: IntersectionObserver | null = null;
let motionRoot: Element | null = null;
const motionTimers = new Set<number>();

function later(fn: () => void, ms: number): void {
  const id = window.setTimeout(() => {
    motionTimers.delete(id);
    fn();
  }, ms);
  motionTimers.add(id);
}

export function initMotion(): void {
  const root = document.querySelector('main');
  if (motionRoot === root) return;
  motionRoot = root;
  motionObserver?.disconnect();
  motionTimers.forEach((id) => {
    window.clearTimeout(id);
    window.clearInterval(id);
  });
  motionTimers.clear();
  document.documentElement.classList.add('motion-ready');
  const targets = document.querySelectorAll<HTMLElement>('[data-split], [data-reveal], [data-count]');

  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach((el) => {
      el.classList.add('is-in');
      if (el.dataset.count) countUp(el);
    });
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add('is-in');
        if (el.dataset.cycle) scramble(el, el.dataset.phrase ?? el.getAttribute('aria-label') ?? el.textContent ?? '');
        if (el.dataset.count) countUp(el);
        io.unobserve(el);
        if (el.dataset.cycle) later(() => cycleHeading(el), 30000);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.15 },
  );
  targets.forEach((el) => io.observe(el));
  motionObserver = io;
}
