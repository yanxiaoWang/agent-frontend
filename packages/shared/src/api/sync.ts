import { apiClient } from './axios';
import { SyncAccount, SyncLog, ApiResponse, PaginatedResponse } from '../types';

export const syncApi = {
  createAccount: async (data: Omit<SyncAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<SyncAccount>> => {
    const response = await apiClient.post('/sync/accounts', data);
    return response.data;
  },

  getAccount: async (id: string): Promise<ApiResponse<SyncAccount>> => {
    const response = await apiClient.get(`/sync/accounts/${id}`);
    return response.data;
  },

  updateAccount: async (id: string, data: Partial<SyncAccount>): Promise<ApiResponse<SyncAccount>> => {
    const response = await apiClient.put(`/sync/accounts/${id}`, data);
    return response.data;
  },

  deleteAccount: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/sync/accounts/${id}`);
    return response.data;
  },

  listAccounts: async (storeId?: string, platform?: string, page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<SyncAccount>>> => {
    const response = await apiClient.get('/sync/accounts', { params: { storeId, platform, page, pageSize } });
    return response.data;
  },

  sync: async (id: string): Promise<ApiResponse<SyncLog>> => {
    const response = await apiClient.post(`/sync/${id}`);
    return response.data;
  },

  syncAll: async (storeId?: string): Promise<ApiResponse<any[]>> => {
    const response = await apiClient.post('/sync/all', storeId ? { storeId } : {});
    return response.data;
  },

  getSyncLogs: async (accountId?: string, page: number = 1, pageSize: number = 20): Promise<ApiResponse<PaginatedResponse<SyncLog>>> => {
    const response = await apiClient.get('/sync/logs', { params: { accountId, page, pageSize } });
    return response.data;
  },

  getSyncLog: async (id: string): Promise<ApiResponse<SyncLog>> => {
    const response = await apiClient.get(`/sync/logs/${id}`);
    return response.data;
  },
};
