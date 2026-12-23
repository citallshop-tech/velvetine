import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// ÄNDRAD 2026-12-23 (på Christoffers begäran) - varje tillfälle kan nu
// ha en egen platsgräns (capacity, annars kursens maxParticipants) och
// en publik notis (t.ex. "ta med egna köksknivar"). GET räknar ut och
// returnerar lediga platser per tillfälle, så den publika kurssidan kan
// visa "9/10 lediga platser" utan att själv behöva räkna.
//
// RÄTTAD 2026-12-23 (hittad via test: deltagaren såg aldrig
// "Till deltagarna"-texten i kursrummet) - den här GET-rutten anropas
// INTE bara från den publika/anonyma kurssidan, utan också från
// CourseSessions-komponenten inuti det inloggade kursrummet
// (CourseDetailClient). Den gamla koden tog bort participantNote/
// instructorNote helt oavsett vem som frågade, så en godkänd deltagare
// kunde ALDRIG se "Till deltagarna"-fältet - bara kursledaren kunde se
// det, och bara genom att öppna redigeringsläget. Nu kollar vi vem som
// frågar: kursledaren får instructorNote (sitt eget minne) OCH
// participantNote, en godkänd (ACTIVE) deltagare får bara
// participantNote, alla andra (anonyma besökare på publika sidan) får
// ingetdera - precis som innan.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  const userId = await getSessionUserId();
  const isInstructor = userId !== null && course.instructorId === userId;
  let isActiveParticipant = false;
  if (userId && !isInstructor) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { courseId_userId: { courseId, userId } },
    });
    isActiveParticipant = enrollment?.status === "ACTIVE";
  }
  const canSeeParticipantNote = isInstructor || isActiveParticipant;

  const sessions = await prisma.courseSession.findMany({
    where: { courseId },
    orderBy: { startAt: "asc" },
  });

  // ÄNDRAD 2026-12-23 - räknar aktiva anmälda PER tillfälle med en
  // separat groupBy-fråga istället för Prisma's filtrerade
  // relations-räkning (_count.select.enrollments.where), som kräver
  // en preview-flagga ("filteredRelationCount") vi inte har aktiverad
  // och som fick hela builden att krascha på Vercel (TypeScript-fel:
  // "'_count' does not exist in type 'CourseSessionInclude'").
  const counts = await prisma.enrollment.groupBy({
    by: ["sessionId"],
    where: { courseId, status: "ACTIVE", sessionId: { not: null } },
    _count: { _all: true },
  });
  const countBySessionId = new Map(counts.map((c) => [c.sessionId as string, c._count._all]));

  return NextResponse.json({
    sessions: sessions.map((s) => {
      const capacity = s.capacity ?? course.maxParticipants;
      const spotsTaken = countBySessionId.get(s.id) ?? 0;
      return {
        id: s.id,
        startAt: s.startAt.toISOString(),
        capacity,
        spotsTaken,
        spotsLeft: capacity === null ? null : Math.max(0, capacity - spotsTaken),
        publicNote: s.publicNote,
        ...(canSeeParticipantNote ? { participantNote: s.participantNote } : {}),
        ...(isInstructor ? { instructorNote: s.instructorNote } : {}),
      };
    }),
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

  const capacity =
    typeof body?.capacity === "number" && Number.isFinite(body.capacity) ? Math.max(0, Math.floor(body.capacity)) : null;
  const publicNote = typeof body?.publicNote === "string" ? body.publicNote.trim().slice(0, 1000) || null : null;
  const participantNote =
    typeof body?.participantNote === "string" ? body.participantNote.trim().slice(0, 1000) || null : null;
  const instructorNote =
    typeof body?.instructorNote === "string" ? body.instructorNote.trim().slice(0, 1000) || null : null;

  const session = await prisma.courseSession.create({
    data: { courseId, startAt, capacity, publicNote, participantNote, instructorNote },
  });

  return NextResponse.json({
    session: {
      id: session.id,
      startAt: session.startAt.toISOString(),
      capacity: session.capacity,
      publicNote: session.publicNote,
      participantNote: session.participantNote,
      instructorNote: session.instructorNote,
    },
  });
}
