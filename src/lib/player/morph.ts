/**
 * Minimal DOM morph: updates `root` in place to match `html`.
 *
 * Game views return a full HTML string on every state change. Replacing
 * innerHTML would recreate every node, replaying entrance animations and
 * dropping focus. Morphing keeps nodes whose tag matches at the same position,
 * so CSS transitions and animations only fire on what actually changed (the
 * new disc, the flipped card) and the focused button stays focused.
 */
export function morph(root: Element, html: string): void {
  const template = document.createElement('template');
  template.innerHTML = html;
  morphChildren(root, template.content);
}

function morphChildren(from: ParentNode, to: ParentNode): void {
  const next = Array.from(to.childNodes);
  let current = from.firstChild;

  for (const target of next) {
    if (!current) {
      from.appendChild(target);
      continue;
    }
    if (sameKind(current, target)) {
      morphNode(current, target);
      current = current.nextSibling;
    } else {
      const replaced = current;
      current = current.nextSibling;
      from.replaceChild(target, replaced);
    }
  }
  while (current) {
    const extra = current;
    current = current.nextSibling;
    from.removeChild(extra);
  }
}

function sameKind(a: Node, b: Node): boolean {
  if (a.nodeType !== b.nodeType) return false;
  if (a.nodeType !== Node.ELEMENT_NODE) return true;
  const ea = a as Element;
  const eb = b as Element;
  // `data-key` lets a view force a fresh node (e.g. a new card should re-enter).
  return ea.tagName === eb.tagName && ea.getAttribute('data-key') === eb.getAttribute('data-key');
}

function morphNode(from: Node, to: Node): void {
  if (from.nodeType !== Node.ELEMENT_NODE) {
    if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
    return;
  }
  const a = from as Element;
  const b = to as Element;
  for (const { name } of Array.from(a.attributes)) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of Array.from(b.attributes)) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  // `disabled` is reflected as a property; keep it in sync for buttons.
  if (a instanceof HTMLButtonElement) a.disabled = (b as HTMLButtonElement).hasAttribute('disabled');
  morphChildren(a, b);
}
