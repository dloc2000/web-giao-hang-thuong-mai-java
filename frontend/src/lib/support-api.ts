import type {
  ApiResponse,
  ChatMessageResponse,
  ConversationResponse,
  CreateTicketRequest,
  PageResponse,
  TicketResponse,
  TicketStatus,
  UpdateTicketRequest,
} from "@/types/api";
import { apiFetch } from "./api";

export function getWebSocketUrl(): string {
  const explicitWsUrl = process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (explicitWsUrl) {
    return explicitWsUrl;
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";
  if (/^https?:\/\//i.test(apiUrl)) {
    const base = apiUrl.replace(/\/api\/v1\/?$/, "");
    return `${base.replace(/^http/i, "ws")}/ws`;
  }
  if (typeof window !== "undefined") {
    const isLocalHost =
      window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocalHost) {
      return "ws://localhost:8080/ws";
    }
  }
  return "ws://localhost:8080/ws";
}

export function getOrCreateConversation(
  accessToken?: string
): Promise<ApiResponse<ConversationResponse>> {
  return apiFetch<ConversationResponse>("/chat/conversations", {
    method: "POST",
    accessToken,
  });
}

export function fetchAllConversations(
  accessToken?: string
): Promise<ApiResponse<ConversationResponse[]>> {
  return apiFetch<ConversationResponse[]>("/chat/conversations", { accessToken });
}

export function fetchConversationMessages(
  conversationId: string,
  page = 0,
  size = 50,
  accessToken?: string
): Promise<ApiResponse<PageResponse<ChatMessageResponse>>> {
  return apiFetch<PageResponse<ChatMessageResponse>>(
    `/chat/conversations/${conversationId}/messages?page=${page}&size=${size}`,
    { accessToken }
  );
}

export function sendConversationMessageRest(
  conversationId: string,
  content: string,
  accessToken?: string
): Promise<ApiResponse<ChatMessageResponse>> {
  return apiFetch<ChatMessageResponse>(`/chat/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
    accessToken,
  });
}

export function closeConversation(
  conversationId: string,
  accessToken?: string
): Promise<ApiResponse<ConversationResponse>> {
  return apiFetch<ConversationResponse>(`/chat/conversations/${conversationId}/close`, {
    method: "PATCH",
    accessToken,
  });
}

export function createTicket(
  payload: CreateTicketRequest,
  accessToken?: string
): Promise<ApiResponse<TicketResponse>> {
  return apiFetch<TicketResponse>("/tickets", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function fetchMyTickets(
  page = 0,
  size = 10,
  accessToken?: string
): Promise<ApiResponse<PageResponse<TicketResponse>>> {
  return apiFetch<PageResponse<TicketResponse>>(`/tickets/me?page=${page}&size=${size}`, {
    accessToken,
  });
}

export function fetchAllTickets(
  status?: TicketStatus,
  page = 0,
  size = 20,
  accessToken?: string
): Promise<ApiResponse<PageResponse<TicketResponse>>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) params.set("status", status);
  return apiFetch<PageResponse<TicketResponse>>(`/tickets?${params.toString()}`, {
    accessToken,
  });
}

export function updateTicket(
  ticketId: string,
  payload: UpdateTicketRequest,
  accessToken?: string
): Promise<ApiResponse<TicketResponse>> {
  return apiFetch<TicketResponse>(`/tickets/${ticketId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    accessToken,
  });
}
