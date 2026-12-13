import plays from "../../fixtures/espn/plays-401705427.json";

/**
 * EspnIngest — durable ingest for scoreboard + play refresh into D1 / GameRoom.
 * Bind as a Cloudflare Workflow when enabling live refresh.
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

export function describeEspnIngest(): string {
  return `EspnIngest for event ${ESPN_INGEST_SEED.eventId} (${ESPN_INGEST_SEED.plays.length} opening plays).`;
}
