import { prisma } from "@/lib/prisma";
import { sendBroadcastEmail } from "@/lib/email";
import { sendPushToUser } from "@/lib/push";

export interface BroadcastInput {
  subject: string;
  body: string;
  linkUrl?: string | null;
  sentByUserId: string;
}

/**
 * Skickar ett meddelande till alla AKTIVA medlemmar på en gång
 * (/admin/broadcast) - som mejl (Resend) och push, till skillnad från den
 * smalare NotifyPolicyUpdateButton (som fortfarande finns kvar, fast
 * villkors-specifik med fasta länkar). Samma "accountStatus: ACTIVE"-filter
 * som den knappen redan använder (se /api/admin/notify-policy-update).
 *
 * Sekventiellt, INTE parallellt (Promise.all) - medvetet val, samma
 * anledning som redan står i notify-policy-update/route.ts: ett stort
 * utskick i taget riskerar att träffa Resends rate limit. Push-anropen
 * körs i samma sekventiella loop av enkelhet; om medlemsbasen blir mycket
 * stor bör hela detta flyttas till en bakgrundsjobb-kö istället för att
 * köras i ett enda serverless-anrop.
 */
export async function sendPlatformAnnouncement(input: BroadcastInput) {
  const members = await prisma.user.findMany({
    where: { accountStatus: "ACTIVE" },
    select: { id: true, email: true },
  });

  let emailsSent = 0;
  for (const member of members) {
    try {
      await sendBroadcastEmail(member.email, input.subject, input.body, input.linkUrl);
      emailsSent++;
    } catch (err) {
      console.error(`Kunde inte skicka massutskicksmejl till ${member.email}:`, err);
    }

    try {
      await sendPushToUser(member.id, {
        title: input.subject,
        body: input.body,
        url: input.linkUrl || "/",
      });
    } catch (err) {
      console.error(`Kunde inte skicka push för massutskick till ${member.id}:`, err);
    }
  }

  const announcement = await prisma.platformAnnouncement.create({
    data: {
      subject: input.subject,
      body: input.body,
      linkUrl: input.linkUrl || null,
      recipientCount: members.length,
      sentByUserId: input.sentByUserId,
    },
  });

  return { ...announcement, emailsSent, totalRecipients: members.length };
}

/** Historik över tidigare massutskick, senaste först - för adminpanelens lista. */
export async function listPlatformAnnouncements(take = 50) {
  return prisma.platformAnnouncement.findMany({
    orderBy: { createdAt: "desc" },
    take,
    include: { sentBy: { select: { displayName: true } } },
  });
}
