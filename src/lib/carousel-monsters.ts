export function carouselMonsterAt<T>(monsters: readonly T[], index: number): T {
  if (monsters.length === 0) {
    throw new Error('Carousel monsters list is empty');
  }
  return monsters[((index % monsters.length) + monsters.length) % monsters.length]!;
}
