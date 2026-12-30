const MOBILE = '(max-width: 1079px)';

function sheet(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-game-about]');
}

function openers(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-game-about-open]')];
}

function sheetActive(): boolean {
  return document.documentElement.classList.contains('is-playing') && matchMedia(MOBILE).matches;
}

function setDialog(sheetEl: HTMLElement | null, on: boolean): void {
  if (!sheetEl) return;
  if (on) {
    sheetEl.setAttribute('role', 'dialog');
    sheetEl.setAttribute('aria-modal', 'true');
  } else {
    sheetEl.removeAttribute('role');
    sheetEl.removeAttribute('aria-modal');
  }
}

function setOpen(open: boolean): void {
  const panel = sheet();
  if (!panel) return;
  const active = sheetActive();
  const next = open && active;
  panel.classList.toggle('is-open', next);
  document.documentElement.classList.toggle('game-about-open', next);
  openers().forEach((btn) => btn.setAttribute('aria-expanded', next ? 'true' : 'false'));
  if (next) panel.querySelector<HTMLElement>('[data-game-about-close]')?.focus();
}

export function bindGameAbout(): void {
  const panel = sheet();
  if (!panel || panel.dataset.bound === '1') return;
  panel.dataset.bound = '1';
  const sheetEl = panel.querySelector<HTMLElement>('[data-game-about-sheet]');
  setDialog(sheetEl, sheetActive());
  setOpen(false);

  openers().forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!sheetActive()) return;
      setOpen(!panel.classList.contains('is-open'));
    });
  });
  panel.querySelector('[data-game-about-close]')?.addEventListener('click', () => setOpen(false));
  panel.querySelector('[data-game-about-backdrop]')?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false);
  });

  const sync = () => {
    setDialog(sheetEl, sheetActive());
    if (!sheetActive()) setOpen(false);
  };
  matchMedia(MOBILE).addEventListener('change', sync);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
