import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - GDPR-export
// (rätt till dataportabilitet) för kursplattformen istället för
// dejting. Exporterar bara det HÄR kontots egna data: kurser man håller
// i, egna anmälningar, egna skickade meddelanden (grupp + privat),
// egna rapporter. Inte andras data (samma princip som innan).
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      tier: true,
      photos: true,
      coursesTaught: true,
      enrollments: { include: { course: { select: { title: true } } } },
      courseMessagesSent: true,
      directMessagesSent: true,
      reportsMade: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const data = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      birthDate: user.birthDate,
      createdAt: user.createdAt,
      accountStatus: user.accountStatus,
      emailVerified: user.emailVerified,
      identityVerified: user.verified,
      warningCount: user.warningCount,
    },
    subscription: {
      tier: user.tier?.name ?? null,
      subscriptionStatus: user.subscriptionStatus,
    },
    profile: {
      bio: user.bio,
      occupation: user.occupation,
      locationCity: user.locationCity,
      locationCountry: user.locationCountry,
    },
    photos: user.photos.map((p) => ({ url: p.url, isPrimary: p.isPrimary })),
    coursesITeach: user.coursesTaught.map((c) => ({
      title: c.title,
      status: c.status,
      createdAt: c.createdAt,
    })),
    myEnrollments: user.enrollments.map((e) => ({
      course: e.course.title,
      status: e.status,
      requestedAt: e.requestedAt,
      joinedAt: e.joinedAt,
    })),
    myGroupMessages: user.courseMessagesSent.map((m) => ({
      content: m.content,
      sentAt: m.createdAt,
    })),
    myDirectMessages: user.directMessagesSent.map((m) => ({
      content: m.content,
      sentAt: m.createdAt,
    })),
    reportsIFiled: user.reportsMade.map((r) => ({
      reason: r.reason,
      details: r.details,
      status: r.status,
      createdAt: r.createdAt,
    })),
  };

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="velvetine-mina-uppgifter-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
