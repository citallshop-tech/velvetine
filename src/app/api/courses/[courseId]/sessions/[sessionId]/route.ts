import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// ÄNDRAD 2026-12-23 - PATCH: kursledaren uppdaterar platsgräns och de
// tre notis-fälten (public/participant/instructor) för ett tillfälle.
// GET (privat, bara kursledaren): hämtar instructorNote/participantNote
// som aldrig skickas ut via den publika listan.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }
  const { courseId, sessionId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.instructorId !== userId) {
    return NextResponse.json({ error: "Inte behörig." }, { status: 403 });
  }
  const session = await prisma.courseSession.findUnique({ where: { id: sessionId } });
  if (!session || session.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }
  const { courseId, sessionId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.instructorId !== userId) {
    return NextResponse.json({ error: "Inte behörig." }, { status: 403 });
  }
  const session = await prisma.courseSession.findUnique({ where: { id: sessionId } });
  if (!session || session.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const data: Record<string, unknown> = {};
  if (body && "capacity" in body) {
    data.capacity =
      typeof body.capacity === "number" && Number.isFinite(body.capacity)
        ? Math.max(0, Math.floor(body.capacity))
        : null;
  }
  if (body && "publicNote" in body) {
    data.publicNote = typeof body.publicNote === "string" ? body.publicNote.trim().slice(0, 1000) || null : null;
  }
  if (body && "participantNote" in body) {
    data.participantNote =
      typeof body.participantNote === "string" ? body.participantNote.trim().slice(0, 1000) || null : null;
  }
  if (body && "instructorNote" in body) {
    data.instructorNote =
      typeof body.instructorNote === "string" ? body.instructorNote.trim().slice(0, 1000) || null : null;
  }

  const updated = await prisma.courseSession.update({ where: { id: sessionId }, data });
  return NextResponse.json({
    session: {
      id: updated.id,
      startAt: updated.startAt.toISOString(),
      capacity: updated.capacity,
      publicNote: updated.publicNote,
      participantNote: updated.participantNote,
      instructorNote: updated.instructorNote,
    },
  });
}

// NY 2026-12-04 - ta bort ett bokat kurstillfälle (bara kursledaren).
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId, sessionId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan ta bort tillfällen." }, { status: 403 });
  }

  const session = await prisma.courseSession.findUnique({ where: { id: sessionId } });
  if (!session || session.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  await prisma.courseSession.delete({ where: { id: sessionId } });
  return NextResponse.json({ ok: true });
}
