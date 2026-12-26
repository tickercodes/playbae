import { GAME_SLUGS, type GameSlug } from '../../data/game-slugs';

/** Unambiguous alphabet: no 0/O, 1/I/L. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/**
 * Room codes are 6 characters and carry the game (index into GAME_SLUGS), so a
 * guest can be routed to the right game without any lookup service.
 *
 * One character only covers 31 games. The first character is the index within a
 * bank of 31, and whether the second character's position is even or odd picks
 * the bank. That allows 62 games and leaves about 14M random codes per game.
 */
const BANK_SIZE = CODE_ALPHABET.length;
const BANKS = 2;

export function createRoomCode(game: GameSlug, randomInt: (max: number) => number = secureRandomInt): string {
  const index = GAME_SLUGS.indexOf(game);
  if (index < 0 || index >= BANK_SIZE * BANKS) throw new Error(`Unknown game: ${game}`);
  const bank = Math.floor(index / BANK_SIZE);
  const bankChars = Math.ceil((BANK_SIZE - bank) / BANKS);
  let code = CODE_ALPHABET[index % BANK_SIZE]! + CODE_ALPHABET[bank + BANKS * randomInt(bankChars)]!;
  for (let i = code.length; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/** Returns the game a code belongs to, or null if the code is malformed. */
export function parseRoomCode(input: string): { code: string; game: GameSlug } | null {
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== CODE_LENGTH) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  const bank = CODE_ALPHABET.indexOf(code[1]!) % BANKS;
  const game = GAME_SLUGS[bank * BANK_SIZE + CODE_ALPHABET.indexOf(code[0]!)];
  return game ? { code, game } : null;
}

function secureRandomInt(max: number): number {
  // Rejection sampling avoids modulo bias.
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0]! >= limit);
  return buf[0]! % max;
}
