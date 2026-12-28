/** Parabolic ball track matching Perceptle Standard Track (symmetric arc, ~52% visible). */

export interface TrackFlight {
  x0: number;
  vx: number;
  vy: number;
  g: number;
  tLand: number;
  land: number;
  hideAt: number;
  peakY: number;
}

const GRAVITY = 820;
const HIDE_FRAC = 0.52;
const FIELD = 1000;

export function positionAt(flight: TrackFlight, t: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(flight.tLand, t));
  return {
    x: flight.x0 + flight.vx * clamped,
    y: Math.max(0, flight.vy * clamped - 0.5 * flight.g * clamped * clamped),
  };
}

export function generateTrackFlight(rng: () => number): TrackFlight {
  for (let attempt = 0; attempt < 300; attempt++) {
    const x0 = 48 + Math.floor(rng() * 88);
    const vx = 210 + Math.floor(rng() * 210);
    const vy = 390 + Math.floor(rng() * 240);
    const tLand = (2 * vy) / GRAVITY;
    const land = x0 + vx * tLand;
    const peakY = (vy * vy) / (2 * GRAVITY);
    if (land >= 200 && land <= FIELD - 40 && tLand >= 1.15 && tLand <= 3.4 && peakY >= 120 && peakY <= 320) {
      return {
        x0,
        vx,
        vy,
        g: GRAVITY,
        tLand,
        land: Math.round(land),
        hideAt: tLand * HIDE_FRAC,
        peakY,
      };
    }
  }
  const vy = 480;
  const tLand = (2 * vy) / GRAVITY;
  const x0 = 72;
  const vx = 265;
  const peakY = (vy * vy) / (2 * GRAVITY);
  return {
    x0,
    vx,
    vy,
    g: GRAVITY,
    tLand,
    land: Math.round(x0 + vx * tLand),
    hideAt: tLand * HIDE_FRAC,
    peakY,
  };
}

export const DOT_FLASH_MS = 2000;
export const DOT_COUNTDOWN_MS = 3000;
export const DOT_MIN = 45;
export const DOT_MAX = 85;