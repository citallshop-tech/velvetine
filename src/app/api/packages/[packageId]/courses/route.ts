import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-23 (på Christoffers begäran) - kursledaren väljer själv
// VILKA av sina egna kurser som ska ingå i ett paket (t.ex. bara
// uppföljningskurs 2 + 3, eller alla tre grupptillfällen av samma
// kurs). PUT ersätter hela listan i ett steg (enklast för en
// kryssrute-baserad UI).
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  const { packageId } = await params;
  const pkg = await prisma.coursePackage.findUnique({ where: { id: packageId } });
  if (!pkg) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (pkg.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan se det här." }, { status: 403 });
  }

  const links = await prisma.packageCourse.findMany({
    where: { packageId },
    include: { course: { select: { id: true, title: true } } },
  });

  return NextResponse.json({
    courseIds: links.map((l) => l.courseId),
    courses: links.map((l) => ({ id: l.course.id, title: l.course.title })),
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ packageId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  const { packageId } = await params;
  const pkg = await prisma.coursePackage.findUnique({ where: { id: packageId } });
  if (!pkg) return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  if (pkg.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan göra det här." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const courseIds: string[] = Array.isArray(body?.courseIds)
    ? body.courseIds.filter((id: unknown) => typeof id === "string")
    : [];

  // Säkerställ att kursledaren bara kopplar sina EGNA kurser - annars
  // kunde en kod för paketet av misstag ge tillgång till någon annans kurs.
  const ownCourses = await prisma.course.findMany({
    where: { id: { in: courseIds }, instructorId: userId },
    select: { id: true },
  });
  const validIds = new Set(ownCourses.map((c) => c.id));

  await prisma.$transaction([
    prisma.packageCourse.deleteMany({ where: { packageId } }),
    prisma.packageCourse.createMany({
      data: [...validIds].map((courseId) => ({ packageId, courseId })),
    }),
  ]);

  return NextResponse.json({ courseIds: [...validIds] });
}
