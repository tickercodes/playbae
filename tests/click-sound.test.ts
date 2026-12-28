// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { soundKind } from '../src/lib/click-sound';

function button(html: string): HTMLElement {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  return wrap.firstElementChild as HTMLElement;
}

describe('soundKind', () => {
  it('maps controls to one of three click sounds', () => {
    expect(soundKind(button('<button class="btn btn--primary">Guess</button>'))).toBe('confirm');
    expect(soundKind(button('<button class="btn btn--ghost">Pass</button>'))).toBe('soft');
    expect(soundKind(button('<button data-leave>Disconnect</button>'))).toBe('soft');
    expect(soundKind(button('<button class="mood-card">Play now</button>'))).toBe('click');
    expect(soundKind(button('<button class="ttt-cell"></button>'))).toBe('click');
    expect(soundKind(button('<button class="tap-pad" data-tap-pad></button>'))).toBe('click');
    expect(soundKind(button('<button data-react="❤️">❤️</button>'))).toBe('click');
    expect(soundKind(button('<button data-copy-code>Copy code</button>'))).toBe('click');
    expect(soundKind(button('<button class="chip">Sweet</button>'))).toBe('click');
    expect(soundKind(button('<button class="btn">Join</button>'))).toBe('click');
  });

  it('stays quiet for disabled controls and the beat pad', () => {
    expect(soundKind(button('<button class="btn" disabled>Join</button>'))).toBeNull();
    expect(soundKind(button('<button data-beat>Tap</button>'))).toBeNull();
  });
});