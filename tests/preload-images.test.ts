import { describe, expect, it } from 'vitest';
import { GAME_LOADERS } from '../src/games/registry';
import type { GameSlug } from '../src/data/game-slugs';
import { splitBanner } from '../src/lib/player/banner';

const ILLUSTRATED: GameSlug[] = [
  'memory-match',
  'another-us',
  'gift-market',
  'hatch-day',
  'music-box',
  'love-dice',
  'strip-high-low',
  'fantasy-match',
  'scratch-and-tease',
  'ribbon-pull',
  'dirty-minds',
  'roleplay-roulette',
  'keep-a-straight-face',
  'midnight-menu',
];

describe('game image preloading', () => {
  it.each(ILLUSTRATED)('lists the images %s can show', async (slug) => {
    const game = await GAME_LOADERS[slug]();
    expect(game.images?.length).toBeGreaterThan(0);
    expect(new Set(game.images).size).toBe(game.images?.length);
  });
});

describe('disconnect banner', () => {
  it('keeps the rejoin code apart from the player name', () => {
    expect(splitBanner('Muffin disconnected. Rejoin with code ABC123.')).toEqual(['Muffin', ' disconnected. Rejoin with code ABC123.']);
    expect(splitBanner('Reconnecting…')).toBeNull();
  });
});
