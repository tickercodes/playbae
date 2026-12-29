interface Speck {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  lime: boolean;
}

const cleanups = new Set<() => void>();

function mountField(host: HTMLElement): void {
  if (host.querySelector(':scope > .sky-field')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'sky-field';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let specks: Speck[] = [];
  let frame = 0;
  let running = true;
  let visible = true;
  cleanups.add(() => {
    running = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    resizeObserver.disconnect();
    canvas.remove();
  });

  const spawn = (anywhere: boolean): Speck => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : height + 4,
    r: Math.random() < 0.18 ? 1.35 : 0.7 + Math.random() * 0.45,
    vx: (Math.random() - 0.5) * 0.04,
    vy: -(0.03 + Math.random() * 0.08),
    a: 0.72 + Math.random() * 0.24,
    lime: Math.random() < 0.14,
  });

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextWidth = Math.max(1, host.offsetWidth);
    const nextHeight = Math.max(1, host.offsetHeight);
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(280, Math.max(110, (width * height) / 6200)));
    specks = Array.from({ length: count }, () => spawn(true));
    draw();
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    for (const speck of specks) {
      ctx.beginPath();
      ctx.fillStyle = speck.lime ? `rgba(223, 251, 111, ${speck.a})` : `rgba(132, 136, 124, ${speck.a})`;
      ctx.arc(speck.x, speck.y, speck.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  let hiddenBehind = false;
  let ticks = 0;
  const covered = () => {
    if (ticks++ % 15 === 0) {
      const next = host.closest('.stack-card')?.nextElementSibling;
      hiddenBehind = next instanceof HTMLElement && next.getBoundingClientRect().top <= 0;
    }
    return hiddenBehind;
  };

  const step = () => {
    if (!running) return;
    if (visible && !covered()) {
      for (const speck of specks) {
        speck.x += speck.vx;
        speck.y += speck.vy;
        if (speck.y < -4 || speck.x < -4 || speck.x > width + 4) {
          Object.assign(speck, spawn(false), { x: Math.random() * width });
        }
      }
      draw();
    }
    frame = requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
  });
  observer.observe(host);

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const onVisibility = () => {
    if (reduced) return;
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      frame = requestAnimationFrame(step);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  cleanups.add(() => document.removeEventListener('visibilitychange', onVisibility));

  if (!reduced) frame = requestAnimationFrame(step);
}

export function initParticles(): void {
  const hosts = [...document.querySelectorAll<HTMLElement>('[data-particles]')];
  if (hosts.length > 0 && hosts.every((host) => host.querySelector(':scope > .sky-field'))) return;
  for (const stop of [...cleanups]) stop();
  cleanups.clear();
  hosts.forEach(mountField);
}
