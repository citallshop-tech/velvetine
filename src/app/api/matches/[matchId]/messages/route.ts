import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
import { sendNewMessageEmail } from "@/lib/email";
import { deleteExpiredCourseMessages } from "@/lib/messageRetention";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - gruppchatt per
// kurs istället för en-mot-en dejtingchatt. Rutten/filen/mappnamnet
// "matches/[matchId]" är kvar oförändrat av praktiska skäl (ingen
// möjlighet att döpa om/flytta filer på användarens dator den här
// sessionen) - matchId-parametern innehåller nu ett courseId-värde.
// Gift/poäng/highlight-systemet är helt borttaget tillsammans med
// StoreItem/GiftCreditTransaction (dejting-"flex"-koncept, se schema.prisma).
async function requireActiveAccess(courseId: string, userId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return { course: null, allowed: false, isInstructor: false };
  const isInstructor = course.instructorId === userId;
  if (isInstructor) return { course, allowed: true, isInstructor };
  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });
  return { course, allowed: enrollment?.status === "ACTIVE", isInstructor };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { matchId: courseId } = await params;
  const body = await request.json();
  const content = typeof body.content === "string" ? body.content.trim().slice(0, 2000) : "";
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl : null;

  if (!content && !imageUrl) {
    return NextResponse.json({ error: "Tomt meddelande." }, { status: 400 });
  }

  const { course, allowed } = await requireActiveAccess(courseId, userId);
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (!allowed) {
    return NextResponse.json({ error: "Du är inte med i den här kursen." }, { status: 403 });
  }

  const message = await prisma.courseMessage.create({
    data: { courseId, senderId: userId, content: content || null, imageUrl },
  });

  await prisma.enrollment.updateMany({
    where: { courseId, userId },
    data: { lastReadAt: new Date() },
  });

  const sender = await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } });

  // Pusha till alla andra aktiva deltagare + kursledaren (om det inte var
  // kursledaren själv som skrev).
  const recipients = await prisma.enrollment.findMany({
    where: { courseId, status: "ACTIVE", userId: { not: userId } },
    select: { userId: true },
  });
  const recipientIds = recipients.map((r) => r.userId);
  if (course.instructorId !== userId) recipientIds.push(course.instructorId);

  for (const recipientId of recipientIds) {
    void sendPushToUser(recipientId, {
      title: `${sender?.displayName ?? "Någon"} - ${course.title}`,
      body: content ? content.slice(0, 100) : "📷 Skickade en bild",
      url: `/matches/${courseId}`,
    });
  }

  // TILLAGD 2026-12-23 (hittad via test: sendNewMessageEmail fanns
  // redan skriven i lib/email.ts men anropades aldrig någonstans - push
  // kräver iPhone-appen, så en deltagare som bara använder webbläsaren
  // fick ALDRIG veta att kursledaren skrivit något i gruppchatten om de
  // inte råkade ha sidan öppen. Samma mottagarlista som push ovan.
  if (recipientIds.length > 0) {
    const recipientUsers = await prisma.user.findMany({
      where: { id: { in: recipientIds } },
      select: { email: true },
    });
    for (const u of recipientUsers) {
      void sendNewMessageEmail(
        u.email,
        sender?.displayName ?? "Någon",
        `https://www.velvetine.app/matches/${courseId}`
      ).catch((err) => console.error("[sendNewMessageEmail] misslyckades:", err));
    }
  }

  return NextResponse.json({
    message: {
      id: message.id,
      content: message.content,
      imageUrl: message.imageUrl,
      senderId: message.senderId,
      createdAt: message.createdAt.toISOString(),
    },
  });
}

/**
 * Polling endpoint - klienten anropar denna var tredje sekund istället för
 * websockets (fungerar inte bra med Vercels serverless-funktioner).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { matchId: courseId } = await params;
  const { course, allowed } = await requireActiveAccess(courseId, userId);
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (!allowed) {
    return NextResponse.json({ error: "Du är inte med i den här kursen." }, { status: 403 });
  }

  // Körs opportunistiskt vid varje laddning istället för ett schemalagt
  // jobb - se lib/messageRetention.ts för varför och undantaget vid
  // öppna rapporter.
  void deleteExpiredCourseMessages(courseId);

  const messages = await prisma.courseMessage.findMany({
    where: { courseId },
    orderBy: { createdAt: "asc" },
    include: { sender: { select: { id: true, displayName: true } } },
  });

  await prisma.enrollment.updateMany({
    where: { courseId, userId },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      content: m.content,
      imageUrl: m.imageUrl,
      senderId: m.senderId,
      senderName: m.sender.displayName,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}
