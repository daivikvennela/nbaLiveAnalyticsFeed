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
          <span className="brand-mark" aria-hidden>
            ◆
          </span>
          <span className="brand-name">
            NBA Scout
            <small>built on Cloudflare</small>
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
