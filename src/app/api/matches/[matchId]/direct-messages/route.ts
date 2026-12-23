import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
import { sendNewMessageEmail } from "@/lib/email";

// NY 2026-12-03 (på Christoffers begäran) - privata 1-mot-1-meddelanden
// INOM en kurs, separat från gruppchatten (t.ex. en fråga man inte vill
// ställa öppet i gruppen). Kräver att BÅDA parter har tillgång till
// kursen (kursledaren, eller en ACTIVE-deltagare) - annars kunde man
// kringgå att bli utkastad genom att bara skriva privat istället.
async function hasCourseAccess(courseId: string, userId: string, instructorId: string) {
  if (userId === instructorId) return true;
  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });
  return enrollment?.status === "ACTIVE";
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }
  const { matchId: courseId } = await params;
  const otherUserId = request.nextUrl.searchParams.get("with");
  if (!otherUserId) {
    return NextResponse.json({ error: "Saknar mottagare." }, { status: 400 });
  }

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });

  const [meOk, otherOk] = await Promise.all([
    hasCourseAccess(courseId, userId, course.instructorId),
    hasCourseAccess(courseId, otherUserId, course.instructorId),
  ]);
  if (!meOk || !otherOk) {
    return NextResponse.json({ error: "Inte tillgängligt." }, { status: 403 });
  }

  const messages = await prisma.courseDirectMessage.findMany({
    where: {
      courseId,
      OR: [
        { senderId: userId, recipientId: otherUserId },
        { senderId: otherUserId, recipientId: userId },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  await prisma.courseDirectMessage.updateMany({
    where: { courseId, senderId: otherUserId, recipientId: userId, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      content: m.content,
      imageUrl: m.imageUrl,
      senderId: m.senderId,
      createdAt: m.createdAt.toISOString(),
    })),
  });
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
  const recipientId = typeof body.recipientId === "string" ? body.recipientId : "";
  const content = typeof body.content === "string" ? body.content.trim().slice(0, 2000) : "";
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl : null;

  if (!recipientId || (!content && !imageUrl)) {
    return NextResponse.json({ error: "Tomt meddelande." }, { status: 400 });
  }
  if (recipientId === userId) {
    return NextResponse.json({ error: "Kan inte skriva till dig själv." }, { status: 400 });
  }

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });

  const [meOk, otherOk] = await Promise.all([
    hasCourseAccess(courseId, userId, course.instructorId),
    hasCourseAccess(courseId, recipientId, course.instructorId),
  ]);
  if (!meOk || !otherOk) {
    return NextResponse.json({ error: "Inte tillgängligt." }, { status: 403 });
  }

  const message = await prisma.courseDirectMessage.create({
    data: { courseId, senderId: userId, recipientId, content: content || null, imageUrl },
  });

  const sender = await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } });
  void sendPushToUser(recipientId, {
    title: `${sender?.displayName ?? "Någon"} (privat) - ${course.title}`,
    body: content ? content.slice(0, 100) : "📷 Skickade en bild",
    url: `/matches/${courseId}`,
  });

  // TILLAGD 2026-12-23 (hittad via test: sendNewMessageEmail fanns
  // redan skriven i lib/email.ts men anropades aldrig någonstans - en
  // deltagare som inte har appen/push och inte aktivt kollar sidan
  // skulle aldrig få reda på ett privat meddelande. Push kräver iPhone-
  // appen (står på dashboarden), så mejl är den enda aviseringen de
  // flesta webbläsar-användare faktiskt kan få.
  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    select: { email: true },
  });
  if (recipient?.email) {
    void sendNewMessageEmail(
      recipient.email,
      sender?.displayName ?? "Någon",
      `https://www.velvetine.app/matches/${courseId}`
    ).catch((err) => console.error("[sendNewMessageEmail] misslyckades:", err));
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
