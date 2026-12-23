"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

// TILLAGD 2026-12-23 (på Christoffers begäran, efter att ha sett ett
// fritextfält utan alternativ: "vi har bara ifyllningssaker inga
// alternativ som kategorier och språk") - fasta kategorier att välja
// mellan (plus en egen/"Annat") istället för att bara skriva fritt,
// så katalogens kategorifilter inte splittras i massor av nästan
// identiska fritextvarianter. Samma lista återanvänds i
// InstructorCalendar.tsx (CourseEditor + snabbskapa).
export const CATEGORY_KEYS = [
  "catFitness",
  "catDance",
  "catMusic",
  "catArtCraft",
  "catCooking",
  "catLanguages",
  "catPersonalDev",
  "catKidsFamily",
  "catTechIt",
  "catBusiness",
] as const;

// NY 2026-12-03 (se claude/velvetine-status.md) - formuläret en
// kursledare fyller i för att skapa en kurs. Enkel fritext för
// pris/betalning/schema - vi hanterar aldrig själva betalningen mellan
// deltagare och kursledare (se Course.paymentInfo i schema.prisma).
export function CreateCourseForm() {
  const t = useTranslations("CreateCourse");
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(CATEGORY_KEYS[0]);
  const [categoryOther, setCategoryOther] = useState("");
  const [language, setLanguage] = useState("Svenska");
  const [languageOther, setLanguageOther] = useState("");
  const [locationType, setLocationType] = useState<"ONLINE" | "PHYSICAL">("ONLINE");
  const [locationCity, setLocationCity] = useState("");
  const [maxParticipants, setMaxParticipants] = useState("");
  const [paymentInfo, setPaymentInfo] = useState("");
  const [priceInfo, setPriceInfo] = useState("");
  const [scheduleInfo, setScheduleInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(publish: boolean) {
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        category: category === "OTHER" ? categoryOther : t(category as (typeof CATEGORY_KEYS)[number]),
        language: language === "Annat" ? languageOther : language,
        locationType,
        locationCity: locationCity || undefined,
        maxParticipants: maxParticipants ? Number(maxParticipants) : undefined,
        paymentInfo,
        priceInfo: priceInfo || undefined,
        scheduleInfo: scheduleInfo || undefined,
        publish,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      const data = await res.json();
      router.push(`/matches/${data.course.id}`);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? t("createFailed"));
    }
  }

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-4 py-3 text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("titleLabel")}</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("descriptionLabel")}</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("categoryLabel")}</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
          {CATEGORY_KEYS.map((key) => (
            <option key={key} value={key}>
              {t(key)}
            </option>
          ))}
          <option value="OTHER">{t("categoryOther")}</option>
        </select>
        {category === "OTHER" && (
          <input
            value={categoryOther}
            onChange={(e) => setCategoryOther(e.target.value)}
            placeholder={t("categoryOtherPlaceholder")}
            className={`${inputClass} mt-2`}
          />
        )}
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("languageLabel")}</label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className={inputClass}
        >
          <option value="Svenska">Svenska</option>
          <option value="English">English</option>
          <option value="Deutsch">Deutsch</option>
          <option value="Español">Español</option>
          <option value="Annat">{t("languageOther")}</option>
        </select>
        {language === "Annat" && (
          <input
            value={languageOther}
            onChange={(e) => setLanguageOther(e.target.value)}
            placeholder={t("languageOtherPlaceholder")}
            className={`${inputClass} mt-2`}
          />
        )}
        <p className="text-xs text-ivory-muted mt-1">{t("languageHint")}</p>
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("locationTypeLabel")}</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setLocationType("ONLINE")}
            className={`flex-1 py-2 rounded-sm border text-sm transition-colors ${
              locationType === "ONLINE" ? "border-gold text-gold" : "border-border text-ivory-muted"
            }`}
          >
            {t("online")}
          </button>
          <button
            type="button"
            onClick={() => setLocationType("PHYSICAL")}
            className={`flex-1 py-2 rounded-sm border text-sm transition-colors ${
              locationType === "PHYSICAL" ? "border-gold text-gold" : "border-border text-ivory-muted"
            }`}
          >
            {t("physical")}
          </button>
        </div>
      </div>
      {locationType === "PHYSICAL" && (
        <div>
          <label className="block text-sm text-ivory-muted mb-1">{t("cityLabel")}</label>
          <input value={locationCity} onChange={(e) => setLocationCity(e.target.value)} className={inputClass} />
        </div>
      )}
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("maxParticipantsLabel")}</label>
        <input
          type="number"
          min={1}
          value={maxParticipants}
          onChange={(e) => setMaxParticipants(e.target.value)}
          placeholder={t("maxParticipantsPlaceholder")}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("priceInfoLabel")}</label>
        <input
          value={priceInfo}
          onChange={(e) => setPriceInfo(e.target.value)}
          placeholder={t("priceInfoPlaceholder")}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("paymentInfoLabel")}</label>
        <textarea
          value={paymentInfo}
          onChange={(e) => setPaymentInfo(e.target.value)}
          placeholder={t("paymentInfoPlaceholder")}
          rows={2}
          className={inputClass}
        />
        <p className="text-xs text-ivory-muted mt-1">{t("paymentInfoHint")}</p>
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1">{t("scheduleInfoLabel")}</label>
        <textarea
          value={scheduleInfo}
          onChange={(e) => setScheduleInfo(e.target.value)}
          placeholder={t("scheduleInfoPlaceholder")}
          rows={2}
          className={inputClass}
        />
      </div>

      {error && <p className="text-sm text-ivory-muted">{error}</p>}

      <div className="flex gap-2 pt-2">
        <button
          onClick={() => submit(false)}
          disabled={submitting}
          className="flex-1 py-3 rounded-sm border border-border text-ivory-muted hover:border-gold disabled:opacity-50 transition-colors text-sm"
        >
          {t("saveDraft")}
        </button>
        <button
          onClick={() => submit(true)}
          disabled={submitting}
          className="flex-1 py-3 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
        >
          {t("publish")}
        </button>
      </div>
    </div>
  );
}
