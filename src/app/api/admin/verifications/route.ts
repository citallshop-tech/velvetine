import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md): selfie-
// identitetsverifiering är borttagen helt, se
// src/app/api/profile/verification-selfie/route.ts. Stub, inte raderad fil.
export async function POST() {
  return NextResponse.json(
    { error: "Identitetsverifiering via selfie finns inte längre." },
    { status: 410 }
  );
}
