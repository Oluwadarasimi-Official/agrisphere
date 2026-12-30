import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/app/community/time";
import { Avatar, RoleBadge } from "@/app/community/FeedCard";
import { card } from "@/app/community/styles";

export const metadata = { title: "Messages — AgriSphere" };

interface ConversationRow {
  id: string;
  other: {
    id: string;
    full_name: string;
    role: string;
    avatar_url: string | null;
  } | null;
  last_message: {
    body: string;
    created_at: string;
    sender_id: string;
  } | null;
  unread_count: number;
}

type Supabase = ReturnType<typeof createClient>;

/** Find the existing 1:1 conversation (exactly me + other), or create it. */
async function findOrCreate(
  supabase: Supabase,
  myId: string,
  otherId: string
): Promise<string> {
  const { data: mine } = await supabase
    .from("as_conversation_participants")
    .select("conversation_id")
    .eq("user_id", myId);
  const myConvIds = (mine ?? []).map((m) => m.conversation_id as string);

  if (myConvIds.length > 0) {
    const { data: allParts } = await supabase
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
        users.includes(myId) &&
        users.includes(otherId)
      ) {
        return cid;
      }
    }
  }

  // Create a new conversation. Insert my participant row first so the
  // second row passes the RLS participation check.
  const { data: conv, error: convError } = await supabase
    .from("as_conversations")
    .insert({})
    .select("id")
    .single();
  if (convError) throw convError;

  const { error: e1 } = await supabase
    .from("as_conversation_participants")
    .insert({ conversation_id: conv.id, user_id: myId });
  if (e1) throw e1;
  const { error: e2 } = await supabase
    .from("as_conversation_participants")
    .insert({ conversation_id: conv.id, user_id: otherId });
  if (e2) throw e2;

  return conv.id as string;
}

/** /messages — conversation list. ?to=<userId> opens/creates the 1:1 thread. */
export default async function MessagesPage({
  searchParams,
}: {
  searchParams: { to?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="page">
        <div className={`${card} p-8 text-center`}>
          <p className="text-3xl">🔒</p>
          <p className="mt-2 font-extrabold text-neutral-900">Sign in required</p>
          <p className="mt-1 text-sm text-neutral-500">
            Sign in to chat with sellers and farmers.
          </p>
        </div>
      </div>
    );
  }

  // ?to=<userId> → find-or-create the 1:1 conversation, then redirect to it.
  const to = searchParams.to?.trim();
  if (to) {
    if (to === user.id) {
      return (
        <div className="page">
          <div className={`${card} p-8 text-center`}>
            <p className="font-extrabold text-neutral-900">
              You can't start a conversation with yourself.
            </p>
            <Link href="/messages" className="mt-3 inline-block font-bold text-green-700">
              ← Back to messages
            </Link>
          </div>
        </div>
      );
    }
    const { data: target } = await supabase
      .from("as_profiles")
      .select("id")
      .eq("id", to)
      .maybeSingle();
    if (!target) {
      return (
        <div className="page">
          <div className={`${card} p-8 text-center`}>
            <p className="font-extrabold text-neutral-900">User not found.</p>
            <Link href="/messages" className="mt-3 inline-block font-bold text-green-700">
              ← Back to messages
            </Link>
          </div>
        </div>
      );
    }
    const cid = await findOrCreate(supabase, user.id, to);
    redirect(`/messages/${cid}`);
  }

  const { data: parts } = await supabase
    .from("as_conversation_participants")
    .select("conversation_id, last_read_at")
    .eq("user_id", user.id);

  const rows: ConversationRow[] = await Promise.all(
    (parts ?? []).map(async (p) => {
      const cid = p.conversation_id as string;
      const lastReadAt = p.last_read_at as string | null;

      const [{ data: others }, { data: lastMsg }, unread] =
        await Promise.all([
          supabase
            .from("as_conversation_participants")
            .select("user_id, profile:as_profiles(id, full_name, role, avatar_url)")
            .eq("conversation_id", cid)
            .neq("user_id", user.id)
            .limit(1),
          supabase
            .from("as_messages")
            .select("id, body, created_at, sender_id")
            .eq("conversation_id", cid)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
          (async () => {
            let cq = supabase
              .from("as_messages")
              .select("id", { count: "exact", head: true })
              .eq("conversation_id", cid)
              .neq("sender_id", user.id);
            if (lastReadAt) cq = cq.gt("created_at", lastReadAt);
            const { count } = await cq;
            return count ?? 0;
          })(),
        ]);

      const rawProfile = (others?.[0] as { profile?: unknown } | undefined)
        ?.profile;
      const profile = (
        Array.isArray(rawProfile) ? rawProfile[0] : rawProfile
      ) as ConversationRow["other"];

      return {
        id: cid,
        other: profile ?? null,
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

  rows.sort((a, b) =>
    (b.last_message?.created_at ?? "").localeCompare(
      a.last_message?.created_at ?? ""
    )
  );

  return (
    <div className="page">
      <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
        Messages
      </h1>

      <div className="mt-5 grid gap-3">
        {rows.length === 0 ? (
          <div className={`${card} p-10 text-center sm:p-14`}>
            <p className="mx-auto max-w-md text-lg leading-relaxed text-neutral-500">
              No conversations yet. Contact a seller from a product page to
              start chatting.
            </p>
            <Link
              href="/market"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-green-700 px-8 py-4 text-[17px] font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.97]"
            >
              Browse marketplace
            </Link>
          </div>
        ) : (
          rows.map((c) => (
            <Link
              key={c.id}
              href={`/messages/${c.id}`}
              className={`${card} flex items-center gap-3.5 p-4 transition active:scale-[0.99]`}
            >
              <Avatar
                name={c.other?.full_name ?? "?"}
                url={c.other?.avatar_url}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-extrabold text-neutral-900">
                    {c.other?.full_name ?? "Unknown"}
                  </span>
                  {c.other?.role && <RoleBadge role={c.other.role} />}
                </div>
                <p className="mt-0.5 truncate text-sm text-neutral-500">
                  {c.last_message ? (
                    <>
                      {c.last_message.sender_id === user.id && "You: "}
                      {c.last_message.body}
                    </>
                  ) : (
                    <span className="italic">No messages yet</span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                {c.last_message && (
                  <span className="text-xs font-medium text-neutral-400">
                    {timeAgo(c.last_message.created_at)}
                  </span>
                )}
                {c.unread_count > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-green-700 px-1.5 text-xs font-bold text-white">
                    {c.unread_count > 99 ? "99+" : c.unread_count}
                  </span>
                )}
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
