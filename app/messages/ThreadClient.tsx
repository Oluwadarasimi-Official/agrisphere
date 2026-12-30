"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { timeAgo } from "@/app/community/time";
import { card } from "@/app/community/styles";

export interface ThreadMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

/**
 * ThreadClient: message list with timestamps, send box, and 5s polling
 * for new messages. GET also refreshes last_read_at server-side.
 */
export default function ThreadClient({
  conversationId,
  myId,
  initial,
}: {
  conversationId: string;
  myId: string;
  initial: ThreadMessage[];
}) {
  const [messages, setMessages] = useState<ThreadMessage[]>(initial);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const knownIds = useRef<Set<string>>(new Set(initial.map((m) => m.id)));

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
      block: "end",
    });
  }, []);

  // Poll every 5s for new messages; merge anything we haven't seen.
  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const res = await fetch(`/api/conversations/${conversationId}/messages`);
        if (!res.ok) return;
        const data = await res.json();
        const fresh: ThreadMessage[] = data.messages ?? [];
        const unseen = fresh.filter((m) => !knownIds.current.has(m.id));
        if (unseen.length > 0 && !cancelled) {
          unseen.forEach((m) => knownIds.current.add(m.id));
          setMessages((prev) => {
            const merged = [...prev, ...unseen].sort((a, b) =>
              a.created_at.localeCompare(b.created_at)
            );
            // Dedupe just in case of optimistic leftovers.
            const seen = new Set<string>();
            return merged.filter((m) =>
              seen.has(m.id) ? false : (seen.add(m.id), true)
            );
          });
        }
      } catch {
        /* polling is best-effort */
      }
    }
    const timer = setInterval(poll, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [conversationId]);

  // Keep pinned to the newest message.
  useEffect(() => {
    scrollToBottom(messages.length <= 1);
  }, [messages.length, scrollToBottom]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    setDraft("");

    const tempId = `temp-${Date.now()}`;
    const optimistic: ThreadMessage = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: myId,
      body,
      created_at: new Date().toISOString(),
    };
    knownIds.current.add(tempId);
    setMessages((prev) => [...prev, optimistic]);
    scrollToBottom();

    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send message");
      const real = data.message as ThreadMessage;
      knownIds.current.delete(tempId);
      knownIds.current.add(real.id);
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? real : m))
      );
    } catch (e) {
      knownIds.current.delete(tempId);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setError(e instanceof Error ? e.message : "Could not send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={`${card} flex min-h-[55dvh] flex-col p-4 sm:p-5`}>
      <div className="grid flex-1 content-start gap-3" role="log" aria-label="Messages">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-neutral-400">
            👋 Say hello to start the conversation.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === myId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${
                    mine
                      ? "rounded-br-md bg-green-700 text-white shadow-md shadow-green-900/15"
                      : "rounded-bl-md border border-neutral-100 bg-neutral-50 text-neutral-800"
                  } ${m.id.startsWith("temp-") ? "opacity-60" : ""}`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                </div>
                <span className="mt-1 px-1 text-[11px] font-medium text-neutral-400">
                  {timeAgo(m.created_at)}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="mt-2 text-sm font-medium text-red-600">{error}</p>
      )}

      <div className="mt-3 flex items-end gap-2 border-t border-neutral-100 pt-3">
        <textarea
          className="max-h-32 min-h-[48px] w-full resize-none rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-[15px] outline-none placeholder:text-neutral-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/20"
          placeholder="Type a message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          maxLength={2000}
          aria-label="Message"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || !draft.trim()}
          aria-label="Send message"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-700 text-xl text-white shadow-lg shadow-green-900/20 transition active:scale-95 disabled:opacity-50"
        >
          <span aria-hidden>✈️</span>
        </button>
      </div>
    </div>
  );
}
