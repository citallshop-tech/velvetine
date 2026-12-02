import { prisma } from "@/lib/prisma";
import { BroadcastForm } from "@/components/admin/BroadcastForm";

// Massutskick till alla medlemmar - se claude-dokumentationen ("Meddelande-
// /notissystem till kunder") för varför den här sidan finns: upptäckt via
// Stripes mejl om uppdaterade villkor 2026-09-29. Generaliserar den
// tidigare "avisera om villkor"-knappen på Översikt-sidan (som fortfarande
// finns kvar där, för snabba villkorsaviseringar) till valfritt
// ämne/meddelande + historik.
export default async function AdminBroadcastPage() {
  const announcements = await prisma.platformAnnouncement.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { sentBy: { select: { displayName: true } } },
  });

  return (
    <div>
      <h1 className="font-display text-2xl text-ivory mb-2">Meddela alla</h1>
      <p className="text-sm text-ivory-muted mb-6 max-w-lg">
        Skicka ett meddelande till alla AKTIVA medlemmar på en gång - som mejl och push-notis.
        Använd för viktiga juridiska/villkorsändringar (t.ex. när en betalleverantör som Stripe
        uppdaterar sina villkor) eller driftsmeddelanden.
      </p>

      <BroadcastForm />

      <h2 className="text-ivory mb-4 mt-10">Tidigare utskick</h2>
      {announcements.length === 0 ? (
        <p className="text-sm text-ivory-muted">Inga utskick gjorda ännu.</p>
      ) : (
        <div className="border border-border rounded-sm bg-surface divide-y divide-border max-w-2xl">
          {announcements.map((a) => (
            <div key={a.id} className="px-5 py-4">
              <p className="text-xs text-ivory-muted mb-1">
                {a.createdAt.toISOString().slice(0, 16).replace("T", " ")} · Skickat av{" "}
                {a.sentBy.displayName} · {a.recipientCount} mottagare
              </p>
              <p className="text-sm text-ivory font-medium">{a.subject}</p>
              <p className="text-sm text-ivory-muted whitespace-pre-wrap">{a.body}</p>
              {a.linkUrl && (
                <a
                  href={a.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-gold hover:text-gold-bright"
                >
                  {a.linkUrl}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
