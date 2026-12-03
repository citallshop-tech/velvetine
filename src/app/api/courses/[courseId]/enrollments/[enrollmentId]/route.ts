import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-03 - kursledaren godkänner/nekar en väntande förfrågan, eller
// kastar ut en aktiv deltagare. Allt annat (chatt/video) kollar ACTIVE-
// status, så en REMOVED-deltagare tappar access omedelbart.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; enrollmentId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId, enrollmentId } = await params;
  const body = await request.json();
  const action = body.action;
  if (!["approve", "reject", "remove"].includes(action)) {
    return NextResponse.json({ error: "Okänd åtgärd." }, { status: 400 });
  }

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });
  }

  const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } });
  if (!enrollment || enrollment.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  if (action === "approve") {
    if (enrollment.status !== "PENDING") {
      return NextResponse.json({ error: "Förfrågan väntar inte längre." }, { status: 400 });
    }
    if (course.maxParticipants !== null) {
      const activeCount = await prisma.enrollment.count({
        where: { courseId, status: "ACTIVE" },
      });
      if (activeCount >= course.maxParticipants) {
        return NextResponse.json({ error: "Kursen är full." }, { status: 400 });
      }
    }
    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { status: "ACTIVE", joinedAt: new Date(), decidedAt: new Date() },
    });
    return NextResponse.json({ enrollment: { id: updated.id, status: updated.status } });
  }

  if (action === "reject") {
    if (enrollment.status !== "PENDING") {
      return NextResponse.json({ error: "Förfrågan väntar inte längre." }, { status: 400 });
    }
    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { status: "REJECTED", decidedAt: new Date() },
    });
    return NextResponse.json({ enrollment: { id: updated.id, status: updated.status } });
  }

  // action === "remove" - kasta ut en som är (eller var) aktiv.
  if (enrollment.status !== "ACTIVE") {
    return NextResponse.json({ error: "Den här personen är inte aktiv i kursen." }, { status: 400 });
  }
  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: { status: "REMOVED", decidedAt: new Date() },
  });
  return NextResponse.json({ enrollment: { id: updated.id, status: updated.status } });
}
