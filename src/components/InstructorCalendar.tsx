"use client";

import { useEffect, useMemo, useState } from "react";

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
// direkt där och om man vill dubbla och lägga in samma på andra datum
// så ska man kunna det och sen ser man lätt med när och vad man gör
// direkt och hur många som har ansökt till kurserna") - en riktig,
// klickbar månadskalender istället för bara en lista inuti varje
// enskilt kursrum. Klick på ett datum öppnar panelen till höger där man
// väljer kurs, tid, platser och (valfritt) fler datum att duplicera
// till i samma veva.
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
        <div className="grid grid-cols-7 gap-1">
          {gridDays.map((d) => {
            const key = toDateKey(d);
            const daySessions = sessionsByDate.get(key) ?? [];
            const inMonth = d.getMonth() === monthCursor.getMonth();
            const isSelected = selectedDate && toDateKey(selectedDate) === key;
            const isPast = d < new Date(new Date().setHours(0, 0, 0, 0));
            return (
              <button
                key={key}
                onClick={() => setSelectedDate(d)}
                className={`aspect-square border rounded-sm p-1 text-left flex flex-col gap-0.5 transition-colors ${
                  isSelected ? "border-gold bg-surface-raised" : "border-border bg-surface hover:border-gold/50"
                } ${!inMonth ? "opacity-30" : ""} ${isPast ? "opacity-50" : ""}`}
              >
                <span className="text-xs text-ivory">{d.getDate()}</span>
                {daySessions.length > 0 && (
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    {daySessions.slice(0, 2).map((s) => (
                      <span key={s.id} className="text-[10px] text-gold truncate">
                        {s.spotsLeft !== null ? `${s.spotsLeft}/${s.capacity}` : "•"} {s.courseTitle}
                      </span>
                    ))}
                    {daySessions.length > 2 && (
                      <span className="text-[10px] text-ivory-muted">+{daySessions.length - 2} till</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
        {loading && <p className="text-xs text-ivory-muted mt-2">Laddar...</p>}
      </div>

      <div className="lg:w-80 shrink-0">
        {selectedDate ? (
          <DayPanel
            date={selectedDate}
            courses={courses}
            sessions={sessionsByDate.get(toDateKey(selectedDate)) ?? []}
            onChanged={() => loadMonth(monthCursor)}
            onClose={() => setSelectedDate(null)}
          />
        ) : (
          <div className="border border-border rounded-sm bg-surface p-4 text-sm text-ivory-muted">
            Klicka på ett datum för att se eller lägga till kurstillfällen.
          </div>
        )}
      </div>
    </div>
  );
}

function DayPanel({
  date,
  courses,
  sessions,
  onChanged,
  onClose,
}: {
  date: Date;
  courses: CourseOption[];
  sessions: SessionRow[];
  onChanged: () => void;
  onClose: () => void;
}) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [time, setTime] = useState("18:00");
  const [capacity, setCapacity] = useState("");
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [newExtraDate, setNewExtraDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addExtraDate() {
    if (newExtraDate && !extraDates.includes(newExtraDate)) {
      setExtraDates([...extraDates, newExtraDate]);
      setNewExtraDate("");
    }
  }

  async function handleCreate() {
    if (!courseId) {
      setError("Välj en kurs.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const [h, m] = time.split(":").map(Number);
      const baseDate = new Date(date);
      baseDate.setHours(h || 0, m || 0, 0, 0);
      const allDates = [baseDate.toISOString()];
      for (const extra of extraDates) {
        const ed = new Date(extra);
        ed.setHours(h || 0, m || 0, 0, 0);
        allDates.push(ed.toISOString());
      }
      const res = await fetch(`/api/courses/${courseId}/sessions/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dates: allDates,
          capacity: capacity ? Number(capacity) : null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setExtraDates([]);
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

  return (
    <div className="border border-gold/40 rounded-sm bg-surface p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-ivory text-sm">{date.toLocaleDateString("sv-SE", { dateStyle: "full" })}</p>
        <button onClick={onClose} className="text-xs text-ivory-muted hover:text-gold">
          Stäng
        </button>
      </div>

      {sessions.length > 0 && (
        <div className="flex flex-col gap-1 border-b border-border pb-3">
          {sessions.map((s) => (
            <div key={s.id} className="text-xs text-ivory-muted">
              <span className="text-ivory">{s.courseTitle}</span> -{" "}
              {new Date(s.startAt).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}
              {s.spotsLeft !== null && <span className="text-gold"> · {s.spotsLeft}/{s.capacity} lediga</span>}
            </div>
          ))}
        </div>
      )}

      {courses.length === 0 ? (
        <p className="text-xs text-ivory-muted">Du har inga kurser än.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <label className="text-xs text-ivory-muted">
            Kurs
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={inputClass}>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ivory-muted">
            Tid
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
          </label>
          <label className="text-xs text-ivory-muted">
            Platser (tomt = kursens standard)
            <input
              type="number"
              min={0}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className={inputClass}
            />
          </label>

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
            {saving ? "Skapar..." : extraDates.length > 0 ? `Skapa på ${extraDates.length + 1} datum` : "Skapa kurstillfälle"}
          </button>
          {error && <p className="text-xs text-wine">{error}</p>}
        </div>
      )}
    </div>
  );
}
