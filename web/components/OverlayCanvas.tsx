import { useEffect, useRef } from "react";
import type { Box, BallPoint, Cue, CueResult, Detections } from "../lib/types";
import {
  BKN_EDGE,
  DET,
  DET_EDGE,
  MAKE,
  MISS,
  ORANGE,
  cueResult,
  resultSymbol,
  tagLabel,
  teamAccent,
  type TeamId,
} from "../lib/hud";

const MAX_GAP_MS = 420;

interface StickyTag {
  player: string;
  number?: string;
  team?: "BKN" | "DET";
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function boxAt(keys: Box[], t: number): [number, number, number, number] | null {
  if (keys.length === 0) return null;
  if (t < keys[0].t - 40 || t > keys[keys.length - 1].t + 40) return null;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (t >= k0.t && t <= k1.t) {
      if (k1.t - k0.t > MAX_GAP_MS) return null;
      const f = k1.t === k0.t ? 0 : (t - k0.t) / (k1.t - k0.t);
      return [
        lerp(k0.b[0], k1.b[0], f),
        lerp(k0.b[1], k1.b[1], f),
        lerp(k0.b[2], k1.b[2], f),
        lerp(k0.b[3], k1.b[3], f),
      ];
    }
  }
  const last = keys[keys.length - 1];
  if (Math.abs(t - last.t) <= 80) return last.b;
  return null;
}

function pointAt(keys: BallPoint[], t: number): [number, number] | null {
  if (keys.length === 0) return null;
  if (t < keys[0].t - 40 || t > keys[keys.length - 1].t + 120) return null;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (t >= k0.t && t <= k1.t) {
      if (k1.t - k0.t > MAX_GAP_MS) return null;
      const f = k1.t === k0.t ? 0 : (t - k0.t) / (k1.t - k0.t);
      return [lerp(k0.p[0], k1.p[0], f), lerp(k0.p[1], k1.p[1], f)];
    }
  }
  const last = keys[keys.length - 1];
  if (Math.abs(t - last.t) <= 100) return last.p;
  return null;
}

function strokeCorner(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  c0: string,
  c1: string,
  width: number,
) {
  const g = ctx.createLinearGradient(bx, by, cx, cy);
  g.addColorStop(0, c0);
  g.addColorStop(0.45, c1);
  g.addColorStop(1, c0);
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = g;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(ax, ay);
  ctx.lineTo(cx, cy);
  ctx.stroke();
}

/** Team-colored corner brackets: white→silver for BKN, black→red for DET. */
function drawBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  width: number,
  team: TeamId | null,
) {
  const c0 = team === "BKN" ? "#ffffff" : team === "DET" ? DET_EDGE : ORANGE;
  const c1 = team === "BKN" ? BKN_EDGE : team === "DET" ? DET : "rgba(246,130,31,0.7)";
  const corners: Array<[number, number, number, number, number, number]> = [
    [x, y, x + len, y, x, y + len],
    [x + w, y, x + w - len, y, x + w, y + len],
    [x, y + h, x + len, y + h, x, y + h - len],
    [x + w, y + h, x + w - len, y + h, x + w, y + h - len],
  ];
  for (const [ax, ay, bx, by, cx, cy] of corners) {
    // Dark understroke so white Nets brackets stay visible on bright floors.
    if (team === "BKN") {
      ctx.globalAlpha = 0.35;
      strokeCorner(ctx, ax, ay, bx, by, cx, cy, "#0a0a0c", "#2a2a30", width + 3.5);
      ctx.globalAlpha = 1;
    }
    strokeCorner(ctx, ax, ay, bx, by, cx, cy, c0, c1, width + 1.5);
    ctx.globalAlpha = 0.75;
    strokeCorner(ctx, ax, ay, bx, by, cx, cy, c1, c0, Math.max(1.5, width * 0.65));
    ctx.globalAlpha = 1;
  }
}

/** Sample jersey brightness from the live video frame → BKN (light) or DET (dark). */
function sampleTeam(
  video: HTMLVideoElement,
  probe: HTMLCanvasElement,
  box: [number, number, number, number],
): "BKN" | "DET" | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;
  const [nx, ny, nw, nh] = box;
  // Upper torso patch inside the player box.
  const sx = Math.max(0, Math.floor((nx + nw * 0.3) * vw));
  const sy = Math.max(0, Math.floor((ny + nh * 0.18) * vh));
  const sw = Math.max(2, Math.floor(nw * 0.4 * vw));
  const sh = Math.max(2, Math.floor(nh * 0.22 * vh));
  probe.width = sw;
  probe.height = sh;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  if (!pctx) return null;
  try {
    pctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
    const { data } = pctx.getImageData(0, 0, sw, sh);
    let sum = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 16) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      n += 1;
    }
    if (!n) return null;
    const avg = sum / n;
    // White Nets jerseys read bright; Pistons dark/red read darker.
    return avg > 105 ? "BKN" : "DET";
  } catch {
    return null;
  }
}

function drawTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  frameW: number,
  team: "BKN" | "DET" | null,
  result: CueResult,
) {
  const accent = teamAccent(team);
  const padX = 8;
  const h = 20;
  ctx.font = "600 11px 'IBM Plex Sans', -apple-system, Segoe UI, sans-serif";
  const symbol = resultSymbol(result);
  const label = symbol ? `${symbol}  ${text}` : text;
  const tw = ctx.measureText(label).width;
  const w = tw + padX * 2 + (result ? 4 : 0);
  const ly = Math.max(4, y - h - 6);
  const lx = Math.max(4, Math.min(x, frameW - w - 4));

  ctx.fillStyle = "rgba(8, 8, 12, 0.78)";
  ctx.beginPath();
  ctx.roundRect(lx, ly, w, h, 3);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.fillRect(lx, ly, 2, h);

  if (result === "make") ctx.fillStyle = MAKE;
  else if (result === "miss") ctx.fillStyle = MISS;
  else ctx.fillStyle = "#f5f5f7";

  ctx.textBaseline = "middle";
  ctx.fillText(label, lx + padX + 1, ly + h / 2 + 0.5);
}

interface DrawnPlayer {
  id: string;
  box: [number, number, number, number];
  team: "BKN" | "DET" | null;
  area: number;
}

function scoreMatch(d: DrawnPlayer, want: "BKN" | "DET" | null, tipPt: [number, number] | null): number {
  let score = d.area * 10;
  if (want && d.team === want) score += 0.06;
  if (want && d.team && d.team !== want) score -= 0.05;
  if (tipPt) {
    const cx = d.box[0] + d.box[2] / 2;
    const cy = d.box[1] + d.box[3] / 2;
    const dist = Math.hypot(cx - tipPt[0], cy - tipPt[1]);
    score += Math.max(0, 0.1 - dist * 0.1);
  }
  return score;
}

function stickyFromCue(cue: Cue): StickyTag {
  return {
    player: cue.player,
    number: cue.number,
    team: cue.team === "BKN" || cue.team === "DET" ? cue.team : undefined,
  };
}

function uniquePrimaryCues(cues: Cue[]): Cue[] {
  const seen = new Set<string>();
  const out: Cue[] = [];
  for (const cue of cues) {
    if (cue.secondary) continue;
    const key = `${cue.team ?? ""}:${cue.number ?? ""}:${cue.player}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cue);
  }
  return out;
}

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  clipId: string;
  detections: Detections | null;
  clipCues: Cue[];
  activeCues: Cue[];
  enabled: boolean;
}

export function OverlayCanvas({ videoRef, clipId, detections, clipCues, activeCues, enabled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const probeRef = useRef<HTMLCanvasElement | null>(null);
  const teamCache = useRef<Map<string, "BKN" | "DET">>(new Map());
  const stickyTags = useRef<Map<string, StickyTag>>(new Map());
  const stickyClip = useRef<string>("");

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!probeRef.current) probeRef.current = document.createElement("canvas");

    let raf = 0;
    let frame = 0;
    const render = () => {
      frame += 1;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const cw = Math.round(rect.width * dpr);
      const ch = Math.round(rect.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      if (stickyClip.current !== clipId) {
        stickyClip.current = clipId;
        stickyTags.current.clear();
        teamCache.current.clear();
      }

      const t = video.currentTime * 1000;
      const active =
        enabled &&
        detections &&
        detections.clipId === clipId &&
        t >= detections.window.startMs &&
        t <= detections.window.endMs;

      if (active && detections) {
        const W = rect.width;
        const H = rect.height;
        const drawn: DrawnPlayer[] = [];

        const tip = pointAt(detections.ball.keys, t);
        const tipPt = tip;

        // Collect players + jersey sample first (before drawing).
        for (const p of detections.players) {
          const b = boxAt(p.keys, t);
          if (!b) continue;
          let team: TeamId | null = teamCache.current.get(p.id) ?? null;
          const needSample = !team || frame % 4 === 0;
          if (probeRef.current && needSample) {
            const sampled = sampleTeam(video, probeRef.current, b);
            if (sampled) {
              team = sampled;
              teamCache.current.set(p.id, sampled);
            }
          }
          drawn.push({ id: p.id, box: b, team, area: b[2] * b[3] });
        }

        const claimedPlayers = new Set([...stickyTags.current.values()].map((s) => s.player));

        // Lock identities from active cues first (strongest signal).
        for (const cue of activeCues) {
          if (cue.secondary) continue;
          const already = [...stickyTags.current.entries()].find(([, s]) => s.player === cue.player);
          if (already) continue;
          const want = cue.team === "BKN" || cue.team === "DET" ? cue.team : null;
          let best: DrawnPlayer | null = null;
          let bestScore = -1;
          for (const d of drawn) {
            if (stickyTags.current.has(d.id)) continue;
            const score = scoreMatch(d, want, tipPt);
            if (score > bestScore) {
              bestScore = score;
              best = d;
            }
          }
          if (best) {
            stickyTags.current.set(best.id, stickyFromCue(cue));
            claimedPlayers.add(cue.player);
            if (want) {
              best.team = want;
              teamCache.current.set(best.id, want);
            }
          }
        }

        // Soft lock remaining named players in this clip whenever their team box is free.
        for (const cue of uniquePrimaryCues(clipCues)) {
          if (claimedPlayers.has(cue.player)) continue;
          const want = cue.team === "BKN" || cue.team === "DET" ? cue.team : null;
          let best: DrawnPlayer | null = null;
          let bestScore = -1;
          for (const d of drawn) {
            if (stickyTags.current.has(d.id)) continue;
            if (want && d.team && d.team !== want) continue;
            const score = scoreMatch(d, want, null);
            if (score > bestScore) {
              bestScore = score;
              best = d;
            }
          }
          if (best && best.area > 0.012) {
            stickyTags.current.set(best.id, stickyFromCue(cue));
            claimedPlayers.add(cue.player);
            if (want) {
              best.team = want;
              teamCache.current.set(best.id, want);
            }
          }
        }

        // Prefer cue team on sticky tracks for bracket color.
        for (const d of drawn) {
          const st = stickyTags.current.get(d.id);
          if (st?.team) d.team = st.team;
        }

        const hoopBox = boxAt(detections.hoop.keys, t);
        if (hoopBox) {
          ctx.globalAlpha = 0.85;
          drawBrackets(ctx, hoopBox[0] * W, hoopBox[1] * H, hoopBox[2] * W, hoopBox[3] * H, 12, 2, null);
          ctx.globalAlpha = 1;
        }

        for (const d of drawn) {
          const x = d.box[0] * W;
          const y = d.box[1] * H;
          const w = d.box[2] * W;
          const h = d.box[3] * H;
          ctx.globalAlpha = 0.98;
          drawBrackets(ctx, x, y, w, h, Math.min(22, h * 0.22), 3.2, d.team);
          ctx.globalAlpha = 1;
        }

        // Active cue → result overlay on the sticky tag for that player.
        const activeByPlayer = new Map<string, Cue>();
        let ballResult: ReturnType<typeof cueResult> = null;
        for (const cue of activeCues) {
          if (cue.secondary) continue;
          activeByPlayer.set(cue.player, cue);
          const r = cueResult(cue);
          if (r === "make" || r === "miss") ballResult = r;
        }

        // Ball trail + tip — flips green on make / red on miss while the cue is live.
        const ballColor = ballResult === "make" ? MAKE : ballResult === "miss" ? MISS : ORANGE;
        const trail = detections.ball.keys.filter((k) => k.t <= t + 40 && t - k.t < 700);
        if (trail.length >= 2) {
          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1];
            const b = trail[i];
            if (b.t - a.t > MAX_GAP_MS) continue;
            const age = (t - b.t) / 700;
            const alpha = Math.max(0, 0.75 - age);
            if (alpha <= 0) continue;
            ctx.strokeStyle = ballColor;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = ballResult ? 4 : 3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(a.p[0] * W, a.p[1] * H);
            ctx.lineTo(b.p[0] * W, b.p[1] * H);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        if (tip) {
          const r = ballResult ? 7 : 5;
          ctx.fillStyle = ballColor;
          ctx.beginPath();
          ctx.arc(tip[0] * W, tip[1] * H, r, 0, Math.PI * 2);
          ctx.fill();
          if (ballResult) {
            ctx.strokeStyle = "rgba(255,255,255,0.55)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        // Always draw tags for locked tracks while they are on screen.
        for (const d of drawn) {
          const sticky = stickyTags.current.get(d.id);
          if (!sticky) continue;
          const activeCue = activeByPlayer.get(sticky.player);
          const result = activeCue ? cueResult(activeCue) : null;
          const labelCue: Cue = {
            startMs: 0,
            endMs: 0,
            kind: activeCue?.kind ?? "",
            label: sticky.player,
            player: sticky.player,
            playId: "",
            number: sticky.number,
            team: sticky.team,
          };
          const tagTeam = (sticky.team as TeamId | undefined) ?? d.team;
          drawTag(ctx, tagLabel(labelCue), d.box[0] * W, d.box[1] * H, W, tagTeam, result);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, clipId, detections, clipCues, activeCues, enabled]);

  return <canvas ref={canvasRef} className="stage-canvas" />;
}
