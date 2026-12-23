"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CATEGORY_KEYS } from "@/components/CreateCourseForm";

// TILLAGD 2026-12-23 (på Christoffers begäran: "vi har bara
// ifyllningssaker inga alternativ som kategorier och språk") - samma
// fasta språklista som CreateCourseForm.tsx, så kursledaren väljer
// bland riktiga alternativ (plus en egen/"Annat") här också, istället
// för att skriva fritt.
const LANGUAGE_OPTIONS = ["Svenska", "English", "Deutsch", "Español"];

interface CourseOption {
  id: string;
  title: string;
  pendingCount: number;
}

interface SessionRow {
  id: string;
  courseId: string;
  courseTitle: string;
  startAt: string;
  capacity: number | null;
  spotsTaken: number;
  spotsLeft: number | null;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
}
function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// NY 2026-12-23 (på Christoffers begäran: "det borde vara lätt och
// smidigt att de kalendern direkt på första sidan och ... man skulle
// kunna trycka på ett datum på kalendern och skapa kursen och all info
// direkt där" / "jag ska ju klicka in i kalendern") - en riktig,
// klickbar månadskalender. Klick på ett datum öppnar panelen till höger
// där man kan skapa HELA kursen (inte bara ett tillfälle) direkt på
// plats, utan att lämna kalendern, om man inte redan har en kurs att
// välja - annars väljer man en befintlig kurs + tid + platser, och kan
// duplicera till fler datum i samma veva.
//
// I18N 2026-12-23 (på Christoffers begäran: "glöm inte att allt ska
// vara i alla språken också när de översätter") - all text hämtas nu
// från next-intl-namnrymden "Calendar" (se messages/{sv,en,de,es}.json)
// i stället för hårdkodad svenska, och datum/tid formateras med den
// aktiva locale:n istället för alltid "sv-SE".
export function InstructorCalendar({ initialCourses }: { initialCourses: CourseOption[] }) {
  const t = useTranslations("Calendar");
  const locale = useLocale();
  const WEEKDAYS = [
    t("weekdayMon"),
    t("weekdayTue"),
    t("weekdayWed"),
    t("weekdayThu"),
    t("weekdayFri"),
    t("weekdaySat"),
    t("weekdaySun"),
  ];

  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [courses, setCourses] = useState<CourseOption[]>(initialCourses);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  async function loadMonth(cursor: Date) {
    setLoading(true);
    try {
      const start = startOfMonth(cursor);
      const end = endOfMonth(cursor);
      const res = await fetch(`/api/calendar/overview?start=${start.toISOString()}&end=${end.toISOString()}`);
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses);
        setSessions(data.sessions);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMonth(monthCursor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthCursor]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, SessionRow[]>();
    for (const s of sessions) {
      const key = toDateKey(new Date(s.startAt));
      const arr = map.get(key) ?? [];
      arr.push(s);
      map.set(key, arr);
    }
    return map;
  }, [sessions]);

  const totalPending = courses.reduce((sum, c) => sum + c.pendingCount, 0);

  // Bygger en 6x7-rutnät-kalender (måndag först) för den valda månaden.
  const gridDays = useMemo(() => {
    const first = startOfMonth(monthCursor);
    const firstWeekday = (first.getDay() + 6) % 7; // 0 = måndag
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - firstWeekday);
    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      days.push(d);
    }
    return days;
  }, [monthCursor]);

  const monthLabel = monthCursor.toLocaleDateString(locale, { month: "long", year: "numeric" });

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
            className="px-2 py-1 text-ivory-muted hover:text-gold"
          >
            ←
          </button>
          <p className="text-ivory capitalize">{monthLabel}</p>
          <button
            onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
            className="px-2 py-1 text-ivory-muted hover:text-gold"
          >
            →
          </button>
        </div>

        {totalPending > 0 && (
          <div className="border border-gold/40 bg-surface-raised rounded-sm p-3 mb-3 text-sm">
            <p className="text-gold">{t("pendingTotal", { count: totalPending })}</p>
            <ul className="text-xs text-ivory-muted mt-1 flex flex-col gap-0.5">
              {courses
                .filter((c) => c.pendingCount > 0)
                .map((c) => (
                  <li key={c.id}>
                    {c.title}: {c.pendingCount}
                  </li>
                ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-7 gap-1 text-xs text-ivory-muted mb-1">
          {WEEKDAYS.map((w, i) => (
            <div key={i} className="text-center py-1">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {gridDays.map((d) => {
            const key = toDateKey(d);
            const daySessions = sessionsByDate.get(key) ?? [];
            const inMonth = d.getMonth() === monthCursor.getMonth();
            const isSelected = selectedDate && toDateKey(selectedDate) === key;
            const isPast = d < new Date(new Date().setHours(0, 0, 0, 0));
            return (
              <div
                key={key}
                className={`min-h-[6rem] border rounded-sm p-1.5 text-left flex flex-col gap-1 transition-colors ${
                  isSelected ? "border-gold bg-surface-raised" : "border-border bg-surface hover:border-gold/50"
                } ${!inMonth ? "opacity-30" : ""} ${isPast ? "opacity-60" : ""}`}
              >
                <button onClick={() => setSelectedDate(d)} className="text-xs text-ivory self-start hover:text-gold">
                  {d.getDate()}
                </button>
                {daySessions.length > 0 && (
                  <div className="flex flex-col gap-1 overflow-hidden">
                    {daySessions.slice(0, 3).map((s) => (
                      <Link
                        key={s.id}
                        href={`/matches/${s.courseId}`}
                        className="text-[11px] leading-tight text-gold hover:text-gold-bright truncate block"
                        title={s.courseTitle}
                      >
                        {s.courseTitle}
                        {s.spotsLeft !== null && (
                          <span className="text-ivory-muted"> · {s.spotsLeft}/{s.capacity}</span>
                        )}
                      </Link>
                    ))}
                    {daySessions.length > 3 && (
                      <button onClick={() => setSelectedDate(d)} className="text-[10px] text-ivory-muted hover:text-gold text-left">
                        +{daySessions.length - 3}
                      </button>
                    )}
                  </div>
                )}
                <button
                  onClick={() => setSelectedDate(d)}
                  className="text-[10px] text-ivory-muted hover:text-gold mt-auto text-left"
                >
                  {t("addDate")}
                </button>
              </div>
            );
          })}
        </div>
        {loading && <p className="text-xs text-ivory-muted mt-2">{t("loading")}</p>}
      </div>

      <div className="lg:w-96 shrink-0 flex flex-col gap-4">
        {/* TILLAGD 2026-12-23 (på Christoffers begäran: "du måste förstå
            hur allt fungerar så sätt in en instruktionsruta bredvid
            kalendern") - en alltid synlig förklaring, oavsett om ett
            datum är valt eller inte, så det aldrig är oklart vad som
            delas med vem. */}
        <div className="border border-gold/30 rounded-sm bg-surface-raised p-3 text-xs text-ivory-muted flex flex-col gap-1.5">
          <p className="text-gold">{t("howItWorksTitle")}</p>
          <p>{t("step1")}</p>
          <p>{t("step2")}</p>
          <p>{t("step3")}</p>
          <p>{t("step4")}</p>
          <p>{t("step5")}</p>
        </div>

        {selectedDate ? (
          <DayPanel
            date={selectedDate}
            courses={courses}
            sessions={sessionsByDate.get(toDateKey(selectedDate)) ?? []}
            onCourseCreated={(c) => setCourses((prev) => [...prev, c])}
            onCourseUpdated={(courseId, title) =>
              setCourses((prev) => prev.map((c) => (c.id === courseId ? { ...c, title } : c)))
            }
            onChanged={() => loadMonth(monthCursor)}
            onClose={() => setSelectedDate(null)}
          />
        ) : (
          <div className="border border-border rounded-sm bg-surface p-4 text-sm text-ivory-muted">
            {t("emptyHint")}
          </div>
        )}
      </div>
    </div>
  );
}

const QUICK_CREATE_ID = "__new__";

interface CourseDetails {
  id: string;
  title: string;
  description: string;
  category: string;
  language: string;
  locationType: "ONLINE" | "PHYSICAL";
  locationCity: string | null;
  locationAddress: string | null;
  maxParticipants: number | null;
  paymentInfo: string;
  priceInfo: string | null;
  scheduleInfo: string | null;
  videoCallUrl: string | null;
}

interface CourseImageRow {
  id: string;
  url: string;
  order: number;
}

// NY 2026-12-23 (på Christoffers begäran: "det är ju här all kurs
// information ska finnas och som ska hamna överallt ... du ska kunna
// infoga bilder och allt annat i denna platsen och skapa all info
// här") - fristående redigerare för en kurs HELA innehåll (titel,
// beskrivning, kategori, språk, plats, pris, betalning, schema,
// videolänk och bilder), inbäddad direkt i kalenderns dag-panel. Man
// ska aldrig behöva lämna kalendern för att bygga klart en kurs.
function CourseEditor({ courseId, onTitleChanged }: { courseId: string; onTitleChanged: (title: string) => void }) {
  const t = useTranslations("Calendar");
  const tc = useTranslations("CreateCourse");
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [images, setImages] = useState<CourseImageRow[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSaved(false);
    setError(null);
    Promise.all([
      fetch(`/api/courses/${courseId}`).then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => null) })),
      fetch(`/api/courses/${courseId}/images`).then((r) => (r.ok ? r.json() : null)),
    ]).then(([courseRes, imagesData]) => {
      if (cancelled) return;
      // BUGFIX 2026-12-23 (hittad vid genomgång/test): om hämtningen
      // misslyckades (t.ex. nätverksfel) visades förut bara en tom ruta
      // utan förklaring - det kunde se ut som att hela
      // redigeringsfunktionen hade försvunnit. Visar nu ett tydligt
      // felmeddelande istället för att bara rendera ingenting.
      if (courseRes.ok && courseRes.data?.course) {
        setCourse(courseRes.data.course);
      } else {
        setError(courseRes.data?.error ?? t("loadCourseFailed"));
      }
      if (imagesData?.images) setImages(imagesData.images);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  function update<K extends keyof CourseDetails>(key: K, value: CourseDetails[K]) {
    setCourse((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
  }

  async function handleSave() {
    if (!course) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: course.title,
          description: course.description,
          category: course.category,
          language: course.language,
          locationType: course.locationType,
          locationCity: course.locationCity,
          locationAddress: course.locationAddress,
          maxParticipants: course.maxParticipants,
          paymentInfo: course.paymentInfo,
          priceInfo: course.priceInfo,
          scheduleInfo: course.scheduleInfo,
          videoCallUrl: course.videoCallUrl,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setSaved(true);
        onTitleChanged(course.title);
      } else {
        setError(data?.error ?? t("editSaveFailed"));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/courses/${courseId}/images`, { method: "POST", body: formData });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.image) {
        setImages((prev) => [...prev, data.image]);
      } else {
        setError(data?.error ?? t("imageUploadFailed"));
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveImage(imageId: string) {
    setImages((prev) => prev.filter((img) => img.id !== imageId));
    await fetch(`/api/courses/${courseId}/images/${imageId}`, { method: "DELETE" });
  }

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory text-sm focus:outline-none focus:border-gold";

  if (loading) {
    return <p className="text-xs text-ivory-muted">{t("loadingCourseInfo")}</p>;
  }
  if (!course) {
    return <p className="text-xs text-wine">{error ?? t("loadCourseFailed")}</p>;
  }

  return (
    <div className="border border-border rounded-sm bg-surface-raised p-3 flex flex-col gap-2">
      <p className="text-sm text-gold">{t("editCourseSection")}</p>
      <p className="text-xs text-ivory-muted mb-1">{t("editCourseHint")}</p>

      <label className="text-xs text-ivory-muted">
        {tc("titleLabel")}
        <input value={course.title} onChange={(e) => update("title", e.target.value)} className={inputClass} />
      </label>

      <label className="text-xs text-ivory-muted">
        {t("imagesLabel")}
        <span className="block text-[10px] text-ivory-muted/70 mb-1">{t("imagesMaxHint", { count: images.length })}</span>
      </label>
      <div className="flex flex-wrap gap-2">
        {images.map((img) => (
          <div key={img.id} className="relative w-16 h-16 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt="" className="w-16 h-16 object-cover rounded-sm border border-border" />
            <button
              onClick={() => handleRemoveImage(img.id)}
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-wine text-ivory text-[10px] leading-4 text-center"
              title={t("removeImage")}
            >
              ×
            </button>
          </div>
        ))}
        {images.length < 8 && (
          <label className="w-16 h-16 shrink-0 border border-dashed border-border rounded-sm flex items-center justify-center text-ivory-muted hover:border-gold hover:text-gold cursor-pointer text-[10px] text-center">
            {uploading ? t("uploadingImage") : t("addImage")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>

      <label className="text-xs text-ivory-muted">
        {tc("descriptionLabel")}
        <textarea
          value={course.description}
          onChange={(e) => update("description", e.target.value)}
          rows={3}
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-ivory-muted">
          {tc("categoryLabel")}
          <select
            value={CATEGORY_KEYS.find((key) => tc(key) === course.category) ?? "OTHER"}
            onChange={(e) => update("category", e.target.value === "OTHER" ? "" : tc(e.target.value as (typeof CATEGORY_KEYS)[number]))}
            className={inputClass}
          >
            {CATEGORY_KEYS.map((key) => (
              <option key={key} value={key}>
                {tc(key)}
              </option>
            ))}
            <option value="OTHER">{tc("categoryOther")}</option>
          </select>
          {!CATEGORY_KEYS.some((key) => tc(key) === course.category) && (
            <input
              value={course.category}
              onChange={(e) => update("category", e.target.value)}
              placeholder={tc("categoryOtherPlaceholder")}
              className={`${inputClass} mt-1`}
            />
          )}
        </label>
        <label className="text-xs text-ivory-muted">
          {tc("languageLabel")}
          <select
            value={LANGUAGE_OPTIONS.includes(course.language) ? course.language : "Annat"}
            onChange={(e) => update("language", e.target.value === "Annat" ? "" : e.target.value)}
            className={inputClass}
          >
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
            <option value="Annat">{tc("languageOther")}</option>
          </select>
          {!LANGUAGE_OPTIONS.includes(course.language) && (
            <input
              value={course.language}
              onChange={(e) => update("language", e.target.value)}
              placeholder={tc("languageOtherPlaceholder")}
              className={`${inputClass} mt-1`}
            />
          )}
        </label>
      </div>

      <label className="text-xs text-ivory-muted">
        {tc("locationTypeLabel")}
        <select
          value={course.locationType}
          onChange={(e) => update("locationType", e.target.value as "ONLINE" | "PHYSICAL")}
          className={inputClass}
        >
          <option value="ONLINE">{tc("online")}</option>
          <option value="PHYSICAL">{tc("physical")}</option>
        </select>
      </label>
      {course.locationType === "PHYSICAL" && (
        <>
          <label className="text-xs text-ivory-muted">
            {tc("cityLabel")}
            <input value={course.locationCity ?? ""} onChange={(e) => update("locationCity", e.target.value)} className={inputClass} />
          </label>
          <label className="text-xs text-ivory-muted">
            {t("addressLabel")}
            <input
              value={course.locationAddress ?? ""}
              onChange={(e) => update("locationAddress", e.target.value)}
              className={inputClass}
            />
          </label>
        </>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-ivory-muted">
          {tc("maxParticipantsLabel")}
          <input
            type="number"
            min={1}
            value={course.maxParticipants ?? ""}
            onChange={(e) => update("maxParticipants", e.target.value ? Number(e.target.value) : null)}
            className={inputClass}
          />
        </label>
        <label className="text-xs text-ivory-muted">
          {tc("priceInfoLabel")}
          <input
            value={course.priceInfo ?? ""}
            onChange={(e) => update("priceInfo", e.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <label className="text-xs text-ivory-muted">
        {tc("paymentInfoLabel")}
        <textarea
          value={course.paymentInfo}
          onChange={(e) => update("paymentInfo", e.target.value)}
          rows={2}
          className={inputClass}
        />
      </label>

      <label className="text-xs text-ivory-muted">
        {tc("scheduleInfoLabel")}
        <textarea
          value={course.scheduleInfo ?? ""}
          onChange={(e) => update("scheduleInfo", e.target.value)}
          rows={2}
          className={inputClass}
        />
      </label>

      <label className="text-xs text-ivory-muted">
        {tc("videoCallUrlLabel")}
        <input
          type="url"
          value={course.videoCallUrl ?? ""}
          onChange={(e) => update("videoCallUrl", e.target.value)}
          className={inputClass}
        />
      </label>

      <button
        onClick={handleSave}
        disabled={saving}
        className="px-3 py-2 rounded-sm border border-gold text-gold hover:bg-gold/10 disabled:opacity-50 transition-colors text-sm"
      >
        {saving ? t("savingCourse") : saved ? t("courseSaved") : t("saveCourse")}
      </button>
      {error && <p className="text-xs text-wine">{error}</p>}
    </div>
  );
}

function DayPanel({
  date,
  courses,
  sessions,
  onCourseCreated,
  onCourseUpdated,
  onChanged,
  onClose,
}: {
  date: Date;
  courses: CourseOption[];
  sessions: SessionRow[];
  onCourseCreated: (course: CourseOption) => void;
  onCourseUpdated: (courseId: string, title: string) => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("Calendar");
  const tc = useTranslations("CreateCourse");
  const locale = useLocale();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? (courses.length === 0 ? QUICK_CREATE_ID : ""));
  const [time, setTime] = useState("18:00");
  const [capacity, setCapacity] = useState("");
  const [publicNote, setPublicNote] = useState("");
  const [participantNote, setParticipantNote] = useState("");
  const [instructorNote, setInstructorNote] = useState("");
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [newExtraDate, setNewExtraDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Snabbskapa-fälten för en helt ny kurs, visas när "+ Ny kurs" är
  // valt i listan (eller alltid om man inte har någon kurs än).
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<string>(CATEGORY_KEYS[0]);
  const [newCategoryOther, setNewCategoryOther] = useState("");
  const [newLanguage, setNewLanguage] = useState("Svenska");
  const [newLanguageOther, setNewLanguageOther] = useState("");
  const [newPaymentInfo, setNewPaymentInfo] = useState("");
  const [newPriceInfo, setNewPriceInfo] = useState("");
  const [newLocationType, setNewLocationType] = useState<"ONLINE" | "PHYSICAL">("ONLINE");
  const [newLocationCity, setNewLocationCity] = useState("");
  const [newLocationAddress, setNewLocationAddress] = useState("");

  useEffect(() => {
    // Om listan med kurser ändras (t.ex. en ny skapas) och inget är
    // valt än, välj den första automatiskt.
    if (!courseId && courses.length > 0) setCourseId(courses[0].id);
  }, [courses, courseId]);

  function addExtraDate() {
    if (newExtraDate && !extraDates.includes(newExtraDate)) {
      setExtraDates([...extraDates, newExtraDate]);
      setNewExtraDate("");
    }
  }

  async function handleCreate() {
    setSaving(true);
    setError(null);
    try {
      let targetCourseId = courseId;

      // Steg 1 (bara om "+ Ny kurs" är valt): skapa själva kursen
      // direkt här, utan att lämna kalendern. Fyller i rimliga
      // standardvärden för fält som krävs men som inte är viktiga att
      // tänka på just i det här snabbflödet - de går att ändra senare
      // inne i kursen.
      if (targetCourseId === QUICK_CREATE_ID) {
        if (!newTitle.trim()) {
          setError(t("errorNoTitle"));
          setSaving(false);
          return;
        }
        if (!newPaymentInfo.trim()) {
          setError(t("errorNoPayment"));
          setSaving(false);
          return;
        }
        if (newCategory === "OTHER" && !newCategoryOther.trim()) {
          setError(tc("categoryOtherPlaceholder"));
          setSaving(false);
          return;
        }
        if (newLanguage === "Annat" && !newLanguageOther.trim()) {
          setError(tc("languageOtherPlaceholder"));
          setSaving(false);
          return;
        }
        if (newLocationType === "PHYSICAL" && !newLocationCity.trim()) {
          setError(t("errorNoCity"));
          setSaving(false);
          return;
        }
        const createRes = await fetch("/api/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newTitle.trim(),
            description: newTitle.trim(),
            category: newCategory === "OTHER" ? newCategoryOther.trim() : tc(newCategory as (typeof CATEGORY_KEYS)[number]),
            language: newLanguage === "Annat" ? newLanguageOther.trim() : newLanguage,
            locationType: newLocationType,
            locationCity: newLocationType === "PHYSICAL" ? newLocationCity.trim() : null,
            locationAddress: newLocationType === "PHYSICAL" ? newLocationAddress.trim() || null : null,
            paymentInfo: newPaymentInfo.trim(),
            priceInfo: newPriceInfo.trim() || null,
            publish: true,
          }),
        });
        const createData = await createRes.json().catch(() => null);
        if (!createRes.ok) {
          setError(createData?.error ?? t("errorCreateCourseFailed"));
          setSaving(false);
          return;
        }
        targetCourseId = createData.course.id;
        onCourseCreated({ id: targetCourseId, title: newTitle.trim(), pendingCount: 0 });
        setCourseId(targetCourseId);
      }

      if (!targetCourseId || targetCourseId === QUICK_CREATE_ID) {
        setError(t("errorNoCourse"));
        setSaving(false);
        return;
      }

      const [h, m] = time.split(":").map(Number);
      const baseDate = new Date(date);
      baseDate.setHours(h || 0, m || 0, 0, 0);
      const allDates = [baseDate.toISOString()];
      for (const extra of extraDates) {
        // BUGFIX 2026-12-23 (hittad vid genomgång/test av hela flödet,
        // inte rapporterad av Christoffer): new Date("ÅÅÅÅ-MM-DD") tolkas
        // av JavaScript som UTC-midnatt, inte lokal midnatt. Att sedan
        // köra setHours() på den (som sätter LOKAL tid) kunde hamna en
        // dag fel för en instruktör i en annan tidszon än UTC+0. Bygger
        // istället datumet direkt i lokal tid från år/månad/dag.
        const [y, mo, da] = extra.split("-").map(Number);
        const ed = new Date(y, (mo || 1) - 1, da || 1);
        ed.setHours(h || 0, m || 0, 0, 0);
        allDates.push(ed.toISOString());
      }
      const res = await fetch(`/api/courses/${targetCourseId}/sessions/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dates: allDates,
          capacity: capacity ? Number(capacity) : null,
          publicNote: publicNote || undefined,
          participantNote: participantNote || undefined,
          instructorNote: instructorNote || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setExtraDates([]);
        setNewTitle("");
        setNewCategory(CATEGORY_KEYS[0]);
        setNewCategoryOther("");
        setNewLanguage("Svenska");
        setNewLanguageOther("");
        setNewPaymentInfo("");
        setNewPriceInfo("");
        setNewLocationType("ONLINE");
        setNewLocationCity("");
        setNewLocationAddress("");
        setPublicNote("");
        setParticipantNote("");
        setInstructorNote("");
        onChanged();
      } else {
        setError(data?.error ?? t("errorCreateFailed"));
      }
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory text-sm focus:outline-none focus:border-gold";

  const isQuickCreate = courseId === QUICK_CREATE_ID;

  return (
    <div className="border border-gold/40 rounded-sm bg-surface p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-ivory text-sm">{date.toLocaleDateString(locale, { dateStyle: "full" })}</p>
        <button onClick={onClose} className="text-xs text-ivory-muted hover:text-gold">
          {t("close")}
        </button>
      </div>

      {sessions.length > 0 && (
        <div className="flex flex-col gap-1.5 border-b border-border pb-3">
          {sessions.map((s) => (
            <div key={s.id} className="text-xs text-ivory-muted flex items-center justify-between gap-2">
              <span>
                <span className="text-ivory">{s.courseTitle}</span> -{" "}
                {new Date(s.startAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                {s.spotsLeft !== null && (
                  <span className="text-gold">
                    {" "}
                    · {s.spotsLeft}/{s.capacity} {t("spotsLeftSuffix")}
                  </span>
                )}
              </span>
              <Link href={`/matches/${s.courseId}`} className="text-gold hover:text-gold-bright shrink-0">
                {t("openCourse")}
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label className="text-xs text-ivory-muted">
          {t("courseLabel")}
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={inputClass}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
            <option value={QUICK_CREATE_ID}>{t("newCourseOption")}</option>
          </select>
        </label>

        {/* TILLAGD 2026-12-23 (på Christoffers begäran: "det är ju här
            all kurs information ska finnas ... du ska kunna infoga
            bilder och allt annat i denna platsen") - när en befintlig
            kurs är vald visas hela kursens redigerare (titel,
            beskrivning, bilder, pris osv) direkt här, så man aldrig
            behöver lämna kalendern för att bygga klart en kurs. */}
        {!isQuickCreate && courseId && (
          <CourseEditor
            key={courseId}
            courseId={courseId}
            onTitleChanged={(title) => onCourseUpdated(courseId, title)}
          />
        )}

        {isQuickCreate && (
          <div className="flex flex-col gap-2 bg-surface-raised border border-border rounded-sm p-3">
            <p className="text-xs text-gold">{t("newCourseIntro")}</p>
            <label className="text-xs text-ivory-muted">
              {t("titleLabel")}
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t("titlePlaceholder")}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-ivory-muted">
                {tc("categoryLabel")}
                <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={inputClass}>
                  {CATEGORY_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {tc(key)}
                    </option>
                  ))}
                  <option value="OTHER">{tc("categoryOther")}</option>
                </select>
                {newCategory === "OTHER" && (
                  <input
                    value={newCategoryOther}
                    onChange={(e) => setNewCategoryOther(e.target.value)}
                    placeholder={tc("categoryOtherPlaceholder")}
                    className={`${inputClass} mt-1`}
                  />
                )}
              </label>
              <label className="text-xs text-ivory-muted">
                {tc("languageLabel")}
                <select value={newLanguage} onChange={(e) => setNewLanguage(e.target.value)} className={inputClass}>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                  <option value="Annat">{tc("languageOther")}</option>
                </select>
                {newLanguage === "Annat" && (
                  <input
                    value={newLanguageOther}
                    onChange={(e) => setNewLanguageOther(e.target.value)}
                    placeholder={tc("languageOtherPlaceholder")}
                    className={`${inputClass} mt-1`}
                  />
                )}
              </label>
            </div>
            <label className="text-xs text-ivory-muted">
              {t("priceLabel")}
              <input
                value={newPriceInfo}
                onChange={(e) => setNewPriceInfo(e.target.value)}
                placeholder={t("pricePlaceholder")}
                className={inputClass}
              />
            </label>
            <label className="text-xs text-ivory-muted">
              {t("paymentLabel")}
              <input
                value={newPaymentInfo}
                onChange={(e) => setNewPaymentInfo(e.target.value)}
                placeholder={t("paymentPlaceholder")}
                className={inputClass}
              />
            </label>
            <label className="text-xs text-ivory-muted">
              {t("locationLabel")}
              <select
                value={newLocationType}
                onChange={(e) => setNewLocationType(e.target.value as "ONLINE" | "PHYSICAL")}
                className={inputClass}
              >
                <option value="ONLINE">{t("locationOnline")}</option>
                <option value="PHYSICAL">{t("locationPhysical")}</option>
              </select>
            </label>
            {newLocationType === "PHYSICAL" && (
              <>
                <label className="text-xs text-ivory-muted">
                  {t("cityLabel")}
                  <input
                    value={newLocationCity}
                    onChange={(e) => setNewLocationCity(e.target.value)}
                    placeholder={t("cityPlaceholder")}
                    className={inputClass}
                  />
                </label>
                <label className="text-xs text-ivory-muted">
                  {t("addressLabel")}
                  <input
                    value={newLocationAddress}
                    onChange={(e) => setNewLocationAddress(e.target.value)}
                    placeholder={t("addressPlaceholder")}
                    className={inputClass}
                  />
                </label>
              </>
            )}
          </div>
        )}

        <label className="text-xs text-ivory-muted">
          {t("timeLabel")}
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
        </label>
        <label className="text-xs text-ivory-muted">
          {t("capacityLabel")}
          <input
            type="number"
            min={0}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className={inputClass}
          />
        </label>

        <div className="border-t border-border pt-3 flex flex-col gap-3">
          <div>
            <p className="text-sm text-gold font-medium">{t("publicWarning")}</p>
            <label className="text-xs text-ivory-muted block mt-1">
              {t("publicQuestion")}
              <textarea
                value={publicNote}
                onChange={(e) => setPublicNote(e.target.value)}
                placeholder={t("publicPlaceholder")}
                rows={4}
                className={`${inputClass} text-sm leading-relaxed`}
              />
            </label>
          </div>

          <div>
            <p className="text-sm text-ivory font-medium">{t("participantTitle")}</p>
            <label className="text-xs text-ivory-muted block mt-1">
              {t("participantQuestion")}
              <textarea
                value={participantNote}
                onChange={(e) => setParticipantNote(e.target.value)}
                placeholder={t("participantPlaceholder")}
                rows={3}
                className={`${inputClass} text-sm leading-relaxed`}
              />
            </label>
          </div>

          <div>
            <p className="text-sm text-ivory-muted font-medium">{t("privateTitle")}</p>
            <label className="text-xs text-ivory-muted block mt-1">
              {t("privateQuestion")}
              <textarea
                value={instructorNote}
                onChange={(e) => setInstructorNote(e.target.value)}
                placeholder={t("privatePlaceholder")}
                rows={2}
                className={`${inputClass} text-sm leading-relaxed`}
              />
            </label>
          </div>
        </div>

        <div className="border-t border-border pt-2">
          <p className="text-xs text-ivory-muted mb-1">{t("duplicateLabel")}</p>
          <div className="flex gap-2">
            <input type="date" value={newExtraDate} onChange={(e) => setNewExtraDate(e.target.value)} className={inputClass} />
            <button onClick={addExtraDate} className="px-3 py-2 rounded-sm border border-border text-ivory-muted hover:text-gold text-xs shrink-0">
              {t("addDate")}
            </button>
          </div>
          {extraDates.length > 0 && (
            <ul className="flex flex-wrap gap-1 mt-2">
              {extraDates.map((d) => (
                <li key={d} className="text-xs bg-surface-raised border border-border rounded-sm px-2 py-1 flex items-center gap-1">
                  {(() => {
                    const [y, mo, da] = d.split("-").map(Number);
                    return new Date(y, (mo || 1) - 1, da || 1).toLocaleDateString(locale, { dateStyle: "short" });
                  })()}
                  <button onClick={() => setExtraDates(extraDates.filter((x) => x !== d))} className="text-ivory-muted hover:text-wine">
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          onClick={handleCreate}
          disabled={saving}
          className="px-3 py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
        >
          {saving
            ? t("saving")
            : isQuickCreate
              ? t("createCourseAndSession")
              : extraDates.length > 0
                ? t("createOnDates", { count: extraDates.length + 1 })
                : t("createSession")}
        </button>
        {error && <p className="text-xs text-wine">{error}</p>}
      </div>
    </div>
  );
}
