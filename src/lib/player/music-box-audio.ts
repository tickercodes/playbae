import { MELODY_STEPS, noteMidi, REST, stepSeconds, type Tune } from '../music-box';

type Part = 'melody' | 'bass';

/** CC0 recordings from VSCO 2 Community Edition, named by their sounding MIDI note. */
const files = import.meta.glob<string>('../../assets/audio/music-box/*.mp3', { query: '?url', import: 'default', eager: true });

interface Sample {
  part: Part;
  midi: number;
  url: string;
  buffer?: AudioBuffer;
}

const samples: Sample[] = Object.entries(files).map(([path, url]) => {
  const [, kind, midi] = /(bell|bass)-(\d+)\.mp3$/.exec(path)!;
  return { part: kind === 'bell' ? 'melody' : 'bass', midi: Number(midi), url };
});

const LEVEL: Record<Part, number> = { melody: 0.55, bass: 0.42 };
export const LOOPS = 2;

let ctx: AudioContext | null = null;
let loading: Promise<void> | null = null;
let live: GainNode | null = null;

export function audioContext(): AudioContext | null {
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function loadSamples(): Promise<void> {
  const audio = audioContext();
  if (!audio) return Promise.reject(new Error('Audio is not supported'));
  loading ??= Promise.all(
    samples.map(async (s) => {
      const res = await fetch(s.url);
      if (!res.ok) throw new Error(`Could not load ${s.url}`);
      s.buffer = await audio.decodeAudioData(await res.arrayBuffer());
    }),
  ).then(
    () => undefined,
    (err: unknown) => {
      loading = null;
      throw err;
    },
  );
  return loading;
}

function voice(audio: BaseAudioContext, out: AudioNode, part: Part, midi: number, at: number): void {
  const pool = samples.filter((s) => s.part === part && s.buffer);
  if (pool.length === 0) return;
  const sample = pool.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a));
  const src = audio.createBufferSource();
  src.buffer = sample.buffer!;
  src.playbackRate.value = 2 ** ((midi - sample.midi) / 12);
  const gain = audio.createGain();
  gain.gain.value = LEVEL[part];
  src.connect(gain).connect(out);
  src.start(at);
}

function schedule(audio: BaseAudioContext, out: AudioNode, tune: Tune, start: number, loops: number): number {
  const step = stepSeconds(tune.mood);
  for (let loop = 0; loop < loops; loop++) {
    const base = start + loop * step * MELODY_STEPS;
    tune.melody.forEach((row, i) => {
      if (row !== REST) voice(audio, out, 'melody', noteMidi(tune.mood, 'melody', row), base + i * step);
    });
    tune.bass.forEach((row, i) => {
      if (row !== REST) voice(audio, out, 'bass', noteMidi(tune.mood, 'bass', row), base + i * 2 * step);
    });
  }
  return loops * step * MELODY_STEPS;
}

export function previewNote(mood: number, part: Part, row: number): void {
  const audio = audioContext();
  if (!audio) return;
  void loadSamples()
    .then(() => voice(audio, audio.destination, part, noteMidi(mood, part, row), audio.currentTime))
    .catch(() => {});
}

export function stopTune(): void {
  if (!live || !ctx) return;
  const out = live;
  live = null;
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
  window.setTimeout(() => out.disconnect(), 200);
}

/** Starts playback and returns its start time on the audio clock. */
export async function playTune(tune: Tune): Promise<{ start: number; length: number } | null> {
  const audio = audioContext();
  if (!audio) return null;
  await loadSamples();
  stopTune();
  live = audio.createGain();
  live.connect(audio.destination);
  const start = audio.currentTime + 0.05;
  return { start, length: schedule(audio, live, tune, start, LOOPS) };
}

export async function renderTune(tune: Tune): Promise<Blob> {
  await loadSamples();
  const rate = 44100;
  const seconds = LOOPS * stepSeconds(tune.mood) * MELODY_STEPS + 1.8;
  const offline = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  schedule(offline, offline.destination, tune, 0, LOOPS);
  const buffer = await offline.startRendering();
  return wav(buffer.getChannelData(0), rate);
}

function wav(data: Float32Array, rate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const text = (at: number, s: string) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + data.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, data.length * 2, true);
  data.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
  return new Blob([view], { type: 'audio/wav' });
}
