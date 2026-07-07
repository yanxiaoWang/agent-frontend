import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse, AxiosRequestConfig } from 'axios';

class ApiClient {
  private instance: AxiosInstance;

  constructor() {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '';
    
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.instance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('accessToken');
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    this.instance.interceptors.response.use(
      (response: AxiosResponse) => {
        const { status, data } = response;
        
        if (data && typeof data === 'object' && !Array.isArray(data) && 'success' in data) {
          return response;
        }
        
        response.data = {
          success: true,
          code: status,
          message: 'success',
          data: data,
        };
        
        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
        
        if (error.response?.data && typeof error.response.data === 'object') {
          const { data } = error.response;
          if (!('success' in data)) {
            error.response.data = {
              success: false,
              code: error.response.status,
              message: data.message || data.error || '请求失败',
              data: null,
            };
          }
        }
        
        return Promise.reject(error);
      }
    );
  }

  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.instance.get<T>(url, config);
  }

  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.instance.post<T>(url, data, config);
  }

  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.instance.put<T>(url, data, config);
  }

  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.instance.delete<T>(url, config);
  }

  getInstance(): AxiosInstance {
    return this.instance;
  }
}

let instance: ApiClient | null = null;

export function getApiClient(): ApiClient {
  if (!instance) {
    instance = new ApiClient();
  }
  return instance;
}

export const apiClient = getApiClient();
