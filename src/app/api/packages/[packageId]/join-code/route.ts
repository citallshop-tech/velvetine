import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { randomBytes } from "crypto";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(length = 6): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

async function requireOwner(packageId: string, userId: string) {
  const pkg = await prisma.coursePackage.findUnique({ where: { id: packageId } });
  if (!pkg) return { pkg: null, ok: false };
  return { pkg, ok: pkg.instructorId === userId };
}

// NY 2026-12-23 (på Christoffers begäran) - samma kodsystem som för en
// enskild kurs, men för ett PAKET av flera specifika kurser (t.ex.
// grundkurs + uppföljningskurs 2-3). En kund som löser in paketkoden
// blir godkänd deltagare i ALLA kurser paketet innehåller på en gång -
// se PackageCourse i schema.prisma för vilka kurser som ingår.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  const { packageId } = await params;
  const { pkg, ok } = await requireOwner(packageId, userId);
  if (!pkg) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (!ok) return NextResponse.json({ error: "Bara kursledaren kan se det här." }, { status: 403 });

  return NextResponse.json({
    joinCode: pkg.joinCode,
    joinCodeUpdatedAt: pkg.joinCodeUpdatedAt?.toISOString() ?? null,
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  const { packageId } = await params;
  const { pkg, ok } = await requireOwner(packageId, userId);
  if (!pkg) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (!ok) return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });

  const courseCount = await prisma.packageCourse.count({ where: { packageId } });
  if (courseCount === 0) {
    return NextResponse.json(
      { error: "Lägg till minst en kurs i paketet innan du skapar en kod." },
      { status: 400 }
    );
  }

  let code = generateCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await prisma.coursePackage.findUnique({ where: { joinCode: code } });
    if (!existing) break;
    code = generateCode();
  }

  const updated = await prisma.coursePackage.update({
    where: { id: packageId },
    data: { joinCode: code, joinCodeUpdatedAt: new Date() },
  });

  return NextResponse.json({
    joinCode: updated.joinCode,
    joinCodeUpdatedAt: updated.joinCodeUpdatedAt?.toISOString() ?? null,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  const { packageId } = await params;
  const { pkg, ok } = await requireOwner(packageId, userId);
  if (!pkg) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (!ok) return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });

  await prisma.coursePackage.update({
    where: { id: packageId },
    data: { joinCode: null, joinCodeUpdatedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
