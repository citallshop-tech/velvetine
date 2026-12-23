import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-23 (på Christoffers begäran: "länka den till telefon
// kalendern") - returnerar (och skapar första gången) den inloggade
// personens privata, hemliga kalender-token. Token - inte userId -
// används i webcal-länken, så länken kan läggas till i en
// telefonkalender utan att visa/avslöja vem användaren är, och utan
// att kräva inloggning varje gång telefonen synkar (vilket hade varit
// omöjligt). Länken pekar på en EGEN automatiskt uppdaterad prenumeration,
// inte en engångsexport.
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { calendarToken: true } });
  let token = user?.calendarToken ?? null;

  if (!token) {
    // Kollisionskontroll, osannolikt men billigt att skydda mot.
    for (let attempt = 0; attempt < 5 && !token; attempt++) {
      const candidate = randomBytes(24).toString("hex");
      const taken = await prisma.user.findUnique({ where: { calendarToken: candidate } });
      if (!taken) {
        await prisma.user.update({ where: { id: userId }, data: { calendarToken: candidate } });
        token = candidate;
      }
    }
    if (!token) {
      return NextResponse.json({ error: "Kunde inte skapa kalenderlänk, försök igen." }, { status: 500 });
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://velvetine.app";
  const httpsUrl = `${baseUrl.replace(/\/$/, "")}/api/calendar/${token}.ics`;
  const webcalUrl = httpsUrl.replace(/^https?:\/\//, "webcal://");

  return NextResponse.json({ httpsUrl, webcalUrl });
}
