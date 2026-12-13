# NBA Live Analytics on Cloudflare

A Cloudflare scout for one Brooklyn Nets at Detroit Pistons possession. It plays the real footage, calls the steal and the dunk, and cites the ESPN play behind each call.

![Ziaire Williams dunking at 1st 11:18, score still 0-0](docs/poster.jpg)

## Proof

- **27.5s CC BY 4.0 reel** — three labeled BARD clips, back to back, with callouts matched to six real ESPN plays
- **Cited chat** — a one-glance answer whose citations seek the exact moment in the reel
- **Worker you can run locally** — three commands, fixture-backed routes, Cloudflare orange UI

## Run locally

```bash
npm install
npm run setup
npm run dev
```

Then open [http://localhost:5173/replay](http://localhost:5173/replay). Record in **Demo** mode. See [docs/recording.md](docs/recording.md).

Needs Node 22+. Wrangler login is optional for the directed demo. Python and Docker are not required for the MVP.

## The plot

Nets at Pistons, March 1, 2025, Little Caesars Arena. ESPN event `401705427`. The opening possession:

1. Tim Hardaway Jr. misses a three. Keon Johnson rebounds.
2. Keon Johnson misses a layup. Jalen Duren rebounds.
3. Jalen Duren loses the ball. Ziaire Williams steals it and dunks, assisted by Keon Johnson. Nets lead 2–0.

Detroit wears black. Brooklyn wears white. Two players wear number 8 — black 8 is Hardaway, white 8 is Williams — so every name comes from color plus number.

```mermaid
flowchart LR
  clip2["Clip 2 · miss and rebound"] --> clip4["Clip 4 · miss and rebound"]
  clip4 --> clip7["Clip 7 · steal and dunk"]
```

Open [/architecture](http://localhost:5173/architecture) for the clickable Now / Next diagram.

## Room to grow

This MVP is the directed reel on fixture-backed Worker routes. The rest of the design is already in the repo as compiling skeletons. That is the current architecture for what comes next:

| Skeleton | What it is for |
| --- | --- |
| [`src/durable/game-room.ts`](src/durable/game-room.ts) + [`src/workflows/espn-ingest.ts`](src/workflows/espn-ingest.ts) | Hold per-game state and, once Workflows is bound, seed D1 then refresh ESPN |
| [`src/agents/scout.ts`](src/agents/scout.ts) | Answer with Llama 3.3 on Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) once an AI binding is added; citations stay code-checked |
| [`migrations/0001_init.sql`](migrations/0001_init.sql) | Move fixtures into D1 (`games`, `plays`, `clips`, `detections`, `cues`) |
| [`cv/analyze.py`](cv/analyze.py) | Swap the hand-placed dunk boxes for E-BARD YOLOv8n + ByteTrack tracks |

The Live model toggle and the Architecture page both point at these pieces. Wire a binding when it is quick. A slow piece stays a skeleton instead of blocking the recording.

## Method

ESPN JSON is unofficial. Names come from the roster map. Actions come from BARD labels plus ESPN plays. The dunk-window overlay on the recording is curated so the possession reads cleanly.

Clips and the E-BARD detector family are CC BY 4.0. Cite Giudici, Maurino, and Zuccolotto, *BARD: A Basketball Action Recognition Dataset for multi-label classification*, 2026.
