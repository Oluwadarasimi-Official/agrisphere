import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * GET /api/conversations — my conversations with the other participant,
 * last message, and unread count (messages newer than my last_read_at,
 * sent by the other party).
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();

    const { data: parts, error: partsError } = await ctx.supabase
      .from("as_conversation_participants")
      .select("conversation_id, last_read_at")
      .eq("user_id", ctx.userId);
    if (partsError) throw partsError;

    const rows = await Promise.all(
      (parts ?? []).map(async (p) => {
        const cid = p.conversation_id as string;
        const lastReadAt = p.last_read_at as string | null;

        const [{ data: others }, { data: lastMsg }, unread] =
          await Promise.all([
            ctx.supabase
              .from("as_conversation_participants")
              .select("user_id, profile:as_profiles(id, full_name, role, avatar_url)")
              .eq("conversation_id", cid)
              .neq("user_id", ctx.userId)
              .limit(1),
            ctx.supabase
              .from("as_messages")
              .select("id, body, created_at, sender_id")
              .eq("conversation_id", cid)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle(),
            (async () => {
              let cq = ctx.supabase
                .from("as_messages")
                .select("id", { count: "exact", head: true })
                .eq("conversation_id", cid)
                .neq("sender_id", ctx.userId);
              if (lastReadAt) cq = cq.gt("created_at", lastReadAt);
              const { count } = await cq;
              return count ?? 0;
            })(),
          ]);

        const otherRow = others?.[0] as
          | { profile: { id: string; full_name: string; role: string; avatar_url: string | null } | { id: string; full_name: string; role: string; avatar_url: string | null }[] | null }
          | undefined;
        const rawProfile = otherRow?.profile;
        const other = Array.isArray(rawProfile) ? rawProfile[0] : rawProfile;

        return {
          id: cid,
          other: other
            ? {
                id: other.id,
                full_name: other.full_name,
                role: other.role,
                avatar_url: other.avatar_url,
              }
            : null,
          last_message: lastMsg
            ? {
                body: lastMsg.body as string,
                created_at: lastMsg.created_at as string,
                sender_id: lastMsg.sender_id as string,
              }
            : null,
          unread_count: unread ?? 0,
        };
      })
    );

    // Most recent activity first; empty threads go last.
    rows.sort((a, b) => {
      const ta = a.last_message?.created_at ?? "";
      const tb = b.last_message?.created_at ?? "";
      return tb.localeCompare(ta);
    });

    return NextResponse.json({ conversations: rows });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/conversations — { otherUserId }: find the existing 1:1
 * conversation or create it (conversation + 2 participants).
 * Returns { id }.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const otherUserId = String(payload.otherUserId || "");

    if (!otherUserId || otherUserId === ctx.userId) {
      return NextResponse.json(
        { error: "You cannot start a conversation with yourself" },
        { status: 400 }
      );
    }

    const { data: target } = await ctx.supabase
      .from("as_profiles")
      .select("id")
      .eq("id", otherUserId)
      .maybeSingle();
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Find an existing 1:1 conversation (exactly me + the other user).
    const { data: mine } = await ctx.supabase
      .from("as_conversation_participants")
      .select("conversation_id")
      .eq("user_id", ctx.userId);
    const myConvIds = (mine ?? []).map((m) => m.conversation_id as string);

    if (myConvIds.length > 0) {
      const { data: allParts } = await ctx.supabase
        .from("as_conversation_participants")
        .select("conversation_id, user_id")
        .in("conversation_id", myConvIds);
      const byConv = new Map<string, string[]>();
      for (const r of allParts ?? []) {
        const cid = r.conversation_id as string;
        if (!byConv.has(cid)) byConv.set(cid, []);
        byConv.get(cid)!.push(r.user_id as string);
      }
      for (const [cid, users] of Array.from(byConv.entries())) {
        if (
          users.length === 2 &&
          users.includes(ctx.userId) &&
          users.includes(otherUserId)
        ) {
          return NextResponse.json({ id: cid });
        }
      }
    }

    // Create a new conversation. Insert my participant row first so the
    // second row (the other user) passes the RLS participation check.
    const { data: conv, error: convError } = await ctx.supabase
      .from("as_conversations")
      .insert({})
      .select("id")
      .single();
    if (convError) throw convError;

    const { error: e1 } = await ctx.supabase
      .from("as_conversation_participants")
      .insert({ conversation_id: conv.id, user_id: ctx.userId });
    if (e1) throw e1;
    const { error: e2 } = await ctx.supabase
      .from("as_conversation_participants")
      .insert({ conversation_id: conv.id, user_id: otherUserId });
    if (e2) throw e2;

    return NextResponse.json({ id: conv.id }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
