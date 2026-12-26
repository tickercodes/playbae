// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { morph } from '../src/lib/player/morph';

describe('morph', () => {
  it('keeps unchanged nodes and only updates what changed', () => {
    const root = document.createElement('div');
    root.innerHTML = '<ul><li class="a">1</li><li class="b">2</li></ul><button>Go</button>';
    const firstLi = root.querySelector('li')!;
    const button = root.querySelector('button')!;

    morph(root, '<ul><li class="a is-p0">1</li><li class="b">3</li></ul><button disabled>Go</button>');

    expect(root.querySelector('li')).toBe(firstLi);
    expect(firstLi.className).toBe('a is-p0');
    expect(root.querySelectorAll('li')[1]!.textContent).toBe('3');
    expect(root.querySelector('button')).toBe(button);
    expect(button.disabled).toBe(true);
  });

  it('adds, removes and replaces nodes', () => {
    const root = document.createElement('div');
    root.innerHTML = '<p>a</p><p>b</p><span>c</span>';
    morph(root, '<p>a</p><div>x</div>');
    expect(root.innerHTML).toBe('<p>a</p><div>x</div>');
    morph(root, '<p>a</p><div>x</div><em>y</em>');
    expect(root.innerHTML).toBe('<p>a</p><div>x</div><em>y</em>');
  });

  it('replaces nodes whose data-key changed', () => {
    const root = document.createElement('div');
    root.innerHTML = '<article data-key="1">one</article>';
    const card = root.firstElementChild;
    morph(root, '<article data-key="2">two</article>');
    expect(root.firstElementChild).not.toBe(card);
    morph(root, '<article data-key="2">two!</article>');
    expect(root.firstElementChild!.textContent).toBe('two!');
  });

  it('removes attributes that disappear', () => {
    const root = document.createElement('div');
    root.innerHTML = '<button disabled data-act="x">b</button>';
    const btn = root.querySelector('button')!;
    morph(root, '<button data-act="y">b</button>');
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('data-act')).toBe('y');
  });
});
