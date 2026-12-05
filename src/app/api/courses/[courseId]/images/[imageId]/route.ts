import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { deleteImage } from "@/lib/imageUpload";

// NY 2026-12-04 - ta bort en kursbild (bara kursledaren).
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; imageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId, imageId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan ta bort bilder." }, { status: 403 });
  }

  const image = await prisma.courseImage.findUnique({ where: { id: imageId } });
  if (!image || image.courseId !== courseId) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  await prisma.courseImage.delete({ where: { id: imageId } });
  await deleteImage(image.url);

  return NextResponse.json({ ok: true });
}
