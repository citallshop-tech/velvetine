"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";

interface EnrollmentRow {
  id: string;
  status: "PENDING" | "ACTIVE";
  requestedAt: string;
  user: { id: string; displayName: string };
}

// NY 2026-12-03 (på Christoffers begäran) - kursledarens kontrollpanel:
// godkänn/neka väntande förfrågningar, kasta ut aktiva deltagare. "Jag
// tänker så inte vem som helst bara kan komma in i deras kurser de andra
// betalat för. Eller om någon är otrevlig så borde ledaren kunna kasta
// ut den." Visas bara för kursledaren (se matches/[matchId]/page.tsx).
//
// RÄTTAD 2026-12-23 (hittad via test: kursledaren hade ingen möjlighet
// att se eller svara på ett privat meddelande en deltagare skickat,
// om inte deltagaren FÖRST skrivit i gruppchatten - "Skriv privat"
// fanns bara bredvid gruppchattmeddelanden. CourseDetailClient.tsx:s
// egen kommentar sa redan att det skulle gå att öppna en privat chatt
// "från deltagarlistan om man är kursledare", men knappen saknades
// här. Lagt till en onStartDirectMessage-prop + en "Skriv privat"-knapp
// per aktiv deltagare, så kursledaren alltid kan nå ut proaktivt.
export function EnrollmentManager({
  courseId,
  onStartDirectMessage,
}: {
  courseId: string;
  onStartDirectMessage?: (userId: string, name: string) => void;
}) {
  const t = useTranslations("Course");
  const tc = useTranslations("Chat");
  const [rows, setRows] = useState<EnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/courses/${courseId}/enrollments`);
    if (res.ok) {
      const data = await res.json();
      setRows(data.enrollments);
    }
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(enrollmentId: string, action: "approve" | "reject" | "remove") {
    setBusyId(enrollmentId);
    setError(null);
    const res = await fetch(`/api/courses/${courseId}/enrollments/${enrollmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusyId(null);
    if (res.ok) {
      await load();
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? t("actionFailed"));
    }
  }

  if (loading) return null;

  const pending = rows.filter((r) => r.status === "PENDING");
  const active = rows.filter((r) => r.status === "ACTIVE");

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4 flex flex-col gap-4">
      {error && <p className="text-xs text-ivory-muted">{error}</p>}

      {pending.length > 0 && (
        <div className="border border-gold/40 rounded-sm bg-surface-raised p-3">
          <p className="text-sm text-gold mb-2">{t("pendingRequests", { count: pending.length })}</p>
          <div className="flex flex-col gap-2">
            {pending.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2">
                <span className="text-sm text-ivory truncate">{r.user.displayName}</span>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    onClick={() => act(r.id, "approve")}
                    disabled={busyId === r.id}
                    className="px-2.5 py-1 text-xs rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50"
                  >
                    {t("approve")}
                  </button>
                  <button
                    onClick={() => act(r.id, "reject")}
                    disabled={busyId === r.id}
                    className="px-2.5 py-1 text-xs rounded-sm border border-border text-ivory-muted hover:border-gold disabled:opacity-50"
                  >
                    {t("reject")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {active.length > 0 && (
        <div>
          <p className="text-sm text-ivory-muted mb-2">{t("participants", { count: active.length })}</p>
          <div className="flex flex-col gap-2">
            {active.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2">
                <span className="text-sm text-ivory truncate">{r.user.displayName}</span>
                <div className="flex gap-1.5 shrink-0">
                  {onStartDirectMessage && (
                    <button
                      onClick={() => onStartDirectMessage(r.user.id, r.user.displayName)}
                      className="px-2.5 py-1 text-xs rounded-sm border border-gold/40 text-gold hover:border-gold"
                    >
                      {tc("writePrivately")}
                    </button>
                  )}
                  <button
                    onClick={() => act(r.id, "remove")}
                    disabled={busyId === r.id}
                    className="px-2.5 py-1 text-xs rounded-sm border border-border text-ivory-muted hover:border-wine hover:text-wine disabled:opacity-50"
                  >
                    {t("removeParticipant")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
