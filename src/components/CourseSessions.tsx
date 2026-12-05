"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface SessionRow {
  id: string;
  startAt: string;
}

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - strukturerad tidsbokning (CourseSession) utöver den fria
// schema-texten (Course.scheduleInfo, visas separat ovanför). Kursledaren
// lägger till enskilda datum/tider, alla med tillgång ser listan (sorterad
// stigande) och vet att varje tillfälle automatiskt mejlar en påminnelse
// (se api/cron/course-reminders).
export function CourseSessions({
  courseId,
  isInstructor,
}: {
  courseId: string;
  isInstructor: boolean;
}) {
  const t = useTranslations("Course");
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [newDate, setNewDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/courses/${courseId}/sessions`);
    if (res.ok) {
      const data = await res.json();
      setSessions(data.sessions);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  async function handleAdd() {
    if (!newDate) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAt: new Date(newDate).toISOString() }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setNewDate("");
        await load();
      } else {
        setError(data?.error ?? t("sessionSaveFailed"));
      }
    } catch {
      setError(t("sessionSaveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(sessionId: string) {
    await fetch(`/api/courses/${courseId}/sessions/${sessionId}`, { method: "DELETE" });
    await load();
  }

  if (sessions === null) return null;
  if (!isInstructor && sessions.length === 0) return null;

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory text-sm focus:outline-none focus:border-gold";

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <div className="border border-border rounded-sm p-3">
        <p className="text-xs text-ivory-muted mb-2">{t("sessionsTitle")}</p>
        {sessions.length === 0 ? (
          <p className="text-xs text-ivory-muted">{t("noSessions")}</p>
        ) : (
          <ul className="flex flex-col gap-1 mb-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between text-sm text-ivory">
                <span>{new Date(s.startAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}</span>
                {isInstructor && (
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-xs text-ivory-muted hover:text-gold"
                  >
                    {t("removeSession")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {isInstructor && (
          <div className="flex gap-2 mt-2">
            <input
              type="datetime-local"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className={inputClass}
            />
            <button
              onClick={handleAdd}
              disabled={saving || !newDate}
              className="px-3 py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm whitespace-nowrap"
            >
              {t("addSession")}
            </button>
          </div>
        )}
        {error && <p className="text-xs text-ivory-muted mt-1">{error}</p>}
      </div>
    </div>
  );
}
