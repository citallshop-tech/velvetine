"use client";

import { useState } from "react";
import { ChatThread } from "@/components/ChatThread";
import { DirectMessagePanel } from "@/components/DirectMessagePanel";

interface Message {
  id: string;
  content: string | null;
  imageUrl: string | null;
  senderId: string;
  senderName: string;
  createdAt: string;
}

// NY 2026-12-03 - liten sammanhållande klientkomponent: gruppchatten
// (ChatThread) kan be om att öppna ett privat samtal (DirectMessagePanel)
// med en specifik person. Själva sidan (matches/[matchId]/page.tsx) är
// en server-komponent och kan inte hålla den här typen av UI-state.
export function CourseCommunication({
  courseId,
  currentUserId,
  initialMessages,
}: {
  courseId: string;
  currentUserId: string;
  initialMessages: Message[];
}) {
  const [dm, setDm] = useState<{ userId: string; name: string } | null>(null);

  return (
    <>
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
