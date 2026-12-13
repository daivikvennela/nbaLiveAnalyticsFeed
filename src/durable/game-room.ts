import { DurableObject } from "cloudflare:workers";

/**
 * GameRoom - SKELETON (tagged "Next" in the architecture).
 *
 * The MVP serves the scoreboard and plays from JSON fixtures through the
 * Worker. GameRoom is the documented next step: one Durable Object per game
 * that holds live state and is refreshed by EspnIngestWorkflow, so clients can
 * subscribe to a single source of truth instead of polling ESPN directly.
 *
 * It is wired as a real binding and runs, but nothing on the recording path
 * depends on it.
 */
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
