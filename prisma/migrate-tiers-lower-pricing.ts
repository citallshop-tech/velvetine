/**
 * ENGÅNGSSKRIPT 2026-12-03 (på Christoffers begäran, se
 * claude/velvetine-status.md) - de gamla 5 "lyx-klubb"-nivåerna
 * (299/599/999/1999/3499 kr/mån, två med ansökningskrav) ersätts med 3
 * enkla nivåer utan ansökningskrav, prissatta lägre än jämförbara
 * kursplattformar (Thinkific $109-499/mo, Teachable $39-189/mo, Podia
 * $42-150/mo, Skool $9-99/mo).
 *
 * Körs EN gång:
 *   npx tsx prisma/migrate-tiers-lower-pricing.ts
 *
 * Gör följande, i ordning:
 *   1. Flyttar alla användare som ligger på nivå 4 eller 5 till nivå 3
 *      (den nya översta nivån) - annars skulle deras tierId peka på en
 *      rad som är på väg att raderas.
 *   2. Raderar alla TierApplication-rader kopplade till nivå 4/5 (själva
 *      ansökningskonceptet försvinner - inget kvar att visa upp).
 *   3. Raderar Tier-raderna för nivå 4 och 5.
 *   4. Skriver om nivå 1-3 till den nya, enklare prissättningen och
 *      nollställer deras stripePriceId (Stripe-priser är oföränderliga -
 *      `npm run stripe:setup` skapar nya priser automatiskt för alla
 *      nivåer som saknar ett, se den filen).
 *
 * Säkert att köra även om nivå 4/5 redan är borta (no-op för de delarna).
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter });

const NEW_TIERS: Record<
  number,
  {
    name: string;
    nameEn: string;
    nameDe: string;
    nameEs: string;
    priceMonthlySek: number; // ören
    maxActiveCourses: number | null;
    badgeIcon: string;
    badgeColor: string;
  }
> = {
  1: {
    name: "Start",
    nameEn: "Start",
    nameDe: "Start",
    nameEs: "Inicio",
    priceMonthlySek: 7900,
    maxActiveCourses: 1,
    badgeIcon: "•",
    badgeColor: "#C9A24B",
  },
  2: {
    name: "Standard",
    nameEn: "Standard",
    nameDe: "Standard",
    nameEs: "Estándar",
    priceMonthlySek: 17900,
    maxActiveCourses: 5,
    badgeIcon: "✦",
    badgeColor: "#C9A24B",
  },
  3: {
    name: "Obegränsad",
    nameEn: "Unlimited",
    nameDe: "Unbegrenzt",
    nameEs: "Ilimitado",
    priceMonthlySek: 29900,
    maxActiveCourses: null,
    badgeIcon: "✦✦",
    badgeColor: "#C9A24B",
  },
};

async function main() {
  const allTiers = await prisma.tier.findMany({ orderBy: { level: "asc" } });

  const keepLevels = [1, 2, 3];
  const topTier = allTiers.find((t) => t.level === 3);
  const tiersToRemove = allTiers.filter((t) => !keepLevels.includes(t.level));

  if (tiersToRemove.length > 0 && !topTier) {
    console.error(
      "Hittar ingen nivå 3 att flytta användare till - avbryter utan att ändra något. " +
        "Kör npx prisma db push / kontrollera att seed-datan ser ut som väntat först."
    );
    process.exit(1);
  }

  for (const tier of tiersToRemove) {
    const movedUsers = await prisma.user.updateMany({
      where: { tierId: tier.id },
      data: { tierId: topTier!.id },
    });
    if (movedUsers.count > 0) {
      console.log(`${movedUsers.count} användare flyttade från "${tier.name}" till "${topTier!.name}".`);
    }

    const deletedApplications = await prisma.tierApplication.deleteMany({
      where: { tierId: tier.id },
    });
    if (deletedApplications.count > 0) {
      console.log(`${deletedApplications.count} ansökningar till "${tier.name}" raderade.`);
    }

    await prisma.tier.delete({ where: { id: tier.id } });
    console.log(`Nivå "${tier.name}" (nivå ${tier.level}) raderad.`);
  }

  for (const level of keepLevels) {
    const existing = allTiers.find((t) => t.level === level);
    const data = NEW_TIERS[level];
    if (!existing) {
      console.warn(`Ingen befintlig nivå ${level} hittades - skapar inte en ny rad automatiskt, hoppar över.`);
      continue;
    }
    await prisma.tier.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        nameEn: data.nameEn,
        nameDe: data.nameDe,
        nameEs: data.nameEs,
        priceMonthlySek: data.priceMonthlySek,
        maxActiveCourses: data.maxActiveCourses,
        requiresApplication: false,
        badgeIcon: data.badgeIcon,
        badgeColor: data.badgeColor,
        // Gamla Stripe-priset gäller den gamla summan och går inte att
        // ändra (Stripe-priser är oföränderliga) - nollställs så att
        // `npm run stripe:setup` skapar ett nytt pris till den nya
        // summan nedan.
        stripePriceId: null,
      },
    });
    console.log(`Nivå ${level} uppdaterad: "${data.name}", ${data.priceMonthlySek / 100} kr/mån.`);
  }

  console.log("\nKlart. Kör nu: npm run stripe:setup");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
