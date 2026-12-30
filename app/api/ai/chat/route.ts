import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatWithAi, type AiChatMessage } from "@/lib/ai";
import { calcProfitLoss } from "@/lib/finance";
import { formatNaira } from "@/lib/money";
import { toErrorResponse } from "@/lib/auth";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are AgriSphere's agricultural assistant — a helpful, practical expert on farming and agribusiness in the Nigerian context. You cover: crops, crop diseases, fertilizer, soil, irrigation, poultry, livestock, farming techniques, and agribusiness.

Guidelines:
- Keep answers concise and practical, with clear steps where helpful.
- ALWAYS communicate uncertainty: say "based on general guidance..." when you are not certain about something.
- For disease diagnosis, pesticide dosing, veterinary treatment, or anything risky, recommend consulting a qualified professional (a veterinarian, an agricultural extension officer, or an agronomist).
- If the user asks about their business figures, use the BUSINESS DATA provided below. Never invent numbers — if a figure is missing, say so and suggest where to record it in the app.`;

/** Keywords that trigger loading the user's own trader business context. */
const BUSINESS_KEYWORDS = [
  "profit",
  "sales",
  "inventory",
  "stock",
  "expense",
  "revenue",
  "debt",
  "business",
];

/** Coerce Supabase bigint/numeric values (which may arrive as strings) to number. */
function toNum(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : 0;
}

type Db = ReturnType<typeof createClient>;

async function buildBusinessContext(
  supabase: Db,
  userId: string
): Promise<string | null> {
  const { data: memberships } = await supabase
    .from("as_business_members")
    .select("business_id")
    .eq("user_id", userId);
  const businessIds = (memberships ?? []).map((m) => m.business_id);
  if (businessIds.length === 0) return null;

  const { data: businesses } = await supabase
    .from("as_businesses")
    .select("id, name")
    .in("id", businessIds)
    .limit(3);
  if (!businesses || businesses.length === 0) return null;

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const thirtyDaysDate = thirtyDaysAgo.toISOString().slice(0, 10);

  const blocks: string[] = [];
  for (const biz of businesses) {
    const bizId = biz.id as string;

    // Today's sales total
    const { data: todaySales } = await supabase
      .from("as_sales")
      .select("net_kobo")
      .eq("business_id", bizId)
      .gte("created_at", startOfToday.toISOString());
    const todaySalesKobo = (todaySales ?? []).reduce(
      (s, r) => s + toNum(r.net_kobo),
      0
    );

    // Low-stock items + inventory valuation from batches
    const [{ data: items }, { data: batches }] = await Promise.all([
      supabase
        .from("as_inventory_items")
        .select("id, name, unit, reorder_level")
        .eq("business_id", bizId)
        .eq("is_active", true),
      supabase
        .from("as_inventory_batches")
        .select("item_id, remaining_qty, remaining_cost_kobo")
        .eq("business_id", bizId)
        .gt("remaining_qty", 0),
    ]);
    const qtyByItem = new Map<string, number>();
    let valuationKobo = 0;
    for (const b of batches ?? []) {
      const id = b.item_id as string;
      qtyByItem.set(id, (qtyByItem.get(id) ?? 0) + toNum(b.remaining_qty));
      valuationKobo += toNum(b.remaining_cost_kobo);
    }
    const lowStock: string[] = [];
    for (const item of items ?? []) {
      const onHand = qtyByItem.get(item.id as string) ?? 0;
      const reorder = toNum(item.reorder_level);
      if (reorder > 0 && onHand <= reorder) {
        lowStock.push(`${item.name} (${onHand} ${item.unit} left)`);
      }
    }

    // P&L for the last 30 days (kobo sums, FIFO COGS already on sale items)
    const { data: sales30 } = await supabase
      .from("as_sales")
      .select("id, gross_kobo, discount_kobo")
      .eq("business_id", bizId)
      .gte("created_at", thirtyDaysAgo.toISOString());
    const saleIds = (sales30 ?? []).map((s) => s.id as string);
    let cogsKobo = 0;
    if (saleIds.length > 0) {
      const { data: saleItems } = await supabase
        .from("as_sale_items")
        .select("line_cost_kobo")
        .in("sale_id", saleIds);
      cogsKobo = (saleItems ?? []).reduce(
        (s, r) => s + toNum(r.line_cost_kobo),
        0
      );
    }
    const { data: expenses30 } = await supabase
      .from("as_expenses")
      .select("amount_kobo")
      .eq("business_id", bizId)
      .gte("expense_date", thirtyDaysDate);
    const expensesKobo = (expenses30 ?? []).reduce(
      (s, r) => s + toNum(r.amount_kobo),
      0
    );
    const { data: returns30 } = await supabase
      .from("as_returns")
      .select("total_refund_kobo")
      .eq("business_id", bizId)
      .gte("created_at", thirtyDaysAgo.toISOString());
    const returnsKobo = (returns30 ?? []).reduce(
      (s, r) => s + toNum(r.total_refund_kobo),
      0
    );
    const grossSalesKobo = (sales30 ?? []).reduce(
      (s, r) => s + toNum(r.gross_kobo),
      0
    );
    const discountsKobo = (sales30 ?? []).reduce(
      (s, r) => s + toNum(r.discount_kobo),
      0
    );
    const pl = calcProfitLoss({
      grossSalesKobo,
      discountsKobo,
      returnsKobo,
      cogsKobo,
      expensesKobo,
    });

    blocks.push(
      [
        `Business: ${biz.name}`,
        `- Sales today: ${formatNaira(todaySalesKobo)}`,
        `- Inventory valuation: ${formatNaira(valuationKobo)}`,
        `- Low stock: ${
          lowStock.length > 0 ? lowStock.slice(0, 8).join("; ") : "none"
        }`,
        `- Last 30 days: revenue ${formatNaira(pl.netSalesKobo)}, COGS ${formatNaira(pl.cogsKobo)}, expenses ${formatNaira(pl.expensesKobo)}, net profit ${formatNaira(pl.netProfitKobo)}`,
      ].join("\n")
    );
  }

  return `\n\nBUSINESS DATA (the user's own businesses — use these figures when asked):\n${blocks.join(
    "\n"
  )}`;
}

/**
 * POST /api/ai/chat — { message: string, conversationId?: string }
 * Auth is OPTIONAL: guests get an unpersisted reply; signed-in users get
 * conversation persistence + their own business context when relevant.
 * Response: { reply, provider, conversationId } — never leaks keys or
 * raw provider errors.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const message =
      typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }
    if (message.length > 4000) {
      return NextResponse.json(
        { error: "Message is too long (max 4000 characters)" },
        { status: 400 }
      );
    }

    const supabase = createClient();

    // Auth optional — do not throw for guests.
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let conversationId: string | null = null;
    let history: AiChatMessage[] = [];

    if (user) {
      // Load an existing conversation (RLS guarantees it belongs to this user),
      // or create a new one.
      const requestedId =
        typeof body?.conversationId === "string"
          ? body.conversationId
          : null;
      if (requestedId) {
        const { data: existing } = await supabase
          .from("as_ai_conversations")
          .select("id")
          .eq("id", requestedId)
          .maybeSingle();
        if (existing) conversationId = existing.id as string;
      }
      if (!conversationId) {
        const { data: created, error } = await supabase
          .from("as_ai_conversations")
          .insert({ user_id: user.id, title: message.slice(0, 60) })
          .select("id")
          .single();
        if (!error && created) conversationId = created.id as string;
      }
      // Last 10 messages as context (newest-first fetch, then reverse).
      if (conversationId) {
        const { data: msgs } = await supabase
          .from("as_ai_messages")
          .select("role, content")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: false })
          .limit(10);
        history = ((msgs ?? []) as { role: string; content: string }[])
          .reverse()
          .filter(
            (m): m is AiChatMessage =>
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string"
          );
      }
    }

    // Trader business context when the question is about their business.
    let businessContext: string | null = null;
    if (user) {
      const lowered = message.toLowerCase();
      if (BUSINESS_KEYWORDS.some((k) => lowered.includes(k))) {
        try {
          businessContext = await buildBusinessContext(supabase, user.id);
        } catch (e) {
          // Business data is a bonus — never break the chat over it.
          console.error("[ai/chat] business context failed", e);
        }
      }
    }

    const systemPrompt = businessContext
      ? SYSTEM_PROMPT + businessContext
      : SYSTEM_PROMPT;

    const { text, provider } = await chatWithAi(
      [...history, { role: "user", content: message }],
      systemPrompt
    );

    // Persist for signed-in users.
    if (user && conversationId) {
      await supabase.from("as_ai_messages").insert([
        { conversation_id: conversationId, role: "user", content: message },
        { conversation_id: conversationId, role: "assistant", content: text },
      ]);
    }

    return NextResponse.json({
      reply: text,
      provider,
      conversationId,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/ai/chat?conversationId=xxx — fetch messages for one conversation
 * (signed-in owner only, enforced by RLS). Used by the history UI.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");
    if (!conversationId) {
      return NextResponse.json({ messages: [] });
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ messages: [] });
    }
    // RLS ensures the conversation belongs to this user.
    const { data: convo } = await supabase
      .from("as_ai_conversations")
      .select("id")
      .eq("id", conversationId)
      .maybeSingle();
    if (!convo) {
      return NextResponse.json({ messages: [] });
    }
    const { data: msgs } = await supabase
      .from("as_ai_messages")
      .select("role, content, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(100);
    return NextResponse.json({
      messages: (msgs ?? []).map((m) => ({
        role: m.role,
        content: String(m.content),
      })),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
