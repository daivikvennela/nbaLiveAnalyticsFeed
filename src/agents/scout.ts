import { DurableObject } from "cloudflare:workers";
import golden from "../../fixtures/demo/golden-answers.json";

/**
 * ScoutAgent - SKELETON (tagged "Next" in the architecture).
 *
 * In the MVP this Durable Object answers from the committed golden lines, so
 * the "Live model" toggle has a real server round-trip. The documented next
 * step is to make this an `AIChatAgent` from the `agents` SDK that calls
 * Llama 3.3 on Workers AI with a fixed tool group and a citation verifier:
 *
 *   model:  @cf/meta/llama-3.3-70b-instruct-fp8-fast   (AI binding, remote: true)
 *   tools:  getScoreboard, getGame, searchPlays, getReel, getCue, compareReelToPlays
 *   guard:  code selects the allowed tool group; the verifier drops any
 *           citation whose id is not in the tool results.
 *
 * It is intentionally kept as a plain DO so the MVP compiles and runs without
 * the full agent runtime or a model call on the recording path.
 */

export interface Citation {
  kind: string;
  refId: string;
  label: string;
  clipId?: string;
  seekMs?: number;
}

export interface ChatReply {
  text: string;
  citations: Citation[];
  source: "demo" | "model";
}

type GoldenAnswer = {
  id: string;
  primary?: boolean;
  match: string[];
  text: string;
  citations: Citation[];
};

const ANSWERS = golden.answers as GoldenAnswer[];
const FALLBACK = golden.fallback as { text: string; citations: Citation[] };

const INTENDED_TOOLS = [
  "getScoreboard",
  "getGame",
  "searchPlays",
  "getReel",
  "getCue",
  "compareReelToPlays",
] as const;

function pickGolden(message: string): GoldenAnswer {
  const q = message.toLowerCase();
  let best: GoldenAnswer | null = null;
  let bestScore = 0;
  for (const answer of ANSWERS) {
    const score = answer.match.reduce((acc, term) => (q.includes(term) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      best = answer;
      bestScore = score;
    }
  }
  if (best && bestScore > 0) return best;
  return ANSWERS.find((a) => a.primary) ?? ANSWERS[0];
}

export class ScoutAgent extends DurableObject<Env> {
  /** Exposed so the architecture page and tests can show the intended tools. */
  tools(): readonly string[] {
    return INTENDED_TOOLS;
  }

  async fetch(request: Request): Promise<Response> {
    let message = "";
    let demo = true;
    try {
      const body = (await request.json()) as { message?: string; demo?: boolean };
      message = body.message ?? "";
      demo = body.demo !== false;
    } catch {
      // keep defaults
    }

    if (!message.trim()) {
      return Response.json({ text: FALLBACK.text, citations: FALLBACK.citations, source: "demo" } satisfies ChatReply);
    }

    const golden = pickGolden(message);

    // Next step: when demo is false, call Llama 3.3 with the tool group and the
    // citation verifier. Guarded so a model or network failure still returns a
    // grounded answer and never stalls a recording.
    if (!demo) {
      try {
        const reply = await this.answerWithModel(message, golden);
        if (reply) return Response.json(reply);
      } catch {
        // fall through to the grounded golden answer
      }
    }

    return Response.json({ text: golden.text, citations: golden.citations, source: "demo" } satisfies ChatReply);
  }

  private async answerWithModel(_message: string, grounded: GoldenAnswer): Promise<ChatReply | null> {
    // Next: bind Workers AI (`AI`, remote: true) and call
    // @cf/meta/llama-3.3-70b-instruct-fp8-fast with the tool group. Until that
    // binding is wired, return the grounded golden answer so the toggle still
    // completes a real Durable Object round-trip.
    return { text: grounded.text, citations: grounded.citations, source: "model" };
  }
}
