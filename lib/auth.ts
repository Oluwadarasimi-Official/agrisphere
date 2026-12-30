import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export interface AuthedContext {
  supabase: ReturnType<typeof createClient>;
  userId: string;
  email: string;
  profile: {
    id: string;
    role: Role;
    full_name: string;
  };
}

export class AuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Require a signed-in user in an API route. Returns the user + profile.
 * Throws AuthError(401) when not signed in.
 */
export async function requireApiUser(): Promise<AuthedContext> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) throw new AuthError(401, "Not signed in");
  const { data: profile } = await supabase
    .from("as_profiles")
    .select("id, role, full_name")
    .eq("id", user.id)
    .single();
  if (!profile) throw new AuthError(403, "Profile not found");
  return {
    supabase,
    userId: user.id,
    email: user.email,
    profile: profile as AuthedContext["profile"],
  };
}

/** Require one of the given roles. Throws AuthError(403) otherwise. */
export function requireRole(ctx: AuthedContext, roles: Role[]): void {
  if (!roles.includes(ctx.profile.role)) {
    throw new AuthError(403, "You do not have permission for this action");
  }
}

/**
 * Check that the user is a member of the business (any role).
 * Uses the SECURITY DEFINER helper `as_is_business_member` so RLS stays tight.
 */
export async function requireBusinessMember(
  ctx: AuthedContext,
  businessId: string,
  allowedRoles?: string[]
): Promise<string> {
  const { data, error } = await ctx.supabase.rpc("as_my_business_role", {
    p_business_id: businessId,
  });
  if (error || !data) throw new AuthError(403, "Not a member of this business");
  const role = data as string;
  if (allowedRoles && !allowedRoles.includes(role)) {
    throw new AuthError(403, "Your business role cannot perform this action");
  }
  return role;
}

/** Convert an AuthError (or unknown error) into a JSON response. */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const raw = err instanceof Error ? err.message : "";
  console.error("[api]", err);
  // Pass through plain validation messages we wrote; never leak raw
  // database/provider errors (constraint names, SQL, fetch failures).
  const internal =
    /postgres|supabase|duplicate key|violates|relation|column|constraint|fetch failed|network|abort|timeout|PGRST|JWT|permission denied for/i.test(
      raw
    );
  const message =
    raw && !internal && raw.length <= 200
      ? raw
      : "Something went wrong. Please try again.";
  return NextResponse.json({ error: message }, { status: internal ? 503 : 400 });
}
