export interface ClipLabel {
  player: string;
  color: string;
  action: string;
  result?: boolean;
  assisted?: boolean;
  other_player?: string;
}

export interface Clip {
  id: string;
  src: string;
  durationMs: number;
  trimStartMs: number;
  title: string;
  labels: ClipLabel[];
}

export interface Reel {
  game: {
    espnEventId: string;
    nbaGameId: string;
    name: string;
    date: string;
    venue: string;
    final: { home: string; homeScore: number; away: string; awayScore: number };
  };
  posterMs: number;
  posterClip: string;
  clips: Clip[];
  playIds: string[];
}

export type CueResult = "make" | "miss" | null;

export interface Cue {
  startMs: number;
  endMs: number;
  kind: string;
  label: string;
  player: string;
  playId: string;
  /** Green make / red miss mark in the HUD. Neutral events leave this null. */
  result?: CueResult;
  team?: string;
  number?: string;
  secondary?: boolean;
}

export type CuesByClip = Record<string, Cue[]>;

export interface Citation {
  kind: string;
  refId: string;
  label: string;
  clipId?: string;
  seekMs?: number;
}

export interface GoldenAnswer {
  id: string;
  primary?: boolean;
  revealAtMs?: number;
  revealOnClip?: string;
  match: string[];
  question: string;
  text: string;
  citations: Citation[];
}

export interface Golden {
  answers: GoldenAnswer[];
  fallback: { text: string; citations: Citation[] };
}

export interface Box {
  t: number;
  b: [number, number, number, number];
}

export interface BallPoint {
  t: number;
  p: [number, number];
}

export interface PlayerTrack {
  id: string;
  team?: string;
  number?: string;
  name?: string;
  keys: Box[];
}

export interface Detections {
  clipId: string;
  space: string;
  source?: string;
  window: { startMs: number; endMs: number };
  players: PlayerTrack[];
  hoop: { keys: Box[] };
  ball: { keys: BallPoint[] };
}

/** Pack written by cv/analyze.py — one track set per reel clip. */
export interface DetectionsPack {
  note?: string;
  model?: string;
  clips: Record<string, Detections>;
}

export interface ScoreboardGame {
  id: string;
  short: string;
  state: string;
  status: string;
  clock: string;
  away: { abbrev: string; score: number };
  home: { abbrev: string; score: number };
}

export interface Scoreboard {
  date: string;
  source: string;
  games: ScoreboardGame[];
}

export interface Play {
  id: string;
  period: number;
  clock: string;
  text: string;
  scoring: boolean;
  scoreValue?: number;
  away: number;
  home: number;
  x: number;
  y: number;
}

export interface GameSummary {
  eventId: string;
  nbaGameId: string;
  name: string;
  date: string;
  venue: string;
  teams: {
    home: { abbrev: string; name: string; score: number; color: string };
    away: { abbrev: string; name: string; score: number; color: string };
  };
  plays: Play[];
}
