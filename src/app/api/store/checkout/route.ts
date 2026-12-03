import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - butiken
// (StoreItem-modellen, profilramar/chattfärger/bakgrunder) hörde till
// dejting-"flex"-konceptet och finns inte längre i schemat. Stubbad
// (inte raderad - går inte den här sessionen) så bygget inte kraschar.
export async function POST() {
  return NextResponse.json({ error: "Butiken finns inte längre." }, { status: 410 });
}
