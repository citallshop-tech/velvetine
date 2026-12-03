import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - profilfrågor
// (Prompt/ProfilePromptAnswer) hörde till dejting-matchningsprofilen
// och finns inte längre i schemat.
export async function PATCH() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
