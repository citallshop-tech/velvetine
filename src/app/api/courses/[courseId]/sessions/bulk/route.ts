import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-23 (på Christoffers begäran: "om man vill dubbla och lägga
// in samma på andra datum så ska man kunna det") - skapar FLERA
// kurstillfällen (samma kurs, samma klockslag/kapacitet/notiser) i ett
// enda anrop, ett per datum i "dates". Används av kalendersidan när
// man klickar på flera datum samtidigt istället för att behöva lägga
// till varje datum för sig.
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
  const dates = Array.isArray(body?.dates) ? body.dates : [];
  if (dates.length === 0) {
    return NextResponse.json({ error: "Inga datum angivna." }, { status: 400 });
  }
  if (dates.length > 100) {
    return NextResponse.json({ error: "Max 100 datum åt gången." }, { status: 400 });
  }

  const capacity =
    typeof body?.capacity === "number" && Number.isFinite(body.capacity) ? Math.max(0, Math.floor(body.capacity)) : null;
  const publicNote = typeof body?.publicNote === "string" ? body.publicNote.trim().slice(0, 1000) || null : null;
  const participantNote =
    typeof body?.participantNote === "string" ? body.participantNote.trim().slice(0, 1000) || null : null;
  const instructorNote =
    typeof body?.instructorNote === "string" ? body.instructorNote.trim().slice(0, 1000) || null : null;

  const validDates: Date[] = [];
  for (const raw of dates) {
    const d = typeof raw === "string" ? new Date(raw) : null;
    if (d && !Number.isNaN(d.getTime()) && d.getTime() >= Date.now() - 60 * 60 * 1000) {
      validDates.push(d);
    }
  }
  if (validDates.length === 0) {
    return NextResponse.json({ error: "Inga giltiga framtida datum." }, { status: 400 });
  }

  const created = await prisma.$transaction(
    validDates.map((startAt) =>
      prisma.courseSession.create({
        data: { courseId, startAt, capacity, publicNote, participantNote, instructorNote },
      })
    )
  );

  return NextResponse.json({
    sessions: created.map((s) => ({ id: s.id, startAt: s.startAt.toISOString() })),
  });
}
