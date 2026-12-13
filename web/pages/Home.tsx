import { Link } from "react-router-dom";
import poster from "../../docs/poster.jpg";

export function Home() {
  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">Live basketball intelligence</p>
        <h1>NBA Scout</h1>
        <p className="lede">
          Video in. Players tracked. Plays cited. Ask what just happened — and jump straight to the frame.
        </p>
        <div className="cta">
          <Link className="btn primary" to="/replay">
            Watch the possession
          </Link>
          <Link className="btn ghost" to="/architecture">
            Architecture
          </Link>
        </div>
      </section>

      <Link to="/replay" className="poster" aria-label="Open the replay">
        <img src={poster} alt="Ziaire Williams dunking, score still 0-0" />
        <span className="poster-cap">1st · 11:18 · Williams dunk</span>
      </Link>

      <ul className="proof-list">
        <li>
          <strong>27.5s reel</strong>
          <span>Three licensed clips fused to six ESPN plays</span>
        </li>
        <li>
          <strong>Live tracks</strong>
          <span>YOLOv8n + ByteTrack on players and the ball</span>
        </li>
        <li>
          <strong>Cited chat</strong>
          <span>Answers that seek the exact moment</span>
        </li>
      </ul>

      <p className="muted-note">
        Clips and detector · CC BY 4.0 · Giudici, Maurino, Zuccolotto · BARD / E-BARD 2026 · ESPN JSON unofficial
      </p>
    </div>
  );
}
