import { apiClient } from './axios';
import { ChatDto, ApiResponse, PaginatedResponse, ChatMessage, AgentWorkflow, Plan, QuickAction } from '../types';

export const agentApi = {
  chat: async (dto: ChatDto): Promise<ApiResponse<{ content: string; sessionId: string; timestamp: Date; messageType?: string; card?: any }>> => {
    const response = await apiClient.post('/agent/chat', dto);
    return response.data;
  },

  chatStream: async (
    dto: ChatDto, 
    onMessage: (data: any) => void, 
    onError?: (error: any) => void,
    signal?: AbortSignal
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

      const decoder = new TextDecoder();
      let buffer = '';
      let currentEventName: string | null = null;
      let dataLines: string[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trimEnd();

          if (trimmed === '') {
            if (dataLines.length > 0) {
              try {
                const jsonStr = dataLines.join('\n');
                const data = JSON.parse(jsonStr);
                onMessage(data);
              } catch (error) {
                onError?.(error);
              }
              dataLines = [];
              currentEventName = null;
            }
            continue;
          }

          if (trimmed.startsWith('event: ')) {
            currentEventName = trimmed.substring(7).trim();
            continue;
          }

          if (trimmed.startsWith('data: ')) {
            dataLines.push(trimmed.substring(6));
            continue;
          }

          if (trimmed.startsWith('id: ') || trimmed.startsWith('retry: ')) {
            continue;
          }
        }
      }

      if (dataLines.length > 0) {
        try {
          const jsonStr = dataLines.join('\n');
          const data = JSON.parse(jsonStr);
          onMessage(data);
        } catch (error) {
          onError?.(error);
        }
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        onError?.(error);
      }
      throw error;
    }
  },

  getChatSessions: async (): Promise<ApiResponse<any[]>> => {
    const response = await apiClient.get('/agent/sessions');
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

  getQuickActions: async (storeId?: string): Promise<ApiResponse<QuickAction[]>> => {
    if (storeId) {
      const response = await apiClient.get(`/quick-action/store/${storeId}`);
      return response.data;
    }
    const response = await apiClient.get('/quick-action', { params: { page: 1, pageSize: 100 } });
    return response.data;
  },

  createQuickAction: async (data: Omit<QuickAction, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<QuickAction>> => {
    const response = await apiClient.post('/quick-action', data);
    return response.data;
  },

  updateQuickAction: async (id: string, data: Partial<QuickAction>): Promise<ApiResponse<QuickAction>> => {
    const response = await apiClient.put(`/quick-action/${id}`, data);
    return response.data;
  },

  deleteQuickAction: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/quick-action/${id}`);
    return response.data;
  },

  executeQuickAction: async (key: string, storeId?: string, input?: Record<string, any>): Promise<ApiResponse<any>> => {
    const response = await apiClient.post(`/quick-action/execute/${key}`, { storeId, input });
    return response.data;
  },
};
