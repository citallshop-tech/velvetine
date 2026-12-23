"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";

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

const WEEKDAYS = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"];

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
export function InstructorCalendar({ initialCourses }: { initialCourses: CourseOption[] }) {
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

  const monthLabel = monthCursor.toLocaleDateString("sv-SE", { month: "long", year: "numeric" });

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
            <p className="text-gold">{totalPending} väntar godkännande totalt</p>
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
          {WEEKDAYS.map((w) => (
            <div key={w} className="text-center py-1">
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
                        +{daySessions.length - 3} till
                      </button>
                    )}
                  </div>
                )}
                <button
                  onClick={() => setSelectedDate(d)}
                  className="text-[10px] text-ivory-muted hover:text-gold mt-auto text-left"
                >
                  + Lägg till
                </button>
              </div>
            );
          })}
        </div>
        {loading && <p className="text-xs text-ivory-muted mt-2">Laddar...</p>}
      </div>

      <div className="lg:w-96 shrink-0 flex flex-col gap-4">
        {/* TILLAGD 2026-12-23 (på Christoffers begäran: "du måste förstå
            hur allt fungerar så sätt in en instruktionsruta bredvid
            kalendern") - en alltid synlig förklaring, oavsett om ett
            datum är valt eller inte, så det aldrig är oklart vad som
            delas med vem. */}
        <div className="border border-gold/30 rounded-sm bg-surface-raised p-3 text-xs text-ivory-muted flex flex-col gap-1.5">
          <p className="text-gold">Så fungerar kalendern</p>
          <p>1. Klicka på ett datum i kalendern.</p>
          <p>2. Välj en befintlig kurs, eller skapa en ny direkt där.</p>
          <p>
            3. <span className="text-ivory">&quot;Allmän info&quot;</span> visas för ALLA som letar efter kurser på
            nätet - skriv kort vad just det tillfället handlar om.
          </p>
          <p>
            4. <span className="text-ivory">&quot;Till deltagarna&quot;</span> syns bara för de som redan är godkända
            i kursen - t.ex. om de behöver ta med något.
          </p>
          <p>
            5. <span className="text-ivory">&quot;Eget minne&quot;</span> syns bara för dig, ingen annan ser det.
          </p>
        </div>

        {selectedDate ? (
          <DayPanel
            date={selectedDate}
            courses={courses}
            sessions={sessionsByDate.get(toDateKey(selectedDate)) ?? []}
            onCourseCreated={(c) => setCourses((prev) => [...prev, c])}
            onChanged={() => loadMonth(monthCursor)}
            onClose={() => setSelectedDate(null)}
          />
        ) : (
          <div className="border border-border rounded-sm bg-surface p-4 text-sm text-ivory-muted">
            Klicka på ett datum för att skapa en kurs eller lägga till ett kurstillfälle.
          </div>
        )}
      </div>
    </div>
  );
}

const QUICK_CREATE_ID = "__new__";

function DayPanel({
  date,
  courses,
  sessions,
  onCourseCreated,
  onChanged,
  onClose,
}: {
  date: Date;
  courses: CourseOption[];
  sessions: SessionRow[];
  onCourseCreated: (course: CourseOption) => void;
  onChanged: () => void;
  onClose: () => void;
}) {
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
          setError("Ange ett namn på kursen.");
          setSaving(false);
          return;
        }
        if (!newPaymentInfo.trim()) {
          setError("Ange hur deltagare betalar (t.ex. Swish-nummer).");
          setSaving(false);
          return;
        }
        if (newLocationType === "PHYSICAL" && !newLocationCity.trim()) {
          setError("Ange vilken stad kursen är på plats i.");
          setSaving(false);
          return;
        }
        const createRes = await fetch("/api/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newTitle.trim(),
            description: newTitle.trim(),
            category: "Övrigt",
            language: "Svenska",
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
          setError(createData?.error ?? "Kunde inte skapa kursen.");
          setSaving(false);
          return;
        }
        targetCourseId = createData.course.id;
        onCourseCreated({ id: targetCourseId, title: newTitle.trim(), pendingCount: 0 });
        setCourseId(targetCourseId);
      }

      if (!targetCourseId || targetCourseId === QUICK_CREATE_ID) {
        setError("Välj en kurs.");
        setSaving(false);
        return;
      }

      const [h, m] = time.split(":").map(Number);
      const baseDate = new Date(date);
      baseDate.setHours(h || 0, m || 0, 0, 0);
      const allDates = [baseDate.toISOString()];
      for (const extra of extraDates) {
        const ed = new Date(extra);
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
        setError(data?.error ?? "Kunde inte skapa.");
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
        <p className="text-ivory text-sm">{date.toLocaleDateString("sv-SE", { dateStyle: "full" })}</p>
        <button onClick={onClose} className="text-xs text-ivory-muted hover:text-gold">
          Stäng
        </button>
      </div>

      {sessions.length > 0 && (
        <div className="flex flex-col gap-1.5 border-b border-border pb-3">
          {sessions.map((s) => (
            <div key={s.id} className="text-xs text-ivory-muted flex items-center justify-between gap-2">
              <span>
                <span className="text-ivory">{s.courseTitle}</span> -{" "}
                {new Date(s.startAt).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}
                {s.spotsLeft !== null && <span className="text-gold"> · {s.spotsLeft}/{s.capacity} lediga</span>}
              </span>
              <Link href={`/matches/${s.courseId}`} className="text-gold hover:text-gold-bright shrink-0">
                Öppna kurs →
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label className="text-xs text-ivory-muted">
          Kurs
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={inputClass}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
            <option value={QUICK_CREATE_ID}>+ Ny kurs...</option>
          </select>
        </label>

        {isQuickCreate && (
          <div className="flex flex-col gap-2 bg-surface-raised border border-border rounded-sm p-3">
            <p className="text-xs text-gold">Ny kurs - fyll i mer detaljer senare om du vill</p>
            <label className="text-xs text-ivory-muted">
              Namn på kursen
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="T.ex. Yoga för nybörjare"
                className={inputClass}
              />
            </label>
            <label className="text-xs text-ivory-muted">
              Pris (valfritt, visas för kunder)
              <input
                value={newPriceInfo}
                onChange={(e) => setNewPriceInfo(e.target.value)}
                placeholder="T.ex. 495 kr, hela kursen"
                className={inputClass}
              />
            </label>
            <label className="text-xs text-ivory-muted">
              Så betalar deltagare (krävs - t.ex. Swish-nummer)
              <input
                value={newPaymentInfo}
                onChange={(e) => setNewPaymentInfo(e.target.value)}
                placeholder="T.ex. Swish 123 456 78 90"
                className={inputClass}
              />
            </label>
            <label className="text-xs text-ivory-muted">
              Var hålls kursen?
              <select
                value={newLocationType}
                onChange={(e) => setNewLocationType(e.target.value as "ONLINE" | "PHYSICAL")}
                className={inputClass}
              >
                <option value="ONLINE">Online (video/distans)</option>
                <option value="PHYSICAL">På plats (fysisk adress)</option>
              </select>
            </label>
            {newLocationType === "PHYSICAL" && (
              <>
                <label className="text-xs text-ivory-muted">
                  Stad (krävs)
                  <input
                    value={newLocationCity}
                    onChange={(e) => setNewLocationCity(e.target.value)}
                    placeholder="T.ex. Stockholm"
                    className={inputClass}
                  />
                </label>
                <label className="text-xs text-ivory-muted">
                  Adress (valfritt, syns för godkända deltagare)
                  <input
                    value={newLocationAddress}
                    onChange={(e) => setNewLocationAddress(e.target.value)}
                    placeholder="T.ex. Gatan 1, 111 22 Stockholm"
                    className={inputClass}
                  />
                </label>
              </>
            )}
          </div>
        )}

        <label className="text-xs text-ivory-muted">
          Tid
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
        </label>
        <label className="text-xs text-ivory-muted">
          Platser (tomt = obegränsat/kursens standard)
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
            <p className="text-sm text-gold font-medium">⚠️ Detta visas PUBLIKT för alla som letar kurser</p>
            <label className="text-xs text-ivory-muted block mt-1">
              Vad kommer det här tillfället handla om? Behöver deltagarna ta med något?
              <textarea
                value={publicNote}
                onChange={(e) => setPublicNote(e.target.value)}
                placeholder="T.ex. Idag kör vi grundpass för nybörjare. Ta med egna köksknivar om du har."
                rows={4}
                className={`${inputClass} text-sm leading-relaxed`}
              />
            </label>
          </div>

          <div>
            <p className="text-sm text-ivory font-medium">Bara till GODKÄNDA deltagare (syns inte publikt)</p>
            <label className="text-xs text-ivory-muted block mt-1">
              Information bara den som redan gått med ser, i kursrummet.
              <textarea
                value={participantNote}
                onChange={(e) => setParticipantNote(e.target.value)}
                placeholder="T.ex. den här gången går vi igenom kapitel 3."
                rows={3}
                className={`${inputClass} text-sm leading-relaxed`}
              />
            </label>
          </div>

          <div>
            <p className="text-sm text-ivory-muted font-medium">Privat - bara du ser detta</p>
            <label className="text-xs text-ivory-muted block mt-1">
              En egen minnesanteckning, ingen annan ser den.
              <textarea
                value={instructorNote}
                onChange={(e) => setInstructorNote(e.target.value)}
                placeholder="T.ex. handla in grejer innan."
                rows={2}
                className={`${inputClass} text-sm leading-relaxed`}
              />
            </label>
          </div>
        </div>

        <div className="border-t border-border pt-2">
          <p className="text-xs text-ivory-muted mb-1">Dubblera till fler datum (valfritt)</p>
          <div className="flex gap-2">
            <input type="date" value={newExtraDate} onChange={(e) => setNewExtraDate(e.target.value)} className={inputClass} />
            <button onClick={addExtraDate} className="px-3 py-2 rounded-sm border border-border text-ivory-muted hover:text-gold text-xs shrink-0">
              + Lägg till
            </button>
          </div>
          {extraDates.length > 0 && (
            <ul className="flex flex-wrap gap-1 mt-2">
              {extraDates.map((d) => (
                <li key={d} className="text-xs bg-surface-raised border border-border rounded-sm px-2 py-1 flex items-center gap-1">
                  {new Date(d).toLocaleDateString("sv-SE", { dateStyle: "short" })}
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
            ? "Skapar..."
            : isQuickCreate
              ? "Skapa kurs + kurstillfälle"
              : extraDates.length > 0
                ? `Skapa på ${extraDates.length + 1} datum`
                : "Skapa kurstillfälle"}
        </button>
        {error && <p className="text-xs text-wine">{error}</p>}
      </div>
    </div>
  );
}
