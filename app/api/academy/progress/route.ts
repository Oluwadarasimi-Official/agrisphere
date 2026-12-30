import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * POST /api/academy/progress — { lessonId }
 * Marks a lesson complete (enrolled users only), recomputes the course
 * progress, and fires a completion notification at 100%.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json().catch(() => ({}));
    const lessonId = body?.lessonId as string | undefined;
    if (!lessonId) {
      return NextResponse.json({ error: "lessonId is required" }, { status: 400 });
    }

    const { data: lesson } = await ctx.supabase
      .from("as_lessons")
      .select("id, course_id, course:as_courses(id, slug, title, is_published)")
      .eq("id", lessonId)
      .single();
    const course = Array.isArray(lesson?.course) ? lesson.course[0] : lesson?.course;
    if (!lesson || !course || !course.is_published) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const { data: enrollment } = await ctx.supabase
      .from("as_enrollments")
      .select("progress_pct, completed")
      .eq("user_id", ctx.userId)
      .eq("course_id", course.id)
      .single();
    if (!enrollment) {
      return NextResponse.json(
        { error: "Enroll in this course first" },
        { status: 403 }
      );
    }

    const { error: progressError } = await ctx.supabase
      .from("as_lesson_progress")
      .upsert(
        { user_id: ctx.userId, lesson_id: lessonId },
        { onConflict: "user_id,lesson_id" }
      );
    if (progressError) throw progressError;

    const { count: totalLessons } = await ctx.supabase
      .from("as_lessons")
      .select("id", { count: "exact", head: true })
      .eq("course_id", course.id);
    const { data: courseLessons } = await ctx.supabase
      .from("as_lessons")
      .select("id")
      .eq("course_id", course.id);
    const lessonIds = (courseLessons ?? []).map((l) => l.id as string);
    let doneCount = 0;
    if (lessonIds.length > 0) {
      const { count } = await ctx.supabase
        .from("as_lesson_progress")
        .select("lesson_id", { count: "exact", head: true })
        .eq("user_id", ctx.userId)
        .in("lesson_id", lessonIds);
      doneCount = count ?? 0;
    }

    const total = totalLessons ?? 0;
    const progress_pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    const completed = progress_pct >= 100;

    const { error: enrollError } = await ctx.supabase
      .from("as_enrollments")
      .update({ progress_pct, completed })
      .eq("user_id", ctx.userId)
      .eq("course_id", course.id);
    if (enrollError) throw enrollError;

    if (completed && !enrollment.completed) {
      await ctx.supabase.rpc("as_notify_user", {
        p_user_id: ctx.userId,
        p_type: "course",
        p_title: "Course completed! 🎓",
        p_body: `You finished "${course.title}". Take the quiz to test what you learned.`,
        p_link: `/academy/${course.slug}`,
      });
    }

    return NextResponse.json({ ok: true, progress_pct, completed });
  } catch (err) {
    return toErrorResponse(err);
  }
}
