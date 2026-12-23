import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";

// NY 2026-12-03 (se claude/velvetine-status.md) - "Gå med"-knappen i
// kurskatalogen skapar INTE längre en aktiv plats direkt, utan en
// FÖRFRÅGAN (status PENDING) som kursledaren måste godkänna. Christoffer
// var uttrycklig om att inte vem som helst ska kunna gå med i en kurs
// andra redan betalat för.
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
  if (!course || course.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Kursen hittades inte." }, { status: 404 });
  }
  if (course.instructorId === userId) {
    return NextResponse.json({ error: "Du håller i den här kursen." }, { status: 400 });
  }

  const existing = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });

  if (existing) {
    if (existing.status === "PENDING") {
      return NextResponse.json({ error: "Du har redan skickat en förfrågan." }, { status: 400 });
    }
    if (existing.status === "ACTIVE") {
      return NextResponse.json({ error: "Du är redan med i kursen." }, { status: 400 });
    }
    if (existing.status === "REJECTED" || existing.status === "REMOVED") {
      // Medvetet beslut: INTE tillåta en ny förfrågan automatiskt här -
      // det vore ett kryphål runt att kursledaren nekat/kastat ut någon.
      // Bara kursledaren kan återinsätta via enrollments-hanteringen.
      return NextResponse.json(
        { error: "Kursledaren har inte godkänt din förfrågan till den här kursen." },
        { status: 403 }
      );
    }
    // CANCELED (deltagaren lämnade själv tidigare) - tillåt en ny förfrågan.
    const updated = await prisma.enrollment.update({
      where: { id: existing.id },
      data: { status: "PENDING", requestedAt: new Date(), decidedAt: null, joinedAt: null },
    });
    return NextResponse.json({ enrollment: { id: updated.id, status: updated.status } });
  }

  if (course.maxParticipants !== null) {
    const activeCount = await prisma.enrollment.count({
      where: { courseId, status: "ACTIVE" },
    });
    if (activeCount >= course.maxParticipants) {
      return NextResponse.json({ error: "Kursen är full." }, { status: 400 });
    }
  }

  const enrollment = await prisma.enrollment.create({
    data: { courseId, userId, status: "PENDING" },
  });

  await notifyNewRequest(course.instructorId, courseId, course.title, userId);

  return NextResponse.json({ enrollment: { id: enrollment.id, status: enrollment.status } });
}

// TILLAGD 2026-12-04 (på Christoffers fråga om vad mer som kan saknas för
// att locka/behålla kunder) - en ny förfrågan pushades tidigare ALDRIG
// till kursledaren, som därför bara kunde upptäcka den genom att själv
// gå in och kolla "Mina kurser". Samma push-mönster som redan finns för
// gruppchattmeddelanden (lib/push.ts).
async function notifyNewRequest(instructorId: string, courseId: string, courseTitle: string, applicantId: string) {
  const applicant = await prisma.user.findUnique({
    where: { id: applicantId },
    select: { displayName: true },
  });
  void sendPushToUser(instructorId, {
    title: courseTitle,
    body: `${applicant?.displayName ?? "Någon"} vill gå med i din kurs.`,
    url: `/matches/${courseId}`,
  });
}

// TILLAGD 2026-12-23 (hittad via test: EnrollmentStatus hade redan ett
// CANCELED-värde med kommentaren "deltagaren lämnade kursen själv", och
// POST ovan hanterar redan fallet att skicka en NY förfrågan efter ett
// CANCELED-läge - men ingenting satte faktiskt CANCELED någonsin. En
// deltagare som ångrade sig hade alltså ingen egen väg ut, bara
// kursledarens "Kasta ut". Den här DELETE-rutten är motsvarigheten åt
// andra hållet: deltagaren lämnar själv.
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId } = await params;
  const existing = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });
  if (!existing || (existing.status !== "ACTIVE" && existing.status !== "PENDING")) {
    return NextResponse.json({ error: "Du är inte med i den här kursen." }, { status: 400 });
  }

  await prisma.enrollment.update({
    where: { id: existing.id },
    data: { status: "CANCELED", decidedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
