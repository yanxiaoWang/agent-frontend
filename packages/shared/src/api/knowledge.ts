import { apiClient } from './axios';
import { KnowledgeBase, Document, PromptTemplate, Skill, ApiResponse, PaginatedResponse } from '../types';

export const knowledgeApi = {
  createKnowledgeBase: async (data: Omit<KnowledgeBase, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<KnowledgeBase>> => {
    const response = await apiClient.post('/knowledge', data);
    return response.data;
  },

  getKnowledgeBases: async (page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<KnowledgeBase>>> => {
    const response = await apiClient.get('/knowledge', { params: { page, pageSize } });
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
    const response = await apiClient.get(`/knowledge/${knowledgeBaseId}/search`, { params: { query } });
    return response.data;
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

  deleteDocument: async (documentId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/knowledge/documents/${documentId}`);
    return response.data;
  },

  createPrompt: async (data: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<PromptTemplate>> => {
    const response = await apiClient.post('/prompt', data);
    return response.data;
  },

  getPrompts: async (page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<PromptTemplate>>> => {
    const response = await apiClient.get('/prompt', { params: { page, pageSize } });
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

  getSkills: async (page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<Skill>>> => {
    const response = await apiClient.get('/skill', { params: { page, pageSize } });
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
