import arch from "../../docs/architecture.json";

type Status = "now" | "next";
interface Node {
  id: string;
  label: string;
  status: Status;
  detail: string;
}
interface Group {
  id: string;
  label: string;
  nodes: Node[];
}
interface Edge {
  from: string;
  to: string;
  label: string;
  status?: Status;
}

const groups = arch.groups as Group[];
const edges = arch.edges as Edge[];
const labelFor = (id: string) => groups.flatMap((g) => g.nodes).find((n) => n.id === id)?.label ?? id;

export function Architecture() {
  return (
    <div>
      <div className="panel panel-pad">
        <h2 className="section-title" style={{ marginBottom: 6 }}>
          Architecture
        </h2>
        <p style={{ color: "var(--text-2)", fontSize: 14, marginTop: 0, maxWidth: 680, lineHeight: 1.55 }}>
          The MVP is the directed replay reel on fixture-backed Worker routes. Everything tagged Next is a compiling
          skeleton in the repo and the documented path to a live system.
        </p>
        <div className="arch-legend">
          <span className="k">
            <span className="badge now">Now</span> {arch.legend.now}
          </span>
          <span className="k">
            <span className="badge next">Next</span> {arch.legend.next}
          </span>
        </div>

        <div className="arch-cols">
          {groups.map((g) => (
            <div key={g.id} className="arch-col">
              <h3>{g.label}</h3>
              {g.nodes.map((n) => (
                <div key={n.id} className={`node ${n.status}`}>
                  <div className="nh">
                    <span className="nt">{n.label}</span>
                    <span className={`badge ${n.status}`}>{n.status}</span>
                  </div>
                  <div className="nd">{n.detail}</div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="arch-edges">
          <h2 className="section-title">Data flow</h2>
          {edges.map((e, i) => (
            <div key={i} className="edge">
              <span className="from">{labelFor(e.from)}</span>
              <span className="arrow">→</span>
              <span className="to">{labelFor(e.to)}</span>
              <span className="lbl">
                {e.label}
                {e.status === "next" ? " · next" : ""}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
