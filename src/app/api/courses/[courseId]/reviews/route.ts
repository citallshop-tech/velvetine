import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// NY 2026-12-04 (på Christoffers begäran: "sätt det på kurserna då men
// inte för mig ... om folk vill ha det ska de kunna välja att aktivera
// det ... om de får olämpliga saker ska de kunna dölja den") -
// recensioner/betyg från tidigare deltagare. OPT-IN per kurs
// (Course.reviewsEnabled, default false) - bara kursledaren avgör om
// recensioner ens visas för sin kurs. En dold recension (hidden) räknas
// inte med i snittet/antalet publikt, men den som skrev den ser sin
// egen ändå.
async function getEligibility(courseId: string, userId: string | null) {
  if (!userId) return { isInstructor: false, canReview: false };
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return { isInstructor: false, canReview: false };
  if (course.instructorId === userId) return { isInstructor: true, canReview: false };
  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  });
  // Bara den som faktiskt blivit godkänd i kursen NÅGON GÅNG (joinedAt
  // satt) får recensera - inte en som bara skickat en förfrågan som
  // väntar eller nekades.
  return { isInstructor: false, canReview: Boolean(enrollment?.joinedAt) };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  const userId = await getSessionUserId();
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }

  const { isInstructor, canReview } = await getEligibility(courseId, userId);

  // En vanlig besökare på en kurs där kursledaren inte aktiverat
  // recensioner ska inte se något alls - bara kursledaren själv ser
  // listan ändå (så hen kan slå på det och redan ha något att visa).
  if (!course.reviewsEnabled && !isInstructor) {
    return NextResponse.json({ enabled: false, average: null, count: 0, reviews: [], myReview: null });
  }

  const allReviews = await prisma.courseReview.findMany({
    where: { courseId },
    include: { user: { select: { id: true, displayName: true } } },
    orderBy: { createdAt: "desc" },
  });

  const visible = allReviews.filter((r) => !r.hidden);
  const average =
    visible.length > 0 ? visible.reduce((sum, r) => sum + r.rating, 0) / visible.length : null;

  const rows = isInstructor ? allReviews : visible;
  const myReview = userId ? allReviews.find((r) => r.userId === userId) ?? null : null;

  return NextResponse.json({
    enabled: course.reviewsEnabled,
    average,
    count: visible.length,
    canReview: canReview && !myReview,
    reviews: rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.user.displayName,
      rating: r.rating,
      comment: r.comment,
      hidden: r.hidden,
      createdAt: r.createdAt.toISOString(),
      isOwn: r.userId === userId,
    })),
    myReview: myReview
      ? { id: myReview.id, rating: myReview.rating, comment: myReview.comment, hidden: myReview.hidden }
      : null,
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { courseId } = await params;
  const { canReview } = await getEligibility(courseId, userId);
  if (!canReview) {
    // canReview är här "har varit med i kursen" - en redan existerande
    // recension är OK att skriva över (uppdatera), så den kollas separat
    // nedan istället för att blockera här.
    const enrollment = await prisma.enrollment.findUnique({
      where: { courseId_userId: { courseId, userId } },
    });
    if (!enrollment?.joinedAt) {
      return NextResponse.json(
        { error: "Bara den som gått med i kursen kan lämna en recension." },
        { status: 403 }
      );
    }
  }

  const body = await request.json().catch(() => null);
  const rating = Number(body?.rating);
  const comment = typeof body?.comment === "string" ? body.comment.trim().slice(0, 1000) : null;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Betyg måste vara 1-5." }, { status: 400 });
  }

  const review = await prisma.courseReview.upsert({
    where: { courseId_userId: { courseId, userId } },
    update: { rating, comment },
    create: { courseId, userId, rating, comment },
  });

  return NextResponse.json({
    review: { id: review.id, rating: review.rating, comment: review.comment, hidden: review.hidden },
  });
}
