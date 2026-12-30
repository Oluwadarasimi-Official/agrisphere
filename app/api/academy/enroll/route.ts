import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/** POST /api/academy/enroll — { courseId } → upsert enrollment for the signed-in user. */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json().catch(() => ({}));
    const courseId = body?.courseId as string | undefined;
    if (!courseId) {
      return NextResponse.json({ error: "courseId is required" }, { status: 400 });
    }
    const { data: course } = await ctx.supabase
      .from("as_courses")
      .select("id")
      .eq("id", courseId)
      .eq("is_published", true)
      .single();
    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    const { error } = await ctx.supabase.from("as_enrollments").upsert(
      { user_id: ctx.userId, course_id: courseId },
      { onConflict: "user_id,course_id" }
    );
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
