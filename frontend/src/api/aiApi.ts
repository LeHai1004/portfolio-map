import { api } from "./client";
import type { ProjectType } from "./projectsApi";

export type AiChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

export type AiSearchRequest = {
  query: string;
};

export type AiSearchResponse = {
  keyword: string;
  types: ProjectType[];
  tagIds: number[];
  universityId: number | null;
};

export type AiChatRequest = {
  message: string;
  history: AiChatHistoryItem[];
};

export type AiChatResponse = {
  reply: string;
  recommendations: {
    projectId: number;
    title: string;
    type: string;
    reason: string;
  }[];
};

export async function searchWithAi(query: string): Promise<AiSearchResponse> {
  const response = await api.post<AiSearchResponse>(
    "/api/ai/search",
    { query: query.trim() } satisfies AiSearchRequest,
  );
  return response.data;
}

export async function sendChat(
  message: string,
  history: AiChatHistoryItem[],
  signal?: AbortSignal,
): Promise<AiChatResponse> {
  const recentHistory = history.slice(-6).map(({ role, content }) => ({
    role,
    content: content.slice(0, 2000),
  }));
  const response = await api.post<AiChatResponse>(
    "/api/ai/chat",
    { message, history: recentHistory } satisfies AiChatRequest,
    { signal },
  );
  return response.data;
}
