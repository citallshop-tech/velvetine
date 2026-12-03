import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await request.json();
  const targetUserId = typeof body.targetUserId === "string" ? body.targetUserId : null;

  if (!targetUserId || targetUserId === userId) {
    return NextResponse.json({ error: "Ogiltig förfrågan." }, { status: 400 });
  }

  await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId: userId, blockedId: targetUserId } },
    create: { blockerId: userId, blockedId: targetUserId },
    update: {},
  });

  // BORTTAGET 2026-12-03 (se claude/velvetine-status.md) - det här
  // stängde tidigare en aktiv Match (dejting). Match-modellen finns
  // inte längre. Blockering mellan medlemmar fortsätter att fungera
  // (Block-modellen finns kvar), men påverkar inte en pågående
  // kursanmälan - det hanteras istället av kursledaren via
  // ta-bort-deltagare-flödet (se EnrollmentManager.tsx).

  return NextResponse.json({ ok: true });
}
