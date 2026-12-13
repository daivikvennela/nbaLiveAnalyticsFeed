import { Link } from "react-router-dom";
import poster from "../../docs/poster.jpg";

export function Home() {
  return (
    <div>
      <div className="hero">
        <h1>NBA Live Analytics on Cloudflare</h1>
        <p>
          A Cloudflare scout for one Brooklyn Nets at Detroit Pistons possession. It plays the real footage, calls the
          steal and the dunk, and cites the ESPN play behind each call.
        </p>
        <div className="cta">
          <Link className="btn primary" to="/replay">
            Watch the possession
          </Link>
          <Link className="btn" to="/architecture">
            See the architecture
          </Link>
        </div>
      </div>

      <div className="panel" style={{ overflow: "hidden", marginTop: 8 }}>
        <Link to="/replay" aria-label="Open the replay">
          <img src={poster} alt="Ziaire Williams dunking, score still 0-0" style={{ display: "block", width: "100%" }} />
        </Link>
      </div>

      <div className="proof">
        <div className="card">
          <div className="n">27.5s REEL</div>
          <p>Three licensed BARD clips, back to back, with callouts matched to six real ESPN plays.</p>
        </div>
        <div className="card">
          <div className="n">CITED CHAT</div>
          <p>A one-glance answer with clickable citations that seek the exact moment in the reel.</p>
        </div>
        <div className="card">
          <div className="n">ON WORKERS</div>
          <p>A Worker serves the fixtures and static assets. Durable Objects, D1, a Workflow, and Llama 3.3 stand ready.</p>
        </div>
      </div>

      <p className="muted-note">
        The overlay on the recording is curated so the possession reads cleanly. ESPN JSON is unofficial. Clips are CC BY
        4.0 (Giudici, Maurino, Zuccolotto, BARD, 2026).
      </p>
    </div>
  );
}
