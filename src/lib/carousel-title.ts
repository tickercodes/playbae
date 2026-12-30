export const CAROUSEL_TITLE_WIDTH = 0.78;
export const CAROUSEL_TITLE_HEIGHT = 0.29;

const BASE_FONT_SIZE = 100;
const BASE_SUB_SIZE = 28;

export function carouselTitleLines(title: string): string[] {
  const words = title.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length === 1 && words[0] === 'BATTLESHIP') return ['BATTLE', 'SHIP'];
  if (words.length <= 1) return words;
  if (words.length === 2) return words;
  if (words.length === 3) return [`${words[0]} ${words[1]}`, words[2]!];
  const splitAt = Math.ceil(words.length / 2);
  return [words.slice(0, splitAt).join(' '), words.slice(splitAt).join(' ')];
}

export function fittedTitleSize(
  cardWidth: number,
  cardHeight: number,
  textWidth: number,
  textHeight: number,
  baseSize = BASE_FONT_SIZE,
): number {
  if (cardWidth <= 0 || cardHeight <= 0 || textWidth <= 0 || textHeight <= 0 || baseSize <= 0) {
    return baseSize;
  }

  const scale = Math.min((cardWidth * CAROUSEL_TITLE_WIDTH) / textWidth, (cardHeight * CAROUSEL_TITLE_HEIGHT) / textHeight);
  return baseSize * scale;
}

function fitTitle(card: HTMLElement): void {
  const lines = [...card.querySelectorAll<HTMLElement>('.game-carousel__title-line')];
  const sub = card.querySelector<HTMLElement>('.game-carousel__title-sub');
  const block = card.querySelector<HTMLElement>('.game-carousel__title');
  if (lines.length === 0 || !block) return;

  const cardBox = card.getBoundingClientRect();
  const targetWidth = cardBox.width * CAROUSEL_TITLE_WIDTH;
  const maxHeight = cardBox.height * CAROUSEL_TITLE_HEIGHT;

  lines.forEach((line) => {
    line.style.fontSize = `${BASE_FONT_SIZE}px`;
  });
  if (sub) sub.style.fontSize = `${BASE_SUB_SIZE}px`;

  const stackWidth = Math.max(...lines.map((line) => line.getBoundingClientRect().width), 1);
  const stackHeight = block.getBoundingClientRect().height;
  const scale = Math.min(targetWidth / stackWidth, maxHeight / Math.max(stackHeight, 1));
  lines.forEach((line) => {
    line.style.fontSize = `${BASE_FONT_SIZE * scale}px`;
  });
  if (sub) sub.style.fontSize = `${BASE_SUB_SIZE * scale}px`;
}

export function fitCarouselTitles(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-game-carousel-card]').forEach(fitTitle);
}

export function bindCarouselTitles(): void {
  const roots = document.querySelectorAll<HTMLElement>('[data-game-carousel]');
  if (roots.length === 0) return;

  const fitAll = () => {
    roots.forEach((root) => fitCarouselTitles(root));
  };

  const start = () => {
    fitAll();
    roots.forEach((root) => {
      if (root.dataset.titleFitBound === 'true') return;
      root.dataset.titleFitBound = 'true';
      const photo = root.querySelector('[data-game-carousel-photo]');
      if (!photo) return;
      new ResizeObserver(fitAll).observe(photo);
    });
  };

  if (document.fonts?.ready) {
    void document.fonts.ready.then(start);
  } else {
    start();
  }
}
