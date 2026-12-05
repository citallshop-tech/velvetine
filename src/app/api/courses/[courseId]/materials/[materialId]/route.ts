import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 - ta bort ett delat material (bara kursledaren).
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; materialId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId, materialId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan ta bort material." }, { status: 403 });
  }

  const material = await prisma.courseMaterial.findUnique({ where: { id: materialId } });
  if (!material || material.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  await prisma.courseMaterial.delete({ where: { id: materialId } });
  return NextResponse.json({ ok: true });
}
