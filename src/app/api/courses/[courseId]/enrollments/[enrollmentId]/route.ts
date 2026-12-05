import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";

// TILLAGD 2026-12-04 (på Christoffers fråga om vad mer som kan saknas för
// att locka/behålla kunder) - deltagaren fick tidigare ALDRIG veta att
// hen blivit godkänd/nekad/utkastad - bara att själv gå in och kolla om
// statusen ändrats. Samma push-mönster som redan finns för
// gruppchattmeddelanden och nya förfrågningar (lib/push.ts, enroll/route.ts).
async function notifyDecision(
  userId: string,
  courseId: string,
  courseTitle: string,
  kind: "approved" | "rejected" | "removed"
) {
  const bodies: Record<"approved" | "rejected" | "removed", string> = {
    approved: "Du är godkänd! Du har nu tillgång till chatt, material och videosamtal.",
    rejected: "Din förfrågan om att gå med nekades av kursledaren.",
    removed: "Du har tagits bort från kursen av kursledaren.",
  };
  void sendPushToUser(userId, {
    title: courseTitle,
    body: bodies[kind],
    url: `/matches/${courseId}`,
  });
}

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
    await notifyDecision(updated.userId, courseId, course.title, "approved");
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
    await notifyDecision(updated.userId, courseId, course.title, "rejected");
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
  await notifyDecision(updated.userId, courseId, course.title, "removed");
  return NextResponse.json({ enrollment: { id: updated.id, status: updated.status } });
}
