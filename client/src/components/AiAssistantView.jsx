import { useEffect, useRef, useState } from "react";
import { aiApi } from "../services/AiApiClient";

const QUICK_PROMPTS = [
  "Give me a summary of my notes",
  "List all my tags",
  "Which notes are empty?",
  "Most recently modified note?",
  "Show category breakdown",
  "Which is my longest note?",
];

/**
 * Offline AI interaction UI backed strictly by the current user's MongoDB records & metadata.
 */
export function AiAssistantView({ onBack, onUnauthorized }) {
  const [metadata, setMetadata] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm your offline CryptoGrapher AI. Ask me anything about your stored Tags, decrypted Notes, categories, timestamps (LMDT), or summaries — 100% locally with no internet required.",
      sources: [],
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingMeta(true);
    aiApi
      .getMetadata()
      .then((data) => {
        if (active) setMetadata(data);
      })
      .catch((err) => {
        if (err.status === 401) {
          onUnauthorized();
          return;
        }
        if (active) setError(err.message || "Failed to load AI metadata.");
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });
    return () => {
      active = false;
    };
  }, [onUnauthorized]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, asking]);

  const sendQuestion = async (rawQuestion) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed) {
      setError("Please enter a question for the AI.");
      return;
    }

    setError("");
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", text: trimmed, sources: [] }]);
    setAsking(true);

    try {
      const result = await aiApi.ask(trimmed);
      setMetadata(result.metadata);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: result.answer,
          sources: result.sources || [],
        },
      ]);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Unable to get an answer from the offline AI.");
    } finally {
      setAsking(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(question);
  };

  const categoryCount = Object.keys(metadata?.categories || {}).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-5 py-4 shadow-lg">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Offline AI Assistant
          </h2>
          <p className="text-xs text-slate-400">
            Analyzes only your records locally — no internet connection required
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          Back to Notes
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">
            Total Records
          </div>
          <div className="mt-1 text-xl font-bold text-indigo-300">
            {loadingMeta ? "…" : metadata?.totalRecords ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">
            Empty Notes
          </div>
          <div className="mt-1 text-xl font-bold text-indigo-300">
            {loadingMeta ? "…" : metadata?.emptyNotesCount ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">
            Categories
          </div>
          <div className="mt-1 text-xl font-bold text-indigo-300">
            {loadingMeta ? "…" : categoryCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">
            Last Synced
          </div>
          <div className="mt-1 text-xs font-medium text-slate-200">
            {loadingMeta
              ? "…"
              : metadata?.updatedAt
              ? new Date(metadata.updatedAt).toLocaleString()
              : "Never"}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={asking}
            onClick={() => sendQuestion(prompt)}
            className="rounded-full border border-indigo-700/60 bg-indigo-950/50 px-3 py-1 text-xs font-medium text-indigo-300 transition hover:bg-indigo-900/60 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/80 shadow-lg">
        <div className="max-h-96 space-y-3 overflow-y-auto p-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm whitespace-pre-wrap break-words ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-700 bg-slate-950 text-slate-100"
                }`}
              >
                <div>{msg.text}</div>
                {msg.sources?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {msg.sources.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-emerald-700/50 bg-emerald-950/80 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {asking && (
            <div className="text-xs italic text-slate-400">
              Analyzing your local records...
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-2 border-t border-slate-800 p-4 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={question}
            maxLength={500}
            onChange={(e) => {
              setQuestion(e.target.value);
              if (error) setError("");
            }}
            placeholder="Ask about your Tags, Notes, categories, or LMDT..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <button
            type="submit"
            disabled={asking}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {asking ? "Thinking..." : "Ask AI"}
          </button>
        </form>
      </div>
    </div>
  );
}
