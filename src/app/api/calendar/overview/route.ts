import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-23 (på Christoffers begäran: "det borde vara lätt och
// smidigt att se kalendern direkt... och se hur många som har ansökt
// till kurserna") - en samlad kalenderöversikt för EN kursledares ALLA
// kurser i ett givet tidsintervall (en månad i taget från klienten).
// Returnerar kurstillfällena i intervallet + hur många som väntar
// godkännande per kurs (väntande förfrågningar är inte knutna till ett
// specifikt tillfälle, bara till kursen, så den räknas på kursnivå).
export async function GET(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");
  const start = startParam ? new Date(startParam) : new Date();
  const end = endParam ? new Date(endParam) : new Date(start.getTime() + 31 * 24 * 60 * 60 * 1000);

  const courses = await prisma.course.findMany({
    where: { instructorId: userId },
    select: {
      id: true,
      title: true,
      maxParticipants: true,
      _count: { select: { enrollments: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const courseIds = courses.map((c) => c.id);

  const [sessions, pendingGroups, activeGroups] = await Promise.all([
    prisma.courseSession.findMany({
      where: { courseId: { in: courseIds }, startAt: { gte: start, lte: end } },
      orderBy: { startAt: "asc" },
    }),
    prisma.enrollment.groupBy({
      by: ["courseId"],
      where: { courseId: { in: courseIds }, status: "PENDING" },
      _count: { _all: true },
    }),
    prisma.enrollment.groupBy({
      by: ["sessionId"],
      where: { courseId: { in: courseIds }, status: "ACTIVE", sessionId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const pendingByCourseId = new Map(pendingGroups.map((g) => [g.courseId, g._count._all]));
  const activeBySessionId = new Map(activeGroups.map((g) => [g.sessionId as string, g._count._all]));
  const courseById = new Map(courses.map((c) => [c.id, c]));

  return NextResponse.json({
    courses: courses.map((c) => ({ id: c.id, title: c.title, pendingCount: pendingByCourseId.get(c.id) ?? 0 })),
    sessions: sessions.map((s) => {
      const course = courseById.get(s.courseId);
      const capacity = s.capacity ?? course?.maxParticipants ?? null;
      const spotsTaken = activeBySessionId.get(s.id) ?? 0;
      return {
        id: s.id,
        courseId: s.courseId,
        courseTitle: course?.title ?? "",
        startAt: s.startAt.toISOString(),
        capacity,
        spotsTaken,
        spotsLeft: capacity === null ? null : Math.max(0, capacity - spotsTaken),
        publicNote: s.publicNote,
        participantNote: s.participantNote,
        instructorNote: s.instructorNote,
      };
    }),
  });
}
