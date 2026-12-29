let label: string | null = null;
const listeners = new Set<() => void>();

export function getLocalPlayLabel(): string | null {
  return label;
}

export function setLocalPlayLabel(next: string | null): void {
  if (next === label) return;
  label = next;
  listeners.forEach((listener) => listener());
}

export function subscribeLocalPlay(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
