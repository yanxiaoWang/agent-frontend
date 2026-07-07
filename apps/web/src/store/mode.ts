import { create } from 'zustand';

type AppMode = 'business' | 'ai';

interface ModeStore {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
}

const STORAGE_KEY = 'app_mode';

const getStoredMode = (): AppMode => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'business' || stored === 'ai') {
      return stored;
    }
  }
  return 'business';
};

export const useModeStore = create<ModeStore>((set) => ({
  mode: getStoredMode(),
  setMode: (mode) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, mode);
    }
    set({ mode });
  },
}));