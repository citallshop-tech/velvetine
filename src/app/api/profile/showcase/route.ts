import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - "Din passion"/
// skrytprylar (ShowcaseItem) hörde till dejting-profilen och finns inte
// längre i schemat.
export async function POST() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
