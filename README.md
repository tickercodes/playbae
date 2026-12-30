# PlayBae

Free games for couples: play on one phone, or on two phones connected with a
private code. No accounts, no backend, nothing stored.

- **35 games**: Tic Tac Toe, Dots and Boxes, Memory Match, Battleship, Checkers,
  Guess the Number, Guess the Movie, Tap Battle, Draw and Guess, Dot Count,
  Ball Landing, Set the Angle, Split the Line, Truth or Dare, Would You Rather,
  Never Have I Ever, How Well Do You Know Me?, 36 Questions, Love Language Quiz,
  Deep Questions, Flirty Questions, Date Night Match, four keepsake games and
  nine after-dark games.
- **Long-form guides** (`src/content/blog`) across topic hubs, written for
  search (SEO) and AI answer engines (GEO).

```sh
npm install
npm run dev        # http://localhost:4321
npm test           # game rules, multiplayer sessions, content integrity
npm run check      # astro check (TypeScript + templates)
npm run build      # static site in dist/
```

## Architecture

| Layer | Location | Responsibility |
| --- | --- | --- |
| Pages | `src/pages` | Static Astro routes; all article and question text is server-rendered HTML |
| Content | `src/content/blog`, `src/data` | Markdown guides (schema in `src/content.config.ts`), game catalog, question decks |
| Games | `src/games` | Pure reducers + string views, one module per game (`GameDefinition` in `types.ts`) |
| Sessions | `src/lib/multiplayer/session.ts` | Runs a game locally, as host, or as guest |
| Transport | `src/lib/multiplayer/transport.ts` | WebRTC data channels via PeerJS, behind a small `Channel` interface |
| Player UI | `src/components/GamePlayer.astro`, `src/lib/player/mount.ts` | Lobby, invites, stage rendering, chat |

### Games are pure state machines

Each game exports `setup`, `reduce`, `redact`, `isAction` and `view`. `reduce`
returns the same object for illegal moves, so turn order and rules are enforced
in one place and are unit-testable without a DOM. Interactive elements encode
their action with `act()`; the session handles clicks, re-rendering, focus
restoration and timed `data-auto` actions (e.g. flipping back mismatched
memory cards).

Two shared engines keep games small:

- `shared/paired-choice.ts`: both partners answer secretly, then reveal
  (Would You Rather, Never Have I Ever, couple quiz, love languages, date match).
- `question-decks.ts`: turn based conversation decks.

### Two-phone play without a backend

1. The host picks a game; the browser creates a 6 character code. The first
   character encodes the game (index into `src/data/game-slugs.ts`, **append
   only**), so `/play` routes a guest without any lookup service.
2. The host registers that code as its peer ID on a PeerJS signaling server and
   waits. The guest connects to it; the signaling server only relays the WebRTC
   handshake.
3. Gameplay and chat then flow over an encrypted, direct data channel. The
   **host is authoritative**: it validates every guest action with the game's
   reducer and sends back `redact(state, guest)`, so hidden information (secret
   picks, face-down cards) never leaves the host's device.
4. Rooms accept exactly one partner; a dropped guest can rejoin with the same
   code while the host tab stays open. Closing the tab ends everything.

Messages are versioned and validated (`protocol.ts`); chat and names are
length-capped, stripped of control characters and always rendered as text.

#### Configuration

Copy `.env.example` to `.env`. By default the public PeerJS cloud server and a
public STUN server are used. For production you should:

- **Self-host signaling** (`npx peerjs --port 9000 --path /pb`) and set
  `PUBLIC_PEER_HOST`, `PUBLIC_PEER_PORT`, `PUBLIC_PEER_PATH`.
- **Add a TURN relay** (e.g. coturn or a managed provider) via
  `PUBLIC_ICE_SERVERS`: some mobile carrier and corporate networks (symmetric
  NAT, strict firewalls) can't connect peer-to-peer without one.

## Design

Visual rules, tokens and motion principles are in [`DESIGN.md`](DESIGN.md).
They follow Anthropic's open-source `frontend-design` skill
(`anthropics/skills`) and are verified with the Impeccable detector
(`npx impeccable detect src/` plus rendered-page scans), which currently
reports zero findings. Fonts are self-hosted via Fontsource.

## SEO & GEO

- Static HTML for every page (no client-only content); games load as small
  per-game chunks only when started.
- Per page: canonical URL, Open Graph/Twitter tags, article metadata, and a
  connected JSON-LD `@graph` (Organization, WebSite, WebPage, BreadcrumbList,
  plus BlogPosting, FAQPage, ItemList, VideoGame + HowTo as relevant).
- Articles render an answer-first **Quick answer** box and key takeaways from
  frontmatter, a table of contents from H2s, and FAQs (all schema-validated).
  Writing rules live in [`docs/content-guide.md`](docs/content-guide.md).
- Game pages include the complete question lists as crawlable HTML, generated
  from the same deck data the game uses.
- `robots.txt` explicitly allows AI search crawlers; `/llms.txt` (index) and
  `/llms-full.txt` (full corpus) are generated from content at build time;
  sitemap and RSS are automatic.
- The footer offers "Ask AI about PlayBae" links that prefill a summary prompt.

`npm test` (`tests/content.test.ts`) fails on broken internal links, posts
without two tables, a body H1, or unbalanced decks.

## Research notes (lovebae.app)

Lovebae.app was analysed with REA (headless Chrome + `inspect_web_page` /
`analyze_web_bundle`) for structure only; no copy was reused.

| Lovebae section | PlayBae equivalent |
| --- | --- |
| `/games` + 11 game pages | `/games` + 20 playable games + `/games/long-distance-games` |
| `/play` (join with code) | `/play` (code → game routing, no server lookup) |
| `/blog` (~55 posts) | `/blog` (30 original posts, tables + listicles + FAQ schema) |
| `/topics/*` (19 hubs) | `/topics/*` (15 hubs, generated only when they have content) |
| `/features/*` | `/features/*` (private rooms, long distance, pass & play, no signup) |
| `/compare/*` | `/compare/*` (category comparisons, no unverifiable competitor claims) |
| Privacy, terms, support | `/privacy`, `/terms`, `/support`, `/about` |
| Rooms via `POST /api/rooms`, OTP login | Peer-to-peer rooms, no accounts, nothing stored |

Not carried over: login/creator dashboards, waitlist and user-generated content
(they require a backend), testimonials (we won't publish unverifiable ones), and
the 10 translated locales (see follow-ups).

## Follow-ups

- Localisation (Astro i18n routing + `hreflang`), starting with es/pt/de/fr.
- Per-article OG images (render `scripts/brand/og.html` per post at build).
- Self-hosted signaling + TURN before launch traffic.
- Playwright e2e for the two-tab flow (currently a manual CDP smoke test).

Run `npm run brand` to regenerate the favicons, app icons and share image in
`public/`. Icons come from `public/favicon.svg`; the share image is
`scripts/brand/og.html` captured with headless Chrome.
