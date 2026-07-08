import { apiClient } from './axios';
import {
  ApiResponse,
  CreateQuickActionDto,
  QuickAction,
  QuickActionBundle,
  QuickActionGroup,
  QuickActionQueryParams,
  ReorderQuickActionsDto,
  SaveQuickActionPreferenceDto,
  UpdateQuickActionDto,
  UserQuickActionPreference,
} from '../types';
import { normalizeQuickActionBundle, normalizeQuickActionList } from '../utils/quick-action';

/**
 * 聊天快速按钮 API
 *
 * 后端 quick-action.service.ts 需支持：
 * - CRUD：增删改按钮配置（含 message / presetQuestions / badgeSource）
 * - GET bundle：actions + groups + preferences + badgeCount
 * - preferences：用户隐藏/排序/折叠分组
 * - reorder：门店级默认排序
 */
export const quickActionApi = {
  /** 获取完整 bundle（按钮 + 分组 + 用户偏好 + 角标） */
  getBundle: async (params: QuickActionQueryParams): Promise<ApiResponse<QuickActionBundle>> => {
    const { storeId, userId, includeBadges = true, includeGroups = true, includePreferences = true } = params;
    try {
      if (storeId) {
        const response = await apiClient.get(`/quick-action/store/${storeId}/bundle`, {
          params: { userId, includeBadges, includeGroups, includePreferences },
        });
        const payload = response.data?.data ?? response.data;
        return { success: true, code: 0, message: 'ok', data: normalizeQuickActionBundle(payload) };
      }
    } catch {
      // 降级旧接口
    }

    const response = await apiClient.get('/quick-action', {
      params: { page: 1, pageSize: 100, storeId, userId, includeBadges, includeGroups, includePreferences },
    });
    const payload = response.data?.data ?? response.data;
    return { success: true, code: 0, message: 'ok', data: normalizeQuickActionBundle(payload) };
  },

  getQuickActions: async (storeId?: string, params?: Omit<QuickActionQueryParams, 'storeId'>): Promise<ApiResponse<QuickAction[]>> => {
    if (storeId) {
      const response = await apiClient.get(`/quick-action/store/${storeId}`, {
        params: { ...params, includeBadges: params?.includeBadges ?? true },
      });
      const payload = response.data?.data ?? response.data;
      return { success: true, code: 0, message: 'ok', data: normalizeQuickActionList(payload) };
    }
    const response = await apiClient.get('/quick-action', { params: { page: 1, pageSize: 100, ...params } });
    const payload = response.data?.data ?? response.data;
    return { success: true, code: 0, message: 'ok', data: normalizeQuickActionList(payload) };
  },

  getGroups: async (storeId?: string): Promise<ApiResponse<QuickActionGroup[]>> => {
    const response = await apiClient.get('/quick-action/groups', { params: { storeId } });
    const payload = response.data?.data ?? response.data;
    return { success: true, code: 0, message: 'ok', data: Array.isArray(payload) ? payload : (payload?.data ?? []) };
  },

  getPreferences: async (userId: string, storeId?: string): Promise<ApiResponse<UserQuickActionPreference>> => {
    const response = await apiClient.get('/quick-action/preferences', { params: { userId, storeId } });
    return response.data;
  },

  savePreferences: async (data: SaveQuickActionPreferenceDto): Promise<ApiResponse<UserQuickActionPreference>> => {
    const response = await apiClient.put('/quick-action/preferences', data);
    return response.data;
  },

  createQuickAction: async (data: CreateQuickActionDto): Promise<ApiResponse<QuickAction>> => {
    const response = await apiClient.post('/quick-action', data);
    return response.data;
  },

  updateQuickAction: async (id: string, data: UpdateQuickActionDto): Promise<ApiResponse<QuickAction>> => {
    const response = await apiClient.put(`/quick-action/${id}`, data);
    return response.data;
  },

  deleteQuickAction: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/quick-action/${id}`);
    return response.data;
  },

  reorderQuickActions: async (data: ReorderQuickActionsDto): Promise<ApiResponse<QuickAction[]>> => {
    const response = await apiClient.post('/quick-action/reorder', data);
    const payload = response.data?.data ?? response.data;
    return { ...response.data, data: normalizeQuickActionList(payload) };
  },

  executeQuickAction: async (
    key: string,
    storeId?: string,
    input?: Record<string, unknown>,
  ): Promise<ApiResponse<unknown>> => {
    const response = await apiClient.post(`/quick-action/execute/${key}`, { storeId, input });
    return response.data;
  },
};
