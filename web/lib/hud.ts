import type { Cue, CueResult } from "./types";

export const MAKE = "#3dd68c";
export const MISS = "#ff5c5c";
export const BKN = "#f2f2f7";
export const DET = "#5b8dff";
export const ORANGE = "#f6821f";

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
