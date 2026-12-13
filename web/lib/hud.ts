import type { Cue, CueResult } from "./types";

export const MAKE = "#3dd68c";
export const MISS = "#ff5c5c";
/** Nets / white jersey — silver-white accent */
export const BKN = "#f4f4f8";
export const BKN_EDGE = "#9a9aa8";
/** Pistons — black → red accent */
export const DET = "#c8102e";
export const DET_EDGE = "#1a0508";
export const ORANGE = "#f6821f";

export type TeamId = "BKN" | "DET";

export function teamAccent(team: TeamId | null): string {
  if (team === "BKN") return BKN;
  if (team === "DET") return DET;
  return ORANGE;
}

export function cueResult(cue: Cue): CueResult {
  if (cue.result === "make" || cue.result === "miss") return cue.result;
  if (cue.kind === "MISS") return "miss";
  if (cue.kind === "DUNK" || cue.kind === "MAKE") return "make";
  return null;
}

/** Short last-name style label for the floating plate. */
export function tagLabel(cue: Cue): string {
  const num = cue.number ? `#${cue.number}` : "";
  const parts = cue.player.trim().split(/\s+/);
  const last = parts[parts.length - 1] ?? cue.player;
  return num ? `${num}  ${last.toUpperCase()}` : last.toUpperCase();
}

export function resultSymbol(result: CueResult): string {
  if (result === "make") return "✓";
  if (result === "miss") return "✕";
  return "";
}
