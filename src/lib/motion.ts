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

const headingSplits = () => document.querySelectorAll<HTMLElement>('.split[data-split]');

function accentWords(el: HTMLElement): Set<string> {
  const accent = new Set<string>();
  (el.dataset.accent ?? '')
    .split('|')
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean)
    .forEach((word) => accent.add(word));
  el.querySelectorAll('.split__word.is-accent').forEach((word) => {
    accent.add((word.textContent ?? '').toLowerCase());
  });
  return accent;
}

function fillSplit(el: HTMLElement, text: string): void {
  const accent = accentWords(el);
  let index = 0;
  const prefix = el.querySelector('[data-split-prefix]');
  const nodes: Node[] = prefix ? [prefix] : [];
  text.split('\n').forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      nodes.push(document.createTextNode(' '), document.createElement('br'));
    }
    line.split(' ').forEach((word, wordIndex) => {
      if (wordIndex > 0) nodes.push(document.createTextNode(' '));
      const wrap = document.createElement('span');
      wrap.className = 'split__word';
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

function prepareHeadingSplits(): void {
  headingSplits().forEach((el) => {
    const phrase = el.dataset.phrase;
    if (!phrase || el.querySelector('.split__word')) return;
    fillSplit(el, phrase);
  });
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
let revealController: AbortController | null = null;
let motionRoot: Element | null = null;
const motionTimers = new Set<number>();
const HOME_MOTION = '[data-expand], [data-cover], [data-curtain], [data-door], [data-slide], [data-fan]';
const mobileStack = matchMedia('(max-width: 899px)');
let expandBound = false;
let expandFrame = 0;

function later(fn: () => void, ms: number): void {
  const id = window.setTimeout(() => {
    motionTimers.delete(id);
    fn();
  }, ms);
  motionTimers.add(id);
}

function isHome(): boolean {
  return !document.body.classList.contains('is-inner');
}

function sameRow(a: HTMLElement, b: HTMLElement): boolean {
  return Math.abs(a.offsetTop - b.offsetTop) < 12;
}

function clearHomeMarks(): void {
  document.querySelectorAll<HTMLElement>(HOME_MOTION).forEach((card) => {
    card.removeAttribute('data-expand');
    card.removeAttribute('data-cover');
    card.removeAttribute('data-curtain');
    card.removeAttribute('data-door');
    card.removeAttribute('data-slide');
    card.removeAttribute('data-fan');
    card.style.removeProperty('--expand');
  });
}

function markRow(cards: HTMLElement[]): void {
  const rows: HTMLElement[][] = [];
  cards.forEach((card) => {
    const row = rows.find((group) => sameRow(group[0]!, card));
    if (row) row.push(card);
    else rows.push([card]);
  });
  rows.forEach((row) => {
    if (row.length === 2) {
      row[0]!.dataset.door = 'start';
      row[1]!.dataset.door = 'end';
      return;
    }
    if (row.length >= 3) {
      row[0]!.dataset.slide = 'start';
      row[row.length - 1]!.dataset.slide = 'end';
    }
  });
}

function markFan(trio: HTMLElement): void {
  const cards = [...trio.querySelectorAll<HTMLElement>(':scope > .panel')].filter(
    // The play-modes row carries a mobile-only card that is display: none on desktop.
    (card) => getComputedStyle(card).display !== 'none',
  );
  if (cards.length !== 3) return;
  const style = getComputedStyle(trio);
  const threeAcross = style.display === 'flex' || style.gridTemplateColumns.includes('repeat(3') || style.gridTemplateColumns.split(' ').filter(Boolean).length >= 3;
  if (!threeAcross) return;
  cards[0]!.dataset.fan = 'start';
  cards[1]!.dataset.fan = 'center';
  cards[2]!.dataset.fan = 'end';
}

function markHomeCards(): void {
  clearHomeMarks();
  if (!isHome() || mobileStack.matches) return;

  const trios = [...document.querySelectorAll<HTMLElement>('.trio')];
  trios.forEach((trio) => markFan(trio));
  if (reduced) return;

  document.querySelector<HTMLElement>('.panel--banner')?.setAttribute('data-expand', '');
  document.querySelector<HTMLElement>('.panel--wide')?.setAttribute('data-cover', '');

  const bento = document.querySelector<HTMLElement>('.bento');
  if (bento) {
    markRow([...bento.querySelectorAll<HTMLElement>(':scope > .panel:not([data-cover])')]);
  }
}

/** Viewport top of the untransformed layout box, so the card's own transform cannot feed back. */
function layoutTop(el: HTMLElement): number {
  let top = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop;
  }
  return top - window.scrollY;
}

function atPageEnd(): boolean {
  return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
}

function paintExpand(): void {
  const view = window.innerHeight;
  const ended = atPageEnd();
  document.querySelectorAll<HTMLElement>(HOME_MOTION).forEach((card) => {
    const top = layoutTop(card);
    const start = view * 0.98;
    const end = view * 0.28;
    const progress = ended ? 1 : Math.min(1, Math.max(0, (start - top) / (start - end)));
    card.style.setProperty('--expand', progress.toFixed(3));
  });
}

function queueExpand(): void {
  if (expandFrame) return;
  expandFrame = window.requestAnimationFrame(() => {
    expandFrame = 0;
    paintExpand();
  });
}

const STACK_SCENE = '.hero, .section, .page-hero, .article__header, .answer-card, .faq, .faq-tabs, .prose, .player, .page-prose, .chips, .play-start';

let stackObserver: ResizeObserver | null = null;

function clearStack(): void {
  stackObserver?.disconnect();
  stackObserver = null;
  document.querySelectorAll<HTMLElement>('.stack-card').forEach((card) => {
    card.classList.remove('stack-card');
    card.style.removeProperty('--stack-z');
    card.style.removeProperty('--stack-h');
  });
}

function layoutStackTops(): void {
  if (reduced || !mobileStack.matches || document.body.classList.contains('is-inner')) return;
  const scenes = [...document.querySelectorAll<HTMLElement>('.stack-card:not(.hero)')];
  const heights = scenes.map((scene) => `${scene.getBoundingClientRect().height}px`);
  scenes.forEach((scene, index) => {
    if (scene.style.getPropertyValue('--stack-h') !== heights[index]) scene.style.setProperty('--stack-h', heights[index]!);
  });
}

function collectStack(main: HTMLElement): HTMLElement[] {
  const scenes: HTMLElement[] = [];
  const visit = (parent: Element) => {
    for (const child of parent.children) {
      if (!(child instanceof HTMLElement) || child.matches('script, style, .breadcrumbs')) continue;
      if (child.matches(STACK_SCENE)) {
        scenes.push(child);
        continue;
      }
      if (child.matches('.container, article, .game-page, .narrow') && child.querySelector(STACK_SCENE)) {
        visit(child);
        continue;
      }
      scenes.push(child);
    }
  };
  visit(main);
  const footer = document.querySelector<HTMLElement>('.site-footer');
  if (footer) scenes.push(footer);
  return scenes;
}

function markStack(): void {
  clearStack();
  if (reduced || !mobileStack.matches || document.body.classList.contains('is-inner')) return;
  const main = document.querySelector('main');
  if (!(main instanceof HTMLElement)) return;
  const scenes = collectStack(main);
  scenes.forEach((scene, index) => {
    scene.classList.add('stack-card');
    scene.style.setProperty('--stack-z', String(index + 1));
  });
  layoutStackTops();
  if ('ResizeObserver' in window) {
    stackObserver = new ResizeObserver(() => layoutStackTops());
    scenes.forEach((scene) => stackObserver?.observe(scene));
  }
  document.fonts?.ready.then(() => layoutStackTops()).catch(() => undefined);
}

function bindExpand(): void {
  markHomeCards();
  markStack();
  const scrollDriven = CSS.supports('animation-timeline: view()');
  if (!reduced && !scrollDriven) paintExpand();
  if (expandBound) return;
  expandBound = true;
  let layoutWidth = window.innerWidth;
  let stacked = mobileStack.matches;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== layoutWidth || mobileStack.matches !== stacked) {
      layoutWidth = window.innerWidth;
      stacked = mobileStack.matches;
      markHomeCards();
      markStack();
    }
    if (!reduced && !CSS.supports('animation-timeline: view()')) queueExpand();
  });
  if (reduced || scrollDriven) return;
  window.addEventListener('scroll', queueExpand, { passive: true });
}

export function initMotion(): void {
  const root = document.querySelector('main');
  if (motionRoot === root) return;
  motionRoot = root;
  motionObserver?.disconnect();
  revealController?.abort();
  revealController = null;
  motionTimers.forEach((id) => {
    window.clearTimeout(id);
    window.clearInterval(id);
  });
  motionTimers.clear();
  document.documentElement.classList.add('motion-ready');
  if (!reduced) prepareHeadingSplits();
  bindExpand();
  const scrollDriven = CSS.supports('animation-timeline: view()');
  const targets = document.querySelectorAll<HTMLElement>(
    scrollDriven ? '[data-split], [data-count]' : '[data-split], [data-reveal], [data-motion], [data-count]',
  );

  if (reduced || !('IntersectionObserver' in window)) {
    document.querySelectorAll<HTMLElement>('[data-split], [data-reveal], [data-motion], [data-count]').forEach((el) => {
      el.classList.add('is-in');
      if (el.dataset.count) countUp(el);
    });
    document.querySelectorAll<HTMLElement>(HOME_MOTION).forEach((el) => {
      el.style.setProperty('--expand', '1');
    });
    return;
  }

  const pending = new Set<HTMLElement>(targets);
  const reveal = (el: HTMLElement) => {
    if (!pending.delete(el)) return;
    el.classList.add('is-in');
    if (el.dataset.cycle) scramble(el, el.dataset.phrase ?? el.getAttribute('aria-label') ?? el.textContent ?? '');
    if (el.dataset.count) countUp(el);
    io.unobserve(el);
    if (el.dataset.cycle) later(() => cycleHeading(el), 30000);
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const box = entry.boundingClientRect;
        // Content already scrolled past (anchor jumps, restored scroll) still has to show.
        const passed = box.height > 0 && box.bottom <= 0;
        if (!entry.isIntersecting && !passed) continue;
        if (entry.isIntersecting && !scrollDriven && entry.intersectionRatio < 0.15) {
          // Very tall sections can never reach 15%, so accept a visible slice instead.
          const shown = entry.intersectionRect.height;
          if (shown < Math.min(box.height * 0.15, window.innerHeight * 0.15)) continue;
        }
        reveal(el);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: scrollDriven ? 0.15 : [0, 0.02, 0.05, 0.1, 0.15] },
  );
  targets.forEach((el) => io.observe(el));
  motionObserver = io;

  revealController = new AbortController();
  const { signal } = revealController;
  // The bottom margin leaves the last items of a page outside the observer root.
  const revealTail = () => {
    if (!pending.size || !atPageEnd()) return;
    pending.forEach((el) => {
      const box = el.getBoundingClientRect();
      if (box.height > 0 && box.top < window.innerHeight) reveal(el);
    });
  };
  window.addEventListener('scroll', revealTail, { passive: true, signal });
  document.addEventListener(
    'focusin',
    (event) => {
      if (!(event.target instanceof Element)) return;
      for (let el: Element | null = event.target; el; el = el.parentElement) {
        if (el instanceof HTMLElement && pending.has(el)) reveal(el);
      }
    },
    { signal },
  );
  later(revealTail, 400);
}
