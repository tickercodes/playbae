import { describe, expect, it } from 'vitest';
import { CAROUSEL_TITLE_HEIGHT, CAROUSEL_TITLE_WIDTH, carouselTitleLines, fittedTitleSize } from '../src/lib/carousel-title';

describe('carousel titles', () => {
  it('stacks multi-word game names onto tight lines', () => {
    expect(carouselTitleLines('Battleship')).toEqual(['BATTLE', 'SHIP']);
    expect(carouselTitleLines('Tic Tac Toe')).toEqual(['TIC TAC', 'TOE']);
    expect(carouselTitleLines('How Well Do You Know Me?')).toEqual(['HOW WELL DO', 'YOU KNOW ME?']);
  });

  it('sizes a short title to the title band height', () => {
    const size = fittedTitleSize(500, 320, 200, 80);
    expect(size).toBeCloseTo(100 * ((320 * CAROUSEL_TITLE_HEIGHT) / 80));
  });

  it('sizes a long title to the title band width', () => {
    const size = fittedTitleSize(500, 320, 900, 80);
    expect(size).toBeCloseTo(100 * ((500 * CAROUSEL_TITLE_WIDTH) / 900));
  });
});
