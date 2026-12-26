import type { PlayerId } from '../types';

export type Cell = PlayerId | null;

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/**
 * Returns the indices of a winning line of length >= `k` through `index`
 * (row-major board), or null. Only the last move can create a win, so
 * checking from it is sufficient.
 */
export function winningLine(board: readonly Cell[], cols: number, k: number, index: number): number[] | null {
  const owner = board[index];
  if (owner === null || owner === undefined) return null;
  const rows = board.length / cols;
  const r0 = Math.floor(index / cols);
  const c0 = index % cols;

  for (const [dr, dc] of DIRECTIONS) {
    const line = [index];
    for (const sign of [1, -1]) {
      let r = r0 + dr * sign;
      let c = c0 + dc * sign;
      while (r >= 0 && r < rows && c >= 0 && c < cols && board[r * cols + c] === owner) {
        line.push(r * cols + c);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= k) return line.sort((a, b) => a - b);
  }
  return null;
}
