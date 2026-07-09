import { create } from 'zustand';
import {
  ChatMessage,
  ThinkingData,
  DataSourceCallData,
  ChatStreamEvent,
  BusinessCard,
  MessageType,
  normalizeBusinessCard,
} from '@agent/shared';
import { agentApi } from '@agent/shared';

/**
 * Chat Store — 多会话流式聊天状态管理
 *
 * 核心设计：每个会话拥有独立的流式上下文（sessionStreamMap），
 * 切换会话仅改变 UI 渲染目标，后台流式生成不受影响。
 *
 * 生命周期：startSessionStream → appendStreamChunk → finishSessionStream
 *           手动中断：stopSessionStream
 *           页面关闭：stopAllSessionStreams
 */

const MAX_CONTEXT_TOKENS = 8000;
const TOKEN_PER_CHAR = 0.3;

const estimateTokens = (text: string): number => {
  return Math.floor(text.length * TOKEN_PER_CHAR);
};

function normalizeThinkingData(raw: unknown): ThinkingData | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Record<string, unknown>;
  if (t.step == null && !t.title) return null;
  return {
    step: Number(t.step ?? 0),
    totalSteps: Number(t.totalSteps ?? 1),
    title: String(t.title ?? ''),
    description: String(t.description ?? ''),
    code: t.code ? String(t.code) : undefined,
    file: t.file ? String(t.file) : undefined,
    tags: Array.isArray(t.tags) ? t.tags as string[] : undefined,
    duration: t.duration != null ? Number(t.duration) : undefined,
  };
}

function extractTextContent(data: ChatStreamEvent, payload: unknown): string | undefined {
  if ('content' in data && typeof data.content === 'string' && data.content) {
    return data.content;
  }
  if (typeof payload === 'object' && payload && 'content' in payload) {
    const c = (payload as { content?: string }).content;
    if (c) return c;
  }
  return undefined;
}

const calculateContextTokens = (messages: ChatMessage[]): number => {
  return messages.reduce((total, msg) => {
    const base = estimateTokens(msg.content);
    const toolCalls = msg.toolCalls?.reduce((t, tc) => {
      return t + estimateTokens(JSON.stringify(tc));
    }, 0) || 0;
    return total + base + toolCalls;
  }, 0);
};

/** 会话流式状态：idle 空闲 | generating 生成中 | completed 刚完成 | aborted 已终止 */
export type SessionStreamStatus = 'idle' | 'generating' | 'completed' | 'aborted';

/** 单个会话的流式运行时状态，与 UI 渲染解耦，切换会话时不销毁 */
export interface SessionStreamState {
  isStreaming: boolean;
  /** 分片累积缓冲区，实时追加后端 SSE chunk */
  rawBuffer: string;
  abortController: AbortController;
  /** 占位 AI 消息在 messages 数组中的下标 */
  assistantMessageIndex: number;
}

export interface ChatSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
  storeId?: string;
  messages: ChatMessage[];
  status: SessionStreamStatus;
  thinkingProcess: ThinkingData[];
  dataSourceCalls: DataSourceCallData[];
  workflowProgress: {
    stepIndex: number;
    stepName: string;
    status: 'starting' | 'executing' | 'completed' | 'failed';
    totalSteps: number;
  } | null;
}

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string;
  /** 当前聊天数据隔离的门店 ID */
  scopeStoreId?: string;
  /** 已加载会话列表对应的门店，null 表示尚未加载 */
  sessionsLoadedForStore: string | null;
  isLoadingSessions: boolean;
  hasInitialized: boolean;
  contextUsage: number;
  contextWarning: boolean;
  /** 会话 ID → 流式运行时状态，支持多会话并发生成 */
  sessionStreamMap: Map<string, SessionStreamState>;
  /** 会话历史消息加载状态，防止重复请求 /agent/history/:id */
  sessionMessagesLoadState: Record<string, 'idle' | 'loading' | 'loaded'>;

  addMessage: (message: ChatMessage, sessionId?: string) => void;
  setMessages: (messages: ChatMessage[], sessionId?: string) => void;
  updateMessageStatus: (messageIndex: number, status: ChatMessage['status'], sessionId?: string) => void;
  updateMessageToolCalls: (messageIndex: number, toolCalls: ChatMessage['toolCalls'], sessionId?: string) => void;
  updateMessageContent: (messageIndex: number, content: string, sessionId?: string) => void;
  updateMessageCard: (messageIndex: number, card: BusinessCard, sessionId?: string) => void;
  updateMessageType: (messageIndex: number, messageType: MessageType, sessionId?: string) => void;
  createSession: (storeId?: string) => Promise<string>;
  setScopeStoreId: (storeId?: string) => void;
  switchSession: (sessionId: string) => void;
  deleteSession: (sessionId: string) => Promise<void>;
  updateSessionTitle: (sessionId: string, title: string) => Promise<void>;
  clearCurrentMessages: () => void;
  getCurrentSession: () => ChatSession | undefined;
  loadSessions: (storeId?: string) => Promise<void>;
  loadSessionMessages: (sessionId: string) => Promise<void>;
  getEffectiveMessages: () => ChatMessage[];
  compressContext: () => void;
  updateSessionStatus: (sessionId: string, status: SessionStreamStatus) => void;
  updateThinkingProcess: (sessionId: string, thinkingData: ThinkingData) => void;
  setWorkflowProgress: (sessionId: string, progress: ChatSession['workflowProgress']) => void;
  updateDataSourceCall: (sessionId: string, callData: DataSourceCallData) => void;
  clearStreamingState: (sessionId: string) => void;

  startSessionStream: (sessionId: string, assistantMessageIndex: number) => AbortController;
  appendStreamChunk: (sessionId: string, chunk: string) => void;
  handleStreamEvent: (sessionId: string, data: ChatStreamEvent) => void;
  finishSessionStream: (sessionId: string) => void;
  stopSessionStream: (sessionId: string) => void;
  stopAllSessionStreams: () => void;
  isSessionStreaming: (sessionId: string) => boolean;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  currentSessionId: '',
  scopeStoreId: undefined,
  sessionsLoadedForStore: null,
  isLoadingSessions: false,
  hasInitialized: false,
  contextUsage: 0,
  contextWarning: false,
  sessionStreamMap: new Map(),
  sessionMessagesLoadState: {},

  /** 阶段 1：开启流式，创建 AbortController 并清空缓冲区 状态由 useChatStore 管理，切换会话不会中断后台生成。 */
  startSessionStream: (sessionId, assistantMessageIndex) => {
    const abortController = new AbortController();
    set((state) => {
      const newMap = new Map(state.sessionStreamMap);
      newMap.set(sessionId, {
        isStreaming: true,
        rawBuffer: '',
        abortController,
        assistantMessageIndex,
      });
      return { sessionStreamMap: newMap };
    });
    get().updateSessionStatus(sessionId, 'generating');
    return abortController;
  },

  /** 追加文本分片到 rawBuffer；流式期间不写 sessions，避免整页高频重渲染 */
  appendStreamChunk: (sessionId, chunk) => {
    const stream = get().sessionStreamMap.get(sessionId);
    if (!stream) return;

    const newBuffer = stream.rawBuffer + chunk;
    set((state) => {
      const newMap = new Map(state.sessionStreamMap);
      const current = newMap.get(sessionId);
      if (current) {
        newMap.set(sessionId, { ...current, rawBuffer: newBuffer });
      }
      return { sessionStreamMap: newMap };
    });
  },

  /** 分发 SSE 事件到对应会话的状态字段，兼容 payload 包装和扁平两种格式 */
  handleStreamEvent: (sessionId, data) => {
    const payload = ('payload' in data && data.payload) ? data.payload : data;
    const stream = get().sessionStreamMap.get(sessionId);

    switch (data.type) {
      case 'workflow_progress': {
        const progress = ('progress' in data && data.progress) || payload;
        get().setWorkflowProgress(sessionId, progress as ChatSession['workflowProgress']);
        break;
      }
      case 'thinking': {
        const thinking = normalizeThinkingData(payload) ?? normalizeThinkingData(data);
        if (thinking) {
          get().updateThinkingProcess(sessionId, thinking);
          if (stream) {
            get().updateMessageStatus(stream.assistantMessageIndex, 'thinking', sessionId);
          }
        }
        break;
      }
      case 'data_source_call':
        get().updateDataSourceCall(sessionId, payload as DataSourceCallData);
        break;
      case 'end': {
        const content = extractTextContent(data, payload);
        if (content && stream) {
          const delta = stream.rawBuffer.length >= content.length
            ? ''
            : content.slice(stream.rawBuffer.length);
          if (delta) {
            get().appendStreamChunk(sessionId, delta);
          } else if (!stream.rawBuffer) {
            get().appendStreamChunk(sessionId, content);
          }
        }
        get().setWorkflowProgress(sessionId, null);
        if (stream) {
          get().updateMessageStatus(stream.assistantMessageIndex, 'completed', sessionId);
        }
        break;
      }
      case 'text': {
        const content = extractTextContent(data, payload);
        if (content && stream) {
          const delta = content.startsWith(stream.rawBuffer)
            ? content.slice(stream.rawBuffer.length)
            : content;
          if (delta) {
            get().appendStreamChunk(sessionId, delta);
          }
          get().updateMessageStatus(stream.assistantMessageIndex, 'processing', sessionId);
        }
        break;
      }
      case 'metadata': {
        if (stream && 'messageType' in data && data.messageType) {
          get().updateMessageType(stream.assistantMessageIndex, data.messageType, sessionId);
        }
        break;
      }
      case 'card': {
        const rawCard = ('card' in data && data.card)
          || (typeof payload === 'object' && payload && 'card' in payload
            ? (payload as { card?: unknown }).card
            : undefined);
        const card = normalizeBusinessCard(rawCard);
        if (stream && card) {
          get().updateMessageCard(stream.assistantMessageIndex, card, sessionId);
          get().updateMessageType(stream.assistantMessageIndex, 'mixed', sessionId);
          get().updateMessageStatus(stream.assistantMessageIndex, 'processing', sessionId);
        }
        break;
      }
      case 'error':
        console.error('Stream error event:', ('error' in data && data.error) || payload);
        break;
    }
  },

  /** 阶段 3：流读取完成，将内容写入永久历史并标记 completed */
  finishSessionStream: (sessionId) => {
    const stream = get().sessionStreamMap.get(sessionId);
    if (!stream) return;

    if (stream.rawBuffer) {
      get().updateMessageContent(stream.assistantMessageIndex, stream.rawBuffer, sessionId);
    }

    get().updateMessageStatus(stream.assistantMessageIndex, 'completed', sessionId);

    set((state) => {
      const newMap = new Map(state.sessionStreamMap);
      newMap.delete(sessionId);
      return { sessionStreamMap: newMap };
    });
    get().updateSessionStatus(sessionId, 'completed');
  },

  /** 阶段 4：手动停止生成，abort 后端推理并标记 aborted */
  stopSessionStream: (sessionId) => {
    const stream = get().sessionStreamMap.get(sessionId);
    if (!stream) return;

    stream.abortController.abort();
    get().updateMessageStatus(stream.assistantMessageIndex, 'failed', sessionId);
    get().setWorkflowProgress(sessionId, null);

    set((state) => {
      const newMap = new Map(state.sessionStreamMap);
      newMap.delete(sessionId);
      return { sessionStreamMap: newMap };
    });
    get().updateSessionStatus(sessionId, 'aborted');
  },

  /** 页面完全关闭时批量终止所有进行中的流 */
  stopAllSessionStreams: () => {
    const sessionIds = Array.from(get().sessionStreamMap.keys());
    sessionIds.forEach((sessionId) => {
      get().stopSessionStream(sessionId);
    });
  },

  isSessionStreaming: (sessionId) => {
    return get().sessionStreamMap.has(sessionId);
  },

  updateThinkingProcess: (sessionId, thinkingData) => set((state) => ({
    sessions: state.sessions.map((session) => {
      if (session.id !== sessionId) return session;

      const existingIndex = session.thinkingProcess.findIndex((t) => t.step === thinkingData.step);
      const thinkingProcess = existingIndex >= 0
        ? session.thinkingProcess.map((t, i) => (i === existingIndex ? thinkingData : t))
        : [...session.thinkingProcess, thinkingData].sort((a, b) => a.step - b.step);

      return { ...session, thinkingProcess };
    }),
  })),

  setWorkflowProgress: (sessionId, progress) => set((state) => ({
    sessions: state.sessions.map((session) => {
      if (session.id === sessionId) {
        return { ...session, workflowProgress: progress };
      }
      return session;
    }),
  })),

  updateDataSourceCall: (sessionId, callData) => set((state) => ({
    sessions: state.sessions.map((session) => {
      if (session.id === sessionId) {
        const existingIndex = session.dataSourceCalls.findIndex((c) => c.callId === callData.callId);
        if (existingIndex >= 0) {
          const updatedCalls = [...session.dataSourceCalls];
          updatedCalls[existingIndex] = callData;
          return { ...session, dataSourceCalls: updatedCalls };
        }
        return { ...session, dataSourceCalls: [...session.dataSourceCalls, callData] };
      }
      return session;
    }),
  })),

  clearStreamingState: (sessionId) => set((state) => ({
    sessions: state.sessions.map((session) => {
      if (session.id === sessionId) {
        return {
          ...session,
          thinkingProcess: [],
          dataSourceCalls: [],
          workflowProgress: null,
        };
      }
      return session;
    }),
  })),

  addMessage: (message, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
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

    const currentSession = sessions.find((s) => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;

    return {
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
    };
  }),

  setMessages: (messages, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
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

    const currentSession = sessions.find((s) => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;

    return {
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
    };
  }),

  createSession: async (storeId?: string) => {
    const resolvedStoreId = storeId ?? get().scopeStoreId;

    try {
      const response = await agentApi.createChatSession(resolvedStoreId);
      if (response.success && response.data) {
        const newSession: ChatSession = {
          id: response.data.sessionId,
          title: response.data.title,
          lastMessage: '',
          timestamp: new Date(response.data.createdAt),
          storeId: resolvedStoreId,
          messages: [],
          status: 'idle',
          thinkingProcess: [],
          dataSourceCalls: [],
          workflowProgress: null,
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
      storeId: resolvedStoreId,
      messages: [],
      status: 'idle',
      thinkingProcess: [],
      dataSourceCalls: [],
      workflowProgress: null,
    };

    set((state) => ({
      sessions: [newSession, ...state.sessions],
      currentSessionId: newId,
      contextUsage: 0,
      contextWarning: false,
      sessionMessagesLoadState: { ...state.sessionMessagesLoadState, [newId]: 'loaded' },
    }));

    return newId;
  },

  /** 切换门店作用域：清空当前门店会话列表并重新加载 */
  setScopeStoreId: (storeId?: string) => {
    const loadKey = storeId ?? '';
    const state = get();

    // 仅当该门店数据已加载完成时才跳过，避免初始 undefined === undefined 误判
    if (state.hasInitialized && state.scopeStoreId === storeId && state.sessionsLoadedForStore === loadKey) {
      return;
    }

    set({
      scopeStoreId: storeId,
      sessions: [],
      currentSessionId: '',
      sessionsLoadedForStore: null,
      hasInitialized: false,
      sessionMessagesLoadState: {},
    });

    get().loadSessions(storeId);
  },

  /**
   * 阶段 2：切换活跃会话，仅改变 UI 渲染目标。
   * 不中断后台流式任务；进入会话时清除 completed/aborted 侧边栏标记。
   */
  switchSession: (sessionId) => {
    const state = get();
    const session = state.sessions.find((s) => s.id === sessionId);
    const contextTokens = session ? calculateContextTokens(session.messages) : 0;

    const sessions = state.sessions.map((s) => {
      if (s.id === sessionId && (s.status === 'completed' || s.status === 'aborted')) {
        return { ...s, status: 'idle' as const };
      }
      return s;
    });

    set({
      sessions,
      currentSessionId: sessionId,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
    });

    get().loadSessionMessages(sessionId);
  },

  deleteSession: async (sessionId) => {
    get().stopSessionStream(sessionId);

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

      const newSession = sessions.find((s) => s.id === newCurrentId);
      const contextTokens = newSession ? calculateContextTokens(newSession.messages) : 0;

      const newStreamMap = new Map(state.sessionStreamMap);
      newStreamMap.delete(sessionId);

      const { [sessionId]: _removed, ...restLoadState } = state.sessionMessagesLoadState;

      return {
        sessions,
        currentSessionId: newCurrentId,
        contextUsage: contextTokens,
        contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
        sessionStreamMap: newStreamMap,
        sessionMessagesLoadState: restLoadState,
      };
    });

    const nextId = get().currentSessionId;
    if (nextId) {
      get().loadSessionMessages(nextId);
    }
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

  updateMessageStatus: (messageIndex, status, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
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

  updateMessageToolCalls: (messageIndex, toolCalls, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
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

    const currentSession = sessions.find((s) => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;

    return {
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
    };
  }),

  updateMessageContent: (messageIndex, content, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
        const updatedMessages = [...session.messages];
        if (updatedMessages[messageIndex]) {
          updatedMessages[messageIndex] = {
            ...updatedMessages[messageIndex],
            content,
          };
        }
        const lastMessage = content.slice(0, 50) + (content.length > 50 ? '...' : '');
        return { ...session, messages: updatedMessages, lastMessage };
      }
      return session;
    });

    const currentSession = sessions.find((s) => s.id === state.currentSessionId);
    const contextTokens = currentSession ? calculateContextTokens(currentSession.messages) : 0;

    return {
      sessions,
      contextUsage: contextTokens,
      contextWarning: contextTokens > MAX_CONTEXT_TOKENS * 0.8,
    };
  }),

  updateMessageCard: (messageIndex, card, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
        const updatedMessages = [...session.messages];
        if (updatedMessages[messageIndex]) {
          updatedMessages[messageIndex] = {
            ...updatedMessages[messageIndex],
            card,
          };
        }
        return { ...session, messages: updatedMessages };
      }
      return session;
    });
    return { sessions };
  }),

  updateMessageType: (messageIndex, messageType, sessionId) => set((state) => {
    const targetSessionId = sessionId || state.currentSessionId;
    const sessions = state.sessions.map((session) => {
      if (session.id === targetSessionId) {
        const updatedMessages = [...session.messages];
        if (updatedMessages[messageIndex]) {
          updatedMessages[messageIndex] = {
            ...updatedMessages[messageIndex],
            messageType,
          };
        }
        return { ...session, messages: updatedMessages };
      }
      return session;
    });
    return { sessions };
  }),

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
    const session = state.sessions.find((s) => s.id === state.currentSessionId);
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
    const session = state.sessions.find((s) => s.id === state.currentSessionId);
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

  loadSessions: async (storeId?: string) => {
    if (get().isLoadingSessions) {
      return;
    }

    const resolvedStoreId = storeId ?? get().scopeStoreId;
    const loadKey = resolvedStoreId ?? '';

    if (get().sessionsLoadedForStore === loadKey && get().hasInitialized) {
      return;
    }

    set({ isLoadingSessions: true });

    try {
      const response = await agentApi.getChatSessions(resolvedStoreId);
      if (response.success && response.data && Array.isArray(response.data)) {
        const sessions: ChatSession[] = response.data.map((s: {
          sessionId: string;
          title: string;
          lastMessage?: string;
          storeId?: string;
          createdAt?: string;
          updatedAt?: string;
        }) => ({
          id: s.sessionId,
          title: s.title,
          lastMessage: s.lastMessage || '',
          storeId: s.storeId ?? resolvedStoreId,
          timestamp: new Date(s.createdAt || s.updatedAt || Date.now()),
          messages: [],
          status: 'idle' as const,
          thinkingProcess: [],
          dataSourceCalls: [],
          workflowProgress: null,
        }));

        const uniqueSessions = sessions.reduce((acc, session) => {
          if (!acc.find((item) => item.id === session.id)) {
            acc.push(session);
          }
          return acc;
        }, [] as ChatSession[]);

        set({
          sessions: uniqueSessions,
          sessionsLoadedForStore: loadKey,
          hasInitialized: true,
          scopeStoreId: resolvedStoreId,
          currentSessionId: get().currentSessionId || (uniqueSessions[0]?.id ?? ''),
        });

        const activeId = get().currentSessionId;
        if (activeId) {
          get().loadSessionMessages(activeId);
        }
      } else {
        set({ sessions: [], sessionsLoadedForStore: loadKey, hasInitialized: true, scopeStoreId: resolvedStoreId });
      }
    } catch (error) {
      console.error('Failed to load chat sessions:', error);
      set({ hasInitialized: true, sessionsLoadedForStore: loadKey });
    } finally {
      set({ isLoadingSessions: false });
    }
  },

  /** 从后端拉取历史消息；流式进行中时跳过，避免覆盖正在生成的内容 */
  loadSessionMessages: async (sessionId) => {
    if (!sessionId) return;

    const { sessionMessagesLoadState } = get();
    const loadStatus = sessionMessagesLoadState[sessionId];
    if (loadStatus === 'loading' || loadStatus === 'loaded') {
      return;
    }

    if (get().isSessionStreaming(sessionId)) {
      return;
    }

    set((state) => ({
      sessionMessagesLoadState: { ...state.sessionMessagesLoadState, [sessionId]: 'loading' },
    }));

    try {
      const response = await agentApi.getChatHistory(sessionId);
      if (response.success && response.data && typeof response.data === 'object') {
        const { messages, title } = response.data;
        const messagesArray = Array.isArray(messages) ? messages : [];
        const parsedMessages: ChatMessage[] = messagesArray.map((m: ChatMessage & { card?: unknown }) => {
          const card = m.card ? normalizeBusinessCard(m.card) : undefined;
          return {
            ...m,
            timestamp: new Date(m.timestamp),
            card: card ?? undefined,
          };
        });

        const contextTokens = calculateContextTokens(parsedMessages);

        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === sessionId
              ? { ...session, messages: parsedMessages, title: title || session.title }
              : session
          ),
          contextUsage: state.currentSessionId === sessionId ? contextTokens : state.contextUsage,
          contextWarning: state.currentSessionId === sessionId
            ? contextTokens > MAX_CONTEXT_TOKENS * 0.8
            : state.contextWarning,
          sessionMessagesLoadState: { ...state.sessionMessagesLoadState, [sessionId]: 'loaded' },
        }));
      } else {
        set((state) => ({
          sessionMessagesLoadState: { ...state.sessionMessagesLoadState, [sessionId]: 'loaded' },
        }));
      }
    } catch (error) {
      console.error('Failed to load session messages:', error);
      set((state) => ({
        sessionMessagesLoadState: { ...state.sessionMessagesLoadState, [sessionId]: 'loaded' },
      }));
    }
  },
}));
