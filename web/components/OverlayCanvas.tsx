import { useEffect, useRef } from "react";
import type { Box, BallPoint, Cue, Detections } from "../lib/types";
import { BKN, DET, MAKE, MISS, ORANGE, cueResult, resultSymbol, tagLabel } from "../lib/hud";

const MAX_GAP_MS = 420;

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

function drawBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  width: number,
  color: string,
) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  const corners: Array<[number, number, number, number, number, number]> = [
    [x, y, x + len, y, x, y + len],
    [x + w, y, x + w - len, y, x + w, y + len],
    [x, y + h, x + len, y + h, x, y + h - len],
    [x + w, y + h, x + w - len, y + h, x + w, y + h - len],
  ];
  for (const [ax, ay, bx, by, cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(ax, ay);
    ctx.lineTo(cx, cy);
    ctx.stroke();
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
    return avg > 118 ? "BKN" : "DET";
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
  result: ReturnType<typeof cueResult>,
) {
  const accent = team === "BKN" ? BKN : team === "DET" ? DET : ORANGE;
  const padX = 8;
  const h = 22;
  ctx.font = "700 12px -apple-system, Segoe UI, Roboto, sans-serif";
  const symbol = resultSymbol(result);
  const label = symbol ? `${symbol}  ${text}` : text;
  const tw = ctx.measureText(label).width;
  const w = tw + padX * 2 + (result ? 4 : 0);
  const ly = Math.max(4, y - h - 6);
  const lx = Math.max(4, Math.min(x, frameW - w - 4));

  ctx.fillStyle = "rgba(8, 8, 12, 0.82)";
  ctx.beginPath();
  ctx.roundRect(lx, ly, w, h, 6);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.fillRect(lx, ly, 3, h);

  if (result === "make") ctx.fillStyle = MAKE;
  else if (result === "miss") ctx.fillStyle = MISS;
  else ctx.fillStyle = "#f5f5f7";

  ctx.textBaseline = "middle";
  ctx.fillText(label, lx + padX + 2, ly + h / 2 + 0.5);
}

interface DrawnPlayer {
  id: string;
  box: [number, number, number, number];
  team: "BKN" | "DET" | null;
  area: number;
}

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  clipId: string;
  detections: Detections | null;
  activeCues: Cue[];
  enabled: boolean;
}

export function OverlayCanvas({ videoRef, clipId, detections, activeCues, enabled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const probeRef = useRef<HTMLCanvasElement | null>(null);
  const teamCache = useRef<Map<string, "BKN" | "DET">>(new Map());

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

        const hoopBox = boxAt(detections.hoop.keys, t);
        if (hoopBox) {
          ctx.globalAlpha = 0.85;
          drawBrackets(ctx, hoopBox[0] * W, hoopBox[1] * H, hoopBox[2] * W, hoopBox[3] * H, 12, 2, "rgba(246,130,31,0.85)");
          ctx.globalAlpha = 1;
        }

        for (const p of detections.players) {
          const b = boxAt(p.keys, t);
          if (!b) continue;
          let team = teamCache.current.get(p.id) ?? null;
          // Resample every few frames so lighting changes settle.
          if (probeRef.current && frame % 8 === 0) {
            const sampled = sampleTeam(video, probeRef.current, b);
            if (sampled) {
              team = sampled;
              teamCache.current.set(p.id, sampled);
            }
          }
          const color = team === "BKN" ? BKN : team === "DET" ? DET : ORANGE;
          const x = b[0] * W;
          const y = b[1] * H;
          const w = b[2] * W;
          const h = b[3] * H;
          ctx.globalAlpha = 0.95;
          drawBrackets(ctx, x, y, w, h, Math.min(18, h * 0.2), 2.6, color);
          ctx.globalAlpha = 1;
          drawn.push({ id: p.id, box: b, team, area: b[2] * b[3] });
        }

        // Ball trail + tip.
        const trail = detections.ball.keys.filter((k) => k.t <= t + 40 && t - k.t < 700);
        if (trail.length >= 2) {
          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1];
            const b = trail[i];
            if (b.t - a.t > MAX_GAP_MS) continue;
            const age = (t - b.t) / 700;
            const alpha = Math.max(0, 0.7 - age);
            if (alpha <= 0) continue;
            ctx.strokeStyle = ORANGE;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(a.p[0] * W, a.p[1] * H);
            ctx.lineTo(b.p[0] * W, b.p[1] * H);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        const tip = pointAt(detections.ball.keys, t);
        if (tip) {
          ctx.fillStyle = ORANGE;
          ctx.beginPath();
          ctx.arc(tip[0] * W, tip[1] * H, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Floating player tags for active cues — lock to best matching box.
        const tipPt = tip;
        for (const cue of activeCues) {
          if (cue.secondary) continue;
          const want = cue.team === "BKN" || cue.team === "DET" ? cue.team : null;
          let best: DrawnPlayer | null = null;
          let bestScore = -1;
          for (const d of drawn) {
            let score = d.area * 10;
            if (want && d.team === want) score += 0.05;
            if (want && d.team && d.team !== want) score -= 0.04;
            if (tipPt) {
              const cx = d.box[0] + d.box[2] / 2;
              const cy = d.box[1] + d.box[3] / 2;
              const dist = Math.hypot(cx - tipPt[0], cy - tipPt[1]);
              score += Math.max(0, 0.08 - dist * 0.08);
            }
            if (score > bestScore) {
              bestScore = score;
              best = d;
            }
          }
          if (!best) continue;
          const x = best.box[0] * W;
          const y = best.box[1] * H;
          drawTag(ctx, tagLabel(cue), x, y, W, best.team, cueResult(cue));
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, clipId, detections, activeCues, enabled]);

  return <canvas ref={canvasRef} className="stage-canvas" />;
}
