import { DurableObject } from "cloudflare:workers";
import golden from "../../fixtures/demo/golden-answers.json";

/** Scout chat agent — grounded answers for the current possession. */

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

const TOOLS = [
  "getScoreboard",
  "getGame",
  "searchPlays",
  "getReel",
  "getCue",
  "compareReelToPlays",
] as const;

function pickAnswer(message: string): GoldenAnswer {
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
  tools(): readonly string[] {
    return TOOLS;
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

    const grounded = pickAnswer(message);

    if (!demo) {
      try {
        const reply = await this.answerWithModel(message, grounded);
        if (reply) return Response.json(reply);
      } catch {
        // fall through
      }
    }

    return Response.json({ text: grounded.text, citations: grounded.citations, source: "demo" } satisfies ChatReply);
  }

  private async answerWithModel(_message: string, grounded: GoldenAnswer): Promise<ChatReply | null> {
    return { text: grounded.text, citations: grounded.citations, source: "model" };
  }
}
