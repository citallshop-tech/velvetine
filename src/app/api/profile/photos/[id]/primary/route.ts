import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md): "gör till
// huvudbild" hörde till flerbilds-galleriet som nu är borttaget - en
// profil har bara en bild, så det finns inget att välja mellan längre.
// Stub (inte raderad fil), se src/app/api/profile/photos/route.ts.
export async function PATCH() {
  return NextResponse.json({ error: "Finns inte längre." }, { status: 410 });
}
