import { apiClient } from './axios';
import {
  KnowledgeBase,
  Document,
  PromptTemplate,
  Skill,
  ApiResponse,
  PaginatedResponse,
  KnowledgeQueryParams,
  StoreResourceQueryParams,
  RagSearchParams,
  RagDebugResponse,
} from '../types';
import { buildRagDebugFromSearch, normalizeRagDebugResponse } from '../utils/rag';

export const knowledgeApi = {
  createKnowledgeBase: async (data: Omit<KnowledgeBase, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<KnowledgeBase>> => {
    const response = await apiClient.post('/knowledge', data);
    return response.data;
  },

  getKnowledgeBases: async (params: KnowledgeQueryParams): Promise<ApiResponse<PaginatedResponse<KnowledgeBase>>> => {
    const { userId, storeId, page = 1, pageSize = 20 } = params;
    const response = await apiClient.get('/knowledge', {
      params: { userId, storeId, page, pageSize },
    });
    return response.data;
  },

  getKnowledgeBase: async (id: string): Promise<ApiResponse<KnowledgeBase>> => {
    const response = await apiClient.get(`/knowledge/${id}`);
    return response.data;
  },

  updateKnowledgeBase: async (id: string, data: Partial<KnowledgeBase>): Promise<ApiResponse<KnowledgeBase>> => {
    const response = await apiClient.put(`/knowledge/${id}`, data);
    return response.data;
  },

  deleteKnowledgeBase: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/knowledge/${id}`);
    return response.data;
  },

  addDocument: async (knowledgeBaseId: string, data: { title: string; content: string; sourceUrl?: string }): Promise<ApiResponse<Document>> => {
    const response = await apiClient.post(`/knowledge/${knowledgeBaseId}/documents`, data);
    return response.data;
  },

  getDocuments: async (knowledgeBaseId: string, page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<Document>>> => {
    const response = await apiClient.get(`/knowledge/${knowledgeBaseId}/documents`, { params: { page, pageSize } });
    return response.data;
  },

  searchDocuments: async (knowledgeBaseId: string, query: string): Promise<ApiResponse<Document[]>> => {
    const response = await apiClient.get('/retrieval/search', { params: { knowledgeBaseId, query } });
    return response.data;
  },

  /**
   * RAG 全链路调试接口
   * 后端约定：POST /retrieval/:id/debug
   * 不可用时自动降级为 search + 前端模拟 pipeline
   */
  ragDebug: async (params: RagSearchParams): Promise<ApiResponse<RagDebugResponse>> => {
    const {
      knowledgeBaseId, query, topK = 6, scoreThreshold = 0,
      maxToken = 3500, enableRerank = true, rerankThreshold, enableMapReduce = false,
      userId, storeId,
    } = params;
    try {
      const response = await apiClient.post(`/retrieval/${knowledgeBaseId}/debug`, {
        query, topK, scoreThreshold, maxToken, enableRerank, rerankThreshold, enableMapReduce, userId, storeId,
      });
      const payload = response.data?.data ?? response.data;
      const normalized = normalizeRagDebugResponse(payload, params);
      if (normalized) {
        return { success: true, code: 0, message: 'ok', data: normalized };
      }
    } catch {
      // 降级到 search 接口
    }

    const searchRes = await apiClient.get('/retrieval/search', {
      params: { knowledgeBaseId, query, topK, scoreThreshold },
    });
    const searchData = searchRes.data?.data ?? searchRes.data;
    const documents: Document[] = Array.isArray(searchData)
      ? searchData
      : Array.isArray(searchData?.data)
        ? searchData.data
        : [];

    return {
      success: true,
      code: 0,
      message: 'fallback',
      data: buildRagDebugFromSearch(params, documents),
    };
  },

  uploadDocuments: async (knowledgeBaseId: string, files: File[]): Promise<ApiResponse<{ documents: Document[]; message: string }>> => {
    const formData = new FormData();
    files.forEach(file => {
      const blob = file.slice(0, file.size, file.type);
      const encodedName = encodeURIComponent(file.name);
      const renamedFile = new File([blob], encodedName, { type: file.type });
      formData.append('files', renamedFile);
    });
    const response = await apiClient.post(`/knowledge/${knowledgeBaseId}/documents/upload`, formData, {
      headers: { 'Content-Type': undefined },
    });
    return response.data;
  },

  importFromUrl: async (knowledgeBaseId: string, url: string): Promise<ApiResponse<{ document: Document; message: string }>> => {
    const response = await apiClient.post(`/knowledge/${knowledgeBaseId}/documents/import-url`, { url });
    return response.data;
  },

  getTaskStatus: async (documentId: string): Promise<ApiResponse<{
    documentId: string;
    status: string;
    progress: number;
    step: string;
    message: string;
    createdAt: Date;
    updatedAt: Date;
  }>> => {
    const response = await apiClient.get(`/knowledge/tasks/${documentId}/status`);
    return response.data;
  },

  deleteDocument: async (knowledgeBaseId: string, documentId: string): Promise<ApiResponse<void>> => {
    try {
      const response = await apiClient.delete(`/knowledge/${knowledgeBaseId}/documents/${documentId}`);
      return response.data;
    } catch {
      const response = await apiClient.delete(`/knowledge/documents/${documentId}`);
      return response.data;
    }
  },

  createPrompt: async (data: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<PromptTemplate>> => {
    const response = await apiClient.post('/prompt', data);
    return response.data;
  },

  getPrompts: async (params: StoreResourceQueryParams): Promise<ApiResponse<PaginatedResponse<PromptTemplate>>> => {
    const { userId, storeId, page = 1, pageSize = 20 } = params;
    const response = await apiClient.get('/prompt', { params: { userId, storeId, page, pageSize } });
    return response.data;
  },

  getPrompt: async (id: string): Promise<ApiResponse<PromptTemplate>> => {
    const response = await apiClient.get(`/prompt/${id}`);
    return response.data;
  },

  updatePrompt: async (id: string, data: Partial<PromptTemplate>): Promise<ApiResponse<PromptTemplate>> => {
    const response = await apiClient.put(`/prompt/${id}`, data);
    return response.data;
  },

  deletePrompt: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/prompt/${id}`);
    return response.data;
  },

  createSkill: async (data: Omit<Skill, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Skill>> => {
    const response = await apiClient.post('/skill', data);
    return response.data;
  },

  getSkills: async (params: StoreResourceQueryParams): Promise<ApiResponse<PaginatedResponse<Skill>>> => {
    const { userId, storeId, page = 1, pageSize = 20 } = params;
    const response = await apiClient.get('/skill', { params: { userId, storeId, page, pageSize } });
    return response.data;
  },

  getSkill: async (id: string): Promise<ApiResponse<Skill>> => {
    const response = await apiClient.get(`/skill/${id}`);
    return response.data;
  },

  updateSkill: async (id: string, data: Partial<Skill>): Promise<ApiResponse<Skill>> => {
    const response = await apiClient.put(`/skill/${id}`, data);
    return response.data;
  },

  deleteSkill: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/skill/${id}`);
    return response.data;
  },
};
