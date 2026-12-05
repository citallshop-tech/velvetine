import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 - kursledaren döljer/visar en enskild recension (tar
// INTE bort den - se CourseReview i schema.prisma för resonemanget).
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; reviewId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId, reviewId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });
  }

  const review = await prisma.courseReview.findUnique({ where: { id: reviewId } });
  if (!review || review.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.hidden !== "boolean") {
    return NextResponse.json({ error: "hidden (boolean) krävs." }, { status: 400 });
  }

  await prisma.courseReview.update({ where: { id: reviewId }, data: { hidden: body.hidden } });
  return NextResponse.json({ ok: true });
}
