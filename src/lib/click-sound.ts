export type SoundKind = 'click' | 'confirm' | 'soft';

let ctx: AudioContext | null = null;
let bound = false;

function audio(): AudioContext | null {
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(
  audioCtx: AudioContext,
  start: number,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  endFreq = freq,
): void {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.01);
}

export function playSound(kind: SoundKind): void {
  const audioCtx = audio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  if (kind === 'soft') {
    tone(audioCtx, now, 980, 0.038, 'sine', 0.028, 1180);
    return;
  }
  if (kind === 'confirm') {
    tone(audioCtx, now, 523, 0.055, 'sine', 0.045, 659);
    tone(audioCtx, now + 0.045, 659, 0.07, 'sine', 0.038, 784);
    return;
  }
  tone(audioCtx, now, 720, 0.05, 'triangle', 0.05, 540);
}

function disabled(el: Element): boolean {
  if (el instanceof HTMLButtonElement && el.disabled) return true;
  if (el instanceof HTMLInputElement && el.disabled) return true;
  return el.getAttribute('aria-disabled') === 'true';
}

export function soundKind(target: EventTarget | null): SoundKind | null {
  if (!(target instanceof Element)) return null;
  const el = target.closest('button, .btn, [role="button"], input[type="submit"], input[type="button"]');
  if (!el || disabled(el)) return null;
  if (el.closest('[data-beat], [data-note], [data-tune-play]')) return null;
  if (el.classList.contains('btn--primary') || el.closest('.btn--primary')) return 'confirm';
  if (
    el.classList.contains('btn--ghost') ||
    el.closest('.btn--ghost') ||
    el.closest('[data-leave], [data-cancel-invite], .invite-cancel, [data-voice-decline], [data-voice-end]')
  ) {
    return 'soft';
  }
  return 'click';
}

export function bindClickSounds(): void {
  if (bound) return;
  bound = true;
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      const kind = soundKind(event.target);
      if (kind) playSound(kind);
    },
    true,
  );
}