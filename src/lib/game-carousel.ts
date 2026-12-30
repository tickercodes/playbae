const SCROLL_SPEED = 0.007;
const DRAG_SPEED = 0.016;
const CROSSFADE_MS = 450;

interface WheelConfig {
  radius: number;
  spacing: number;
  visibleItems: number;
  apexInset: number;
  total: number;
}

interface WheelState {
  root: HTMLElement;
  stage: HTMLElement;
  items: HTMLElement[];
  cards: HTMLElement[];
  dots: HTMLElement[];
  rotPos: number;
  velocity: number;
  selectedIndex: number;
  dragging: boolean;
  dragged: boolean;
  frame: number | null;
  lastTimestamp: number;
  dragStartY: number;
  dragStartRot: number;
  prevRot: number;
  targetSnapIndex: number | null;
  velocitySamples: number[];
  fadeTimer: number;
  config: WheelConfig;
}

const instances = new Map<HTMLElement, WheelState>();

function wrapIndex(index: number, total: number): number {
  return ((index % total) + total) % total;
}

function shortestDistance(diff: number, count: number): number {
  let n = ((diff % count) + count) % count;
  if (n > count / 2) n -= count;
  return n;
}

function metrics(): Omit<WheelConfig, 'total'> {
  const compact = matchMedia('(max-width: 767px)').matches;
  return compact
    ? { radius: 200, spacing: 12, visibleItems: 5, apexInset: 22 }
    : { radius: 330, spacing: 14, visibleItems: 7, apexInset: 18 };
}

function applyTransforms(state: WheelState): void {
  const { radius, spacing, visibleItems, apexInset, total } = state.config;

  state.items.forEach((el, index) => {
    const dist = shortestDistance(index - state.rotPos, total);
    const absDist = Math.abs(dist);

    if (absDist > visibleItems + 1.2) {
      el.style.display = 'none';
      return;
    }

    el.style.display = 'block';
    const angleDeg = dist * spacing;
    const angleRad = (angleDeg * Math.PI) / 180;
    const translateX = -radius * (1 - Math.cos(angleRad));
    const translateY = radius * Math.sin(angleRad);
    const normalizedDist = Math.min(absDist / visibleItems, 1);
    const opacity = Math.cos((normalizedDist * Math.PI) / 2);
    const scale = 1 - Math.min(absDist * 0.038, 0.42);
    const selected = absDist < 0.5;

    el.style.transform = `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0) translateY(-50%) rotate(${angleDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    el.style.opacity = Math.max(0, opacity).toFixed(3);
    el.style.left = `${apexInset}%`;
    el.classList.toggle('is-selected', selected);
    el.setAttribute('aria-current', selected ? 'true' : 'false');
  });
}

function showCard(state: WheelState, nextIndex: number): void {
  if (nextIndex === state.selectedIndex) return;
  const previous = state.cards[state.selectedIndex];
  const next = state.cards[nextIndex];
  if (!previous || !next) return;

  previous.classList.remove('is-active', 'is-entering');
  previous.classList.add('is-leaving');
  previous.tabIndex = -1;
  previous.setAttribute('aria-hidden', 'true');

  next.classList.remove('is-leaving');
  next.classList.add('is-active', 'is-entering');
  next.tabIndex = 0;
  next.removeAttribute('aria-hidden');

  window.clearTimeout(state.fadeTimer);
  state.fadeTimer = window.setTimeout(() => {
    previous.classList.remove('is-leaving');
    next.classList.remove('is-entering');
  }, CROSSFADE_MS);

  state.selectedIndex = nextIndex;
  syncDots(state);
}

function syncDots(state: WheelState): void {
  state.dots.forEach((dot, index) => {
    const active = index === state.selectedIndex;
    dot.toggleAttribute('data-active', active);
    if (active) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
}

function stepPhysics(state: WheelState, timestamp: number): void {
  if (!state.lastTimestamp) state.lastTimestamp = timestamp;
  const dt = Math.min(Math.max(timestamp - state.lastTimestamp, 0.5), 32);
  state.lastTimestamp = timestamp;
  const dtSeconds = dt / 1000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let keepGoing = false;

  if (state.dragging) {
    keepGoing = true;
  } else if (state.targetSnapIndex !== null) {
    const diff = shortestDistance(state.targetSnapIndex - state.rotPos, state.config.total);
    if (Math.abs(diff) > 0.0003) {
      const springDecay = reduced ? 1 : 1 - Math.exp(-15 * dtSeconds);
      state.rotPos += diff * springDecay;
      state.velocity = diff * springDecay * 0.5;
      keepGoing = !reduced;
    } else {
      state.rotPos = wrapIndex(state.targetSnapIndex, state.config.total);
      state.targetSnapIndex = null;
      state.velocity = 0;
    }
  } else if (Math.abs(state.velocity) > 0.0003) {
    state.rotPos += state.velocity * (dt / 16.667);
    const decay = reduced ? 0.75 : 0.955;
    state.velocity *= decay ** (dt / 16.667);
    keepGoing = true;
  } else {
    state.velocity = 0;
    const nearest = Math.round(state.rotPos);
    const snapDiff = nearest - state.rotPos;
    if (Math.abs(snapDiff) > 0.0003) {
      const snapEase = reduced ? 1 : 1 - Math.exp(-18 * dtSeconds);
      state.rotPos += snapDiff * snapEase;
      keepGoing = !reduced;
    } else {
      state.rotPos = nearest;
    }
  }

  applyTransforms(state);
  showCard(state, wrapIndex(Math.round(state.rotPos), state.config.total));

  if (keepGoing) {
    state.frame = requestAnimationFrame((time) => stepPhysics(state, time));
  } else {
    state.frame = null;
    state.lastTimestamp = 0;
    applyTransforms(state);
  }
}

function scheduleLoop(state: WheelState): void {
  if (state.frame === null) {
    state.lastTimestamp = 0;
    state.frame = requestAnimationFrame((time) => stepPhysics(state, time));
  }
}

function scrollToIndex(state: WheelState, index: number): void {
  state.targetSnapIndex = index;
  state.velocity = 0;
  scheduleLoop(state);
}

function destroyDetached(): void {
  for (const [root, state] of instances) {
    if (root.isConnected) continue;
    if (state.frame !== null) cancelAnimationFrame(state.frame);
    window.clearTimeout(state.fadeTimer);
    instances.delete(root);
  }
}

export function bindGameCarousel(): void {
  destroyDetached();

  document.querySelectorAll<HTMLElement>('[data-game-carousel]').forEach((root) => {
    if (instances.has(root)) return;

    const stage = root.querySelector<HTMLElement>('[data-game-carousel-stage]');
    const photo = root.querySelector<HTMLElement>('[data-game-carousel-photo]');
    const wheel = root.querySelector<HTMLElement>('[data-game-carousel-wheel]');
    const items = [...root.querySelectorAll<HTMLElement>('[data-game-carousel-item]')];
    const cards = [...root.querySelectorAll<HTMLElement>('[data-game-carousel-card]')];
    const dots = [...root.querySelectorAll<HTMLElement>('[data-game-carousel-dot]')];
    if (!stage || !photo || !wheel || items.length === 0 || items.length !== cards.length) return;

    const state: WheelState = {
      root,
      stage,
      items,
      cards,
      dots,
      rotPos: 0,
      velocity: 0,
      selectedIndex: 0,
      dragging: false,
      dragged: false,
      frame: null,
      lastTimestamp: 0,
      dragStartY: 0,
      dragStartRot: 0,
      prevRot: 0,
      targetSnapIndex: null,
      velocitySamples: [],
      fadeTimer: 0,
      config: { ...metrics(), total: items.length },
    };

    root.classList.add('is-ready');
    applyTransforms(state);
    syncDots(state);

    const refreshMetrics = () => {
      state.config = { ...metrics(), total: items.length };
      applyTransforms(state);
    };
    window.addEventListener('resize', refreshMetrics);

    wheel.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        state.targetSnapIndex = null;
        state.rotPos += event.deltaY * SCROLL_SPEED;
        state.velocity = event.deltaY * SCROLL_SPEED * 0.26;
        scheduleLoop(state);
      },
      { passive: false },
    );

    wheel.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      state.dragging = true;
      state.dragged = false;
      state.targetSnapIndex = null;
      state.velocity = 0;
      state.dragStartY = event.clientY;
      state.dragStartRot = state.rotPos;
      state.prevRot = state.rotPos;
      state.velocitySamples = [];
      wheel.setPointerCapture(event.pointerId);
      scheduleLoop(state);
    });

    wheel.addEventListener('pointermove', (event) => {
      if (!state.dragging) return;
      const delta = event.clientY - state.dragStartY;
      if (Math.abs(delta) > 6) state.dragged = true;
      const nextRot = state.dragStartRot - delta * DRAG_SPEED;
      const rotDelta = nextRot - state.prevRot;
      state.velocitySamples.push(rotDelta);
      if (state.velocitySamples.length > 4) state.velocitySamples.shift();

      let sumDelta = 0;
      let weightSum = 0;
      state.velocitySamples.forEach((sample, index) => {
        const weight = index + 1;
        sumDelta += sample * weight;
        weightSum += weight;
      });

      state.velocity = weightSum > 0 ? (sumDelta / weightSum) * 1.15 : rotDelta;
      state.prevRot = nextRot;
      state.rotPos = nextRot;
      scheduleLoop(state);
    });

    const endDrag = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      try {
        wheel.releasePointerCapture(event.pointerId);
      } catch {
        /* Pointer capture can already be gone. */
      }
      scheduleLoop(state);
    };
    wheel.addEventListener('pointerup', endDrag);
    wheel.addEventListener('pointercancel', endDrag);

    stage.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        scrollToIndex(state, state.selectedIndex + 1);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollToIndex(state, state.selectedIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        scrollToIndex(state, 0);
      } else if (event.key === 'End') {
        event.preventDefault();
        scrollToIndex(state, items.length - 1);
      }
    });

    items.forEach((item) => {
      item.addEventListener('click', (event) => {
        const index = Number(item.dataset.index);
        if (state.dragged) {
          event.preventDefault();
          return;
        }
        if (index !== state.selectedIndex) {
          event.preventDefault();
          scrollToIndex(state, index);
        }
      });
    });

    cards.forEach((card) => {
      card.addEventListener('click', (event) => {
        if (state.dragged) event.preventDefault();
      });
    });

    let photoStartX = 0;
    let photoStartY = 0;
    let photoPointer: number | null = null;
    photo.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      photoPointer = event.pointerId;
      photoStartX = event.clientX;
      photoStartY = event.clientY;
      state.dragged = false;
      photo.setPointerCapture(event.pointerId);
    });
    photo.addEventListener('pointerup', (event) => {
      if (photoPointer !== event.pointerId) return;
      photoPointer = null;
      const dx = event.clientX - photoStartX;
      const dy = event.clientY - photoStartY;
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy)) return;
      state.dragged = true;
      scrollToIndex(state, state.selectedIndex + (dx < 0 ? 1 : -1));
    });
    photo.addEventListener('pointercancel', () => {
      photoPointer = null;
    });

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const index = Number(dot.dataset.index);
        if (Number.isInteger(index)) scrollToIndex(state, index);
      });
    });

    instances.set(root, state);
  });
}
