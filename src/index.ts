import reel from "../fixtures/demo/opening-reel.json";
import plays from "../fixtures/espn/plays-401705427.json";
import scoreboard from "../fixtures/espn/scoreboard.json";
import detections7 from "../fixtures/cv/opening-reel-detections.json";

export { GameRoom } from "./durable/game-room";
export { ScoutAgent } from "./agents/scout";
// EspnIngestWorkflow stays as a compiling skeleton under src/workflows/.
// Wire it with a Workflows binding when that next step is ready.

const json = (data: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { "content-type": "application/json; charset=utf-8", ...(init?.headers ?? {}) },
  });

const ESPN_SCOREBOARD = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard";

type ScoreboardGame = (typeof scoreboard)["games"][number];

/** Map the unofficial ESPN scoreboard into the compact shape the Live page uses. */
function mapEspnScoreboard(raw: unknown): { date: string; source: string; games: ScoreboardGame[] } | null {
  try {
    const data = raw as {
      day?: { date?: string };
      events?: Array<{
        id: string;
        shortName?: string;
        status?: { type?: { state?: string; detail?: string; shortDetail?: string }; displayClock?: string };
        competitions?: Array<{
          competitors?: Array<{ homeAway?: string; score?: string; team?: { abbreviation?: string } }>;
        }>;
      }>;
    };
    const games: ScoreboardGame[] = (data.events ?? []).map((e) => {
      const comp = e.competitions?.[0];
      const home = comp?.competitors?.find((c) => c.homeAway === "home");
      const away = comp?.competitors?.find((c) => c.homeAway === "away");
      const state = e.status?.type?.state ?? "pre";
      return {
        id: e.id,
        short: e.shortName ?? "",
        state,
        status: e.status?.type?.detail ?? e.status?.type?.shortDetail ?? "",
        clock: state === "in" ? e.status?.displayClock ?? "" : "",
        away: { abbrev: away?.team?.abbreviation ?? "", score: Number(away?.score ?? 0) },
        home: { abbrev: home?.team?.abbreviation ?? "", score: Number(home?.score ?? 0) },
      } satisfies ScoreboardGame;
    });
    return { date: data.day?.date ?? new Date().toISOString().slice(0, 10), source: "ESPN live", games };
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/health") {
      return json({
        ok: true,
        now: new Date().toISOString(),
        bindings: {
          db: Boolean(env.DB),
          kv: Boolean(env.KV),
          gameRoom: Boolean(env.GAME_ROOM),
          scoutAgent: Boolean(env.SCOUT_AGENT),
        },
      });
    }

    if (pathname === "/api/replay") {
      return json(reel);
    }

    if (pathname === "/api/scoreboard") {
      // Fixture by default. ?live=1 attempts a real ESPN refresh, guarded.
      if (url.searchParams.get("live") === "1") {
        try {
          const res = await fetch(ESPN_SCOREBOARD, { cf: { cacheTtl: 20 } });
          if (res.ok) {
            const mapped = mapEspnScoreboard(await res.json());
            if (mapped && mapped.games.length) return json(mapped);
          }
        } catch {
          // fall back to fixture
        }
      }
      return json(scoreboard);
    }

    const gameMatch = pathname.match(/^\/api\/games\/([^/]+)$/);
    if (gameMatch) {
      const eventId = gameMatch[1];
      if (eventId === plays.eventId) return json(plays);
      return json({ error: "unknown game", known: [plays.eventId] }, { status: 404 });
    }

    const detMatch = pathname.match(/^\/api\/clips\/([^/]+)\/detections$/);
    if (detMatch) {
      const clipId = detMatch[1];
      const pack = detections7 as {
        clips?: Record<string, unknown>;
        clipId?: string;
        players?: unknown;
        hoop?: unknown;
        ball?: unknown;
        window?: unknown;
        space?: string;
      };
      if (pack.clips?.[clipId]) return json(pack.clips[clipId]);
      if (pack.clipId === clipId) return json(detections7);
      return json({ clipId, players: [], hoop: { keys: [] }, ball: { keys: [] }, note: "No tracks for this clip yet." });
    }

    const clipMatch = pathname.match(/^\/api\/clips\/([^/]+)$/);
    if (clipMatch) {
      const clip = reel.clips.find((c) => c.id === clipMatch[1]);
      if (clip) return json(clip);
      return json({ error: "unknown clip" }, { status: 404 });
    }

    if (pathname === "/api/chat" && request.method === "POST") {
      const id = env.SCOUT_AGENT.idFromName("default");
      const stub = env.SCOUT_AGENT.get(id);
      return stub.fetch(request);
    }

    if (pathname.startsWith("/api/")) {
      return json({ error: "not found", path: pathname }, { status: 404 });
    }

    // Non-API paths are served by Static Assets (run_worker_first only covers /api/*).
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
