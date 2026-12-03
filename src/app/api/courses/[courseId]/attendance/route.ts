import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-03 (på Christoffers begäran) - en sparad närvarologg för
// gruppvideosamtalen: vem var med i vilket samtal och när. Komplement
// till att bara se vilka som är med LIVE inne i Jitsi - det här går att
// kolla i efterhand.
//
// POST  - registrera att JAG precis gick med i videosamtalet (kräver att
//         jag är kursledaren ELLER har en ACTIV anmälan till kursen).
//         Returnerar attendanceId som klienten sparar och skickar till
//         PATCH när samtalet avslutas.
// PATCH - sätt leftAt=nu på en attendance-rad jag själv skapade.
// GET   - bara kursledaren: hela närvarohistoriken för kursen, nyast
//         först, med deltagarnamn.

async function assertAccess(courseId: string, userId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return { error: "Hittades inte.", status: 404 as const };

  if (course.instructorId === userId) return { course };

  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });
  if (!enrollment || enrollment.status !== "ACTIVE") {
    return { error: "Du har ingen aktiv plats i den här kursen.", status: 403 as const };
  }
  return { course };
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
  const access = await assertAccess(courseId, userId);
  if ("error" in access) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const attendance = await prisma.courseAttendance.create({
    data: { courseId, userId },
  });

  return NextResponse.json({ attendanceId: attendance.id });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId } = await params;
  const body = await request.json().catch(() => null);
  const attendanceId = body?.attendanceId;
  if (!attendanceId || typeof attendanceId !== "string") {
    return NextResponse.json({ error: "attendanceId saknas." }, { status: 400 });
  }

  const attendance = await prisma.courseAttendance.findUnique({ where: { id: attendanceId } });
  if (!attendance || attendance.courseId !== courseId || attendance.userId !== userId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  await prisma.courseAttendance.update({
    where: { id: attendanceId },
    data: { leftAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}

export async function GET(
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
    return NextResponse.json({ error: "Bara kursledaren kan se detta." }, { status: 403 });
  }

  const attendances = await prisma.courseAttendance.findMany({
    where: { courseId },
    include: { user: { select: { id: true, displayName: true } } },
    orderBy: { joinedAt: "desc" },
    take: 200,
  });

  return NextResponse.json({
    attendances: attendances.map((a) => ({
      id: a.id,
      joinedAt: a.joinedAt.toISOString(),
      leftAt: a.leftAt ? a.leftAt.toISOString() : null,
      user: a.user,
    })),
  });
}
