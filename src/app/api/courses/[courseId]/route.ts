import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 (på Christoffers begäran, under egen testning som
// kursledare: "detta är kursledaren så varför har den inte något sätt
// att komma till zoom???") - CreateCourseForm.tsx täckte bara
// videoCallUrl vid SKAPANDET av en kurs. Kursledaren behöver också
// kunna sätta/ändra länken i efterhand (t.ex. för en kurs som redan
// fanns innan fältet lades till, eller om Zoom-länken byts ut).
//
// UTÖKAD 2026-12-04 - samma route hanterar nu också reviewsEnabled
// (på/av-växel för recensioner, se CourseReview i schema.prisma och
// Christoffers uttryckliga krav att det ska vara opt-in per kurs).
// Båda fälten är valfria var för sig - skicka bara det du vill ändra.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan ändra detta." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || (!("videoCallUrl" in body) && !("reviewsEnabled" in body))) {
    return NextResponse.json({ error: "Inget att ändra." }, { status: 400 });
  }

  const data: { videoCallUrl?: string | null; reviewsEnabled?: boolean } = {};

  if ("videoCallUrl" in body) {
    const raw = typeof body.videoCallUrl === "string" ? body.videoCallUrl.trim().slice(0, 500) : "";
    if (raw && !/^https?:\/\//i.test(raw)) {
      return NextResponse.json(
        { error: "Länken måste börja med http:// eller https://" },
        { status: 400 }
      );
    }
    data.videoCallUrl = raw || null;
  }

  if ("reviewsEnabled" in body) {
    if (typeof body.reviewsEnabled !== "boolean") {
      return NextResponse.json({ error: "reviewsEnabled måste vara sant/falskt." }, { status: 400 });
    }
    data.reviewsEnabled = body.reviewsEnabled;
  }

  const updated = await prisma.course.update({ where: { id: courseId }, data });

  return NextResponse.json({
    videoCallUrl: updated.videoCallUrl,
    reviewsEnabled: updated.reviewsEnabled,
  });
}
