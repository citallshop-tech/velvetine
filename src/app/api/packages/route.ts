import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

const TEXT_MAX = 1000;

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - en kursledare kan skapa egna paketerbjudanden ("3 kurser
// för 500 kr" osv), kopplade till KURSLEDAREN (inte en enskild kurs).
// Precis som all annan prissättning på Velvetine är det här bara TEXT -
// Velvetine processar aldrig betalningen.
export async function GET(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const packages = await prisma.coursePackage.findMany({
    where: { instructorId: userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    packages: packages.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      priceInfo: p.priceInfo,
      active: p.active,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  // RÄTTAD 2026-12-23 - samma admin-bypass som api/courses/route.ts
  // fick tidigare (se den filen för bakgrund). Utan den blockerades
  // Christoffers eget admin-/testkonto från att ens skapa ett paket.
  if (!user?.isAdmin && (!user?.tierId || user.subscriptionStatus !== "ACTIVE")) {
    return NextResponse.json(
      { error: "Du behöver en aktiv kursledarplan för att skapa ett paket." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, TEXT_MAX) : "";
  const priceInfo = typeof body?.priceInfo === "string" ? body.priceInfo.trim().slice(0, 200) : "";

  if (!title || !priceInfo) {
    return NextResponse.json({ error: "Titel och pris krävs." }, { status: 400 });
  }

  const pkg = await prisma.coursePackage.create({
    data: { instructorId: userId, title, description, priceInfo },
  });

  return NextResponse.json({
    package: {
      id: pkg.id,
      title: pkg.title,
      description: pkg.description,
      priceInfo: pkg.priceInfo,
      active: pkg.active,
      createdAt: pkg.createdAt.toISOString(),
    },
  });
}
