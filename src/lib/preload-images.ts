const loaded = new Map<string, HTMLImageElement>();

export function preloadImages(urls: readonly string[]): void {
  if (typeof Image === 'undefined') return;
  for (const url of urls) {
    if (!url || loaded.has(url)) continue;
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    loaded.set(url, image);
    image.onerror = () => {
      if (loaded.get(url) === image) loaded.delete(url);
    };
    image.decode?.().catch(() => undefined);
  }
}

export function releaseImages(keep: readonly string[]): void {
  const kept = new Set(keep);
  for (const url of loaded.keys()) {
    if (!kept.has(url)) loaded.delete(url);
  }
}
