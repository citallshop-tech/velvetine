import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - kursledaren delar material (länkar) med sina deltagare.
// Till skillnad från sessions (publika) kräver materiallistan tillgång
// till kursen - samma princip som attendance/route.ts: kursledaren ELLER
// en ACTIVE anmälan.
async function assertAccess(courseId: string, userId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return { error: "Hittades inte.", status: 404 as const };
  if (course.instructorId === userId) return { course };
  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });
  if (!enrollment || enrollment.status !== "ACTIVE") {
    return { error: "Du har ingen aktiv plats i den här kursen.", status: 403 as const };
  }
  return { course };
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
  const access = await assertAccess(courseId, userId);
  if ("error" in access) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const materials = await prisma.courseMaterial.findMany({
    where: { courseId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    materials: materials.map((m) => ({
      id: m.id,
      title: m.title,
      url: m.url,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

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
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan lägga till material." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  const urlRaw = typeof body?.url === "string" ? body.url.trim().slice(0, 500) : "";
  if (!title || !urlRaw) {
    return NextResponse.json({ error: "Titel och länk krävs." }, { status: 400 });
  }
  if (!/^https?:\/\//i.test(urlRaw)) {
    return NextResponse.json({ error: "Länken måste börja med http:// eller https://" }, { status: 400 });
  }

  const material = await prisma.courseMaterial.create({
    data: { courseId, title, url: urlRaw },
  });

  return NextResponse.json({
    material: {
      id: material.id,
      title: material.title,
      url: material.url,
      createdAt: material.createdAt.toISOString(),
    },
  });
}
