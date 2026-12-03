import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { uploadImage, deleteImage, UploadError } from "@/lib/imageUpload";
import { checkImageSafety } from "@/lib/imageModeration";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md): var tidigare upp
// till 6 bilder med ett "huvudbild"-val - ett dejting-bildgalleri. En
// kursplattform behöver bara EN profilbild, så en ny uppladdning
// ersätter nu alltid en eventuell befintlig bild.
export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Ingen fil hittades." }, { status: 400 });
  }

  let url: string;
  try {
    url = await uploadImage(file, `profile-photos/${userId}`);
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("Fotouppladdning misslyckades:", err);
    return NextResponse.json({ error: "Uppladdningen misslyckades." }, { status: 500 });
  }

  const moderation = await checkImageSafety(url, userId, "profile_photo");
  if (!moderation.safe) {
    await deleteImage(url);
    console.warn(`Bild nekad (${moderation.reason}) för användare ${userId}`);
    return NextResponse.json(
      { error: "Den här bilden kan inte användas - den bryter mot våra villkor." },
      { status: 400 }
    );
  }

  const old = await prisma.photo.findMany({ where: { userId }, select: { id: true, url: true } });

  const photo = await prisma.$transaction(async (tx) => {
    await tx.photo.deleteMany({ where: { userId } });
    return tx.photo.create({
      data: { userId, url, order: 0, isPrimary: true },
    });
  });

  await Promise.all(old.map((p) => deleteImage(p.url)));

  return NextResponse.json({ ok: true, photo });
}
