import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendCourseReminderEmail } from "@/lib/email";

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - körs av Vercel Cron (se vercel.json, var 15:e minut).
// Hittar CourseSession som börjar inom de närmaste ~60 minuterna och
// INTE redan fått en påminnelse (remindersSentAt null), mejlar
// kursledaren + alla ACTIVE deltagare, och markerar sessionen som
// påmind - så samma tillfälle aldrig mejlas två gånger även om
// cronjobbet kör flera gånger innan tillfället startar.
//
// Skyddad med CRON_SECRET (samma mönster Vercel själva rekommenderar):
// Vercel skickar automatiskt "Authorization: Bearer <CRON_SECRET>" när
// anropet kommer från deras egen schemaläggning, så en utomstående som
// känner till URL:en kan inte trigga massutskick.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = new Date();
  const windowEnd = new Date(now.getTime() + 60 * 60 * 1000);

  const sessions = await prisma.courseSession.findMany({
    where: {
      startAt: { gte: now, lte: windowEnd },
      remindersSentAt: null,
    },
    include: {
      course: {
        include: {
          instructor: { select: { id: true, email: true } },
          enrollments: {
            where: { status: "ACTIVE" },
            include: { user: { select: { email: true } } },
          },
        },
      },
    },
  });

  let emailsSent = 0;
  const origin = request.nextUrl.origin;

  for (const session of sessions) {
    const courseUrl = `${origin}/sv/matches/${session.courseId}`;
    const recipients = [
      session.course.instructor.email,
      ...session.course.enrollments.map((e) => e.user.email),
    ];

    for (const to of recipients) {
      try {
        await sendCourseReminderEmail(to, session.course.title, session.startAt, courseUrl);
        emailsSent += 1;
      } catch (err) {
        // En enskild mottagares mejlfel ska inte stoppa resten av
        // utskicket eller hindra att sessionen markeras som påmind.
        console.error(`Kunde inte skicka kurspåminnelse till ${to}:`, err);
      }
    }

    await prisma.courseSession.update({
      where: { id: session.id },
      data: { remindersSentAt: new Date() },
    });
  }

  return NextResponse.json({ sessionsProcessed: sessions.length, emailsSent });
}
