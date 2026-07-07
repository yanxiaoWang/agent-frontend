import { create } from 'zustand';
import { ComputerSession, Operation, SessionStatus } from '@agent/shared';

interface ComputerState {
  session: ComputerSession | null;
  status: SessionStatus;
  operations: Operation[];
  isConnecting: boolean;
  setSession: (session: ComputerSession) => void;
  updateStatus: (status: SessionStatus) => void;
  addOperation: (operation: Operation) => void;
  updateOperation: (id: string, updates: Partial<Operation>) => void;
  setConnecting: (connecting: boolean) => void;
  clearSession: () => void;
}

export const useComputerStore = create<ComputerState>((set) => ({
  session: null,
  status: 'CREATED',
  operations: [],
  isConnecting: false,
  
  setSession: (session) => set({ session, status: session.status }),
  
  updateStatus: (status) => set({ status }),
  
  addOperation: (operation) => set((state) => ({ operations: [...state.operations, operation] })),
  
  updateOperation: (id, updates) => set((state) => ({
    operations: state.operations.map((op) => (op.id === id ? { ...op, ...updates } : op)),
  })),
  
  setConnecting: (connecting) => set({ isConnecting: connecting }),
  
  clearSession: () => set({ session: null, status: 'CREATED', operations: [] }),
}));
