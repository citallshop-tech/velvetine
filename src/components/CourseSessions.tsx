"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface SessionRow {
  id: string;
  startAt: string;
  capacity: number | null;
  spotsTaken?: number;
  spotsLeft?: number | null;
  publicNote: string | null;
  participantNote?: string | null;
  instructorNote?: string | null;
}

// ÄNDRAD 2026-12-23 (på Christoffers begäran) - varje tillfälle har nu en
// egen platsgräns och tre separata textfält:
//   - publicNote: visas för ALLA på kursens publika sida
//   - participantNote: visas BARA för godkända deltagare, i kursrummet
//   - instructorNote: ett eget privat minne, syns BARA för kursledaren
// Koden i sig är fortfarande EN per kurs (inte en per datum) - deltagaren
// väljer själv ett ledigt datum när den löser in koden, se RedeemCodeForm.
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
  const [newCapacity, setNewCapacity] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    capacity: string;
    publicNote: string;
    participantNote: string;
    instructorNote: string;
  } | null>(null);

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
        body: JSON.stringify({
          startAt: new Date(newDate).toISOString(),
          capacity: newCapacity ? Number(newCapacity) : null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setNewDate("");
        setNewCapacity("");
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

  async function openEdit(s: SessionRow) {
    // Hämtar den privata versionen (med instructorNote/participantNote)
    // istället för att lita på den publika listan.
    const res = await fetch(`/api/courses/${courseId}/sessions/${s.id}`);
    const data = await res.json().catch(() => null);
    const full = res.ok ? data.session : s;
    setEditingId(s.id);
    setEditDraft({
      capacity: full.capacity != null ? String(full.capacity) : "",
      publicNote: full.publicNote ?? "",
      participantNote: full.participantNote ?? "",
      instructorNote: full.instructorNote ?? "",
    });
  }

  async function saveEdit() {
    if (!editingId || !editDraft) return;
    setSaving(true);
    try {
      await fetch(`/api/courses/${courseId}/sessions/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          capacity: editDraft.capacity ? Number(editDraft.capacity) : null,
          publicNote: editDraft.publicNote,
          participantNote: editDraft.participantNote,
          instructorNote: editDraft.instructorNote,
        }),
      });
      setEditingId(null);
      setEditDraft(null);
      await load();
    } finally {
      setSaving(false);
    }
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
          <ul className="flex flex-col gap-2 mb-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 text-sm text-ivory border-b border-border/50 pb-2 last:border-0">
                <div className="flex items-center justify-between">
                  <span>{new Date(s.startAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}</span>
                  {isInstructor && (
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(s)} className="text-xs text-ivory-muted hover:text-gold">
                        Redigera
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="text-xs text-ivory-muted hover:text-gold">
                        {t("removeSession")}
                      </button>
                    </div>
                  )}
                </div>
                {s.spotsLeft != null && (
                  <span className="text-xs text-ivory-muted">
                    {s.spotsLeft}/{s.capacity} lediga platser
                  </span>
                )}
                {s.publicNote && <p className="text-xs text-ivory-muted italic">{s.publicNote}</p>}
                {!isInstructor && s.participantNote && (
                  <p className="text-xs text-gold">{s.participantNote}</p>
                )}
                {isInstructor && editingId === s.id && editDraft && (
                  <div className="flex flex-col gap-2 mt-2 bg-surface/50 p-2 rounded-sm">
                    <label className="text-xs text-ivory-muted">
                      Platsgräns (tomt = kursens standard)
                      <input
                        type="number"
                        min={0}
                        value={editDraft.capacity}
                        onChange={(e) => setEditDraft({ ...editDraft, capacity: e.target.value })}
                        className={inputClass}
                      />
                    </label>
                    <label className="text-xs text-ivory-muted">
                      Publik notis (syns för alla på kursens info-sida)
                      <textarea
                        value={editDraft.publicNote}
                        onChange={(e) => setEditDraft({ ...editDraft, publicNote: e.target.value })}
                        className={inputClass}
                        rows={2}
                      />
                    </label>
                    <label className="text-xs text-ivory-muted">
                      Till deltagarna (syns bara för godkända deltagare, i kursrummet)
                      <textarea
                        value={editDraft.participantNote}
                        onChange={(e) => setEditDraft({ ...editDraft, participantNote: e.target.value })}
                        className={inputClass}
                        rows={2}
                      />
                    </label>
                    <label className="text-xs text-ivory-muted">
                      Eget minne (syns bara för dig)
                      <textarea
                        value={editDraft.instructorNote}
                        onChange={(e) => setEditDraft({ ...editDraft, instructorNote: e.target.value })}
                        className={inputClass}
                        rows={2}
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={saveEdit}
                        disabled={saving}
                        className="px-3 py-1.5 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-xs"
                      >
                        Spara
                      </button>
                      <button
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="px-3 py-1.5 rounded-sm border border-border text-ivory-muted hover:text-ivory text-xs"
                      >
                        Avbryt
                      </button>
                    </div>
                  </div>
                )}
                {isInstructor && editingId !== s.id && s.instructorNote && (
                  <p className="text-xs text-ivory-muted/70">🔒 {s.instructorNote}</p>
                )}
              </li>
            ))}
          </ul>
        )}
        {isInstructor && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className={inputClass}
              />
              <input
                type="number"
                min={0}
                placeholder="Platser"
                value={newCapacity}
                onChange={(e) => setNewCapacity(e.target.value)}
                className={`${inputClass} max-w-[100px]`}
              />
              <button
                onClick={handleAdd}
                disabled={saving || !newDate}
                className="px-3 py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm whitespace-nowrap"
              >
                {t("addSession")}
              </button>
            </div>
          </div>
        )}
        {error && <p className="text-xs text-ivory-muted mt-1">{error}</p>}
      </div>
    </div>
  );
}
