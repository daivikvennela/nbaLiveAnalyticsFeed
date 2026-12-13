# NBA Scout

**Live basketball, understood in real time.**

Video in. Players tracked. Plays cited. Ask what just happened — built on Cloudflare.

[![Labeled replay preview](docs/demo.gif)](https://github.com/daivikvennela/nbaLiveAnalyticsFeed/blob/main/docs/demo.mp4)

**[Watch the full labeled reel →](https://github.com/daivikvennela/nbaLiveAnalyticsFeed/blob/main/docs/demo.mp4)**

---

## Product

One possession. One screen.

| | |
| --- | --- |
| **See** | Live player and ball tracks on real NBA tape |
| **Know** | Callouts locked to the play-by-play |
| **Ask** | Chat that seeks the exact frame |

## Why Cloudflare

Edge compute, state, SQL, and inference in one platform — one Worker deploy instead of an API host, a database box, a Redis fleet, and a separate model bill.

### Products used

| Product | In NBA Scout |
| --- | --- |
| **[Workers](https://developers.cloudflare.com/workers/)** | App + `/api/*` |
| **[Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)** | SPA and clips |
| **[KV](https://developers.cloudflare.com/kv/)** | Config / cache binding |
| **[D1](https://developers.cloudflare.com/d1/)** | Games, plays, detections |
| **[Durable Objects](https://developers.cloudflare.com/durable-objects/)** | `GameRoom`, `ScoutAgent` |
| **[Workflows](https://developers.cloudflare.com/workflows/)** | ESPN ingest pipeline |
| **[Workers AI](https://developers.cloudflare.com/workers-ai/)** | On-platform scout model |
| **[Observability](https://developers.cloudflare.com/workers/observability/)** | Traces |

### Cheaper and simpler than the usual stack

| Typical setup | Cloudflare |
| --- | --- |
| Separate SPA host + API + CORS | One Worker serves both |
| Always-on servers or cold-start functions | Pay for requests; scale to zero |
| Managed Postgres for a small app | D1 SQL at the edge |
| Redis / socket servers for live rooms | Durable Objects per game |
| Extra OpenAI/Anthropic account | Workers AI on the same bill |
| Home-grown cron / job runners | Workflows with retries |
| CDN bolted on later | Already on the edge |

## Architecture

![NBA Scout architecture — Client, Worker, Data](docs/architecture.png)

```mermaid
flowchart LR
  Video[Video] --> Track[Player + ball tracking]
  Plays[Play-by-play] --> Fusion[Fusion timeline]
  Track --> UI[Replay]
  Fusion --> UI
  UI --> Scout[Cited scout]
```

1. Track players and the ball.
2. Align tracks to the possession’s plays.
3. Answer from evidence — citations jump the reel.

## Run locally

```bash
npm install
npm run setup
npm run dev
```

Open [http://localhost:5173/replay](http://localhost:5173/replay)

## Attribution

Possession clips and detector weights · **CC BY 4.0**
