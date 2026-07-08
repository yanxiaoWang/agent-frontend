import { create } from 'zustand';
import { User, Store } from '@agent/shared';
import { useStoreStore } from './store';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  stores: Store[];
  /** stores 未传时保留已有门店列表（如 getProfile 刷新用户信息） */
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

const syncStoresToGlobal = (stores: Store[]) => {
  useStoreStore.getState().loadStores(stores);
};

export const useAuthStore = create<AuthState>((set, get) => ({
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
    if (stores.length > 0) {
      syncStoresToGlobal(stores);
    }
  },
  
  login: (user, accessToken, refreshToken, stores) => {
    const nextStores = stores !== undefined ? stores : get().stores;
    setStorageItem('accessToken', accessToken);
    setStorageItem('refreshToken', refreshToken);
    setStorageItem('stores', JSON.stringify(nextStores));
    set({ user, accessToken, refreshToken, isAuthenticated: true, stores: nextStores });
    syncStoresToGlobal(nextStores);
  },
  
  logout: () => {
    removeStorageItem('accessToken');
    removeStorageItem('refreshToken');
    removeStorageItem('stores');
    localStorage.removeItem('currentStoreId');
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, stores: [] });
    useStoreStore.getState().loadStores([]);
  },
  
  setUser: (user) => set({ user }),
  
  setStores: (stores) => {
    setStorageItem('stores', JSON.stringify(stores));
    set({ stores });
    syncStoresToGlobal(stores);
  },
}));
