import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { randomBytes } from "crypto";

// NY 2026-12-23 (på Christoffers begäran) - kursledarens egen kontroll
// över kurskoden. Bara kursledaren själv kan se/skapa/byta koden för
// sin kurs - den visas aldrig publikt eller till deltagare via API.
// Koden kursledaren mailar/sms:ar/swishar till en kund EFTER att hen
// fått betalt, så kunden själv kan mata in den på kursens publika sida
// och komma in direkt (se redeem-code/route.ts).

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // utan 0/O/1/I - lätt att läsa/skriva av

function generateCode(length = 6): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

async function requireInstructor(courseId: string, userId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return { course: null, ok: false };
  return { course, ok: course.instructorId === userId };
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
  const { course, ok } = await requireInstructor(courseId, userId);
  if (!course) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (!ok) return NextResponse.json({ error: "Bara kursledaren kan se det här." }, { status: 403 });

  return NextResponse.json({
    joinCode: course.joinCode,
    joinCodeUpdatedAt: course.joinCodeUpdatedAt?.toISOString() ?? null,
  });
}

// Skapar en NY kod (eller en kod för första gången). Den gamla koden
// slutar fungera direkt - redan godkända deltagare behåller sin plats
// (deras Enrollment-rad är oberoende av koden).
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }
  const { courseId } = await params;
  const { course, ok } = await requireInstructor(courseId, userId);
  if (!course) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (!ok) return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });

  // Mycket osannolik kollision (33^6 ≈ 1.3 miljarder kombinationer), men
  // kolla ändå så @unique-constrainten aldrig kastar ett oväntat fel.
  let code = generateCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await prisma.course.findUnique({ where: { joinCode: code } });
    if (!existing) break;
    code = generateCode();
  }

  const updated = await prisma.course.update({
    where: { id: courseId },
    data: { joinCode: code, joinCodeUpdatedAt: new Date() },
  });

  return NextResponse.json({
    joinCode: updated.joinCode,
    joinCodeUpdatedAt: updated.joinCodeUpdatedAt?.toISOString() ?? null,
  });
}

// Tar bort koden helt (kursen går tillbaka till bara manuellt
// godkännande via "Begär att gå med").
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }
  const { courseId } = await params;
  const { course, ok } = await requireInstructor(courseId, userId);
  if (!course) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (!ok) return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });

  await prisma.course.update({
    where: { id: courseId },
    data: { joinCode: null, joinCodeUpdatedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
