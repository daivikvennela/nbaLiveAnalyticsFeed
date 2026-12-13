import { useEffect, useRef } from "react";
import type { Box, BallPoint, Detections } from "../lib/types";

const ORANGE = "#f6821f";
const MAX_GAP_MS = 420;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Interpolate a normalized [x,y,w,h] box at time t, or null outside the track / across long gaps. */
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
  color = ORANGE,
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

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  clipId: string;
  detections: Detections | null;
  enabled: boolean;
}

export function OverlayCanvas({ videoRef, clipId, detections, enabled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const render = () => {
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

        const hoopBox = boxAt(detections.hoop.keys, t);
        if (hoopBox) {
          ctx.globalAlpha = 0.85;
          drawBrackets(ctx, hoopBox[0] * W, hoopBox[1] * H, hoopBox[2] * W, hoopBox[3] * H, 12, 2, "rgba(246,130,31,0.85)");
          ctx.globalAlpha = 1;
        }

        for (const p of detections.players) {
          const b = boxAt(p.keys, t);
          if (!b) continue;
          const x = b[0] * W;
          const y = b[1] * H;
          const w = b[2] * W;
          const h = b[3] * H;
          ctx.globalAlpha = 0.95;
          drawBrackets(ctx, x, y, w, h, Math.min(18, h * 0.2), 2.6);
          ctx.globalAlpha = 1;
        }

        // Ball: short fading trail of recent samples plus the interpolated tip.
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
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, clipId, detections, enabled]);

  return <canvas ref={canvasRef} className="stage-canvas" />;
}
