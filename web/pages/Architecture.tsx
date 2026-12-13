import arch from "../../docs/architecture.json";
import { ArchDiagram } from "../components/ArchDiagram";

const story = [
  {
    step: "01",
    title: "Client",
    body: "The React app plays the reel, draws tracks on the video, and hosts scout chat.",
  },
  {
    step: "02",
    title: "Worker",
    body: "One Cloudflare Worker serves the UI and API. Durable Objects and Workflows handle live rooms and ingest.",
  },
  {
    step: "03",
    title: "Data",
    body: "Match packs and CV tracks feed the demo. D1, Workers AI, and live feeds extend the same map.",
  },
];

const readTips = [
  { label: "Columns", text: "Left → right is Client → Worker → Data. Follow the arrows the same way." },
  { label: "Solid orange", text: "Paths running in the product today." },
  { label: "Dashed gray", text: "Roadmap paths on the same architecture." },
  { label: "Badges", text: "Now vs Next on each box. Pan and zoom to explore." },
];

export function Architecture() {
  return (
    <div className="arch-page">
      <div className="panel panel-pad">
        <h2 className="section-title" style={{ marginBottom: 6 }}>
          Architecture
        </h2>
        <p className="arch-lede">
          NBA Scout is a Cloudflare edge app: a React client, one Worker, and data bindings for video, plays, and
          scout answers.
        </p>

        <ol className="arch-story">
          {story.map((s) => (
            <li key={s.step}>
              <span className="arch-step">{s.step}</span>
              <div>
                <strong>{s.title}</strong>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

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

      <div className="panel panel-pad">
        <h2 className="section-title">How to read the map</h2>
        <ul className="arch-tips">
          {readTips.map((t) => (
            <li key={t.label}>
              <strong>{t.label}</strong>
              <span>{t.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
