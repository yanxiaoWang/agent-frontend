import { create } from 'zustand';
import { User, Store } from '@agent/shared';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  stores: Store[];
  login: (user: User, accessToken: string, refreshToken: string, stores?: Store[]) => void;
  logout: () => void;
  setUser: (user: User) => void;
  setStores: (stores: Store[]) => void;
  initializeTokens: () => void;
}

const getStorageItem = (key: string): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(key);
  }
  return null;
};

const setStorageItem = (key: string, value: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, value);
  }
};

const removeStorageItem = (key: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(key);
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  stores: [],
  
  initializeTokens: () => {
    const accessToken = getStorageItem('accessToken');
    const refreshToken = getStorageItem('refreshToken');
    const storesStr = getStorageItem('stores');
    const stores = storesStr ? JSON.parse(storesStr) : [];
    set({ 
      accessToken, 
      refreshToken, 
      isAuthenticated: !!accessToken,
      stores,
    });
  },
  
  login: (user, accessToken, refreshToken, stores = []) => {
    setStorageItem('accessToken', accessToken);
    setStorageItem('refreshToken', refreshToken);
    setStorageItem('stores', JSON.stringify(stores));
    set({ user, accessToken, refreshToken, isAuthenticated: true, stores });
  },
  
  logout: () => {
    removeStorageItem('accessToken');
    removeStorageItem('refreshToken');
    removeStorageItem('stores');
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, stores: [] });
  },
  
  setUser: (user) => set({ user }),
  
  setStores: (stores) => {
    setStorageItem('stores', JSON.stringify(stores));
    set({ stores });
  },
}));
