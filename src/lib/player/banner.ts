const REJOIN = /^(.+?)( disconnected\. Rejoin with code \S+\.)$/;

export function splitBanner(text: string): [string, string] | null {
  const match = REJOIN.exec(text);
  return match ? [match[1]!, match[2]!] : null;
}

export function createBanner(banner: HTMLElement) {
  const fit = () => {
    if (banner.hidden || !banner.clientWidth) return;
    banner.style.removeProperty('font-size');
    const style = getComputedStyle(banner);
    const padding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
    const available = banner.clientWidth - padding;
    const parts = [...banner.children] as HTMLElement[];
    const needed = parts.length ? parts.reduce((sum, part) => sum + part.scrollWidth, 0) : banner.scrollWidth - padding;
    if (available <= 0 || needed <= available) return;
    const size = Number.parseFloat(style.fontSize);
    const floor = parts.length ? Math.min(size, 11) : 0;
    const next = Math.max(floor, Math.floor(((size * (available - 2)) / needed) * 10) / 10);
    banner.style.fontSize = `${next}px`;
  };

  let width = 0;
  const observer =
    'ResizeObserver' in window
      ? new ResizeObserver(() => {
          if (banner.clientWidth === width) return;
          width = banner.clientWidth;
          fit();
        })
      : null;
  observer?.observe(banner);
  document.fonts?.ready.then(fit).catch(() => undefined);

  return {
    set(text: string | null) {
      banner.hidden = !text;
      if (banner.textContent === (text ?? '')) return;
      const parts = text ? splitBanner(text) : null;
      if (parts) {
        const name = document.createElement('span');
        name.className = 'player__banner-name';
        name.textContent = parts[0];
        const rest = document.createElement('span');
        rest.className = 'player__banner-rest';
        rest.textContent = parts[1];
        banner.replaceChildren(name, rest);
      } else {
        banner.replaceChildren();
        if (text) banner.append(text);
      }
      fit();
    },
    destroy() {
      observer?.disconnect();
    },
  };
}
