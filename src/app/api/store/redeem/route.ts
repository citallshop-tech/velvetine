import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - lösa in en
// butiksvara med poäng hörde till dejting-"flex"-konceptet och finns
// inte längre i schemat.
export async function POST() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
