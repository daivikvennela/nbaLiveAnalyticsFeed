import arch from "../../docs/architecture.json";
import { ArchDiagram } from "../components/ArchDiagram";

export function Architecture() {
  return (
    <div className="arch-page">
      <div className="panel panel-pad">
        <h2 className="section-title" style={{ marginBottom: 6 }}>
          Architecture
        </h2>
        <p style={{ color: "var(--text-2)", fontSize: 14, marginTop: 0, maxWidth: 680, lineHeight: 1.55 }}>
          Interactive system map built with React Flow. Solid orange edges are live in this MVP; dashed edges are
          compiling skeletons already in the repo.
        </p>
        <div className="arch-legend">
          <span className="k">
            <span className="badge now">Now</span> {arch.legend.now}
          </span>
          <span className="k">
            <span className="badge next">Next</span> {arch.legend.next}
          </span>
        </div>
      </div>

      <div className="panel arch-diagram-wrap">
        <ArchDiagram />
      </div>

      <p className="muted-note" style={{ marginTop: 12 }}>
        Diagram · React Flow (@xyflow/react) · MIT · pan, zoom, minimap
      </p>
    </div>
  );
}
