"use client";

import { useState } from "react";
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
  videoCallUrl,
  initialMessages,
}: {
  courseId: string;
  currentUserId: string;
  currentUserName: string;
  isInstructor: boolean;
  videoCallUrl: string | null;
  initialMessages: Message[];
}) {
  const [dm, setDm] = useState<{ userId: string; name: string } | null>(null);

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
          <EnrollmentManager courseId={courseId} />
          <CourseAttendanceHistory courseId={courseId} />
        </>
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
