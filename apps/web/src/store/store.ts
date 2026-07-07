import { create } from 'zustand';
import { Store } from '@agent/shared';

interface StoreState {
  stores: Store[];
  currentStore: Store | null;
  setStores: (stores: Store[]) => void;
  setCurrentStore: (store: Store) => void;
  loadStores: (storesFromAuth?: Store[]) => void;
  switchStore: (store: Store) => void;
}

export const useStoreStore = create<StoreState>((set) => ({
  stores: [],
  currentStore: null,
  
  setStores: (stores) => set({ stores }),
  
  setCurrentStore: (store) => {
    localStorage.setItem('currentStoreId', store.id);
    set({ currentStore: store });
  },
  
  loadStores: (storesFromAuth) => {
    const storedStoreId = localStorage.getItem('currentStoreId');
    const stores = storesFromAuth || [];
    
    let currentStore = stores[0] || null;
    if (storedStoreId) {
      const found = stores.find(s => s.id === storedStoreId);
      if (found) {
        currentStore = found;
      }
    }
    
    set({ stores, currentStore });
  },
  
  switchStore: (store) => {
    localStorage.setItem('currentStoreId', store.id);
    set({ currentStore: store });
  },
}));