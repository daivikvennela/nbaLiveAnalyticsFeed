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

NBA Scout needs four things at once: a global web app, request-time APIs, per-game state, and an on-platform model for scout answers. On a conventional cloud that usually means stitching together a SPA host, an API service, a managed database, a cache/socket layer, a job runner, a CDN, and a separate LLM vendor — each with its own deploy pipeline, IAM surface, and invoice.

Cloudflare collapses that into **one Worker project** with bindings. The same deploy that serves the React UI also owns `/api/*`, Durable Objects for live rooms and chat, D1 for structured game data, Workflows for ESPN refresh, and Workers AI for inference. There is no egress tax between those pieces, and unused capacity scales to zero instead of sitting on always-on instances.

### Products used

| Product | Role in NBA Scout |
| --- | --- |
| **[Workers](https://developers.cloudflare.com/workers/)** | Single runtime for the app and `/api/*` |
| **[Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)** | Hosts the SPA and media at the edge |
| **[KV](https://developers.cloudflare.com/kv/)** | Low-latency config / cache binding |
| **[D1](https://developers.cloudflare.com/d1/)** | SQL for games, plays, detections |
| **[Durable Objects](https://developers.cloudflare.com/durable-objects/)** | `GameRoom` + `ScoutAgent` coordination |
| **[Workflows](https://developers.cloudflare.com/workflows/)** | Durable ESPN ingest with retries |
| **[Workers AI](https://developers.cloudflare.com/workers-ai/)** | On-platform scout model |
| **[Observability](https://developers.cloudflare.com/workers/observability/)** | Built-in traces |

### Cost comparison vs other providers

List prices change; the point is the **shape of the bill**. Figures below are public list pricing for orientation (Workers Paid vs common AWS / multi-vendor setups). Always confirm on the vendor sites before budgeting.

| Concern | Typical alternative | Cloudflare | Why it usually costs less here |
| --- | --- | --- | --- |
| **App + API hosting** | Vercel/Netlify **plus** API Gateway + Lambda, or ECS/Fargate | **Workers** — SPA and API in one deploy | One plan covers both; no CORS split, no second CI target |
| **Compute baseline** | Lambda free tier then **requests + GB-seconds**; containers bill while running | Workers Paid from **~$5/mo** with **10M requests** + **30M CPU-ms** included; overage ~**$0.30/M req** | Pay for invocations, not idle VMs; no separate “API service” SKU |
| **Database** | RDS/Aurora (**instance-hours** even at night) or Neon/Supabase project fees | **D1** — scale-to-zero SQL; Paid includes large read/write allotments, storage from included **5 GB** then ~**$0.75/GB-mo** | No always-on Postgres for a possession-scale dataset |
| **Live room / session state** | ElastiCache Redis + socket servers, or third-party realtime | **Durable Objects** — per-game memory; Paid includes **1M requests** + **400K GB-s**, then usage | No Redis fleet or WebSocket farm for a few concurrent games |
| **Background ingest** | EventBridge + Step Functions + Lambda (multiple meters) | **Workflows** on the same account | Retries and steps without a second orchestration product |
| **CDN / bandwidth** | CloudFront or Fastly **on top of** the app | Already on Cloudflare’s edge; **no Workers egress fee** between assets and compute | CDN is not an add-on SKU for this app |
| **LLM for scout chat** | OpenAI / Anthropic API (**separate contract + markup**) | **Workers AI** — same Cloudflare bill (~**$0.011 / 1K neurons** on paid) | One vendor, one invoice, model next to the data bindings |
| **Ops overhead** | 4–7 services, IAM roles, VPC, secrets sprawl | One `wrangler` project | Engineering time is the hidden cost — fewer moving parts |

**Illustrative monthly shape for an early product** (low traffic recruiting / demo scale — not a quote):

| Stack | What you tend to pay for | Rough character |
| --- | --- | --- |
| **AWS-style** | Lambda + API Gateway + RDS (smallest instance ~tens of $/mo) + ElastiCache or equivalent + CloudFront + OpenAI usage | Multiple floors that don’t go to zero overnight |
| **Vercel + managed DB + OpenAI** | Pro seat/hosting + DB project + model API | Simple DX, but three vendors and three dashboards |
| **Cloudflare Workers Paid** | ~**$5** platform floor covering Workers/KV/DO allotments, then usage on D1 / DO / Workers AI only as traffic grows | One invoice; idle cost stays near the floor |

For NBA Scout specifically: fixture-backed replay barely touches paid overages; live rooms and scout inference scale with actual games and questions — not with a warm Postgres and Redis running 24/7.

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

HUD: modern Cloudflare-orange gradient brackets on every player, green/red make–miss on the ball and callouts.

## Run locally

```bash
npm install
npm run setup
npm run dev
```

Open [http://localhost:5173/replay](http://localhost:5173/replay)

## Attribution

Possession clips and detector weights · **CC BY 4.0**

## Prompt history

Build prompts for this project: [`docs/prompt-history.md`](docs/prompt-history.md)
