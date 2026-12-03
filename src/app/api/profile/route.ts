import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - alla dejting-
// matchningsfält (gender/seekingGender/relationshipIntent/bodyType/
// hairColor/heightCm/prefHeight*/prefBodyTypes/prefHairColors/
// openToInternational) är borttagna ur schemat. Kvar: bio, yrke
// (occupation - syns på kurssidan, t.ex. "Personlig tränare") och stad/
// land. Fortfarande en riktig partial update (bara fält som FINNS i
// body rörs), samma mönster som innan.
export async function PATCH(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};

  if ("bio" in body) {
    data.bio = typeof body.bio === "string" ? body.bio.slice(0, 500) : null;
  }
  if ("occupation" in body) {
    data.occupation =
      typeof body.occupation === "string" ? body.occupation.trim().slice(0, 100) || null : null;
  }
  if ("locationCity" in body) {
    data.locationCity =
      typeof body.locationCity === "string" ? body.locationCity.trim().slice(0, 100) || null : null;
  }
  if ("locationCountry" in body) {
    data.locationCountry =
      typeof body.locationCountry === "string" ? body.locationCountry.trim().slice(0, 100) || null : null;
  }

  await prisma.user.update({ where: { id: userId }, data });

  return NextResponse.json({ ok: true });
}
