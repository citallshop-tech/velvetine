import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 - ändra (bara active på/av) eller ta bort ett eget paket.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { packageId } = await params;
  const pkg = await prisma.coursePackage.findUnique({ where: { id: packageId } });
  if (!pkg || pkg.instructorId !== userId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.active !== "boolean") {
    return NextResponse.json({ error: "active (boolean) krävs." }, { status: 400 });
  }

  await prisma.coursePackage.update({ where: { id: packageId }, data: { active: body.active } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { packageId } = await params;
  const pkg = await prisma.coursePackage.findUnique({ where: { id: packageId } });
  if (!pkg || pkg.instructorId !== userId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  await prisma.coursePackage.delete({ where: { id: packageId } });
  return NextResponse.json({ ok: true });
}
