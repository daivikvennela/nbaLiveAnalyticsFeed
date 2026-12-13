# NBA Scout

**Live basketball, understood in real time.**

Video in. Players tracked. Plays cited. Ask the scout what just happened.

![Steal and dunk — Nets lead 2–0](docs/poster.jpg)

---

## The problem

Broadcasts show the game. Analytics dumps show the spreadsheet. Nobody sits in the middle with a product that *watches* the possession and can answer for it.

Coaches, media, and fans still scrub tape by hand. Stats arrive late. Computer vision demos rarely ground themselves in the official play-by-play.

## The product

One possession. One screen. Everything connected.

| | |
| --- | --- |
| **See** | 27.5s of real NBA tape with live player + ball tracks |
| **Know** | Callouts locked to six ESPN plays |
| **Ask** | Chat that answers with citations you can click back into the clip |

Hero moment: Ziaire Williams steals from Jalen Duren and dunks. The scout says it as it happens. Citations seek the exact frame.

## Why now

Edge CV is good enough on broadcast angles. Workers put inference, state, and a chat agent next to the feed. Licensed open datasets (BARD / E-BARD) make a reproducible demo possible without a rights deal.

## How it works

```mermaid
flowchart LR
  Clip[BARD clip] --> YOLO[E-BARD YOLOv8n]
  YOLO --> Track[ByteTrack]
  ESPN[ESPN plays] --> Fusion[Fusion timeline]
  Track --> UI[Replay UI]
  Fusion --> UI
  UI --> Chat[Cited scout]
```

1. Track players and the ball with a basketball-tuned detector.
2. Fuse the track to ESPN play-by-play for the same possession.
3. Answer only from evidence. Citations seek the reel.

Built on **Cloudflare Workers** — static app, Durable Object skeletons for live rooms and chat, D1-ready schema, Workers AI path for Llama 3.3.

## Try it

```bash
npm install
npm run setup
npm run dev
```

Open [http://localhost:5173/replay](http://localhost:5173/replay) · Demo mode · [Recording notes](docs/recording.md)

Node 22+ · Python 3.11+ · no Docker

## Traction of the demo

Nets at Pistons · Mar 1, 2025 · Little Caesars Arena

Hardaway miss → Keon rebound → Keon miss → Duren rebound → Williams steal → Williams dunk (Keon assist) · **2–0**

Three CC BY 4.0 clips. Six real plays. One architecture page: [/architecture](http://localhost:5173/architecture).

## Roadmap

| Now | Next |
| --- | --- |
| Directed reel + CV tracks + cited chat | Live ESPN rooms via `GameRoom` + ingest Workflow |
| Fixture-backed Worker | Llama 3.3 tool-calling scout on Workers AI |
| Local three-command setup | Jersey / team ID on tracks · D1-backed memory |

## Method & license

Unofficial ESPN JSON. Actions from BARD labels + ESPN. Boxes from E-BARD YOLOv8n + ByteTrack. Clips and models: **CC BY 4.0** — Giudici, Maurino, Zuccolotto, *BARD* / *E-BARD*, 2026.
