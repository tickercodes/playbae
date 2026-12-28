// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { soundKind } from '../src/lib/click-sound';

function button(html: string): HTMLElement {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  return wrap.firstElementChild as HTMLElement;
}

describe('soundKind', () => {
  it('picks a different sound for each kind of control', () => {
    expect(soundKind(button('<button class="mood-card">Play now</button>'))).toBe('mood');
    expect(soundKind(button('<button class="btn btn--primary">Guess</button>'))).toBe('confirm');
    expect(soundKind(button('<button class="btn btn--ghost">Pass</button>'))).toBe('soft');
    expect(soundKind(button('<button class="ttt-cell"></button>'))).toBe('move');
    expect(soundKind(button('<button class="tap-pad" data-tap-pad></button>'))).toBe('tap');
    expect(soundKind(button('<button data-react="❤️">❤️</button>'))).toBe('react');
    expect(soundKind(button('<button data-leave>Disconnect</button>'))).toBe('leave');
    expect(soundKind(button('<button data-copy-code>Copy code</button>'))).toBe('copy');
    expect(soundKind(button('<button class="chip">Sweet</button>'))).toBe('select');
    expect(soundKind(button('<button class="btn">Join</button>'))).toBe('click');
  });

  it('stays quiet for disabled controls and the beat pad', () => {
    expect(soundKind(button('<button class="btn" disabled>Join</button>'))).toBeNull();
    expect(soundKind(button('<button data-beat>Tap</button>'))).toBeNull();
  });
});
