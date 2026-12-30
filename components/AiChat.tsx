"use client";

import { useEffect, useRef, useState } from "react";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

interface HistoryItem {
  id: string;
  title: string | null;
  created_at: string;
  last_message: string | null;
}

const EXAMPLE_PROMPTS = [
  "How do I treat yellow leaves on maize?",
  "What was my profit this week?",
  "Best fertilizer for tomatoes?",
  "How do I brood day-old chicks?",
];

/**
 * Floating Agri Intelligence chat — the small 🤖 icon stays, but tapping it
 * opens a FULL-SCREEN chat page (like every other section of the app).
 * Works for guests (no persistence) and signed-in users (conversationId
 * round-trips so the server keeps history). Never exposes API keys or
 * raw provider errors.
 */
export default function AiChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Lock body scroll when the full-screen chat is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, conversationId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.reply) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Something went wrong. Please try again."
        );
      }
      if (data.conversationId) setConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: String(data.reply) },
      ]);
    } catch (e) {
      // Clean message only — raw provider errors never reach here by design.
      setError(
        e instanceof Error
          ? e.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory() {
    setHistoryLoading(true);
    setShowHistory(true);
    try {
      const res = await fetch("/api/ai/history");
      const data = await res.json().catch(() => null);
      setHistory(Array.isArray(data?.conversations) ? data.conversations : []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function openConversation(id: string) {
    setShowHistory(false);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/ai/chat?conversationId=${encodeURIComponent(id)}`
      );
      const data = await res.json().catch(() => null);
      const msgs: ChatMsg[] = Array.isArray(data?.messages)
        ? data.messages.filter(
            (m: unknown) =>
              typeof m === "object" &&
              m !== null &&
              ((m as ChatMsg).role === "user" ||
                (m as ChatMsg).role === "assistant")
          )
        : [];
      setMessages(msgs);
      setConversationId(id);
    } catch {
      setError("Could not load that chat. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function startNewChat() {
    setMessages([]);
    setConversationId(null);
    setError(null);
    setShowHistory(false);
  }

  return (
    <>
      <style>{`
        @keyframes ai-blink { 0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; } }
        .ai-dot { width: 7px; height: 7px; border-radius: 9999px; background: #0c9b4e; animation: ai-blink 1.2s infinite; }
        .ai-dot:nth-child(2) { animation-delay: .15s; }
        .ai-dot:nth-child(3) { animation-delay: .3s; }
      `}</style>

      {open && (
        <div
          role="dialog"
          aria-label="Agri Intelligence chat"
          className="fixed inset-0 z-50 flex flex-col bg-[#f2f8f4]"
        >
          {/* header — matches app header style */}
          <div className="border-b border-emerald-100/60 bg-white/80 backdrop-blur-2xl">
            <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Back"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-white/70 text-xl text-emerald-950 transition active:scale-95"
              >
                ←
              </button>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-xl text-white shadow-md shadow-emerald-900/20">
                🤖
              </span>
              <div className="flex-1">
                <p className="text-lg font-extrabold tracking-tight text-emerald-950">
                  Agri Intelligence
                </p>
                <p className="text-[11px] font-medium text-emerald-800/60">
                  Your farming assistant
                </p>
              </div>
              <button
                type="button"
                onClick={loadHistory}
                aria-label="Chat history"
                title="Chat history"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-white/70 text-lg text-emerald-900 transition active:scale-95"
              >
                🕘
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-white/70 text-lg text-neutral-500 transition active:scale-95"
              >
                ✕
              </button>
            </div>
          </div>

          {/* history panel */}
          {showHistory && (
            <div className="border-b border-emerald-100/60 bg-white">
              <div className="mx-auto w-full max-w-3xl px-4 py-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-extrabold text-emerald-950">
                    Past chats
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={startNewChat}
                      className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition active:scale-95"
                    >
                      + New chat
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHistory(false)}
                      aria-label="Close history"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-sm text-neutral-600"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                {historyLoading ? (
                  <p className="py-4 text-center text-sm text-neutral-500">
                    Loading…
                  </p>
                ) : history.length === 0 ? (
                  <p className="py-4 text-center text-sm text-neutral-500">
                    No past chats yet. Your conversations will appear here
                    once you&apos;re signed in.
                  </p>
                ) : (
                  <div className="max-h-56 space-y-1.5 overflow-y-auto">
                    {history.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => openConversation(h.id)}
                        className="block w-full rounded-2xl border border-emerald-100/70 bg-emerald-50/50 px-4 py-2.5 text-left transition hover:bg-emerald-50 active:scale-[0.99]"
                      >
                        <p className="truncate text-sm font-bold text-emerald-950">
                          {h.title || "Untitled chat"}
                        </p>
                        {h.last_message && (
                          <p className="mt-0.5 truncate text-xs text-neutral-500">
                            {h.last_message}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* messages */}
          <div
            ref={listRef}
            className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
          >
            {messages.length === 0 && !loading && (
              <div className="py-10 text-center">
                <p className="text-5xl" aria-hidden>
                  🌾
                </p>
                <p className="mt-4 text-lg font-extrabold text-emerald-950">
                  Ask me anything
                </p>
                <p className="mx-auto mt-1 max-w-xs text-sm text-neutral-500">
                  Crops, livestock, soil, pests — or your agribusiness numbers.
                </p>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-[1.4rem] px-4 py-3 text-[15px] leading-relaxed shadow-sm ${
                    m.role === "user"
                      ? "rounded-br-md bg-gradient-to-br from-emerald-600 to-emerald-800 text-white"
                      : "rounded-bl-md border border-emerald-100/70 bg-white text-neutral-800"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-[1.4rem] rounded-bl-md border border-emerald-100/70 bg-white px-4 py-3.5 shadow-sm">
                  <span className="ai-dot" />
                  <span className="ai-dot" />
                  <span className="ai-dot" />
                </div>
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-[1.4rem] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}
          </div>

          {/* example prompt chips */}
          {messages.length === 0 && (
            <div className="mx-auto w-full max-w-3xl px-4 pb-2">
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {EXAMPLE_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => send(p)}
                    disabled={loading}
                    className="shrink-0 rounded-full border border-emerald-200 bg-white px-4 py-2 text-left text-[13px] font-semibold text-emerald-900 shadow-sm transition hover:bg-emerald-50 disabled:opacity-50"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* input — explicit dark text so typing is always visible */}
          <div className="border-t border-emerald-100/60 bg-white/80 backdrop-blur-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="mx-auto flex w-full max-w-3xl items-center gap-2 px-4 py-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about farming…"
                maxLength={4000}
                aria-label="Type your question"
                className="w-full rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-[15px] text-emerald-950 outline-none transition placeholder:text-neutral-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-xl text-white shadow-lg shadow-emerald-900/25 transition active:scale-95 disabled:opacity-50"
              >
                ➤
              </button>
            </form>
          </div>
        </div>
      )}

      {/* the small floating icon stays */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Agri Intelligence chat"
          className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-2xl text-white shadow-xl shadow-emerald-900/40 transition hover:scale-105 active:scale-95"
        >
          🤖
        </button>
      )}
    </>
  );
}
