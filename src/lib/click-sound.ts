/** Distinct short sounds for different controls. Created on the first press so browsers allow audio. */

export type SoundKind = 'click' | 'confirm' | 'soft' | 'mood' | 'move' | 'tap' | 'send' | 'react' | 'copy' | 'leave' | 'select';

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
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.008);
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
  if (kind === 'confirm') {
    tone(audioCtx, now, 520, 0.07, 'triangle', 0.07, 740);
    tone(audioCtx, now + 0.05, 780, 0.08, 'sine', 0.05);
    return;
  }
  if (kind === 'soft') {
    tone(audioCtx, now, 420, 0.05, 'sine', 0.035, 320);
    return;
  }
  if (kind === 'mood') {
    tone(audioCtx, now, 523, 0.08, 'triangle', 0.05);
    tone(audioCtx, now + 0.06, 659, 0.08, 'triangle', 0.045);
    tone(audioCtx, now + 0.12, 784, 0.1, 'sine', 0.04);
    return;
  }
  if (kind === 'move') {
    tone(audioCtx, now, 240, 0.05, 'square', 0.03, 180);
    return;
  }
  if (kind === 'tap') {
    tone(audioCtx, now, 880, 0.035, 'square', 0.028, 640);
    return;
  }
  if (kind === 'send') {
    tone(audioCtx, now, 660, 0.06, 'sine', 0.05, 920);
    return;
  }
  if (kind === 'react') {
    tone(audioCtx, now, 740, 0.05, 'triangle', 0.04, 980);
    return;
  }
  if (kind === 'copy') {
    tone(audioCtx, now, 900, 0.04, 'sine', 0.035);
    tone(audioCtx, now + 0.05, 1200, 0.05, 'sine', 0.03);
    return;
  }
  if (kind === 'leave') {
    tone(audioCtx, now, 360, 0.09, 'triangle', 0.05, 180);
    return;
  }
  if (kind === 'select') {
    tone(audioCtx, now, 500, 0.045, 'triangle', 0.04, 560);
    return;
  }
  tone(audioCtx, now, 640, 0.06, 'triangle', 0.06, 280);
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
  // Keep the Beat already plays its own clicks.
  if (el.closest('[data-beat]')) return null;
  if (el.closest('.mood-card')) return 'mood';
  if (el.closest('[data-leave], [data-cancel-invite], .invite-cancel, [data-voice-decline], [data-voice-end]')) return 'leave';
  if (el.closest('[data-react]')) return 'react';
  if (el.closest('[data-chat-form]')) return 'send';
  if (el.closest('[data-copy-code], [data-copy-link], [data-share-link]')) return 'copy';
  if (el.closest('[data-tap-pad], [data-tap-arm], .tap-pad, .tap-start')) return 'tap';
  if (
    el.closest(
      '.ttt-cell, .c4-col, .ck-sq, .db-line, .mm-card, .bs-cell, .pc-option, .tod-pick, .ad-spot, .ad-option, .ad-ribbon, .ad-tap, .ad-die, .ad-scratch, .ad-reel, .sense-land, .sense-split, [data-angle-lock]',
    )
  ) {
    return 'move';
  }
  if (el.closest('.chip, .play-choice__option')) return 'select';
  if (el.classList.contains('btn--primary') || el.closest('.btn--primary')) return 'confirm';
  if (el.classList.contains('btn--ghost') || el.closest('.btn--ghost')) return 'soft';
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
