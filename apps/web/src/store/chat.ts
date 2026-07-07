import { create } from 'zustand';
import { ChatMessage } from '@agent/shared';
import { agentApi } from '@agent/shared';

const MAX_CONTEXT_TOKENS = 8000;
const TOKEN_PER_CHAR = 0.3;

const estimateTokens = (text: string): number => {
  return Math.floor(text.length * TOKEN_PER_CHAR);
};

const calculateContextTokens = (messages: ChatMessage[]): number => {
  return messages.reduce((total, msg) => {
    const base = estimateTokens(msg.content);
    const toolCalls = msg.toolCalls?.reduce((t, tc) => {
      return t + estimateTokens(JSON.stringify(tc));
    }, 0) || 0;
    return total + base + toolCalls;
  }, 0);
};

export interface ChatSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
  messages: ChatMessage[];
  status: 'idle' | 'generating' | 'completed';
}

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string;
  isLoading: boolean;
  isLoadingSessions: boolean;
  hasInitialized: boolean;
  contextUsage: number;
  contextWarning: boolean;
  streamingControllers: Map<string, AbortController>;
  
  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  updateMessageStatus: (messageIndex: number, status: ChatMessage['status']) => void;
  updateMessageToolCalls: (messageIndex: number, toolCalls: ChatMessage['toolCalls']) => void;
  updateMessageContent: (messageIndex: number, content: string) => void;
  createSession: () => Promise<string>;
  switchSession: (sessionId: string) => void;
  deleteSession: (sessionId: string) => Promise<void>;
  updateSessionTitle: (sessionId: string, title: string) => Promise<void>;
  setLoading: (loading: boolean) => void;
  clearCurrentMessages: () => void;
  getCurrentSession: () => ChatSession | undefined;
  loadSessions: () => Promise<void>;
  loadSessionMessages: (sessionId: string) => Promise<void>;
  getEffectiveMessages: () => ChatMessage[];
  compressContext: () => void;
  updateSessionStatus: (sessionId: string, status: 'idle' | 'generating' | 'completed') => void;
  setStreamingController: (sessionId: string, controller: AbortController) => void;
  removeStreamingController: (sessionId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  currentSessionId: '',
  isLoading: false,
  isLoadingSessions: false,
  hasInitialized: false,
  contextUsage: 0,
  contextWarning: false,
  streamingControllers: new Map(),
  
  addMessage: (message) => set((state) => {
    const sessions = state.sessions.map((session) => {
      if (session.id === state.currentSessionId) {
        const updatedMessages = [...session.messages, message];
        const lastMessage = message.content.slice(0, 50) + (message.content.length > 50 ? '...' : '');
        const title = session.messages.length === 0 
          ? message.content.slice(0, 20) + (message.content.length > 20 ? '...' : '')
          : session.title;
        
        return {
          ...session,
          messages: updatedMessages,
          lastMessage,
          timestamp: new Date(),
          title,
        };
      }
      return session;
    });
    
    const currentSession = sessions.find(s => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;
    
    return { 
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8
    };
  }),
  
  setMessages: (messages) => set((state) => {
    const sessions = state.sessions.map((session) => {
      if (session.id === state.currentSessionId) {
        const lastMessage = messages.length > 0 
          ? messages[messages.length - 1].content.slice(0, 50) + (messages[messages.length - 1].content.length > 50 ? '...' : '')
          : '';
        const title = messages.length > 0 
          ? messages[0].content.slice(0, 20) + (messages[0].content.length > 20 ? '...' : '')
          : session.title;
        
        return {
          ...session,
          messages,
          lastMessage,
          timestamp: messages.length > 0 ? new Date(messages[messages.length - 1].timestamp) : new Date(),
          title,
        };
      }
      return session;
    });
    
    const currentSession = sessions.find(s => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;
    
    return { 
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8
    };
  }),
  
  createSession: async () => {
    try {
      const response = await agentApi.createChatSession();
      if (response.success && response.data) {
        const newSession: ChatSession = {
          id: response.data.sessionId,
          title: response.data.title,
          lastMessage: '',
          timestamp: new Date(response.data.createdAt),
          messages: [],
          status: 'idle',
        };
        
        set((state) => ({
          sessions: [newSession, ...state.sessions],
          currentSessionId: newSession.id,
          contextUsage: 0,
          contextWarning: false,
        }));
        
        return newSession.id;
      }
    } catch (error) {
      console.error('Failed to create chat session:', error);
    }
    
    const newId = `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const newSession: ChatSession = {
      id: newId,
      title: '新对话',
      lastMessage: '',
      timestamp: new Date(),
      messages: [],
      status: 'idle',
    };
    
    set((state) => ({
      sessions: [newSession, ...state.sessions],
      currentSessionId: newId,
      contextUsage: 0,
      contextWarning: false,
    }));
    
    return newId;
  },
  
  switchSession: (sessionId) => {
    const state = get();
    const session = state.sessions.find(s => s.id === sessionId);
    const contextTokens = session ? calculateContextTokens(session.messages) : 0;
    
    set({ 
      currentSessionId: sessionId,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8
    });
  },
  
  deleteSession: async (sessionId) => {
    const controller = get().streamingControllers.get(sessionId);
    controller?.abort();
    
    try {
      await agentApi.deleteChatSession(sessionId);
    } catch (error) {
      console.error('Failed to delete chat session:', error);
    }
    
    set((state) => {
      const sessions = state.sessions.filter((s) => s.id !== sessionId);
      let newCurrentId = state.currentSessionId;
      
      if (state.currentSessionId === sessionId) {
        newCurrentId = sessions.length > 0 ? sessions[0].id : '';
      }
      
      const newSession = sessions.find(s => s.id === newCurrentId);
      const contextTokens = newSession ? calculateContextTokens(newSession.messages) : 0;
      
      const newControllers = new Map(state.streamingControllers);
      newControllers.delete(sessionId);
      
      return { 
        sessions, 
        currentSessionId: newCurrentId,
        contextUsage: contextTokens,
        contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
        streamingControllers: newControllers,
      };
    });
  },
  
  updateSessionTitle: async (sessionId, title) => {
    try {
      await agentApi.updateChatSession(sessionId, { title });
    } catch (error) {
      console.error('Failed to update chat session title:', error);
    }
    
    set((state) => ({
      sessions: state.sessions.map((session) => 
        session.id === sessionId ? { ...session, title } : session
      ),
    }));
  },
  
  updateMessageStatus: (messageIndex, status) => set((state) => {
    const sessions = state.sessions.map((session) => {
      if (session.id === state.currentSessionId) {
        const updatedMessages = [...session.messages];
        if (updatedMessages[messageIndex]) {
          updatedMessages[messageIndex] = {
            ...updatedMessages[messageIndex],
            status,
          };
        }
        return { ...session, messages: updatedMessages };
      }
      return session;
    });
    return { sessions };
  }),
  
  updateMessageToolCalls: (messageIndex, toolCalls) => set((state) => {
    const sessions = state.sessions.map((session) => {
      if (session.id === state.currentSessionId) {
        const updatedMessages = [...session.messages];
        if (updatedMessages[messageIndex]) {
          updatedMessages[messageIndex] = {
            ...updatedMessages[messageIndex],
            toolCalls,
          };
        }
        return { ...session, messages: updatedMessages };
      }
      return session;
    });
    
    const currentSession = sessions.find(s => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;
    
    return { 
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8
    };
  }),
  
  updateMessageContent: (messageIndex, content) => set((state) => {
    const sessions = state.sessions.map((session) => {
      if (session.id === state.currentSessionId) {
        const updatedMessages = [...session.messages];
        if (updatedMessages[messageIndex]) {
          updatedMessages[messageIndex] = {
            ...updatedMessages[messageIndex],
            content,
          };
        }
        return { ...session, messages: updatedMessages };
      }
      return session;
    });
    
    const currentSession = sessions.find(s => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;
    
    return { 
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8
    };
  }),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  clearCurrentMessages: () => set((state) => {
    const sessions = state.sessions.map((session) => {
      if (session.id === state.currentSessionId) {
        return {
          ...session,
          messages: [],
          lastMessage: '',
        };
      }
      return session;
    });
    
    return { 
      sessions,
      contextUsage: 0,
      contextWarning: false,
    };
  }),
  
  getCurrentSession: () => {
    const state = get();
    return state.sessions.find((s) => s.id === state.currentSessionId);
  },
  
  getEffectiveMessages: () => {
    const state = get();
    const session = state.sessions.find(s => s.id === state.currentSessionId);
    if (!session) return [];
    
    const messages = session.messages;
    let totalTokens = calculateContextTokens(messages);
    
    if (totalTokens <= MAX_CONTEXT_TOKENS) {
      return messages;
    }
    
    const effectiveMessages: ChatMessage[] = [];
    let currentTokens = 0;
    
    for (let i = messages.length - 1; i >= 0; i--) {
      const msgTokens = estimateTokens(messages[i].content);
      if (currentTokens + msgTokens <= MAX_CONTEXT_TOKENS) {
        effectiveMessages.unshift(messages[i]);
        currentTokens += msgTokens;
      } else {
        break;
      }
    }
    
    return effectiveMessages;
  },
  
  compressContext: () => {
    const state = get();
    const session = state.sessions.find(s => s.id === state.currentSessionId);
    if (!session || session.messages.length <= 5) return;
    
    const lastMessages = session.messages.slice(-5);
    const compressedSummary = `[历史对话已压缩，共 ${session.messages.length - 5} 条消息]`;
    
    const compressedMessage: ChatMessage = {
      role: 'system',
      content: compressedSummary,
      timestamp: session.messages[0].timestamp,
      status: 'completed',
    };
    
    const newMessages = [compressedMessage, ...lastMessages];
    const contextTokens = calculateContextTokens(newMessages);
    
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.currentSessionId
          ? { ...s, messages: newMessages }
          : s
      ),
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
    }));
  },
  
  updateSessionStatus: (sessionId, status) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, status } : s
      ),
    }));
  },
  
  setStreamingController: (sessionId, controller) => {
    set((state) => {
      const newMap = new Map(state.streamingControllers);
      newMap.set(sessionId, controller);
      return { streamingControllers: newMap };
    });
  },
  
  removeStreamingController: (sessionId) => {
    set((state) => {
      const newMap = new Map(state.streamingControllers);
      newMap.delete(sessionId);
      return { streamingControllers: newMap };
    });
  },
  
  loadSessions: async () => {
    if (get().isLoadingSessions) {
      console.log('loadSessions already in progress, skipping');
      return;
    }
    
    const state = get();
    if (state.hasInitialized && state.sessions.length > 0) {
      console.log('loadSessions skipped: already initialized with sessions');
      return;
    }
    
    set({ isLoadingSessions: true });
    
    try {
      const response = await agentApi.getChatSessions();
      console.log('loadSessions response:', response);
      if (response.success && response.data && Array.isArray(response.data)) {
        const sessions: ChatSession[] = response.data.map((s: any) => ({
          id: s.sessionId,
          title: s.title,
          lastMessage: s.lastMessage || '',
          timestamp: new Date(s.createdAt || s.updatedAt),
          messages: [],
          status: 'completed' as const,
        }));
        
        const uniqueSessions = sessions.reduce((acc, session) => {
          if (!acc.find(s => s.id === session.id)) {
            acc.push(session);
          }
          return acc;
        }, [] as ChatSession[]);
        
        console.log('loadSessions sessions count:', sessions.length, 'unique:', uniqueSessions.length);
        
        if (sessions.length !== uniqueSessions.length) {
          console.warn('Duplicate sessions found, removed:', sessions.length - uniqueSessions.length);
        }
        
        if (uniqueSessions.length > 0) {
          set({ sessions: uniqueSessions, hasInitialized: true });
          
          if (!get().currentSessionId) {
            set({ currentSessionId: uniqueSessions[0].id });
          }
        } else {
          set({ hasInitialized: true });
        }
      } else {
        set({ hasInitialized: true });
      }
    } catch (error) {
      console.error('Failed to load chat sessions:', error);
      set({ hasInitialized: true });
    } finally {
      set({ isLoadingSessions: false });
    }
  },
  
  loadSessionMessages: async (sessionId) => {
    try {
      console.log('loadSessionMessages called with sessionId:', sessionId);
      const response = await agentApi.getChatHistory(sessionId);
      console.log('loadSessionMessages response:', response);
      if (response.success && response.data) {
        const { messages, title } = response.data;
        console.log('loadSessionMessages messages count:', (messages || []).length);
        const parsedMessages: ChatMessage[] = (messages || []).map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp),
        }));
        
        const contextTokens = calculateContextTokens(parsedMessages);
        
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === sessionId
              ? { ...session, messages: parsedMessages, title: title || session.title }
              : session
          ),
          contextUsage: contextTokens,
          contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
        }));
      }
    } catch (error) {
      console.error('Failed to load session messages:', error);
    }
  },
}));