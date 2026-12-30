import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Write a row to as_audit_log for a sensitive admin action.
 * business_id is null for platform-level (non-business) actions.
 * Never throws — audit failure must not break the admin action itself.
 */
export async function writeAudit(
  supabase: SupabaseClient,
  opts: {
    actorId: string;
    action: string;
    entityType?: string;
    entityId?: string;
    details?: Record<string, unknown>;
    businessId?: string;
  }
): Promise<void> {
  try {
    const { error } = await supabase.from("as_audit_log").insert({
      business_id: opts.businessId ?? null,
      actor_id: opts.actorId,
      action: opts.action,
      entity_type: opts.entityType ?? null,
      entity_id: opts.entityId ?? null,
      details: opts.details ?? {},
    });
    if (error) console.error("[admin-audit] insert failed:", error.message);
  } catch (e) {
    console.error("[admin-audit] insert failed:", e);
  }
}
