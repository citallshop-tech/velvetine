import { prisma } from "@/lib/prisma";

// How long a message survives before it's automatically deleted. Chosen
// as a reasonable balance between "long enough to actually have a
// conversation you can refer back to" and "short enough that this isn't
// really long-term storage of personal data" - adjust this single
// constant if a different retention window is wanted. Also stated in
// the privacy policy (integritetspolicy/page.tsx, section 5) - keep
// that number in sync if this ever changes.
export const MESSAGE_RETENTION_DAYS = 90;

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - körde tidigare
// mot Match/Message (dejting, 1-mot-1). Kurser är grupper, så det här
// körs per kurs och rensar både gruppchatten (CourseMessage) och alla
// privata meddelanden (CourseDirectMessage) inom den kursen.
/**
 * Deletes messages in this course older than the retention window.
 * Called opportunistically when a course's chat is loaded, rather than
 * a scheduled job - simpler, and doesn't need any cron infrastructure
 * to work in local dev too, not just once deployed.
 *
 * Skips deletion entirely if the course's instructor, or any currently
 * enrolled participant, has an unresolved (PENDING) report against
 * them - not a legal requirement, but auto-deleting potential evidence
 * out from under an active moderation/law-enforcement investigation
 * would undermine the report system itself. Deletion resumes normally
 * once the report is resolved (ACTIONED or DISMISSED).
 */
export async function deleteExpiredCourseMessages(courseId: string): Promise<void> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      instructorId: true,
      enrollments: { where: { status: "ACTIVE" }, select: { userId: true } },
    },
  });
  if (!course) return;

  const involvedUserIds = [course.instructorId, ...course.enrollments.map((e) => e.userId)];

  const openReport = await prisma.report.findFirst({
    where: {
      status: "PENDING",
      reportedUserId: { in: involvedUserIds },
    },
    select: { id: true },
  });
  if (openReport) return;

  const cutoff = new Date(Date.now() - MESSAGE_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.courseMessage.deleteMany({
    where: { courseId, createdAt: { lt: cutoff } },
  });
  await prisma.courseDirectMessage.deleteMany({
    where: { courseId, createdAt: { lt: cutoff } },
  });
}

// How long a reviewed SafetyFlag stays around after being marked
// reviewed, before it's purged. Set to match the actual legal
// preservation expectation in the US (18 U.S.C. 2258A, as amended by
// the 2024 REPORT Act): a completed CyberTipline report is treated as
// a request to preserve the reported content for one year - this
// isn't a number Claude picked, it's what the law itself considers a
// reasonable window for law enforcement to follow up. Providers may
// voluntarily preserve longer; this doesn't do that by default.
export const SAFETY_FLAG_RETENTION_DAYS_AFTER_REVIEW = 365;

export async function deleteExpiredSafetyFlags(): Promise<void> {
  const cutoff = new Date(
    Date.now() - SAFETY_FLAG_RETENTION_DAYS_AFTER_REVIEW * 24 * 60 * 60 * 1000
  );
  await prisma.safetyFlag.deleteMany({
    where: { reviewedAt: { not: null, lt: cutoff } },
  });
}
