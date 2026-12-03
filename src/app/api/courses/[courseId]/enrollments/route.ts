import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-03 - kursledarens hanteringsvy: lista väntande förfrågningar
// och aktiva deltagare för EN kurs. Bara kursledaren själv får se detta.
export async function GET(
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
    return NextResponse.json({ error: "Bara kursledaren kan se detta." }, { status: 403 });
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { courseId, status: { in: ["PENDING", "ACTIVE"] } },
    include: { user: { select: { id: true, displayName: true, verified: true } } },
    orderBy: [{ status: "asc" }, { requestedAt: "asc" }],
  });

  return NextResponse.json({
    enrollments: enrollments.map((e) => ({
      id: e.id,
      status: e.status,
      requestedAt: e.requestedAt.toISOString(),
      user: e.user,
    })),
  });
}
