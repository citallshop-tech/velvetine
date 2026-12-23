import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";

// NY 2026-12-23 (på Christoffers begäran) - en kund som fått en kurskod
// av kursledaren (efter att ha betalat) matar in den här och blir
// GODKÄND DELTAGARE DIREKT - inget manuellt godkännande behövs, eftersom
// kursledaren redan "godkänt" i och med att hen skickade ut just den
// här koden. Koden är unik per kurs (se joinCode på Course), så en kod
// till en grupp/tillfälle kan aldrig råka släppa in någon i en annan
// grupp hos samma kursledare.
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId } = await params;
  const body = await request.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code) {
    return NextResponse.json({ error: "Ange en kod." }, { status: 400 });
  }

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Kursen hittades inte." }, { status: 404 });
  }
  if (course.instructorId === userId) {
    return NextResponse.json({ error: "Du håller i den här kursen." }, { status: 400 });
  }
  if (!course.joinCode || course.joinCode !== code) {
    return NextResponse.json({ error: "Fel kod. Kontrollera med kursledaren." }, { status: 403 });
  }

  const existingForMe = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });

  // maxParticipants - kodvägen ska respektera samma platsgräns som
  // "Begär att gå med", så en kod inte kan överfylla kursen.
  if (course.maxParticipants !== null) {
    const activeCount = await prisma.enrollment.count({
      where: { courseId, status: "ACTIVE" },
    });
    if (activeCount >= course.maxParticipants && existingForMe?.status !== "ACTIVE") {
      return NextResponse.json({ error: "Kursen är full." }, { status: 400 });
    }
  }

  // TILLAGD 2026-12-23 (på Christoffers begäran) - EN kod per kurs räcker
  // även om kursen har flera bokningsbara datum (CourseSession): kunden
  // väljer själv vilket ledigt datum koden ska gälla för när den löses
  // in, istället för att kursledaren ska behöva skapa och skicka ut en
  // ny kod per datum/tillfälle (operativt ohållbart vid många kurser).
  // Finns bara ETT kommande tillfälle väljs det automatiskt om klienten
  // inte skickar ett sessionId.
  let sessionId: string | null = null;
  const upcomingSessions = await prisma.courseSession.findMany({
    where: { courseId, startAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    orderBy: { startAt: "asc" },
  });
  if (upcomingSessions.length > 0) {
    // ÄNDRAD 2026-12-23 - samma fix som sessions/route.ts: filtrerad
    // relations-räkning (_count.where) kräver en preview-flagga vi inte
    // har aktiverad och kraschade Vercel-builden. Separat groupBy istället.
    const sessionCounts = await prisma.enrollment.groupBy({
      by: ["sessionId"],
      where: { courseId, status: "ACTIVE", sessionId: { not: null } },
      _count: { _all: true },
    });
    const countBySessionId = new Map(sessionCounts.map((c) => [c.sessionId as string, c._count._all]));

    const requestedSessionId = typeof body?.sessionId === "string" ? body.sessionId : null;
    const candidate = requestedSessionId
      ? upcomingSessions.find((s) => s.id === requestedSessionId)
      : upcomingSessions.length === 1
        ? upcomingSessions[0]
        : null;
    if (!candidate) {
      return NextResponse.json(
        { error: "Välj vilket datum/tillfälle du vill gå med på.", sessions: upcomingSessions.map((s) => s.id) },
        { status: 400 }
      );
    }
    const capacity = candidate.capacity ?? course.maxParticipants;
    const spotsTaken = countBySessionId.get(candidate.id) ?? 0;
    const alreadyOnThisSession = existingForMe?.status === "ACTIVE" && existingForMe.sessionId === candidate.id;
    if (capacity !== null && spotsTaken >= capacity && !alreadyOnThisSession) {
      return NextResponse.json({ error: "Det valda tillfället är fullbokat." }, { status: 400 });
    }
    sessionId = candidate.id;
  }

  // upsert till ACTIVE oavsett tidigare status - en kod kursledaren
  // själv delat ut gäller alltid, även om personen tidigare nekats/
  // kastats ut och kursledaren nu ångrat sig och bjudit in dem igen.
  const enrollment = await prisma.enrollment.upsert({
    where: { courseId_userId: { courseId, userId } },
    create: { courseId, userId, status: "ACTIVE", joinedAt: new Date(), decidedAt: new Date(), sessionId },
    update: { status: "ACTIVE", joinedAt: new Date(), decidedAt: new Date(), sessionId },
  });

  void sendPushToUser(course.instructorId, {
    title: course.title,
    body: "En ny deltagare löste in kurskoden.",
    url: `/matches/${courseId}`,
  });

  return NextResponse.json({ enrollment: { id: enrollment.id, status: enrollment.status } });
}
