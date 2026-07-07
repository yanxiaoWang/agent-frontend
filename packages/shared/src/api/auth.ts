import { apiClient } from './axios';
import { LoginDto, RegisterDto, User, ApiResponse } from '../types';

export const authApi = {
  login: async (dto: LoginDto): Promise<ApiResponse<{ access_token: string; refresh_token: string; expiresIn: number; user: User }>> => {
    const response = await apiClient.post('/auth/login', dto);
    return response.data;
  },

  register: async (dto: RegisterDto): Promise<ApiResponse<User>> => {
    const response = await apiClient.post('/auth/register', dto);
    return response.data;
  },

  refreshToken: async (refreshToken: string): Promise<ApiResponse<{ access_token: string; refresh_token: string; expiresIn: number }>> => {
    const response = await apiClient.post('/auth/refresh', { refreshToken });
    return response.data;
  },

  logout: async (): Promise<ApiResponse<void>> => {
    const response = await apiClient.post('/auth/logout');
    return response.data;
  },

  getProfile: async (): Promise<ApiResponse<User>> => {
    const response = await apiClient.get('/auth/profile');
    return response.data;
  },
};
