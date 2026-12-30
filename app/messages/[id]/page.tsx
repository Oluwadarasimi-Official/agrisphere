import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Avatar, RoleBadge } from "@/app/community/FeedCard";
import { card } from "@/app/community/styles";
import ThreadClient, { type ThreadMessage } from "../ThreadClient";

export const metadata = { title: "Conversation — AgriSphere" };

/** /messages/[id] — thread with timestamps, polling send box. */
export default async function ThreadPage({
  params,
}: {
  params: { id: string };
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
            Sign in to view your messages.
          </p>
        </div>
      </div>
    );
  }

  const { data: part } = await supabase
    .from("as_conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!part) {
    return (
      <div className="page">
        <div className={`${card} p-8 text-center`}>
          <p className="font-extrabold text-neutral-900">
            You are not part of this conversation.
          </p>
          <Link
            href="/messages"
            className="mt-3 inline-block font-bold text-green-700"
          >
            ← Back to messages
          </Link>
        </div>
      </div>
    );
  }

  const [{ data: others }, { data: msgRows }] = await Promise.all([
    supabase
      .from("as_conversation_participants")
      .select("user_id, profile:as_profiles(id, full_name, role, avatar_url)")
      .eq("conversation_id", params.id)
      .neq("user_id", user.id)
      .limit(1),
    supabase
      .from("as_messages")
      .select("id, conversation_id, sender_id, body, created_at")
      .eq("conversation_id", params.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  // Mark the thread read on open.
  await supabase
    .from("as_conversation_participants")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", params.id)
    .eq("user_id", user.id);

  const rawProfile = (others?.[0] as { profile?: unknown } | undefined)
    ?.profile;
  const profile = (
    Array.isArray(rawProfile) ? rawProfile[0] : rawProfile
  ) as {
    id: string;
    full_name: string;
    role: string;
    avatar_url: string | null;
  } | null;

  const initial: ThreadMessage[] = ((msgRows ?? []) as ThreadMessage[])
    .slice()
    .reverse();

  return (
    <div className="page space-y-4">
      <Link
        href="/messages"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 transition hover:text-green-700"
      >
        ← Messages
      </Link>

      <div className={`${card} flex items-center gap-3 p-4`}>
        <Avatar name={profile?.full_name ?? "?"} url={profile?.avatar_url} />
        <div className="min-w-0">
          <p className="truncate font-extrabold text-neutral-900">
            {profile?.full_name ?? "Unknown"}
          </p>
          {profile?.role && (
            <span className="mt-1 inline-block">
              <RoleBadge role={profile.role} />
            </span>
          )}
        </div>
      </div>

      <ThreadClient
        conversationId={params.id}
        myId={user.id}
        initial={initial}
      />
    </div>
  );
}
