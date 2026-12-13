import plays from "../../fixtures/espn/plays-401705427.json";

/**
 * EspnIngestWorkflow - SKELETON (tagged "Next" in the architecture).
 *
 * The MVP serves the reel and plays from fixtures. This module documents the
 * Workflow that should load the pinned game into D1, then refresh the live
 * board from ESPN. It is not bound in wrangler.jsonc yet, so local `vite` does
 * not require Cloudflare auth or a Workflows entitlement.
 *
 * Next step:
 *   1. Add a workflows binding for EspnIngestWorkflow in wrangler.jsonc
 *   2. Export a class that extends WorkflowEntrypoint and uses step.do(...)
 *   3. Seed games/plays from this fixture, then refresh GameRoom from ESPN
 *
 * The SQL below is the intended seed shape for that Workflow.
 */

export interface EspnIngestParams {
  eventId?: string;
}

export const ESPN_INGEST_SEED = {
  eventId: plays.eventId,
  name: plays.name,
  home: plays.teams.home.abbrev,
  away: plays.teams.away.abbrev,
  homeScore: plays.teams.home.score,
  awayScore: plays.teams.away.score,
  plays: plays.plays.map((p) => ({
    id: p.id,
    period: p.period,
    clock: p.clock,
    text: p.text,
    scoring: p.scoring,
    away: p.away,
    home: p.home,
    x: p.x,
    y: p.y,
  })),
};

/** Placeholder so the module stays importable while the Workflow class is Next. */
export function describeEspnIngest(): string {
  return `EspnIngestWorkflow skeleton for event ${ESPN_INGEST_SEED.eventId} (${ESPN_INGEST_SEED.plays.length} opening plays).`;
}
