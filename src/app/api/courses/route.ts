import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

const CATEGORY_MAX = 80;
const TEXT_MAX = 4000;

// NY 2026-12-03 (se claude/velvetine-status.md) - en kursledare skapar en
// kurs här. Kräver ett aktivt kursledarabonnemang (Tier, samma
// Stripe-kod som förut, bara nytt innehåll - se prisma/schema.prisma).
export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tier: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  // ÄNDRAD 2026-12-23 - admin-kontot (Christoffers eget, för att testa
  // plattformen) ska aldrig blockeras av abonnemangskravet. Detta var
  // troligen anledningen till att en kurs "försvann" vid test: skapandet
  // gav ett 403-fel som bara syntes som liten text i panelen.
  if (!user.isAdmin && (!user.tierId || user.subscriptionStatus !== "ACTIVE")) {
    return NextResponse.json(
      { error: "Du behöver en aktiv kursledarplan för att skapa en kurs.", code: "NO_ACTIVE_TIER" },
      { status: 403 }
    );
  }
  if (!user.isAdmin && user.tier?.maxActiveCourses !== null && user.tier?.maxActiveCourses !== undefined) {
    const activeCount = await prisma.course.count({
      where: { instructorId: userId, status: { in: ["DRAFT", "PUBLISHED"] } },
    });
    if (activeCount >= user.tier.maxActiveCourses) {
      return NextResponse.json(
        { error: "Du har nått maxantalet kurser för din plan." },
        { status: 403 }
      );
    }
  }

  const body = await request.json();
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, TEXT_MAX) : "";
  const category = typeof body.category === "string" ? body.category.trim().slice(0, CATEGORY_MAX) : "";
  const language = typeof body.language === "string" ? body.language.trim().slice(0, 60) : "";
  const locationType = body.locationType === "ONLINE" || body.locationType === "PHYSICAL" ? body.locationType : null;
  const locationCity = typeof body.locationCity === "string" ? body.locationCity.trim().slice(0, 100) : null;
  const locationAddress = typeof body.locationAddress === "string" ? body.locationAddress.trim().slice(0, 200) : null;
  const maxParticipants =
    typeof body.maxParticipants === "number" && body.maxParticipants > 0
      ? Math.floor(body.maxParticipants)
      : null;
  const paymentInfo = typeof body.paymentInfo === "string" ? body.paymentInfo.trim().slice(0, TEXT_MAX) : "";
  const priceInfo = typeof body.priceInfo === "string" ? body.priceInfo.trim().slice(0, 200) : null;
  const scheduleInfo = typeof body.scheduleInfo === "string" ? body.scheduleInfo.trim().slice(0, TEXT_MAX) : null;
  const videoCallUrlRaw = typeof body.videoCallUrl === "string" ? body.videoCallUrl.trim().slice(0, 500) : null;
  // Enkel sanering - måste vara en riktig http(s)-länk eller tomt, annars
  // sparar vi inte skräp som senare visas som en trasig "Gå med"-knapp.
  const videoCallUrl =
    videoCallUrlRaw && /^https?:\/\//i.test(videoCallUrlRaw) ? videoCallUrlRaw : null;
  const coverPhotoUrl = typeof body.coverPhotoUrl === "string" ? body.coverPhotoUrl : null;
  const publish = body.publish === true;

  if (!title || !description || !category || !language || !locationType || !paymentInfo) {
    return NextResponse.json({ error: "Fyll i alla obligatoriska fält." }, { status: 400 });
  }
  if (locationType === "PHYSICAL" && !locationCity) {
    return NextResponse.json({ error: "Ange en stad för en fysisk kurs." }, { status: 400 });
  }

  const course = await prisma.course.create({
    data: {
      instructorId: userId,
      title,
      description,
      category,
      language,
      locationType,
      locationCity,
      locationAddress,
      maxParticipants,
      paymentInfo,
      priceInfo,
      scheduleInfo,
      videoCallUrl,
      coverPhotoUrl,
      status: publish ? "PUBLISHED" : "DRAFT",
    },
  });

  return NextResponse.json({ course: { id: course.id, status: course.status } });
}
