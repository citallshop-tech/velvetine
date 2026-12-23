import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-23 (på Christoffers begäran) - liten hjälprutt så
// CoursePackageManager kan lista kursledarens EGNA kurser (för att
// kryssa i vilka som ska ingå i ett paket), utan att behöva en egen
// serverkomponent bara för det.
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const courses = await prisma.course.findMany({
    where: { instructorId: userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  return NextResponse.json({ courses });
}
