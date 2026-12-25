"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Client } from "@stomp/stompjs";
import { MessageCircle, Send, X } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import { AUTH_SESSION_CHANGED_EVENT, extractApiErrorMessage, getStoredAccessToken, getStoredUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatDateTimeVI } from "@/lib/format";
import {
  fetchUnreadNotificationCount,
  markNotificationsReadByCategory,
  NOTIFICATIONS_UPDATED_EVENT,
  notifyNotificationsUpdated,
} from "@/lib/notification-api";
import {
  fetchConversationMessages,
  getOrCreateConversation,
  getWebSocketUrl,
  sendConversationMessageRest,
} from "@/lib/support-api";
import type { ChatMessageResponse, ConversationResponse, UserResponse } from "@/types/api";

export function ChatWidget() {
  const toast = useToast();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<ConversationResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessageResponse[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);
  const clientRef = useRef<Client | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadChatUnread = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setChatUnread(0);
      return;
    }
    try {
      const res = await fetchUnreadNotificationCount(token);
      setChatUnread(res.data?.chatUnreadCount ?? 0);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    const syncUser = () => {
      setUser(getStoredUser());
      void loadChatUnread();
    };
    syncUser();
    window.addEventListener(AUTH_SESSION_CHANGED_EVENT, syncUser);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, loadChatUnread);
    const timer = window.setInterval(() => {
      void loadChatUnread();
    }, 15000);
    return () => {
      window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, syncUser);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, loadChatUnread);
      window.clearInterval(timer);
    };
  }, [open, loadChatUnread]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const initChat = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) return;

    setLoading(true);
    try {
      const convRes = await getOrCreateConversation(token);
      const conv = convRes.data;
      if (!conv) return;
      setConversation(conv);

      const msgRes = await fetchConversationMessages(conv.id, 0, 100, token);
      setMessages(msgRes.data?.items ?? []);

      if (clientRef.current) {
        await clientRef.current.deactivate();
      }

      const client = new Client({
        brokerURL: getWebSocketUrl(),
        reconnectDelay: 4000,
        onConnect: () => {
          setConnected(true);
          client.subscribe(`/topic/conversations/${conv.id}`, (frame) => {
            const incoming = JSON.parse(frame.body) as ChatMessageResponse;
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
          });
        },
        onDisconnect: () => setConnected(false),
        onStompError: () => setConnected(false),
        onWebSocketClose: () => setConnected(false),
      });

      client.activate();
      clientRef.current = client;
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể mở hội thoại",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (open && user && user.role !== "ADMIN") {
      void initChat();
      const token = getStoredAccessToken();
      if (token) {
        void markNotificationsReadByCategory("CHAT", token)
          .then(() => {
            setChatUnread(0);
            notifyNotificationsUpdated();
          })
          .catch(() => {});
      }
    }
    return () => {
      if (!open && clientRef.current) {
        void clientRef.current.deactivate();
        clientRef.current = null;
        setConnected(false);
      }
    };
  }, [open, user, initChat]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || !conversation) return;

    setInput("");
    setSending(true);
    try {
      const client = clientRef.current;
      if (client?.connected) {
        client.publish({
          destination: "/app/chat.send",
          body: JSON.stringify({ conversationId: conversation.id, content }),
        });
      } else {
        const token = getStoredAccessToken();
        const response = await sendConversationMessageRest(conversation.id, content, token);
        const sent = response.data;
        if (sent) {
          setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
        }
      }
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Gửi tin nhắn thất bại",
        description: extractApiErrorMessage(err),
      });
      setInput(content);
    } finally {
      setSending(false);
    }
  }

  // Only show floating customer support widget for logged-in non-ADMIN users
  if (user?.role === "ADMIN") {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="flex h-[460px] w-[340px] sm:w-[370px] flex-col rounded-sm border border-border-strong bg-surface shadow-[var(--shadow-overlay)] animate-[slide-up_180ms_cubic-bezier(0.16,1,0.3,1)]">
          <div className="flex items-center justify-between border-b border-border bg-brand-700 px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-5">Hỗ trợ khách hàng</p>
              <p className="text-[11px] text-brand-100">
                {user
                  ? connected
                    ? "● Đã kết nối trực tuyến"
                    : "○ Đang kết nối..."
                  : "Đăng nhập để bắt đầu trò chuyện"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng cửa sổ chat"
              className="inline-flex h-7 w-7 items-center justify-center rounded-xs hover:bg-white/15 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 bg-canvas p-3">
            {!user ? (
              <div className="flex h-full items-center justify-center px-4 text-center text-xs text-ink-muted leading-5">
                Vui lòng bấm <strong className="mx-1 text-ink">Đăng nhập</strong> trên thanh điều hướng để chat với CSKH.
              </div>
            ) : loading ? (
              <div className="flex h-full items-center justify-center text-xs text-ink-muted">
                Đang tải hội thoại...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full items-center justify-center px-4 text-center text-xs text-ink-muted leading-5">
                Xin chào {user.fullName}! Hãy gửi câu hỏi để CSKH hỗ trợ bạn ngay.
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderId === user.id;
                return (
                  <div
                    key={msg.id}
                    className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[82%] rounded-sm border px-3 py-2 text-sm leading-5 break-words",
                        isMine
                          ? "border-brand-700 bg-brand-600 text-white"
                          : "border-border bg-surface text-ink"
                      )}
                    >
                      {!isMine && (
                        <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-brand-700">
                          CSKH · {msg.senderName}
                        </p>
                      )}
                      <p>{msg.content}</p>
                    </div>
                    {msg.createdAt && (
                      <span className="mt-0.5 text-[10px] text-ink-muted">
                        {formatDateTimeVI(msg.createdAt)}
                      </span>
                    )}
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          {user && (
            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border bg-surface p-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập tin nhắn..."
                className="h-9 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-600 focus:outline-none"
              />
              <Button
                type="submit"
                size="icon"
                className="h-9 w-9 shrink-0"
                disabled={!input.trim() || sending || !conversation}
                aria-label="Gửi tin nhắn"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          )}
        </div>
      ) : (
        <Button
          size="lg"
          className="relative h-12 rounded-sm shadow-[var(--shadow-overlay)]"
          leftIcon={<MessageCircle className="h-5 w-5" />}
          onClick={() => setOpen(true)}
        >
          <span>Chat CSKH</span>
          {chatUnread > 0 && (
            <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-bold text-white tabular-nums shadow-sm">
              {chatUnread > 99 ? "99+" : chatUnread}
            </span>
          )}
        </Button>
      )}
    </div>
  );
}
