import type { DataConnection, MediaConnection, Peer, PeerOptions } from 'peerjs';

/**
 * Peer-to-peer transport over WebRTC data channels.
 *
 * The PeerJS signaling server only brokers the initial handshake (exchanging
 * connection offers between the two browsers). Game state and chat then flow
 * directly between the partners and are never sent to or stored on a server.
 * Self-host the signaling server and add a TURN relay with the PUBLIC_PEER_*
 * and PUBLIC_ICE_SERVERS env vars (see README).
 */

export interface Channel {
  readonly remoteId: string;
  send(message: unknown): void;
  close(): void;
  onMessage(handler: (message: unknown) => void): void;
  onClose(handler: () => void): void;
}

export interface VoiceLink {
  readonly remoteId: string;
  call(stream: MediaStream): MediaConnection;
  onCall(handler: (call: MediaConnection) => void): () => void;
}

export type RoomErrorKind = 'code-taken' | 'not-found' | 'network' | 'unsupported' | 'timeout';

export class RoomError extends Error {
  constructor(readonly kind: RoomErrorKind, message?: string) {
    super(message ?? kind);
    this.name = 'RoomError';
  }
}

export interface HostTransport {
  onGuest(handler: (channel: Channel) => void): void;
  voiceFor(remoteId: string): VoiceLink;
  close(): void;
}

const PEER_PREFIX = 'playbae v1-';
const JOIN_TIMEOUT_MS = 15_000;

function peerOptions(): PeerOptions {
  const env = import.meta.env;
  const options: PeerOptions = { debug: 0 };
  if (env.PUBLIC_PEER_HOST) {
    options.host = env.PUBLIC_PEER_HOST;
    options.port = Number(env.PUBLIC_PEER_PORT ?? 443);
    options.path = env.PUBLIC_PEER_PATH ?? '/';
    options.secure = env.PUBLIC_PEER_SECURE !== 'false';
  }
  const iceServers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
  if (env.PUBLIC_ICE_SERVERS) {
    try {
      iceServers.push(...(JSON.parse(env.PUBLIC_ICE_SERVERS) as RTCIceServer[]));
    } catch {
      console.warn('PUBLIC_ICE_SERVERS is not valid JSON; ignoring it.');
    }
  }
  options.config = { iceServers };
  return options;
}

async function createPeer(id?: string): Promise<Peer> {
  if (typeof RTCPeerConnection === 'undefined') throw new RoomError('unsupported', 'This browser does not support WebRTC.');
  const { Peer } = await import('peerjs');
  return id ? new Peer(id, peerOptions()) : new Peer(peerOptions());
}

function voiceLink(peer: Peer, remoteId: string): VoiceLink {
  return {
    remoteId,
    call: (stream) => peer.call(remoteId, stream),
    onCall(handler) {
      const listener = (call: MediaConnection) => {
        if (call.peer === remoteId) handler(call);
      };
      peer.on('call', listener);
      return () => peer.off('call', listener);
    },
  };
}

function wrap(conn: DataConnection): Channel {
  let closeHandler: (() => void) | null = null;
  let closed = false;
  const fireClose = () => {
    if (closed) return;
    closed = true;
    closeHandler?.();
  };
  conn.on('close', fireClose);
  conn.on('error', fireClose);
  // ICE failure (e.g. a dropped mobile network) doesn't always emit 'close'.
  conn.on('iceStateChanged', (state) => {
    if (state === 'failed' || state === 'closed' || state === 'disconnected') fireClose();
  });
  return {
    remoteId: conn.peer,
    send: (message) => {
      if (conn.open) void conn.send(message);
    },
    close: () => conn.close(),
    onMessage: (handler) => conn.on('data', handler),
    onClose: (handler) => {
      closeHandler = handler;
    },
  };
}

function peerErrorKind(err: unknown): RoomErrorKind {
  const type = (err as { type?: string } | null)?.type;
  if (type === 'unavailable-id') return 'code-taken';
  if (type === 'peer-unavailable') return 'not-found';
  if (type === 'browser-incompatible') return 'unsupported';
  return 'network';
}

export async function openHost(code: string): Promise<HostTransport> {
  const peer = await createPeer(PEER_PREFIX + code);
  await new Promise<void>((resolve, reject) => {
    peer.once('open', () => resolve());
    peer.once('error', (err) => {
      peer.destroy();
      reject(new RoomError(peerErrorKind(err), String(err)));
    });
  });
  // Keep the signaling connection alive so a guest can (re)join after a drop.
  peer.on('disconnected', () => {
    if (!peer.destroyed) peer.reconnect();
  });
  return {
    onGuest(handler) {
      peer.on('connection', (conn) => conn.on('open', () => handler(wrap(conn))));
    },
    voiceFor: (remoteId) => voiceLink(peer, remoteId),
    close: () => peer.destroy(),
  };
}

export async function joinHost(code: string): Promise<Channel & VoiceLink & { destroy(): void }> {
  const peer = await createPeer();
  try {
    const conn = await new Promise<DataConnection>((resolve, reject) => {
      const timer = setTimeout(() => reject(new RoomError('timeout')), JOIN_TIMEOUT_MS);
      peer.once('error', (err) => {
        clearTimeout(timer);
        reject(new RoomError(peerErrorKind(err), String(err)));
      });
      peer.once('open', () => {
        const c = peer.connect(PEER_PREFIX + code, { reliable: true, serialization: 'json' });
        c.once('open', () => {
          clearTimeout(timer);
          resolve(c);
        });
      });
    });
    const channel = wrap(conn);
    return { ...channel, ...voiceLink(peer, channel.remoteId), destroy: () => peer.destroy() };
  } catch (err) {
    peer.destroy();
    throw err;
  }
}
