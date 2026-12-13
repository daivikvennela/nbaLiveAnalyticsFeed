import { useEffect, useRef, useState } from "react";
import { golden } from "../lib/data";
import type { Citation, GoldenAnswer } from "../lib/types";

interface Message {
  id: number;
  role: "user" | "bot";
  text: string;
  citations: Citation[];
  source?: string;
}

interface Props {
  reelClipId: string;
  reelClipMs: number;
  onSeek: (clipId: string, ms: number) => void;
}

const primary = golden.answers.find((a) => a.primary) ?? golden.answers[0];

function matchGolden(q: string): GoldenAnswer {
  const query = q.toLowerCase();
  let best: GoldenAnswer | null = null;
  let bestScore = 0;
  for (const a of golden.answers) {
    const score = a.match.reduce((acc, term) => (query.includes(term) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return best && bestScore > 0 ? best : primary;
}

let nextId = 1;

export function ChatPanel({ reelClipId, reelClipMs, onSeek }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [demo, setDemo] = useState(true);
  const [input, setInput] = useState("");
  const [typingId, setTypingId] = useState<number | null>(null);
  const [shown, setShown] = useState(0);
  const revealed = useRef(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const addBot = (text: string, citations: Citation[], source?: string) => {
    const id = nextId++;
    setMessages((m) => [...m, { id, role: "bot", text, citations, source }]);
    setTypingId(id);
    setShown(0);
  };

  const addUser = (text: string) => {
    setMessages((m) => [...m, { id: nextId++, role: "user", text, citations: [] }]);
  };

  // Scripted reveal: when the dunk lands, the scout answers on its own.
  useEffect(() => {
    if (revealed.current) return;
    if (primary.revealOnClip && reelClipId === primary.revealOnClip && reelClipMs >= (primary.revealAtMs ?? 0)) {
      revealed.current = true;
      addUser(primary.question);
      window.setTimeout(() => addBot(primary.text, primary.citations), 450);
    }
  }, [reelClipId, reelClipMs]);

  // Typewriter for the active bot message.
  useEffect(() => {
    if (typingId === null) return;
    const msg = messages.find((m) => m.id === typingId);
    if (!msg) return;
    if (shown >= msg.text.length) {
      setTypingId(null);
      return;
    }
    const step = window.setTimeout(() => setShown((s) => s + 2), 16);
    return () => window.clearTimeout(step);
  }, [typingId, shown, messages]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, shown]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q) return;
    setInput("");
    addUser(q);
    if (demo) {
      const a = matchGolden(q);
      window.setTimeout(() => addBot(a.text, a.citations, "demo"), 350);
      return;
    }
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: q, demo: false }),
      });
      const data = (await res.json()) as { text: string; citations: Citation[]; source?: string };
      addBot(data.text, data.citations ?? [], data.source ?? "model");
    } catch {
      const a = matchGolden(q);
      addBot(a.text, a.citations, "demo");
    }
  };

  const idle = messages.length === 0;

  return (
    <div className="panel chat">
      <div className="chat-head">
        <div className="brand-mark">S</div>
        <div className="who">
          Scout
          <small>Grounded in this possession</small>
        </div>
        <div className="toggle" role="group" aria-label="Answer mode">
          <button className={demo ? "on" : ""} onClick={() => setDemo(true)}>
            Demo
          </button>
          <button className={!demo ? "on" : ""} onClick={() => setDemo(false)}>
            Llama 3.3
          </button>
        </div>
      </div>

      <div className="chat-body" ref={bodyRef}>
        {idle && (
          <div className="msg bot">
            <span className="by">Scout</span>
            <div className="bubble">
              Watching the opening possession. I will call the dunk as it happens, or ask me anything about these three
              plays.
            </div>
          </div>
        )}
        {messages.map((m) => {
          const isTyping = m.id === typingId;
          const text = isTyping ? m.text.slice(0, shown) : m.text;
          const done = !isTyping;
          return (
            <div key={m.id} className={`msg ${m.role}`}>
              <span className="by">{m.role === "user" ? "You" : m.source === "model" ? "Scout · Llama 3.3" : "Scout"}</span>
              <div className="bubble">
                {text}
                {isTyping && <span className="caret" />}
              </div>
              {done && m.citations.length > 0 && (
                <div className="cites">
                  {m.citations.map((c, i) => (
                    <button
                      key={i}
                      className="cite"
                      onClick={() => c.clipId && onSeek(c.clipId, c.seekMs ?? 0)}
                      title={c.label}
                    >
                      <span className="tag">{c.kind}</span>
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {idle && (
        <div className="suggest">
          {golden.answers.map((a) => (
            <button key={a.id} onClick={() => ask(a.question)}>
              {a.question}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={demo ? "Ask about the steal or the dunk" : "Ask Llama 3.3 (Workers AI)"}
          aria-label="Ask the scout"
        />
        <button type="submit">Ask</button>
      </form>
    </div>
  );
}
