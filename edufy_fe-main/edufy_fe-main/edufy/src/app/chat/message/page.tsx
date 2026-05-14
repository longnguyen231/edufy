"use client";

import Image from "next/image"
import { useEffect, useState } from "react";
import { useWebSocket } from "@/src/context/WebSocketContext";
import { useAuth } from "@/src/hook/useAuth";
import useConfirm from "@/src/hook/useConfirm";
import messageService from "@/src/service/message";
export interface ChatMessage {
  id?: string;
  from: string
  to: string
  text?: string
  attachments?: string[]
  deleted?: boolean
}

const normalizeUsername = (value?: string | null) => (typeof value === "string" ? value.trim().toLowerCase() : "");
const normalizeText = (value?: string | null) => (typeof value === "string" ? value.trim() : "");
const attachmentsAreEqual = (first?: string[], second?: string[]) => {
  const safeFirst = Array.isArray(first) ? first : [];
  const safeSecond = Array.isArray(second) ? second : [];
  if (safeFirst.length !== safeSecond.length) {
    return false;
  }
  return safeFirst.every((item, index) => item === safeSecond[index]);
};

export default function ChatPage() {
  const { user } = useAuth();
  const { connected, subscribe, send } = useWebSocket();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [receiver, setReceiver] = useState<string>("");
  const [input, setInput] = useState<string>("");
  const [recallingId, setRecallingId] = useState<string | null>(null);
  const confirm = useConfirm();
  useEffect(() => {
    if (!connected) {
      return () => {}
    }

    const handleIncoming = (msg: ChatMessage) => {
      const rawPayload = (typeof msg === "object" && msg !== null ? (msg as unknown) : {}) as Record<string, unknown>;
      const rawDeleted = rawPayload?.deleted ?? rawPayload?.isDeleted ?? rawPayload?.is_deleted;
      const isDeleted = rawDeleted === true || rawDeleted === "true";

      const sanitizedAttachments = Array.isArray(msg.attachments)
        ? msg.attachments.filter((url): url is string => typeof url === "string" && url.trim().length > 0)
        : [];

      const sanitizedMessage: ChatMessage = {
        ...msg,
        id:
          typeof msg.id === "number"
            ? String(msg.id)
            : typeof msg.id === "string" && msg.id.trim().length > 0
              ? msg.id.trim()
              : undefined,
        from: msg.from?.trim() ?? "",
        to: msg.to?.trim() ?? "",
        text: isDeleted ? undefined : msg.text?.trim(),
        attachments: isDeleted ? [] : sanitizedAttachments,
        deleted: isDeleted,
      };

      if (isDeleted) {
        console.log("💬 WS thu hồi tin nhắn (demo)", {
          rawId: sanitizedMessage.id,
          from: sanitizedMessage.from,
          to: sanitizedMessage.to,
          createdAt: rawPayload?.createdAt,
          timestamp: rawPayload?.timestamp,
          deleted: isDeleted,
          rawPayload: msg,
        });
      }

      const currentUsername = normalizeUsername(user?.username);
      const normalizedSender = normalizeUsername(sanitizedMessage.from);
      const normalizedReceiver = normalizeUsername(sanitizedMessage.to);

      setMessages((previous) => {
        if (currentUsername && currentUsername === normalizedSender) {
          const pendingIndex = previous.findIndex(
            (item) =>
              !item.id &&
              normalizeUsername(item.from) === normalizedSender &&
              normalizeUsername(item.to) === normalizedReceiver &&
              normalizeText(item.text) === normalizeText(sanitizedMessage.text) &&
              attachmentsAreEqual(item.attachments, sanitizedAttachments),
          );

          if (pendingIndex !== -1) {
            const next = [...previous];
            next[pendingIndex] = { ...next[pendingIndex], ...sanitizedMessage };
            return next;
          }
        }

        return [...previous, sanitizedMessage];
      });
    };

    const topics = ["/user/queue/messages", "/user/topic/message", "/user/topic/messages"];
    const unsubscribers = topics.map((topic) => subscribe<ChatMessage>(topic, handleIncoming));

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [connected, subscribe, user?.username]);
  const sendPrivateMessage = () => {
    const trimmed = input.trim();
    if (!receiver || !trimmed) return;

    const msg: ChatMessage = {
      from: user?.username ?? "",
      to: receiver,
      text: trimmed,
      attachments: [],
    };

    send<ChatMessage>("/app/private-message", msg);
    setMessages((prev) => [...prev, msg]);
    setInput("");
  };

  if (!connected) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-600">Đang kết nối tới server chat...</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center h-screen bg-gray-100">
      <div className="bg-white rounded-2xl shadow-lg w-[500px] h-[600px] flex flex-col">
        <div className="p-4 border-b bg-blue-500 text-white rounded-t-2xl">
          <h2 className="text-xl font-semibold">Xin chào {user?.username}</h2>
        </div>
        <div className="flex-1 p-4 overflow-y-auto space-y-2">
          {messages.map((m, i) => (
            <div
              key={m.id ?? `${m.from}-${i}`}
              className={`flex ${m.from === user?.username ? "justify-end" : "justify-start"
                }`}
            >
              <div
                className={`max-w-xs rounded-lg bg-gray-200 p-2 text-gray-800 ${m.from === user?.username ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-800"
                  }`}
              >
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{m.from}</p>
                  {m.from === user?.username && !m.deleted ? (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!m.id) {
                          await confirm({
                            type: "info",
                            title: "Không thể thu hồi",
                            message: "Tin nhắn đang được đồng bộ. Vui lòng thử lại sau.",
                            confirmText: "Đóng",
                            showCancel: false,
                          });
                          return;
                        }

                        const result = await confirm({
                          type: "delete",
                          title: "Thu hồi tin nhắn",
                          message: "Bạn có chắc muốn thu hồi tin nhắn này?",
                          confirmText: "Thu hồi",
                          cancelText: "Hủy",
                          onConfirm: async () => {
                            setRecallingId(m.id as string);
                            try {
                              await messageService.recallMessage(m.id as string);
                              setMessages((prev) =>
                                prev.map((item) =>
                                  item.id === m.id
                                    ? { ...item, deleted: true, text: undefined, attachments: [] }
                                    : item,
                                ),
                              );
                            } finally {
                              setRecallingId(null);
                            }
                          },
                        });

                        if (result.error) {
                          await confirm({
                            type: "warning",
                            title: "Thu hồi thất bại",
                            message:
                              result.error instanceof Error
                                ? result.error.message
                                : "Thu hồi tin nhắn thất bại. Vui lòng thử lại.",
                            confirmText: "Đóng",
                            showCancel: false,
                          });
                        }
                      }}
                      disabled={!m.id || recallingId === m.id}
                      className="rounded-full px-2 text-xs font-semibold text-white/80 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {recallingId === m.id ? "..." : "···"}
                    </button>
                  ) : null}
                </div>
                {m.deleted ? (
                  <p className="mt-1 text-sm italic text-white/80">Tin nhắn này đã được thu hồi.</p>
                ) : (
                  <>
                    {m.text ? <p className="mt-1 whitespace-pre-line text-sm">{m.text}</p> : null}
                    {m.attachments && m.attachments.length > 0 ? (
                      <div className="mt-2 grid gap-2">
                        {m.attachments.map((image, index) => (
                          <a
                            key={`${image}-${index}`}
                            href={image}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded-lg border border-white/30"
                          >
                            <Image
                              src={image}
                              alt={`Đính kèm ${index + 1}`}
                              width={400}
                              height={112}
                              className="h-28 w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 border-t flex flex-col gap-2">
          <input
            value={receiver}
            onChange={(e) => setReceiver(e.target.value)}
            placeholder="Người nhận..."
            className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập tin nhắn..."
              className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  sendPrivateMessage();
                }
              }}
            />
            <button
              onClick={sendPrivateMessage}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition"
            >
              Gửi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
