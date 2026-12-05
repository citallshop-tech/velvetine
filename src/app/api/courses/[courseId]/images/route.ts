import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { uploadImage, deleteImage, UploadError } from "@/lib/imageUpload";
import { checkImageSafety } from "@/lib/imageModeration";

// NY 2026-12-04 (på Christoffers fråga: kan kursledare lägga in bilder
// för att locka kunder, t.ex. visa upp exempel på en konst- eller
// sykurs?) - kursbilder. Samma uppladdningsmönster som redan finns för
// profilbild/kurschattbild (lib/imageUpload.ts + lib/imageModeration.ts),
// bara en ny lagringsplats och en ny modell (flera bilder, ordnade).
// Listan är PUBLIK (samma princip som kursbeskrivningen) - bara
// kursledaren får ladda upp/ta bort.
const MAX_IMAGES_PER_COURSE = 8;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  const images = await prisma.courseImage.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
  });
  return NextResponse.json({
    images: images.map((img) => ({ id: img.id, url: img.url, order: img.order })),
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
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: "Hittades inte." }, { status: 404 });
  }
  if (course.instructorId !== userId) {
    return NextResponse.json({ error: "Bara kursledaren kan lägga till bilder." }, { status: 403 });
  }

  const existingCount = await prisma.courseImage.count({ where: { courseId } });
  if (existingCount >= MAX_IMAGES_PER_COURSE) {
    return NextResponse.json(
      { error: `Max ${MAX_IMAGES_PER_COURSE} bilder per kurs.` },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Ingen fil hittades." }, { status: 400 });
  }

  let url: string;
  try {
    url = await uploadImage(file, `course-images/${courseId}`);
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("Kursbild-uppladdning misslyckades:", err);
    return NextResponse.json({ error: "Uppladdningen misslyckades." }, { status: 500 });
  }

  const moderation = await checkImageSafety(url, userId, "course_image");
  if (!moderation.safe) {
    await deleteImage(url);
    console.warn(`Kursbild nekad (${moderation.reason}) för användare ${userId}`);
    return NextResponse.json(
      { error: "Den här bilden kan inte användas - den bryter mot våra villkor." },
      { status: 400 }
    );
  }

  const image = await prisma.courseImage.create({
    data: { courseId, url, order: existingCount },
  });

  return NextResponse.json({ image: { id: image.id, url: image.url, order: image.order } });
}
