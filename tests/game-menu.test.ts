// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { createGameSwitch } from '../src/lib/player/game-switch';

function mount() {
  document.body.innerHTML = `<div data-game-switch data-value="a">
    <button data-switch-toggle aria-expanded="false"><span data-switch-label>A</span></button>
    <div data-switch-menu inert>
      <button data-switch-close><span data-switch-current>A</span></button>
      <div data-switch-searchbox><input data-switch-query /><button data-switch-search aria-expanded="false"></button></div>
      <p data-switch-empty hidden></p>
      <div data-switch-list><div class="game-switch__group">
      <button data-switch-option="a" aria-selected="true">A</button>
      <button data-switch-option="b" aria-selected="false">B</button>
    </div></div></div>
  </div>`;
  const root = document.querySelector<HTMLElement>('[data-game-switch]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-switch-toggle]')!;
  const option = (id: string) => root.querySelector<HTMLButtonElement>(`[data-switch-option="${id}"]`)!;
  return { root, toggle, option, gameSwitch: createGameSwitch(root) };
}

describe('game switch', () => {
  it('selects a game and reports the change once', () => {
    const { root, toggle, option, gameSwitch } = mount();
    const changed = vi.fn();
    gameSwitch.onChange(changed);
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    option('b').click();
    expect(gameSwitch.value).toBe('b');
    expect(root.querySelector('[data-switch-label]')!.textContent).toBe('B');
    expect(option('b').getAttribute('aria-selected')).toBe('true');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    option('b').click();
    expect(changed).toHaveBeenCalledTimes(1);
    gameSwitch.destroy();
  });

  it('filters games and picks the first match on Enter', () => {
    const { root, toggle, option, gameSwitch } = mount();
    const search = root.querySelector<HTMLButtonElement>('[data-switch-search]')!;
    const query = root.querySelector<HTMLInputElement>('[data-switch-query]')!;
    const empty = root.querySelector<HTMLElement>('[data-switch-empty]')!;
    const type = (value: string) => {
      query.value = value;
      query.dispatchEvent(new Event('input'));
    };
    toggle.click();
    search.click();
    expect(document.activeElement).toBe(query);
    type('zzz');
    expect(empty.hidden).toBe(false);
    type('b');
    expect(empty.hidden).toBe(true);
    expect(option('a').hidden).toBe(true);
    query.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(gameSwitch.value).toBe('b');
    toggle.click();
    expect(query.value).toBe('');
    expect(option('a').hidden).toBe(false);
    expect(search.getAttribute('aria-expanded')).toBe('false');
    gameSwitch.destroy();
  });

  it('closes search before the menu on Escape', () => {
    const { root, toggle, gameSwitch } = mount();
    const search = root.querySelector<HTMLButtonElement>('[data-switch-search]')!;
    toggle.click();
    search.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(search.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(search);
    gameSwitch.destroy();
  });

  it('moves with the arrow keys and closes on Escape', () => {
    const { toggle, option, gameSwitch } = mount();
    toggle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(option('a'));
    option('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(option('b'));
    option('b').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
    gameSwitch.destroy();
  });
});
