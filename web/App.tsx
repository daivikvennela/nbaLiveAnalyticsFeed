import { NavLink, Route, Routes } from "react-router-dom";
import { Home } from "./pages/Home";
import { Replay } from "./pages/Replay";
import { Live } from "./pages/Live";
import { Architecture } from "./pages/Architecture";

const navClass = ({ isActive }: { isActive: boolean }) => (isActive ? "active" : "");

export function App() {
  return (
    <div className="app">
      <header className="header">
        <NavLink to="/" className="brand">
          <span className="brand-mark">N</span>
          <span>
            NBA Scout <small>· Cloudflare</small>
          </span>
        </NavLink>
        <nav className="nav">
          <NavLink to="/replay" className={navClass}>
            Replay
          </NavLink>
          <NavLink to="/live" className={navClass}>
            Live
          </NavLink>
          <NavLink to="/architecture" className={navClass}>
            Architecture
          </NavLink>
        </nav>
        <div className="chips">
          <span className="chip">
            <span className="dot" />
            Game ingested
          </span>
          <span className="chip muted">
            <span className="dot" />
            Llama 3.3
          </span>
        </div>
      </header>
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/replay" element={<Replay />} />
          <Route path="/live" element={<Live />} />
          <Route path="/architecture" element={<Architecture />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </div>
  );
}
