import { useEffect, useRef } from "react";
import type { Box, Detections } from "../lib/types";

const ORANGE = "#f6821f";

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Interpolate a normalized [x,y,w,h] box at time t, or null if outside the track. */
function boxAt(keys: Box[], t: number): [number, number, number, number] | null {
  if (keys.length === 0) return null;
  if (t < keys[0].t || t > keys[keys.length - 1].t) return null;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (t >= k0.t && t <= k1.t) {
      const f = k1.t === k0.t ? 0 : (t - k0.t) / (k1.t - k0.t);
      return [
        lerp(k0.b[0], k1.b[0], f),
        lerp(k0.b[1], k1.b[1], f),
        lerp(k0.b[2], k1.b[2], f),
        lerp(k0.b[3], k1.b[3], f),
      ];
    }
  }
  return keys[keys.length - 1].b;
}

function drawBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  width: number,
) {
  ctx.lineWidth = width;
  ctx.strokeStyle = ORANGE;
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
  detections: Detections;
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
      const active = enabled && clipId === detections.clipId && t >= detections.window.startMs && t <= detections.window.endMs;
      if (active) {
        const W = rect.width;
        const H = rect.height;

        const hoopBox = boxAt(detections.hoop.keys, t);
        if (hoopBox) {
          ctx.globalAlpha = 0.9;
          drawBrackets(ctx, hoopBox[0] * W, hoopBox[1] * H, hoopBox[2] * W, hoopBox[3] * H, 14, 2.5);
          ctx.globalAlpha = 1;
        }

        for (const p of detections.players) {
          const b = boxAt(p.keys, t);
          if (!b) continue;
          const x = b[0] * W;
          const y = b[1] * H;
          const w = b[2] * W;
          const h = b[3] * H;
          // Names stay in the callout chip, not on the boxes.
          ctx.globalAlpha = 0.95;
          drawBrackets(ctx, x, y, w, h, Math.min(20, h * 0.22), 3);
          ctx.globalAlpha = 1;
        }

        // Ball trail: recent points up to t.
        const pts = detections.ball.keys.filter((k) => k.t <= t + 60);
        if (pts.length >= 2) {
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1];
            const b = pts[i];
            const age = (t - b.t) / 900;
            const alpha = Math.max(0, 0.75 - age);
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
          const last = pts[pts.length - 1];
          if (t - last.t < 400) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = ORANGE;
            ctx.beginPath();
            ctx.arc(last.p[0] * W, last.p[1] * H, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, clipId, detections, enabled]);

  return <canvas ref={canvasRef} className="stage-canvas" />;
}
