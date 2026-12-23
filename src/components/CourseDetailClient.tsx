"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ChatThread } from "@/components/ChatThread";
import { DirectMessagePanel } from "@/components/DirectMessagePanel";
import { EnrollmentManager } from "@/components/EnrollmentManager";
import { CourseVideoCall } from "@/components/CourseVideoCall";
import { CourseAttendanceHistory } from "@/components/CourseAttendanceHistory";
import { CourseSessions } from "@/components/CourseSessions";
import { CourseMaterials } from "@/components/CourseMaterials";

interface Message {
  id: string;
  content: string | null;
  imageUrl: string | null;
  senderId: string;
  senderName: string;
  createdAt: string;
}

// NY 2026-12-03 - allt UI-state för kursdetaljsidan som kräver en
// klientkomponent samlat på ett ställe: gruppchatt, privata meddelanden
// (öppnas från ett gruppchattmeddelande ELLER från deltagarlistan om man
// är kursledare) och videosamtal. Server-komponenten
// (matches/[matchId]/page.tsx) renderar bara DENNA med initialdata.
export function CourseDetailClient({
  courseId,
  currentUserId,
  currentUserName,
  isInstructor,
  instructorId,
  instructorName,
  videoCallUrl,
  initialMessages,
}: {
  courseId: string;
  currentUserId: string;
  currentUserName: string;
  isInstructor: boolean;
  instructorId: string;
  instructorName: string;
  videoCallUrl: string | null;
  initialMessages: Message[];
}) {
  const t = useTranslations("Chat");
  const c = useTranslations("Course");
  const router = useRouter();
  const [dm, setDm] = useState<{ userId: string; name: string } | null>(null);
  const [leaving, setLeaving] = useState(false);

  // TILLAGD 2026-12-23 (hittad via test: EnrollmentStatus.CANCELED fanns
  // redan i databasen "för deltagaren lämnade kursen själv", men ingen
  // knapp eller route satte den någonsin - bara kursledaren kunde kasta
  // ut, deltagaren kunde inte lämna själv.)
  async function leaveCourse() {
    if (leaving) return;
    if (!window.confirm(c("leaveConfirm"))) return;
    setLeaving(true);
    const res = await fetch(`/api/courses/${courseId}/enroll`, { method: "DELETE" });
    if (res.ok) {
      router.push(`/courses/${courseId}`);
    } else {
      setLeaving(false);
    }
  }

  return (
    <>
      <CourseSessions courseId={courseId} isInstructor={isInstructor} />

      <CourseVideoCall
        courseId={courseId}
        videoCallUrl={videoCallUrl}
        isInstructor={isInstructor}
      />

      <CourseMaterials courseId={courseId} isInstructor={isInstructor} />

      {isInstructor && (
        <>
          <EnrollmentManager
            courseId={courseId}
            onStartDirectMessage={(userId, name) => setDm({ userId, name })}
          />
          <CourseAttendanceHistory courseId={courseId} />
        </>
      )}

      {/* TILLAGD 2026-12-23 (hittad via test: en deltagare kunde bara
          börja en privat chatt genom att klicka "Skriv privat" bredvid
          ett GRUPPCHATTMEDDELANDE från kursledaren - om kursledaren
          aldrig skrivit något i gruppen hade deltagaren ingen väg alls
          att nå kursledaren privat. Nu finns en egen, alltid synlig
          knapp för det, oavsett om någon redan skrivit något.) */}
      {!isInstructor && (
        <div className="max-w-md mx-auto w-full px-4 pb-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDm({ userId: instructorId, name: instructorName })}
            className="text-xs text-gold hover:text-gold-bright border border-gold/40 rounded-sm px-3 py-1.5"
          >
            {t("messageInstructor", { name: instructorName })}
          </button>
          <button
            type="button"
            onClick={leaveCourse}
            disabled={leaving}
            className="text-xs text-ivory-muted hover:text-wine border border-border rounded-sm px-3 py-1.5 disabled:opacity-50"
          >
            {c("leaveCourse")}
          </button>
        </div>
      )}

      <ChatThread
        courseId={courseId}
        currentUserId={currentUserId}
        initialMessages={initialMessages}
        onStartDirectMessage={(userId, name) => setDm({ userId, name })}
      />

      {dm && (
        <DirectMessagePanel
          courseId={courseId}
          currentUserId={currentUserId}
          otherUserId={dm.userId}
          otherUserName={dm.name}
          onClose={() => setDm(null)}
        />
      )}
    </>
  );
}
