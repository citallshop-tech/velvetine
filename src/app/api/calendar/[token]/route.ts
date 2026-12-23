import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// NY 2026-12-23 (på Christoffers begäran: "länka den till telefon
// kalendern hade även det varit guldvärt") - publik ICS-feed (ingen
// inloggning krävs - token ÄR hemligheten, samma princip som en
// kalenderprenumeration från Google/Outlook). En telefon som lagt till
// den här webcal-länken synkar automatiskt och löpande - det är INTE
// en engångsexport. Visar:
//   - alla kommande tillfällen för kurser personen HÅLLER I
//     (med instructorNote som ett eget privat minne i beskrivningen)
//   - alla kommande tillfällen personen är AKTIV DELTAGARE på
//     (med participantNote i beskrivningen, om satt)
// Query-parametern i URL:en är token.ics (filändelsen trimmas bort).
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token: rawToken } = await params;
  const token = rawToken.replace(/\.ics$/i, "");

  const user = await prisma.user.findUnique({ where: { calendarToken: token } });
  if (!user) {
    return new NextResponse("Ogiltig kalenderlänk.", { status: 404 });
  }

  const now = new Date();

  const [taughtSessions, enrolledSessions] = await Promise.all([
    prisma.courseSession.findMany({
      where: { course: { instructorId: user.id }, startAt: { gte: now } },
      include: { course: { select: { title: true } } },
      orderBy: { startAt: "asc" },
    }),
    prisma.courseSession.findMany({
      where: {
        startAt: { gte: now },
        enrollments: { some: { userId: user.id, status: "ACTIVE" } },
      },
      include: { course: { select: { title: true, instructor: { select: { displayName: true } } } } },
      orderBy: { startAt: "asc" },
    }),
  ]);

  // En kurs utan flera datum har inga CourseSession-rader kopplade till
  // en specifik anmälan (sessionId null) - då visar vi istället kursens
  // generella scheduleInfo-text som en enda post utan exakt tid, så
  // kalendern ändå inte är tom för den vanligaste, enklaste kurstypen.
  const enrollmentsWithoutSession = await prisma.enrollment.findMany({
    where: { userId: user.id, status: "ACTIVE", sessionId: null },
    include: { course: { select: { id: true, title: true, scheduleInfo: true, instructor: { select: { displayName: true } } } } },
  });

  function escapeIcs(text: string): string {
    return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  }

  function formatIcsDate(d: Date): string {
    return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  }

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Velvetine//Kurskalender//SV",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Velvetine - mina kurser",
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
  ];

  for (const s of taughtSessions) {
    const descParts = [`Du håller i den här kursen.`];
    if (s.instructorNote) descParts.push(`Eget minne: ${s.instructorNote}`);
    lines.push(
      "BEGIN:VEVENT",
      `UID:session-${s.id}@velvetine.app`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(s.startAt)}`,
      `SUMMARY:${escapeIcs(s.course.title)}`,
      `DESCRIPTION:${escapeIcs(descParts.join("\\n"))}`,
      "END:VEVENT"
    );
  }

  for (const s of enrolledSessions) {
    const descParts = [`Kursledare: ${s.course.instructor.displayName}`];
    if (s.participantNote) descParts.push(s.participantNote);
    lines.push(
      "BEGIN:VEVENT",
      `UID:session-${s.id}-${user.id}@velvetine.app`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(s.startAt)}`,
      `SUMMARY:${escapeIcs(s.course.title)}`,
      `DESCRIPTION:${escapeIcs(descParts.join("\\n"))}`,
      "END:VEVENT"
    );
  }

  for (const e of enrollmentsWithoutSession) {
    if (!e.course.scheduleInfo) continue;
    lines.push(
      "BEGIN:VEVENT",
      `UID:enrollment-${e.id}@velvetine.app`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART;VALUE=DATE:${formatIcsDate(now).slice(0, 8)}`,
      `SUMMARY:${escapeIcs(e.course.title)}`,
      `DESCRIPTION:${escapeIcs(`Kursledare: ${e.course.instructor.displayName}\\nSchema: ${e.course.scheduleInfo}`)}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");

  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="velvetine.ics"',
      "Cache-Control": "private, max-age=1800",
    },
  });
}
