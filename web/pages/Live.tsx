import { useEffect, useState } from "react";
import type { GameSummary, Scoreboard } from "../lib/types";

const PINNED = "401705427";

export function Live() {
  const [board, setBoard] = useState<Scoreboard | null>(null);
  const [game, setGame] = useState<GameSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    void fetch("/api/scoreboard").then((r) => r.json()).then(setBoard).catch(() => undefined);
    void fetch(`/api/games/${PINNED}`).then((r) => r.json()).then(setGame).catch(() => undefined);
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/scoreboard?live=1");
      const data = (await res.json()) as Scoreboard;
      setBoard(data);
      setLive(data.source?.includes("live") ?? false);
    } catch {
      // keep current board
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="live-grid">
      <div className="panel">
        <div className="panel-pad" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            Scoreboard
          </h2>
          <span className={`chip ${live ? "" : "muted"}`} style={{ marginLeft: "auto" }}>
            <span className="dot" />
            {live ? "ESPN live" : board ? `Saved ${board.date}` : "…"}
          </span>
          <button className="btn" onClick={() => void refresh()} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh from ESPN"}
          </button>
        </div>
        <div>
          {board?.games.map((g) => (
            <div key={g.id} className="sb-row">
              <span className={`sb-state ${g.state}`} />
              <div className="sb-teams">
                <div className="t">
                  <span>{g.away.abbrev}</span>
                  <span className="s">{g.state === "pre" ? "" : g.away.score}</span>
                </div>
                <div className="t">
                  <span>{g.home.abbrev}</span>
                  <span className="s">{g.state === "pre" ? "" : g.home.score}</span>
                </div>
              </div>
              <div className="sb-status">
                {g.state === "in" ? <span className="in">{g.clock}</span> : null}
                <div>{g.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="panel panel-pad">
          <h2 className="section-title">
            {game ? game.name : "Pinned possession"} · {game ? `${game.teams.away.score}-${game.teams.home.score} final` : ""}
          </h2>
          <p style={{ color: "var(--text-2)", fontSize: 13.5, marginTop: 0, lineHeight: 1.55 }}>
            The replay reel is cut from this game. These are the opening plays the scout cites, with their ESPN shot
            coordinates.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 18 }}>
            <div className="shotchart" aria-label="Shot locations">
              {game?.plays
                .filter((p) => p.x !== undefined && p.scoring !== undefined)
                .map((p) => (
                  <span
                    key={p.id}
                    className={`shot ${p.scoring ? "make" : "miss"}`}
                    style={{ left: `${(p.x / 50) * 100}%`, top: `${(p.y / 47) * 100}%` }}
                    title={`${p.clock} ${p.text}`}
                  />
                ))}
            </div>
            <div className="plays-list">
              {game?.plays.map((p) => (
                <div key={p.id} className={`play-row ${p.scoring ? "score" : ""}`}>
                  <span className="clk">{p.clock}</span>
                  <span>{p.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="muted-note">
          Live refresh hits the unofficial ESPN scoreboard through the Worker. Polling and per-game live detail are the
          GameRoom next step.
        </p>
      </div>
    </div>
  );
}
