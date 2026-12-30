import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

const PAGE_SIZE = 30;

/**
 * GET /api/conversations/[id]/messages?before=<ISO>
 * Paginated history (30 at a time, newest first; `before` loads older).
 * Also refreshes my last_read_at — i.e. marks the thread read on open.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const cid = params.id;

    const { data: part } = await ctx.supabase
      .from("as_conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", cid)
      .eq("user_id", ctx.userId)
      .maybeSingle();
    if (!part) {
      return NextResponse.json(
        { error: "Not part of this conversation" },
        { status: 403 }
      );
    }

    const before = new URL(req.url).searchParams.get("before");
    let q = ctx.supabase
      .from("as_messages")
      .select("id, conversation_id, sender_id, body, created_at")
      .eq("conversation_id", cid)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);
    if (before) q = q.lt("created_at", before);
    const { data, error } = await q;
    if (error) throw error;

    const messages = (data ?? []).slice().reverse();

    // Mark read on open.
    await ctx.supabase
      .from("as_conversation_participants")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", cid)
      .eq("user_id", ctx.userId);

    return NextResponse.json({ messages, hasMore: (data ?? []).length === PAGE_SIZE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/conversations/[id]/messages — { body }.
 * Verifies participation, inserts the message, refreshes my last_read_at,
 * and notifies the other participant via as_notify_user.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const cid = params.id;

    const { data: part } = await ctx.supabase
      .from("as_conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", cid)
      .eq("user_id", ctx.userId)
      .maybeSingle();
    if (!part) {
      return NextResponse.json(
        { error: "Not part of this conversation" },
        { status: 403 }
      );
    }

    const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const body = String(payload.body || "").trim();
    if (!body) {
      return NextResponse.json({ error: "Write a message first" }, { status: 400 });
    }
    if (body.length > 2000) {
      return NextResponse.json(
        { error: "Message is too long (max 2000 characters)" },
        { status: 400 }
      );
    }

    const { data: msg, error } = await ctx.supabase
      .from("as_messages")
      .insert({ conversation_id: cid, sender_id: ctx.userId, body })
      .select("id, conversation_id, sender_id, body, created_at")
      .single();
    if (error) throw error;

    await ctx.supabase
      .from("as_conversation_participants")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", cid)
      .eq("user_id", ctx.userId);

    // Notify the other participant (best-effort: never blocks the send).
    try {
      const { data: other } = await ctx.supabase
        .from("as_conversation_participants")
        .select("user_id")
        .eq("conversation_id", cid)
        .neq("user_id", ctx.userId)
        .maybeSingle();
      if (other?.user_id) {
        const preview = body.length > 120 ? body.slice(0, 120) + "…" : body;
        await ctx.supabase.rpc("as_notify_user", {
          p_user_id: other.user_id as string,
          p_type: "message",
          p_title: `New message from ${ctx.profile.full_name}`,
          p_body: preview,
          p_link: `/messages/${cid}`,
        });
      }
    } catch (notifyErr) {
      console.error("[api] message notification failed", notifyErr);
    }

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
