// Skapar en TESTKURS direkt i databasen, utan att röra Stripe - så att
// Christoffer kan klicka sig igenom hela flödet (publik katalog,
// kursdetaljsida, gå-med-förfrågan, gruppchatt, videosamtal,
// närvarologg) utan att behöva göra ett riktigt köp.
//
// Förutsättning: kursledar-kontot (och ev. deltagarkontot) måste redan
// finnas - skapa dem själv via /register på sajten först (vi loggar
// aldrig in eller registrerar konton åt dig). Den här scriptet hittar
// kontot på email och:
//   1. Ger kontot en aktiv kursledarplan direkt i databasen (ingen
//      Stripe-betalning behövs för en testkurs).
//   2. Skapar en PUBLICERAD testkurs ägd av kontot.
//   3. Om ett andra konto-epost anges: lägger till det kontot som en
//      GODKÄND (ACTIVE) deltagare i testkursen, så du kan testa
//      gruppchatt/videosamtal/närvarologg från bägge hållen.
//
// Köra:
//   npx tsx prisma/create-test-course.ts kursledare@epost.se [deltagare@epost.se]

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const instructorEmail = process.argv[2];
  const participantEmail = process.argv[3];

  if (!instructorEmail) {
    console.error(
      "Använd: npx tsx prisma/create-test-course.ts kursledare@epost.se [deltagare@epost.se]"
    );
    process.exit(1);
  }

  const instructor = await prisma.user.findUnique({ where: { email: instructorEmail } });
  if (!instructor) {
    console.error(
      `Hittar inget konto med e-post ${instructorEmail}. Registrera ett konto på sajten (/register) först, kör sedan scriptet igen.`
    );
    process.exit(1);
  }

  // Ge kontot en aktiv kursledarplan direkt i databasen - hoppar helt
  // över Stripe (bara för testkursen; ett riktigt kursledarabonnemang
  // går fortfarande via /priser + Stripe Checkout som vanligt).
  const tier =
    (await prisma.tier.findFirst({ orderBy: { level: "desc" } })) ?? null;
  if (!tier) {
    console.error(
      "Hittar ingen Tier i databasen. Kör `npm run stripe:setup` först så kursledarplanerna finns."
    );
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: instructor.id },
    data: { tierId: tier.id, subscriptionStatus: "ACTIVE" },
  });

  const course = await prisma.course.create({
    data: {
      instructorId: instructor.id,
      title: "Testkurs - yoga för nybörjare",
      language: "Svenska",
      description:
        "Det här är en TESTKURS skapad av create-test-course.ts för att prova plattformen " +
        "(katalog, kursdetaljsida, gå-med-förfrågan, gruppchatt, videosamtal, närvarologg). " +
        "Ta bort den när du är klar med testningen.",
      category: "Träning & hälsa",
      locationType: "ONLINE",
      paymentInfo: "TEST - 'betala' med Swish till 123 456 78 90 (påhittat testnummer).",
      priceInfo: "495 kr, hela kursen (test)",
      scheduleInfo: "Tisdagar 18-19, 6 veckor (test)",
      status: "PUBLISHED",
    },
  });

  console.log(`Testkurs skapad: "${course.title}" (id ${course.id}).`);
  console.log(`Kursledare: ${instructor.displayName} (${instructor.email}) - fick plan "${tier.name}".`);
  console.log(`Hitta den i katalogen på /discover, eller direkt på /matches/${course.id}.`);

  if (participantEmail) {
    const participant = await prisma.user.findUnique({ where: { email: participantEmail } });
    if (!participant) {
      console.error(
        `Hittar inget konto med e-post ${participantEmail} - hoppar över deltagar-delen. ` +
          `Registrera det kontot också och kör scriptet igen om du vill ha en förifylld deltagare.`
      );
    } else if (participant.id === instructor.id) {
      console.error("Deltagar-epost är samma konto som kursledaren - hoppar över.");
    } else {
      await prisma.enrollment.create({
        data: {
          courseId: course.id,
          userId: participant.id,
          status: "ACTIVE",
          joinedAt: new Date(),
          decidedAt: new Date(),
        },
      });
      console.log(
        `Deltagare tillagd: ${participant.displayName} (${participant.email}) - redan GODKÄND (ACTIVE) i testkursen.`
      );
    }
  } else {
    console.log(
      "Inget deltagarkonto angavs - testa 'gå med'-förfrågan själv från ett andra konto via /discover."
    );
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
