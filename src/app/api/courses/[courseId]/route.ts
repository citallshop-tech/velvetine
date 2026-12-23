import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

const CATEGORY_MAX = 80;
const TEXT_MAX = 4000;

// NY 2026-12-23 (på Christoffers begäran: "det är ju här all kurs
// information ska finnas ... du ska kunna infoga bilder och allt annat
// i denna platsen och skapa all info här") - instruktören ska kunna se
// och redigera HELA kursen (inte bara videoCallUrl/reviewsEnabled) utan
// att lämna kalendern. Denna GET returnerar alla fält som behövs för
// att förifylla ett sådant redigeringsformulär.
export async function GET(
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
    return NextResponse.json({ error: "Bara kursledaren kan se detta." }, { status: 403 });
  }

  return NextResponse.json({
    course: {
      id: course.id,
      title: course.title,
      description: course.description,
      category: course.category,
      language: course.language,
      locationType: course.locationType,
      locationCity: course.locationCity,
      locationAddress: course.locationAddress,
      maxParticipants: course.maxParticipants,
      paymentInfo: course.paymentInfo,
      priceInfo: course.priceInfo,
      scheduleInfo: course.scheduleInfo,
      videoCallUrl: course.videoCallUrl,
      reviewsEnabled: course.reviewsEnabled,
    },
  });
}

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
//
// UTÖKAD 2026-12-23 (på Christoffers begäran: kalenderns dag-panel ska
// vara den enda platsen man behöver för att skapa OCH redigera en
// kurs) - nu accepteras alla kursfält (samma validering som vid
// skapande i api/courses/route.ts), inte bara videoCallUrl/
// reviewsEnabled. Fortfarande: skicka bara det du vill ändra.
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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Inget att ändra." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};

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

  if ("title" in body) {
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : "";
    if (!title) {
      return NextResponse.json({ error: "Ange ett namn på kursen." }, { status: 400 });
    }
    data.title = title;
  }

  if ("description" in body) {
    const description = typeof body.description === "string" ? body.description.trim().slice(0, TEXT_MAX) : "";
    if (!description) {
      return NextResponse.json({ error: "Ange en beskrivning." }, { status: 400 });
    }
    data.description = description;
  }

  if ("category" in body) {
    const category = typeof body.category === "string" ? body.category.trim().slice(0, CATEGORY_MAX) : "";
    if (!category) {
      return NextResponse.json({ error: "Ange en kategori." }, { status: 400 });
    }
    data.category = category;
  }

  if ("language" in body) {
    const language = typeof body.language === "string" ? body.language.trim().slice(0, 60) : "";
    if (!language) {
      return NextResponse.json({ error: "Ange vilket språk kursen hålls på." }, { status: 400 });
    }
    data.language = language;
  }

  const nextLocationType =
    "locationType" in body
      ? body.locationType === "ONLINE" || body.locationType === "PHYSICAL"
        ? body.locationType
        : null
      : course.locationType;
  if ("locationType" in body) {
    if (!nextLocationType) {
      return NextResponse.json({ error: "Ogiltig platstyp." }, { status: 400 });
    }
    data.locationType = nextLocationType;
  }

  if ("locationCity" in body) {
    data.locationCity = typeof body.locationCity === "string" ? body.locationCity.trim().slice(0, 100) || null : null;
  }
  if ("locationAddress" in body) {
    data.locationAddress =
      typeof body.locationAddress === "string" ? body.locationAddress.trim().slice(0, 200) || null : null;
  }

  const nextCity = "locationCity" in body ? data.locationCity : course.locationCity;
  if (nextLocationType === "PHYSICAL" && !nextCity) {
    return NextResponse.json({ error: "Ange en stad för en fysisk kurs." }, { status: 400 });
  }

  if ("maxParticipants" in body) {
    data.maxParticipants =
      typeof body.maxParticipants === "number" && body.maxParticipants > 0
        ? Math.floor(body.maxParticipants)
        : null;
  }

  if ("paymentInfo" in body) {
    const paymentInfo = typeof body.paymentInfo === "string" ? body.paymentInfo.trim().slice(0, TEXT_MAX) : "";
    if (!paymentInfo) {
      return NextResponse.json({ error: "Ange hur deltagare betalar." }, { status: 400 });
    }
    data.paymentInfo = paymentInfo;
  }

  if ("priceInfo" in body) {
    data.priceInfo = typeof body.priceInfo === "string" ? body.priceInfo.trim().slice(0, 200) || null : null;
  }

  if ("scheduleInfo" in body) {
    data.scheduleInfo = typeof body.scheduleInfo === "string" ? body.scheduleInfo.trim().slice(0, TEXT_MAX) || null : null;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Inget att ändra." }, { status: 400 });
  }

  const updated = await prisma.course.update({ where: { id: courseId }, data });

  return NextResponse.json({
    course: {
      id: updated.id,
      title: updated.title,
      description: updated.description,
      category: updated.category,
      language: updated.language,
      locationType: updated.locationType,
      locationCity: updated.locationCity,
      locationAddress: updated.locationAddress,
      maxParticipants: updated.maxParticipants,
      paymentInfo: updated.paymentInfo,
      priceInfo: updated.priceInfo,
      scheduleInfo: updated.scheduleInfo,
      videoCallUrl: updated.videoCallUrl,
      reviewsEnabled: updated.reviewsEnabled,
    },
  });
}
