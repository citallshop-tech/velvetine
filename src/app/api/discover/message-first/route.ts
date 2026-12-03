import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - "skicka
// meddelande direkt" hörde till dejting-svep-flödet (prisma.match m.m.,
// borttaget ur schemat). Kurskatalogen har ingen motsvarighet - man
// begär att gå med i en kurs istället (se api/courses/[courseId]/enroll).
export async function POST() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
