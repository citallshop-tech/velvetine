import { NextResponse } from "next/server";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md): selfie-
// identitetsverifiering (jämför en selfie mot profilbilder) är en
// anti-catfishing-funktion från dejting-eran som en kursplattform inte
// behöver - borttagen helt. VerificationSelfie-modellen är borttagen ur
// schemat; den här routen är en stub (inte raderad fil) som alltid
// svarar 410.
export async function POST() {
  return NextResponse.json(
    { error: "Identitetsverifiering via selfie finns inte längre." },
    { status: 410 }
  );
}
