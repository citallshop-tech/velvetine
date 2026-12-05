import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - strukturerad tidsbokning (CourseSession) istället för
// bara fritext i Course.scheduleInfo. Sessionslistan är PUBLIK (samma
// princip som kursbeskrivningen - en besökare ska kunna se när nästa
// tillfälle är innan de bestämmer sig för att gå med), men bara
// kursledaren får lägga till/ta bort tillfällen.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  const sessions = await prisma.courseSession.findMany({
    where: { courseId },
    orderBy: { startAt: "asc" },
  });
  return NextResponse.json({
    sessions: sessions.map((s) => ({ id: s.id, startAt: s.startAt.toISOString() })),
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan lägga till tillfällen." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const startAtRaw = body?.startAt;
  const startAt = typeof startAtRaw === "string" ? new Date(startAtRaw) : null;
  if (!startAt || Number.isNaN(startAt.getTime())) {
    return NextResponse.json({ error: "Ogiltigt datum/tid." }, { status: 400 });
  }
  if (startAt.getTime() < Date.now() - 60 * 60 * 1000) {
    return NextResponse.json({ error: "Tillfället måste vara i framtiden." }, { status: 400 });
  }

  const session = await prisma.courseSession.create({
    data: { courseId, startAt },
  });

  return NextResponse.json({ session: { id: session.id, startAt: session.startAt.toISOString() } });
}
