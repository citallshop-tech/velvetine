// Sätter ett NYTT lösenord på ett konto direkt i databasen - för de
// tillfällen "glömt lösenord"-mejlet inte går att få tag på (t.ex.
// Velvetine saknar fortfarande ett kopplat Resend-konto för riktiga
// utskick - se src/lib/email.ts, som i det läget bara skriver
// återställningslänken till Vercels serverlogg istället för att mejla
// den). Samma bcrypt-hashning (bcryptjs, 12 rounds) som
// src/lib/auth.ts#hashPassword använder, så kontot fungerar precis
// som vanligt efteråt.
//
// Köra:
//   npx tsx prisma/reset-password.ts din@epost.se nyttLosenord123

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.argv[2];
  const newPassword = process.argv[3];

  if (!email || !newPassword) {
    console.error("Använd: npx tsx prisma/reset-password.ts din@epost.se nyttLosenord123");
    process.exit(1);
  }
  if (newPassword.length < 8) {
    console.error("Lösenordet måste vara minst 8 tecken (samma krav som på sajten).");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Hittar inget konto med e-post ${email}.`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  console.log(`Nytt lösenord satt för ${user.displayName} (${user.email}). Logga in med det nya lösenordet på sajten.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
