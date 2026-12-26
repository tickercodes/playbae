interface ImportMetaEnv {
  /** Self-hosted PeerJS signaling server; defaults to the public PeerJS cloud. */
  readonly PUBLIC_PEER_HOST?: string;
  readonly PUBLIC_PEER_PORT?: string;
  readonly PUBLIC_PEER_PATH?: string;
  readonly PUBLIC_PEER_SECURE?: string;
  /** JSON array of extra RTCIceServer entries, e.g. a TURN relay for strict NATs. */
  readonly PUBLIC_ICE_SERVERS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
