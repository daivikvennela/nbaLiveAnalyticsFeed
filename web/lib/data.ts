import reelJson from "@fixtures/demo/opening-reel.json";
import cuesJson from "@fixtures/demo/cues.json";
import rosterJson from "@fixtures/demo/roster.json";
import goldenJson from "@fixtures/demo/golden-answers.json";
import detectionsJson from "@fixtures/cv/opening-reel-detections.json";
import type { CuesByClip, Detections, Golden, Reel } from "./types";

export const reel = reelJson as Reel;
export const cues = cuesJson as unknown as CuesByClip;
export const roster = rosterJson as {
  note: string;
  teams: Record<string, { name: string; jerseyColor: string; players: Record<string, string> }>;
};
export const golden = goldenJson as Golden;
export const detections = detectionsJson as unknown as Detections;

export function playerName(team: string, number: string): string | undefined {
  return roster.teams[team]?.players[number];
}
