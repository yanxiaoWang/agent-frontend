import { apiClient } from './axios';
import { ComputerSession, Operation, SessionStatus, OperationType, ApiResponse, PaginatedResponse } from '../types';

export const computerApi = {
  createSession: async (data: { userId: string; storeId?: string }): Promise<ApiResponse<ComputerSession>> => {
    const response = await apiClient.post('/computer/sessions', data);
    return response.data;
  },

  getSession: async (id: string): Promise<ApiResponse<ComputerSession>> => {
    const response = await apiClient.get(`/computer/sessions/${id}`);
    return response.data;
  },

  updateSessionStatus: async (id: string, status: SessionStatus): Promise<ApiResponse<ComputerSession>> => {
    const response = await apiClient.put(`/computer/sessions/${id}/status`, { status });
    return response.data;
  },

  deleteSession: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/computer/sessions/${id}`);
    return response.data;
  },

  listSessions: async (userId?: string, storeId?: string, page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<ComputerSession>>> => {
    const response = await apiClient.get('/computer/sessions', { params: { userId, storeId, page, pageSize } });
    return response.data;
  },

  executeOperation: async (data: { sessionId: string; type: OperationType; data: Record<string, any> }): Promise<ApiResponse<Operation>> => {
    const response = await apiClient.post('/computer/operations', data);
    return response.data;
  },

  getOperation: async (id: string): Promise<ApiResponse<Operation>> => {
    const response = await apiClient.get(`/computer/operations/${id}`);
    return response.data;
  },

  getOperations: async (sessionId: string, page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<Operation>>> => {
    const response = await apiClient.get(`/computer/sessions/${sessionId}/operations`, { params: { page, pageSize } });
    return response.data;
  },
};
