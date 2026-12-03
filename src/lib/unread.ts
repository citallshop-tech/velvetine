import { prisma } from "@/lib/prisma";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - "olästa"
// räknas nu mot kursernas grupp-/privatchatt istället för dejting-
// matchningar. Känd begränsning (dokumenterad, inte en bugg): en
// kursledare har ingen egen "lastReadAt" för sin kurs grupp-chatt ännu
// (bara deltagare har det, via Enrollment.lastReadAt) - så den här
// räknar bara olästa för EN SOM GÅR en kurs, inte för kursledaren själv.
// Det går bra att bygga på senare (t.ex. ett separat fält på Course för
// kursledarens egen lastReadAt) utan att något annat behöver ändras.
export async function getUnreadCourseMessagesCount(userId: string): Promise<number> {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId, status: "ACTIVE" },
    select: { courseId: true, lastReadAt: true },
  });

  if (enrollments.length === 0) return 0;

  let unreadCourses = 0;
  for (const e of enrollments) {
    const hasNew = await prisma.courseMessage.findFirst({
      where: {
        courseId: e.courseId,
        senderId: { not: userId },
        createdAt: e.lastReadAt ? { gt: e.lastReadAt } : undefined,
      },
      select: { id: true },
    });
    if (hasNew) unreadCourses += 1;
  }
  return unreadCourses;
}

export async function getUnreadDirectMessagesCount(userId: string): Promise<number> {
  return prisma.courseDirectMessage.count({
    where: { recipientId: userId, readAt: null },
  });
}
