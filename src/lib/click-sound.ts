/** Short click for buttons. Created on the first press so browsers allow audio. */

let ctx: AudioContext | null = null;
let bound = false;

function audio(): AudioContext | null {
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function playClick(): void {
  const audioCtx = audio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.06);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

function isButton(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const el = target.closest('button, .btn, [role="button"], input[type="submit"], input[type="button"]');
  if (!el) return false;
  if (el instanceof HTMLButtonElement && el.disabled) return false;
  if (el instanceof HTMLInputElement && el.disabled) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  return true;
}

export function bindClickSounds(): void {
  if (bound) return;
  bound = true;
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || !isButton(event.target)) return;
      playClick();
    },
    true,
  );
}
