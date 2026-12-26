/**
 * Partner voice over the same peer connection as the game.
 * Audio stays between the two browsers and is never recorded or stored.
 */
import type { MediaConnection } from 'peerjs';
import { getVisit, getVoiceLink, subscribeVisit } from './visit';

export type VoicePhase = 'idle' | 'calling' | 'incoming' | 'live' | 'blocked';

export interface VoiceSnapshot {
  phase: VoicePhase;
  muted: boolean;
  detail: string;
}

type Listener = () => void;

const listeners = new Set<Listener>();

let phase: VoicePhase = 'idle';
let muted = false;
let detail = '';
let local: MediaStream | null = null;
let remote: MediaStream | null = null;
let active: MediaConnection | null = null;
let pending: MediaConnection | null = null;
let stopListening: (() => void) | null = null;
let watching = false;
let audio: HTMLAudioElement | null = null;

function emit(): void {
  listeners.forEach((fn) => fn());
  paintRemote();
}

export function getVoice(): VoiceSnapshot {
  return { phase, muted, detail };
}

export function subscribeVoice(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function paintRemote(): void {
  if (!audio) return;
  if (audio.srcObject !== remote) audio.srcObject = remote;
  if (remote) void audio.play().catch(() => {});
}

export function bindVoiceAudio(element: HTMLAudioElement | null): void {
  audio = element;
  paintRemote();
}

function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

function reset(next: VoicePhase = 'idle', message = ''): void {
  active?.close();
  pending?.close();
  active = null;
  pending = null;
  stopStream(local);
  local = null;
  remote = null;
  muted = false;
  phase = next;
  detail = message;
  emit();
}

async function mic(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
  return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
}

function watchCall(call: MediaConnection): void {
  active = call;
  call.on('stream', (stream) => {
    remote = stream;
    phase = 'live';
    detail = 'Voice on';
    emit();
  });
  call.on('close', () => {
    if (active !== call) return;
    reset('idle', 'Voice ended');
  });
  call.on('error', () => {
    if (active !== call) return;
    reset('idle', 'Voice could not connect');
  });
}

function listen(): void {
  stopListening?.();
  stopListening = null;
  const link = getVoiceLink();
  if (!link || !getVisit().connected) {
    if (phase !== 'idle') reset();
    return;
  }
  stopListening = link.onCall((call) => {
    if (phase === 'live' || phase === 'calling' || phase === 'incoming') {
      call.close();
      return;
    }
    pending = call;
    phase = 'incoming';
    detail = `${getVisit().partner} wants to talk`;
    call.on('close', () => {
      if (pending !== call) return;
      pending = null;
      phase = 'idle';
      detail = '';
      emit();
    });
    emit();
  });
}

export function watchVoice(): void {
  if (watching) return;
  watching = true;
  subscribeVisit(() => listen());
  listen();
}

export async function startVoice(): Promise<void> {
  const link = getVoiceLink();
  if (!link || phase === 'live' || phase === 'calling') return;
  try {
    local = await mic();
  } catch {
    phase = 'blocked';
    detail = 'Microphone permission is needed for voice';
    emit();
    return;
  }
  phase = 'calling';
  detail = 'Calling…';
  emit();
  const call = link.call(local);
  watchCall(call);
}

export async function acceptVoice(): Promise<void> {
  const call = pending;
  if (!call) return;
  try {
    local = await mic();
  } catch {
    phase = 'blocked';
    detail = 'Microphone permission is needed for voice';
    emit();
    return;
  }
  pending = null;
  call.answer(local);
  watchCall(call);
  phase = 'calling';
  detail = 'Connecting voice…';
  emit();
}

export function declineVoice(): void {
  pending?.close();
  pending = null;
  phase = 'idle';
  detail = '';
  emit();
}

export function endVoice(): void {
  reset();
}

export function toggleMute(): void {
  if (!local || phase !== 'live') return;
  muted = !muted;
  local.getAudioTracks().forEach((track) => {
    track.enabled = !muted;
  });
  detail = muted ? 'Muted' : 'Voice on';
  emit();
}
