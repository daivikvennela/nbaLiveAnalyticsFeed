import type { CSSProperties } from "react";
import { OverlayCanvas } from "../components/OverlayCanvas";
import { FusionTimeline } from "../components/FusionTimeline";
import { ChatPanel } from "../components/ChatPanel";
import { cues, detectionsFor, reel, roster } from "../lib/data";
import { useReel } from "../lib/useReel";

function jerseyStyle(team: string): CSSProperties {
  const color = roster.teams[team]?.jerseyColor === "white" ? "var(--white-jersey)" : "#111118";
  return { background: color };
}

export function Replay() {
  const r = useReel(reel.clips);
  const detections = detectionsFor(r.clip.id);
  const clipCues = cues[r.clip.id] ?? [];
  const activeCues = clipCues.filter((c) => r.clipMs >= c.startMs && r.clipMs <= c.endMs);
  const showTitle = r.clipMs - (r.clip.trimStartMs ?? 0) < 1300;
  const { final } = reel.game;
  const homeWin = final.homeScore > final.awayScore;

  return (
    <div className="replay-grid">
      <div>
        <div className="panel">
          <div className="stage">
            <video ref={r.videoRef} muted={r.muted} playsInline preload="auto" />
            <OverlayCanvas
              videoRef={r.videoRef}
              clipId={r.clip.id}
              detections={detections}
              clipCues={clipCues}
              activeCues={activeCues}
              enabled
            />

            <div className="stage-overlay">
              <div className="title-card" style={{ opacity: showTitle ? 1 : 0 }}>
                <span>{r.clip.title}</span>
                <span className="tiny">Nets at Pistons</span>
              </div>

              <div className="callouts">
                {activeCues.map((c, i) => {
                  const result = c.result ?? (c.kind === "MISS" ? "miss" : c.kind === "DUNK" ? "make" : null);
                  return (
                    <div
                      key={i}
                      className={`callout ${c.secondary ? "secondary" : ""} ${result === "make" ? "make" : ""} ${result === "miss" ? "miss" : ""}`}
                    >
                      {result === "make" && (
                        <span className="result-mark make" aria-label="make">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                            <path d="M2.5 7.2L5.4 10.2L11.5 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      )}
                      {result === "miss" && (
                        <span className="result-mark miss" aria-label="miss">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                            <path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                          </svg>
                        </span>
                      )}
                      <span className="kind">{c.kind}</span>
                      {c.player}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="stage-foot">
              <button className="ic-btn" onClick={r.togglePlay} aria-label={r.playing ? "Pause" : "Play"}>
                {r.playing ? (
                  <svg width="13" height="13" viewBox="0 0 12 12" fill="currentColor">
                    <rect x="2" y="1.5" width="3" height="9" rx="1" />
                    <rect x="7" y="1.5" width="3" height="9" rx="1" />
                  </svg>
                ) : (
                  <svg width="13" height="13" viewBox="0 0 12 12" fill="currentColor">
                    <path d="M3 1.8v8.4a.6.6 0 0 0 .92.5l6.5-4.2a.6.6 0 0 0 0-1l-6.5-4.2A.6.6 0 0 0 3 1.8Z" />
                  </svg>
                )}
              </button>
              <button className="ic-btn" onClick={r.toggleMute} aria-label={r.muted ? "Unmute" : "Mute"}>
                {r.muted ? (
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M3 6h2.2L8 3.5v9L5.2 10H3V6Z" />
                    <path d="M10.5 6.5l3 3M13.5 6.5l-3 3" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M3 6h2.2L8 3.5v9L5.2 10H3V6Z" />
                    <path d="M10.5 5.6a3 3 0 0 1 0 4.8M12.2 4a5 5 0 0 1 0 8" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            </div>

            {r.ended && (
              <div className="replay-badge">
                <button onClick={r.restart}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 3V1L4.5 3.5 8 6V4a4 4 0 1 1-4 4H2a6 6 0 1 0 6-5Z" />
                  </svg>
                  Replay the possession
                </button>
              </div>
            )}
          </div>

          <div className="scoreline">
            <div className={`scoreteam ${homeWin ? "lose" : "win"}`}>
              <span className="jersey-dot" style={jerseyStyle(final.away)} />
              <span className="abbr">{final.away}</span>
              <span className="pts">{final.awayScore}</span>
            </div>
            <div className={`scoreteam ${homeWin ? "win" : "lose"}`}>
              <span className="pts">{final.homeScore}</span>
              <span className="abbr">{final.home}</span>
              <span className="jersey-dot" style={jerseyStyle(final.home)} />
            </div>
            <div className="scoremeta">
              <div className="final">FINAL</div>
              <div>
                {reel.game.venue} · {reel.game.date}
              </div>
            </div>
          </div>
        </div>

        <div className="panel panel-pad timeline-panel">
          <h2 className="section-title">Possession timeline</h2>
          <FusionTimeline clips={reel.clips} cues={cues} index={r.index} clipMs={r.clipMs} onSeek={r.seekTo} />
        </div>
      </div>

      <ChatPanel reelClipId={r.clip.id} reelClipMs={r.clipMs} onSeek={r.seekTo} />
    </div>
  );
}
