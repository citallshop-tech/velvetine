import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - profilboost
// (User.boostedUntil) hörde till dejting-svep-flödet och finns inte
// längre i schemat. Kurser har ett eget `Course.boostedUntil`-fält om
// en liknande funktion byggs för kurskatalogen senare.
export async function POST() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
