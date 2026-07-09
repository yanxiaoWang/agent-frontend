import { apiClient } from './axios';
import { ChatDto, ApiResponse, PaginatedResponse, ChatMessage, AgentWorkflow, Plan, QuickAction, ChatStreamEvent, ChatResponseData } from '../types';
import { quickActionApi } from './quick-action';
import { parseSSEStream } from '../utils/sse';

export const agentApi = {
  /** 非流式聊天，作为流式失败时的降级兜底  */
  chat: async (dto: ChatDto): Promise<ApiResponse<ChatResponseData>> => {
    const response = await apiClient.post('/agent/chat', dto);
    return response.data;
  },

  /**
   * SSE 流式聊天接口
   * 解析 text/event-stream 格式，空行分隔事件，data 行 JSON 解析后回调 onMessage。
   * signal 用于 AbortController 中断推理（用户手动停止或页面关闭）。
   */
  chatStream: async (
    dto: ChatDto,
    onMessage: (data: ChatStreamEvent) => void,
    onError?: (error: unknown) => void,
    signal?: AbortSignal,
  ): Promise<void> => {
    try {
      const baseURL = apiClient.getInstance().defaults.baseURL || '';
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`${baseURL}/agent/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Expires': '0',
          'Accept': 'text/event-stream',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify(dto),
        signal,
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No readable stream');
      }

      await parseSSEStream<ChatStreamEvent>(reader, { onMessage, onError });
    } catch (error: unknown) {
      if (error instanceof Error && error.name !== 'AbortError') {
        onError?.(error);
      }
      throw error;
    }
  },

  getChatSessions: async (storeId?: string): Promise<ApiResponse<any[]>> => {
    const response = await apiClient.get('/agent/sessions', {
      params: storeId ? { storeId } : undefined,
    });
    return response.data;
  },

  createChatSession: async (storeId?: string): Promise<ApiResponse<{ sessionId: string; title: string; createdAt: Date }>> => {
    const response = await apiClient.post('/agent/sessions', storeId ? { storeId } : {});
    return response.data;
  },

  getChatHistory: async (sessionId: string): Promise<ApiResponse<{ sessionId: string; title: string; messages: ChatMessage[] }>> => {
    const response = await apiClient.get(`/agent/history/${sessionId}`);
    return response.data;
  },

  updateChatSession: async (sessionId: string, data: { title?: string; lastMessage?: string }): Promise<ApiResponse<void>> => {
    const response = await apiClient.put(`/agent/sessions/${sessionId}`, data);
    return response.data;
  },

  deleteChatSession: async (sessionId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/agent/sessions/${sessionId}`);
    return response.data;
  },

  clearChatHistory: async (sessionId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/agent/history/${sessionId}`);
    return response.data;
  },

  summarize: async (sessionId: string): Promise<ApiResponse<{ summary: string }>> => {
    const response = await apiClient.get(`/agent/summarize/${sessionId}`);
    return response.data;
  },

  createWorkflow: async (data: Omit<AgentWorkflow, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<AgentWorkflow>> => {
    const response = await apiClient.post('/workflows', data);
    return response.data;
  },

  getWorkflows: async (page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<AgentWorkflow>>> => {
    const response = await apiClient.get('/workflows', { params: { page, pageSize } });
    return response.data;
  },

  getWorkflow: async (id: string): Promise<ApiResponse<AgentWorkflow>> => {
    const response = await apiClient.get(`/workflows/${id}`);
    return response.data;
  },

  updateWorkflow: async (id: string, data: Partial<AgentWorkflow>): Promise<ApiResponse<AgentWorkflow>> => {
    const response = await apiClient.put(`/workflows/${id}`, data);
    return response.data;
  },

  deleteWorkflow: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/workflows/${id}`);
    return response.data;
  },

  executeWorkflow: async (data: { workflowKey: string; input: Record<string, any> }): Promise<ApiResponse<Plan>> => {
    const response = await apiClient.post('/workflows/execute', data);
    return response.data;
  },

  getPlanStatus: async (planId: string): Promise<ApiResponse<Plan>> => {
    const response = await apiClient.get(`/workflows/plan/${planId}`);
    return response.data;
  },

  getQuickActions: (storeId?: string) => quickActionApi.getQuickActions(storeId),
  createQuickAction: quickActionApi.createQuickAction,
  updateQuickAction: quickActionApi.updateQuickAction,
  deleteQuickAction: quickActionApi.deleteQuickAction,
  executeQuickAction: quickActionApi.executeQuickAction,
};
