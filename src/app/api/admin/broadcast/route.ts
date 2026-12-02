import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/admin";
import { sendPlatformAnnouncement, listPlatformAnnouncements } from "@/lib/broadcast";

// Massutskick till alla aktiva medlemmar (mejl + push) - se
// src/lib/broadcast.ts. Samma admin-koll som övriga /api/admin/*-rutter.
const bodySchema = z.object({
  subject: z.string().trim().min(1, "Ämne krävs.").max(200),
  body: z.string().trim().min(1, "Meddelande krävs.").max(5000),
  linkUrl: z.string().trim().url("Ogiltig länk.").optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Inte behörig." }, { status: 403 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ogiltig indata." },
      { status: 400 }
    );
  }

  const result = await sendPlatformAnnouncement({
    subject: parsed.data.subject,
    body: parsed.data.body,
    linkUrl: parsed.data.linkUrl || null,
    sentByUserId: admin.id,
  });

  return NextResponse.json({
    ok: true,
    recipientCount: result.totalRecipients,
    emailsSent: result.emailsSent,
  });
}

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Inte behörig." }, { status: 403 });
  }

  const announcements = await listPlatformAnnouncements();
  return NextResponse.json({ announcements });
}
