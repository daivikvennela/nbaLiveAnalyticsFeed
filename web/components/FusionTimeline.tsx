import type { Clip, Cue, CuesByClip } from "../lib/types";
import { cueResult } from "../lib/hud";

interface Props {
  clips: Clip[];
  cues: CuesByClip;
  index: number;
  clipMs: number;
  onSeek: (clipId: string, ms: number) => void;
}

export function FusionTimeline({ clips, cues, index, clipMs, onSeek }: Props) {
  return (
    <div className="timeline">
      <div className="timeline-track">
        {clips.map((c, i) => {
          const start = c.trimStartMs ?? 0;
          const span = Math.max(1, c.durationMs - start);
          let frac = 0;
          if (i < index) frac = 1;
          else if (i === index) frac = Math.min(1, Math.max(0, (clipMs - start) / span));
          return (
            <div key={c.id} className={`tl-clip ${i < index ? "done" : ""}`} style={{ flex: span }}>
              <div className="fill" style={{ transform: `scaleX(${frac})` }} />
            </div>
          );
        })}
      </div>
      <div className="tl-labels">
        {clips.map((c, i) => {
          const list = (cues[c.id] ?? []).filter((q) => !q.secondary);
          return (
            <div key={c.id} className="tl-beat">
              {list.map((q: Cue, qi) => {
                const active = i === index && clipMs >= q.startMs && clipMs <= q.endMs;
                const past = i < index || (i === index && clipMs > q.endMs);
                const result = cueResult(q);
                return (
                  <button
                    key={qi}
                    className={`play ${active ? "active" : ""} ${past ? "past" : ""} ${result ?? ""}`}
                    onClick={() => onSeek(c.id, Math.max((c.trimStartMs ?? 0) + 100, q.startMs - 600))}
                    title={`${q.kind} - ${q.player}`}
                  >
                    {result === "make" && <span className="result-mark make">✓</span>}
                    {result === "miss" && <span className="result-mark miss">✕</span>}
                    <span className="clock">{c.title.replace("1st ", "")}</span>
                    <span>
                      {q.kind} · {q.player.split(" ").slice(-1)[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
