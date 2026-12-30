import { NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * GET /api/ai/history — the signed-in user's AI conversations with a
 * last-message preview each (for a potential history UI).
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();

    const { data: conversations } = await ctx.supabase
      .from("as_ai_conversations")
      .select("id, title, created_at")
      .order("created_at", { ascending: false })
      .limit(20);

    const convos = conversations ?? [];
    const ids = convos.map((c) => c.id as string);

    const previews: Record<string, string> = {};
    if (ids.length > 0) {
      const { data: msgs } = await ctx.supabase
        .from("as_ai_messages")
        .select("conversation_id, content, created_at")
        .in("conversation_id", ids)
        .order("created_at", { ascending: false });
      for (const m of msgs ?? []) {
        const cid = m.conversation_id as string;
        if (!(cid in previews)) {
          previews[cid] = String(m.content).slice(0, 120);
        }
      }
    }

    return NextResponse.json({
      conversations: convos.map((c) => ({
        id: c.id,
        title: c.title,
        created_at: c.created_at,
        last_message: previews[c.id as string] ?? null,
      })),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
