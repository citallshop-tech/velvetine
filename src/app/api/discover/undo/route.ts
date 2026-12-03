import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - ångra senaste
// svep (prisma.swipe) hörde till dejtingappen och finns inte längre i
// schemat.
export async function POST() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
