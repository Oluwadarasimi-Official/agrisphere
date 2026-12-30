/**
 * AI provider layer for Agri Intelligence — Gemini primary, Groq automatic fallback.
 *
 * SECURITY: GEMINI_API_KEY and GROQ_API_KEY live server-side ONLY (process.env).
 * They are never logged, never returned to the client, never written to the repo.
 * Provider failures are mapped to a single clean user-facing message; raw
 * provider errors are only logged server-side (without key material).
 */

export type AiProvider = "gemini" | "groq" | "none";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatResult {
  text: string;
  provider: AiProvider;
}

const FETCH_TIMEOUT_MS = 12_000;

export const AI_UNAVAILABLE_MESSAGE =
  "The AI service is temporarily unavailable. Please try again later.";

function timeoutSignal(): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return controller.signal;
}

async function callGemini(
  messages: AiChatMessage[],
  systemPrompt: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("gemini_not_configured");
  const model = process.env.GEMINI_MODEL || "gemini-3-flash-preview";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
      }),
      signal: timeoutSignal(),
    }
  );
  if (!res.ok) throw new Error(`gemini_http_${res.status}`);
  const data = await res.json();
  const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("gemini_empty_response");
  return text;
}

async function callGroq(
  messages: AiChatMessage[],
  systemPrompt: string
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("groq_not_configured");
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
    signal: timeoutSignal(),
  });
  if (!res.ok) throw new Error(`groq_http_${res.status}`);
  const data = await res.json();
  const text: string = (data?.choices?.[0]?.message?.content ?? "").trim();
  if (!text) throw new Error("groq_empty_response");
  return text;
}

/**
 * Send a chat request to the AI, trying Gemini first and automatically
 * retrying the SAME request via Groq on ANY Gemini failure (API error,
 * timeout, quota failure). Returns the reply text plus which provider
 * served it ("none" when neither key is configured or both fail).
 */
export async function chatWithAi(
  messages: AiChatMessage[],
  systemPrompt: string
): Promise<AiChatResult> {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasGroq = Boolean(process.env.GROQ_API_KEY);

  if (!hasGemini && !hasGroq) {
    return { text: AI_UNAVAILABLE_MESSAGE, provider: "none" };
  }

  if (hasGemini) {
    try {
      const text = await callGemini(messages, systemPrompt);
      return { text, provider: "gemini" };
    } catch {
      // Static log line only — never include provider error details or keys.
      console.error("[ai] gemini request failed; failing over to groq");
    }
  }

  if (hasGroq) {
    try {
      const text = await callGroq(messages, systemPrompt);
      return { text, provider: "groq" };
    } catch {
      console.error("[ai] groq request failed");
    }
  }

  return { text: AI_UNAVAILABLE_MESSAGE, provider: "none" };
}
