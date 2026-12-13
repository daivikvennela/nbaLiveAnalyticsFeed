import reelJson from "@fixtures/demo/opening-reel.json";
import cuesJson from "@fixtures/demo/cues.json";
import rosterJson from "@fixtures/demo/roster.json";
import goldenJson from "@fixtures/demo/golden-answers.json";
import detectionsJson from "@fixtures/cv/opening-reel-detections.json";
import type { CuesByClip, Detections, DetectionsPack, Golden, Reel } from "./types";

export const reel = reelJson as Reel;
export const cues = cuesJson as unknown as CuesByClip;
export const roster = rosterJson as {
  note: string;
  teams: Record<string, { name: string; jerseyColor: string; players: Record<string, string> }>;
};
export const golden = goldenJson as Golden;

const pack = detectionsJson as unknown as DetectionsPack & Partial<Detections>;

/** Prefer the multi-clip pack from YOLO; fall back to a single top-level clip track. */
export function detectionsFor(clipId: string): Detections | null {
  if (pack.clips && pack.clips[clipId]) return pack.clips[clipId];
  if (pack.clipId === clipId && pack.players) {
    return {
      clipId: pack.clipId,
      space: pack.space ?? "normalized",
      window: pack.window ?? { startMs: 0, endMs: 20_000 },
      players: pack.players,
      hoop: pack.hoop ?? { keys: [] },
      ball: pack.ball ?? { keys: [] },
    };
  }
  return null;
}

export function playerName(team: string, number: string): string | undefined {
  return roster.teams[team]?.players[number];
}
