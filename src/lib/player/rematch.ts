import { isRecord } from '../../games/ui';

/** True when the current game state accepts a `{ type: 'rematch' }` action (round or match over). */
export function canRematch(state: unknown): boolean {
  if (!isRecord(state)) return false;
  if (state.winner !== null && state.winner !== undefined) return true;
  if (state.draw === true) return true;
  if (state.phase === 'over') return true;
  return false;
}
