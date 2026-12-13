import { DurableObject } from "cloudflare:workers";

/** Per-game live state, refreshed by ingest and read by the Live board. */
export interface GameState {
  eventId: string;
  name?: string;
  status?: string;
  home?: string;
  away?: string;
  homeScore?: number;
  awayScore?: number;
  updatedAt?: string;
}

export class GameRoom extends DurableObject<Env> {
  async setState(state: GameState): Promise<void> {
    await this.ctx.storage.put("state", { ...state, updatedAt: new Date().toISOString() });
  }

  async getState(): Promise<GameState | null> {
    return (await this.ctx.storage.get<GameState>("state")) ?? null;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.method === "POST") {
      const body = (await request.json()) as GameState;
      await this.setState(body);
      return Response.json({ ok: true });
    }
    const state = await this.getState();
    return Response.json({ state });
  }
}
