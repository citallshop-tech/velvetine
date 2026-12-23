import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-23 (på Christoffers begäran) - kundens väg in för en
// PAKETKOD: slår upp vilket paket koden tillhör (ingen anledning för
// kunden att veta paketets id i förväg) och löser in det, dvs skapar
// ACTIVE-enrollment i varje kurs paketet innehåller.
export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code) {
    return NextResponse.json({ error: "Ange en kod." }, { status: 400 });
  }

  const pkg = await prisma.coursePackage.findFirst({
    where: { joinCode: code, active: true },
    include: { courses: { include: { course: true } } },
  });
  if (!pkg) {
    return NextResponse.json({ error: "Fel kod. Kontrollera med kursledaren." }, { status: 403 });
  }
  if (pkg.instructorId === userId) {
    return NextResponse.json({ error: "Du håller i det här paketet." }, { status: 400 });
  }
  if (pkg.courses.length === 0) {
    return NextResponse.json({ error: "Paketet har inga kurser kopplade ännu." }, { status: 400 });
  }

  const results: { courseId: string; title: string; status: string }[] = [];

  for (const { course } of pkg.courses) {
    if (course.status !== "PUBLISHED") continue;

    if (course.maxParticipants !== null) {
      const activeCount = await prisma.enrollment.count({
        where: { courseId: course.id, status: "ACTIVE" },
      });
      const existingForMe = await prisma.enrollment.findUnique({
        where: { courseId_userId: { courseId: course.id, userId } },
      });
      if (activeCount >= course.maxParticipants && existingForMe?.status !== "ACTIVE") {
        results.push({ courseId: course.id, title: course.title, status: "FULL" });
        continue;
      }
    }

    const enrollment = await prisma.enrollment.upsert({
      where: { courseId_userId: { courseId: course.id, userId } },
      create: { courseId: course.id, userId, status: "ACTIVE", joinedAt: new Date(), decidedAt: new Date() },
      update: { status: "ACTIVE", joinedAt: new Date(), decidedAt: new Date() },
    });
    results.push({ courseId: course.id, title: course.title, status: enrollment.status });
  }

  return NextResponse.json({ packageTitle: pkg.title, results });
}
