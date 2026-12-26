export type PlayerId = 0 | 1;

/** `'both'` means pass-and-play on a single device: the viewer controls both seats. */
export type Viewer = PlayerId | 'both';

export type Rng = () => number;

export interface ViewContext {
  viewer: Viewer;
  names: readonly [string, string];
}

/**
 * A game is a pure, host-authoritative state machine plus a string view.
 *
 * - `reduce` must be pure and return the *same* state object for illegal
 *   actions so the session can skip a re-render and broadcast.
 * - `redact` strips information a seat must not see yet (secret picks). The
 *   host only ever sends `redact(state, 1)` to the guest, so hidden data never
 *   leaves the host's device.
 * - `view` returns markup; interactive elements carry their action via
 *   `act()` from `./ui` and the session handles DOM events.
 */
export interface GameDefinition<S, A> {
  setup(rng: Rng): S;
  reduce(state: S, action: A, player: PlayerId, rng: Rng): S;
  redact(state: S, viewer: PlayerId): S;
  /** Runtime validation for actions arriving over the network. */
  isAction(value: unknown): value is A;
  view(state: S, ctx: ViewContext): string;
}

// The registry stores heterogeneous games; the session only passes values through.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGame = GameDefinition<any, any>;
