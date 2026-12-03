"use client";

import { useEffect, useState } from "react";
import { useTranslations, useFormatter } from "next-intl";

interface AttendanceRow {
  id: string;
  joinedAt: string;
  leftAt: string | null;
  user: { id: string; displayName: string };
}

// NY 2026-12-03 (på Christoffers begäran) - kursledarens vy över
// närvarologgen: vem var med i videosamtalet och när. Bara kursledaren
// ser detta (renderas villkorat i CourseDetailClient). Hämtas lazy (en
// knapp att expandera) snarare än alltid synlig, för att inte belamra
// sidan med en lång lista i default-läget.
export function CourseAttendanceHistory({ courseId }: { courseId: string }) {
  const t = useTranslations("Course");
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<AttendanceRow[] | null>(null);

  useEffect(() => {
    if (!open || rows !== null) return;
    setLoading(true);
    fetch(`/api/courses/${courseId}/attendance`)
      .then((res) => (res.ok ? res.json() : { attendances: [] }))
      .then((data) => setRows(data.attendances ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [open, rows, courseId]);

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full py-2 rounded-sm border border-border text-xs text-ivory-muted hover:border-gold hover:text-gold transition-colors"
      >
        {open ? t("hideAttendanceLog") : t("showAttendanceLog")}
      </button>

      {open && (
        <div className="mt-2 rounded-sm border border-border p-3">
          {loading && <p className="text-xs text-ivory-muted">{t("loadingAttendance")}</p>}
          {!loading && rows && rows.length === 0 && (
            <p className="text-xs text-ivory-muted">{t("noAttendanceYet")}</p>
          )}
          {!loading && rows && rows.length > 0 && (
            <ul className="space-y-2">
              {rows.map((row) => (
                <li key={row.id} className="text-xs text-ivory flex justify-between gap-2">
                  <span className="truncate">{row.user.displayName}</span>
                  <span className="text-ivory-muted shrink-0">
                    {format.dateTime(new Date(row.joinedAt), {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                    {row.leftAt
                      ? ` – ${format.dateTime(new Date(row.leftAt), { timeStyle: "short" })}`
                      : ` (${t("attendanceOngoing")})`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
