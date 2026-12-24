"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Client, type StompSubscription } from "@stomp/stompjs";
import { MessageSquare, Send, XCircle } from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  EmptyState,
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken, getStoredUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatDateTimeVI } from "@/lib/format";
import {
  closeConversation,
  fetchAllConversations,
  fetchConversationMessages,
  getWebSocketUrl,
  sendConversationMessageRest,
} from "@/lib/support-api";
import type { ChatMessageResponse, ConversationResponse, ConversationStatus } from "@/types/api";

type StatusFilter = "ALL" | ConversationStatus;

const CONVERSATION_STATUS_LABEL: Record<ConversationStatus, string> = {
  OPEN: "Đang mở",
  CLOSED: "Đã đóng",
};

export function AdminSupportConsole() {
  const toast = useToast();
  const [conversations, setConversations] = useState<ConversationResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageResponse[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientRef = useRef<Client | null>(null);
  const roomSubRef = useRef<StompSubscription | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const openCount = conversations.filter((c) => c.status === "OPEN").length;
  const closedCount = conversations.filter((c) => c.status === "CLOSED").length;
  const filteredConversations =
    statusFilter === "ALL"
      ? conversations
      : conversations.filter((c) => c.status === statusFilter);

  const selectedConversation = conversations.find((c) => c.id === selectedId) ?? null;
  const currentUser = getStoredUser();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadConversations = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const token = getStoredAccessToken();
      const response = await fetchAllConversations(token);
      const list = response.data ?? [];
      setConversations(list);
      setSelectedId((prev) => prev ?? list[0]?.id ?? null);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách hội thoại"));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const token = getStoredAccessToken();
    if (!token) return;

    const client = new Client({
      brokerURL: getWebSocketUrl(),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 4000,
      onConnect: () => {
        setConnected(true);
        client.subscribe("/topic/admin/conversations", (frame) => {
          const updated = JSON.parse(frame.body) as ConversationResponse;
          setConversations((prev) => {
            const without = prev.filter((c) => c.id !== updated.id);
            return [updated, ...without];
          });
        });
      },
      onDisconnect: () => setConnected(false),
      onStompError: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
    });

    client.activate();
    clientRef.current = client;

    return () => {
      roomSubRef.current?.unsubscribe();
      void client.deactivate();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    async function loadRoom() {
      setLoadingMessages(true);
      try {
        const token = getStoredAccessToken();
        const response = await fetchConversationMessages(selectedId!, 0, 100, token);
        if (!cancelled) setMessages(response.data?.items ?? []);
      } catch (err) {
        if (!cancelled) {
          toast.push({
            variant: "error",
            title: "Không thể tải tin nhắn",
            description: extractApiErrorMessage(err),
          });
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    }
    void loadRoom();

    roomSubRef.current?.unsubscribe();
    if (clientRef.current?.connected) {
      roomSubRef.current = clientRef.current.subscribe(
        `/topic/conversations/${selectedId}`,
        (frame) => {
          const incoming = JSON.parse(frame.body) as ChatMessageResponse;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      );
    }

    return () => {
      cancelled = true;
    };
  }, [selectedId, connected, toast]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || !selectedConversation || selectedConversation.status === "CLOSED") return;

    setInput("");
    try {
      const client = clientRef.current;
      if (client?.connected) {
        client.publish({
          destination: "/app/chat.send",
          body: JSON.stringify({ conversationId: selectedConversation.id, content }),
        });
      } else {
        const token = getStoredAccessToken();
        const response = await sendConversationMessageRest(selectedConversation.id, content, token);
        const sent = response.data;
        if (sent) {
          setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
        }
      }
    } catch (err) {
      setInput(content);
      toast.push({
        variant: "error",
        title: "Gửi tin nhắn thất bại",
        description: extractApiErrorMessage(err),
      });
    }
  }

  async function handleClose() {
    if (!selectedConversation) return;
    try {
      const token = getStoredAccessToken();
      await closeConversation(selectedConversation.id, token);
      toast.push({ variant: "info", title: "Đã đóng cuộc hội thoại" });
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể đóng hội thoại",
        description: extractApiErrorMessage(err),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Tổng quan", href: "/admin" },
            { label: "Hỗ trợ chat" },
          ]}
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Hỗ trợ chat real-time</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              WebSocket STOMP ·{" "}
              <span className={connected ? "font-medium text-brand-700" : "text-ink-muted"}>
                {connected ? "● Đang kết nối trực tuyến" : "○ Chưa kết nối WebSocket"}
              </span>
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadConversations()}>
            Tải lại
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 min-h-[540px]">
        <Card className="overflow-hidden flex flex-col">
          <div className="space-y-2.5 border-b border-border bg-surface-muted/70 px-4 py-3">
            <div className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-secondary">
              Hội thoại ({filteredConversations.length})
            </div>
            <div className="grid grid-cols-3 gap-1" role="tablist" aria-label="Lọc trạng thái hội thoại">
              {(
                [
                  { value: "ALL", label: "Tất cả", count: conversations.length },
                  { value: "OPEN", label: "Đang mở", count: openCount },
                  { value: "CLOSED", label: "Đã đóng", count: closedCount },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.value)}
                    className={cn(
                      "rounded-xs border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                      active
                        ? "border-brand-700 bg-brand-600 text-white"
                        : "border-border bg-surface text-ink-secondary hover:border-brand-600 hover:text-ink"
                    )}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {loadingList ? (
              <div className="p-4 text-xs text-ink-muted">Đang tải danh sách...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">
                {statusFilter === "OPEN"
                  ? "Không có hội thoại nào đang mở."
                  : statusFilter === "CLOSED"
                    ? "Không có hội thoại nào đã đóng."
                    : "Chưa có khách hàng nào mở hội thoại."}
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const active = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={cn(
                      "w-full px-4 py-3 text-left transition-colors cursor-pointer",
                      active ? "bg-brand-50 border-l-2 border-l-brand-600" : "hover:bg-surface-muted/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink truncate">
                        {conv.customerName}
                      </span>
                      <Badge variant={conv.status === "OPEN" ? "success" : "neutral"}>
                        {CONVERSATION_STATUS_LABEL[conv.status]}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted truncate">{conv.customerEmail}</p>
                    <p className="mt-1 text-xs text-ink-secondary truncate">
                      {conv.lastMessagePreview || "Chưa có tin nhắn"}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2 overflow-hidden flex flex-col min-h-[540px]">
          {!selectedConversation ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
                title="Chọn một cuộc hội thoại"
                description="Chọn khách hàng ở danh sách bên trái để xem lịch sử và trả lời trực tuyến."
              />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-ink truncate">
                      {selectedConversation.customerName}
                    </p>
                    <Badge variant={selectedConversation.status === "OPEN" ? "success" : "neutral"}>
                      {CONVERSATION_STATUS_LABEL[selectedConversation.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted truncate">
                    {selectedConversation.customerEmail}
                  </p>
                </div>
                {selectedConversation.status === "OPEN" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-danger hover:border-danger hover:bg-danger-bg"
                    leftIcon={<XCircle className="h-3.5 w-3.5" />}
                    onClick={() => void handleClose()}
                  >
                    Đóng hội thoại
                  </Button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 bg-canvas p-4">
                {loadingMessages ? (
                  <p className="text-xs text-ink-muted">Đang tải tin nhắn...</p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-ink-muted">Chưa có tin nhắn trong cuộc hội thoại này.</p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === currentUser?.id || msg.senderRole === "ADMIN";
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[75%] rounded-sm border px-3 py-2 text-sm leading-5 break-words",
                            isMine
                              ? "border-brand-700 bg-brand-600 text-white"
                              : "border-border bg-surface text-ink"
                          )}
                        >
                          {!isMine && (
                            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-brand-700">
                              {msg.senderName}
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

              <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border bg-surface p-3">
                <input
                  type="text"
                  disabled={selectedConversation.status === "CLOSED"}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    selectedConversation.status === "CLOSED"
                      ? "Hội thoại đã đóng"
                      : "Nhập phản hồi cho khách hàng..."
                  }
                  className="h-10 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-600 focus:outline-none disabled:bg-surface-muted"
                />
                <Button
                  type="submit"
                  disabled={!input.trim() || selectedConversation.status === "CLOSED"}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  Gửi
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
