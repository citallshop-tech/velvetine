import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - svep (gilla/
// nej tack, prisma.swipe/prisma.match) hörde till dejtingappen och
// finns inte längre i schemat. Kurskatalogen använder
// api/courses/[courseId]/enroll istället ("Gå med"-förfrågan).
export async function POST() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
