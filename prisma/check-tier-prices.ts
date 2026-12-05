import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const tiers = await prisma.tier.findMany({ orderBy: { level: "asc" } });
  for (const t of tiers) {
    console.log(`${t.name}: ${t.stripePriceId}`);
  }
}

main().finally(() => prisma.$disconnect());