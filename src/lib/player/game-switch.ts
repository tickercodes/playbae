export interface GameSwitch {
  value: string;
  onChange(listener: () => void): void;
  destroy(): void;
}

const INSET = 8;
const EDGE = 8;
const MENU_WIDTH = 300;
const MENU_HEIGHT = 480;
const SEARCH_SIZE = 46;

const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function createGameSwitch(root: HTMLElement): GameSwitch {
  const find = <T extends HTMLElement>(selector: string) => {
    const el = root.querySelector<T>(selector);
    if (!el) throw new Error(`Game switch is missing ${selector}`);
    return el;
  };
  const toggle = find<HTMLButtonElement>('[data-switch-toggle]');
  const label = find<HTMLElement>('[data-switch-label]');
  const menu = find<HTMLElement>('[data-switch-menu]');
  const list = find<HTMLElement>('[data-switch-list]');
  const close = find<HTMLButtonElement>('[data-switch-close]');
  const current = find<HTMLElement>('[data-switch-current]');
  const searchBox = find<HTMLElement>('[data-switch-searchbox]');
  const searchBtn = find<HTMLButtonElement>('[data-switch-search]');
  const query = find<HTMLInputElement>('[data-switch-query]');
  const empty = find<HTMLElement>('[data-switch-empty]');
  const groups = [...root.querySelectorAll<HTMLElement>('.game-switch__group')];
  const options = [...root.querySelectorAll<HTMLButtonElement>('[data-switch-option]')];
  const listeners: Array<() => void> = [];
  const events = new AbortController();
  const { signal } = events;

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const selected = () => options.find((o) => o.dataset.switchOption === root.dataset.value) ?? options[0];

  const setValue = (value: string) => {
    root.dataset.value = value;
    for (const option of options) {
      const on = option.dataset.switchOption === value;
      option.setAttribute('aria-selected', String(on));
      if (on) label.textContent = current.textContent = option.textContent?.trim() ?? '';
    }
  };

  /** Keeps the menu inside the player and clips its closed shape to the toggle. */
  const place = () => {
    const box = root.getBoundingClientRect();
    const host = root.closest<HTMLElement>('.player')?.getBoundingClientRect();
    const minX = Math.max(0, host?.left ?? 0) + EDGE;
    const maxX = Math.min(window.innerWidth, host?.right ?? window.innerWidth) - EDGE;
    const width = Math.min(Math.max(MENU_WIDTH, box.width + INSET * 2 + SEARCH_SIZE), maxX - minX);
    const left = Math.max(minX, Math.min(box.left - INSET, maxX - width));
    const top = box.top - INSET;
    const marquee = document.querySelector('.marquee')?.getBoundingClientRect().top ?? window.innerHeight;
    const bottom = Math.min(window.innerHeight, marquee) - EDGE;
    menu.style.width = `${width}px`;
    menu.style.left = `${left - box.left}px`;
    menu.style.maxHeight = `${Math.max(160, Math.min(MENU_HEIGHT, bottom - top))}px`;
    menu.style.setProperty('--switch-top', `${box.height + INSET}px`);
    menu.style.setProperty('--switch-h', `${box.height}px`);
    menu.style.setProperty('--switch-l', `${box.left - left}px`);
    menu.style.setProperty('--switch-r', `${left + width - box.right}px`);
  };

  const offsetIn = (option: HTMLElement) => option.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;

  const reveal = (option: HTMLElement) => {
    const top = offsetIn(option);
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top - 8;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 8;
  };

  const visible = () => options.filter((o) => !o.hidden);

  const filter = () => {
    const words = normalize(query.value).split(' ').filter(Boolean);
    for (const option of options) {
      const heading = option.closest('.game-switch__group')?.querySelector('.game-switch__heading')?.textContent ?? '';
      const text = normalize(`${option.textContent ?? ''} ${heading}`);
      option.hidden = !words.every((word) => text.includes(word));
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-switch-option]:not([hidden])');
    empty.hidden = visible().length > 0;
    list.scrollTop = 0;
  };

  const isSearching = () => searchBtn.getAttribute('aria-expanded') === 'true';

  const setSearch = (on: boolean) => {
    if (on === isSearching()) return;
    searchBtn.setAttribute('aria-expanded', String(on));
    searchBtn.setAttribute('aria-label', on ? 'Close search' : 'Search games');
    searchBox.classList.toggle('is-open', on);
    root.classList.toggle('is-searching', on);
    close.inert = on;
    query.tabIndex = on ? 0 : -1;
    if (on) {
      query.focus({ preventScroll: true });
      return;
    }
    if (query.value) {
      query.value = '';
      filter();
    }
  };

  const focusOption = (index: number) => {
    const shown = visible();
    const option = shown[Math.max(0, Math.min(shown.length - 1, index))];
    if (!option) return;
    option.focus({ preventScroll: true });
    reveal(option);
  };

  const setOpen = (open: boolean, restoreFocus = false) => {
    if (open === isOpen()) return;
    if (open) {
      setSearch(false);
      place();
      // Commit the closed shape before the open transition begins.
      void getComputedStyle(menu).clipPath;
    }
    toggle.setAttribute('aria-expanded', String(open));
    menu.inert = !open;
    if (open) {
      const active = selected();
      if (active) {
        list.scrollTop = Math.max(0, offsetIn(active) - list.clientHeight / 3);
        active.focus({ preventScroll: true });
      }
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => setOpen(!isOpen(), true), { signal });
  toggle.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      setOpen(true);
    },
    { signal },
  );

  const pick = (option: HTMLButtonElement | null | undefined) => {
    const next = option?.dataset.switchOption;
    if (!next) return;
    setOpen(false, true);
    if (next === root.dataset.value) return;
    setValue(next);
    for (const listener of listeners) listener();
  };

  close.addEventListener('click', () => setOpen(false, true), { signal });
  searchBtn.addEventListener('click', () => setSearch(!isSearching()), { signal });
  query.addEventListener('input', filter, { signal });
  query.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusOption(0);
      } else if (e.key === 'Enter' && query.value.trim()) {
        e.preventDefault();
        pick(visible()[0]);
      }
    },
    { signal },
  );

  list.addEventListener(
    'click',
    (e) => pick(e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-switch-option]') : null),
    { signal },
  );

  list.addEventListener(
    'keydown',
    (e) => {
      const shown = visible();
      const index = shown.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'ArrowUp' && index === 0 && isSearching()) {
        e.preventDefault();
        query.focus({ preventScroll: true });
        return;
      }
      const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: shown.length - 1 };
      const to = moves[e.key];
      if (to !== undefined) {
        e.preventDefault();
        focusOption(to);
      } else if (e.key === 'Tab') {
        setOpen(false, true);
      }
    },
    { signal },
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      e.preventDefault();
      if (isSearching()) {
        setSearch(false);
        searchBtn.focus({ preventScroll: true });
        return;
      }
      setOpen(false, true);
    },
    { signal },
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (isOpen() && e.target instanceof Node && !root.contains(e.target)) setOpen(false);
    },
    { signal },
  );
  window.addEventListener(
    'resize',
    () => {
      if (isOpen()) place();
    },
    { signal },
  );

  return {
    get value() {
      return root.dataset.value ?? '';
    },
    set value(value: string) {
      setValue(value);
    },
    onChange(listener) {
      listeners.push(listener);
    },
    destroy() {
      setOpen(false);
      events.abort();
      listeners.length = 0;
    },
  };
}
