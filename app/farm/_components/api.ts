"use client";

/** Tiny fetch wrapper for the farm APIs. Throws with the server's error message. */
export async function api<T = Record<string, unknown>>(
  path: string,
  method: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
