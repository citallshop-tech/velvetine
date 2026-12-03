"use client";

import { useState, useEffect, FormEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";

const POLL_INTERVAL_MS = 3000;

interface DirectMessage {
  id: string;
  content: string | null;
  imageUrl: string | null;
  senderId: string;
  createdAt: string;
}

// NY 2026-12-03 (på Christoffers begäran) - privat 1-mot-1-chatt inom en
// kurs, separat från gruppchatten. Öppnas som ett overlay-fönster ovanpå
// resten av sidan, stängs och avfyrar onClose. Pollar precis som
// gruppchatten (ChatThread.tsx) - ingen websocket på Vercels serverless-
// funktioner.
export function DirectMessagePanel({
  courseId,
  currentUserId,
  otherUserId,
  otherUserName,
  onClose,
}: {
  courseId: string;
  currentUserId: string;
  otherUserId: string;
  otherUserName: string;
  onClose: () => void;
}) {
  const t = useTranslations("Chat");
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  async function load() {
    const res = await fetch(`/api/matches/${courseId}/direct-messages?with=${otherUserId}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, otherUserId]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    const res = await fetch(`/api/matches/${courseId}/direct-messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientId: otherUserId, content: text }),
    });
    setSending(false);
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      setText("");
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? t("messageSendFailed"));
    }
  }

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 bg-ink/70 flex items-end sm:items-center justify-center">
      <div className="w-full sm:max-w-sm sm:rounded-sm bg-surface border border-border flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <p className="text-ivory font-medium">
            {t("privateWith", { name: otherUserName })}
          </p>
          <button onClick={onClose} aria-label="Close" className="text-ivory-muted hover:text-gold">
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
          {messages.map((m) => {
            const isMine = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                className={`max-w-[85%] px-3 py-2 rounded-sm text-sm ${
                  isMine ? "self-end bg-wine text-ivory" : "self-start bg-surface-raised text-ivory border border-border"
                }`}
              >
                {m.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- external Blob URL
                  <img src={m.imageUrl} alt="" className="max-w-full rounded-sm" />
                ) : (
                  m.content
                )}
              </div>
            );
          })}
          {messages.length === 0 && (
            <p className="text-ivory-muted text-center text-sm py-6">{t("directEmpty")}</p>
          )}
        </div>
        {error && <p className="text-xs text-ivory-muted px-4">{error}</p>}
        <form onSubmit={send} className="flex gap-2 p-3 border-t border-border">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("placeholder")}
            className="flex-1 bg-ink border border-border rounded-sm px-3 py-2 text-sm text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-4 rounded-sm bg-wine text-ivory text-sm hover:bg-wine-bright disabled:opacity-50 transition-colors"
          >
            {t("send")}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
