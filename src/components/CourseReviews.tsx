"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface ReviewRow {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string | null;
  hidden: boolean;
  createdAt: string;
  isOwn: boolean;
}

interface ReviewsData {
  enabled: boolean;
  average: number | null;
  count: number;
  canReview: boolean;
  reviews: ReviewRow[];
  myReview: { id: string; rating: number; comment: string | null; hidden: boolean } | null;
}

// NY 2026-12-04 (på Christoffers begäran: recensioner/betyg från
// tidigare deltagare, för att hjälpa kursledare locka nya kunder som
// inte känner dem sedan innan). HELT OPT-IN per kurs - Christoffer var
// uttrycklig: "sätt det på kurserna då men inte för mig ... om folk vill
// ha det ska de kunna välja att aktivera det". Ingen kurs visar
// recensioner publikt förrän KURSLEDAREN SJÄLV slår på det här (växeln
// nedan). En kursledare kan också dölja en enskild recension utan att
// radera den - "jag vet av egen erfarenhet att folk kan skicka och
// skriva äckliga saker i sådant".
function Stars({ value }: { value: number }) {
  return (
    <span className="text-gold" aria-label={`${value}/5`}>
      {"★".repeat(value)}
      <span className="text-ivory-muted/40">{"★".repeat(5 - value)}</span>
    </span>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={`text-xl leading-none ${n <= value ? "text-gold" : "text-ivory-muted/30"}`}
          aria-label={`${n}/5`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export function CourseReviews({
  courseId,
  isInstructor,
}: {
  courseId: string;
  isInstructor: boolean;
}) {
  const t = useTranslations("Course");
  const [data, setData] = useState<ReviewsData | null>(null);
  const [draftRating, setDraftRating] = useState(0);
  const [draftComment, setDraftComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/courses/${courseId}/reviews`);
    if (res.ok) {
      const json: ReviewsData = await res.json();
      setData(json);
      if (json.myReview) {
        setDraftRating(json.myReview.rating);
        setDraftComment(json.myReview.comment ?? "");
      }
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  async function toggleEnabled(enabled: boolean) {
    await fetch(`/api/courses/${courseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewsEnabled: enabled }),
    });
    await load();
  }

  async function toggleHidden(reviewId: string, hidden: boolean) {
    await fetch(`/api/courses/${courseId}/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden }),
    });
    await load();
  }

  async function submitReview() {
    if (draftRating < 1) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: draftRating, comment: draftComment || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        await load();
      } else {
        setError(json?.error ?? t("reviewSaveFailed"));
      }
    } catch {
      setError(t("reviewSaveFailed"));
    } finally {
      setSaving(false);
    }
  }

  if (data === null) return null;
  // Inte kursledare och funktionen är avstängd för den här kursen -
  // visa ingenting alls (precis som innan den fanns).
  if (!isInstructor && !data.enabled) return null;
  // RÄTTAD 2026-12-04 (Christoffer testade live och såg ingen ruta alls
  // som godkänd deltagare på en kurs utan recensioner än) - den gamla
  // villkoret dolde av misstag rutan även för en BEHÖRIG deltagare som
  // skulle kunna skriva den FÖRSTA recensionen. Dölj bara om personen
  // varken kan skriva en recension, redan skrivit en, eller det finns
  // några att visa.
  if (!isInstructor && data.count === 0 && !data.myReview && !data.canReview) return null;

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <div className="border border-border rounded-sm p-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-xs text-ivory-muted">{t("reviewsTitle")}</p>
          {data.average !== null && (
            <p className="text-xs text-ivory-muted">
              <Stars value={Math.round(data.average)} /> {data.average.toFixed(1)} ({data.count})
            </p>
          )}
        </div>

        {isInstructor && (
          <label className="flex items-center gap-2 text-xs text-ivory-muted mb-3">
            <input
              type="checkbox"
              checked={data.enabled}
              onChange={(e) => toggleEnabled(e.target.checked)}
            />
            {t("reviewsEnableLabel")}
          </label>
        )}

        {data.reviews.length === 0 ? (
          <p className="text-xs text-ivory-muted mb-2">{t("noReviews")}</p>
        ) : (
          <div className="flex flex-col gap-3 mb-2">
            {data.reviews.map((r) => (
              <div key={r.id} className={`text-sm ${r.hidden ? "opacity-50" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-ivory">
                    <Stars value={r.rating} /> <span className="text-xs text-ivory-muted">{r.userName}</span>
                  </p>
                  {isInstructor && (
                    <button
                      onClick={() => toggleHidden(r.id, !r.hidden)}
                      className="text-xs text-ivory-muted hover:text-gold shrink-0"
                    >
                      {r.hidden ? t("showReview") : t("hideReview")}
                    </button>
                  )}
                </div>
                {r.comment && <p className="text-xs text-ivory-muted mt-0.5">{r.comment}</p>}
                {r.hidden && isInstructor && (
                  <p className="text-xs text-wine mt-0.5">{t("hiddenBadge")}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {!isInstructor && (data.canReview || data.myReview) && (
          <div className="border-t border-border pt-3 mt-1 flex flex-col gap-2">
            <p className="text-xs text-ivory-muted">
              {data.myReview ? t("editReview") : t("yourReviewLabel")}
            </p>
            <StarPicker value={draftRating} onChange={setDraftRating} />
            <textarea
              value={draftComment}
              onChange={(e) => setDraftComment(e.target.value)}
              placeholder={t("commentPlaceholder")}
              rows={2}
              className="w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory placeholder:text-ivory-muted/50 text-sm focus:outline-none focus:border-gold"
            />
            <button
              onClick={submitReview}
              disabled={saving || draftRating < 1}
              className="py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
            >
              {t("submitReview")}
            </button>
            {error && <p className="text-xs text-ivory-muted">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
