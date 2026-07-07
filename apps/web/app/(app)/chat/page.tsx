'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import ChatSidebar from '@/src/components/Chat/ChatSidebar';
import ChatInput from '@/src/components/Chat/ChatInput';
import ChatMessageItem from '@/src/components/Chat/ChatMessageItem';
import { useChatStore } from '@/src/store/chat';
import { useAuthStore } from '@/src/store/auth';
import { useStoreStore } from '@/src/store/store';
import { agentApi, QuickAction, ThinkingData } from '@agent/shared';
import { Bot, X, RefreshCw, Loader2, ChevronDown } from 'lucide-react';
import WorkflowProgress from '@/src/components/Chat/WorkflowProgress';
import ThinkingProcess from '@/src/components/Chat/ThinkingProcess';
import DataSourceMonitor from '@/src/components/Chat/DataSourceMonitor';
import ContextIndicator from '@/src/components/Chat/ContextIndicator';
import { DataSourceCallData } from '@agent/shared';

export default function ChatPage() {
  const {
    sessions,
    currentSessionId,
    isLoading,
    isLoadingSessions,
    hasInitialized,
    addMessage,
    setMessages,
    createSession, 
    switchSession,
    clearCurrentMessages,
    setLoading,
    updateMessageStatus,
    updateMessageContent,
  } = useChatStore();
  
  const { user, stores } = useAuthStore();
  const { currentStore } = useStoreStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [streamContent, setStreamContent] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [quickActions, setQuickActions] = useState<QuickAction[]>([]);
  const [workflowProgress, setWorkflowProgress] = useState<{
    stepIndex: number;
    stepName: string;
    status: 'starting' | 'executing' | 'completed' | 'failed';
    totalSteps: number;
  } | null>(null);
  const [thinkingProcess, setThinkingProcess] = useState<ThinkingData[]>([]);
  const [dataSourceCalls, setDataSourceCalls] = useState<DataSourceCallData[]>([]);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const isSendingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamContentRef = useRef('');
  const streamTimeoutRef = useRef<number | null>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);
  const pinnedToBottomRef = useRef(true);

  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession?.messages || [];

  useEffect(() => {
    useStoreStore.getState().loadStores(stores);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (scrollContainerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
        const distanceToBottom = scrollHeight - scrollTop - clientHeight;
        const isScrolledUp = distanceToBottom > 100;
        const shouldPin = distanceToBottom <= 50;
        setShowScrollButton(isScrolledUp);
        setPinnedToBottom(shouldPin);
        pinnedToBottomRef.current = shouldPin;
      }
    };

    const observer = new MutationObserver(() => {
      handleScroll();
    });

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll, { passive: true });
      observer.observe(container, { childList: true, subtree: true });
      return () => {
        container.removeEventListener('scroll', handleScroll);
        observer.disconnect();
      };
    }
  }, []);

  const scrollToBottom = () => {
    setPinnedToBottom(true);
    pinnedToBottomRef.current = true;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    const fetchQuickActions = async () => {
      try {
        const response = await agentApi.getQuickActions(currentStore?.id);
        if (response.success && response.data) {
          const rawData = response.data as any;
          const data = Array.isArray(rawData) ? rawData : (rawData.data || []);
          setQuickActions(data);
        }
      } catch (error) {
        console.error('Failed to fetch quick actions:', error);
      }
    };
    fetchQuickActions();
  }, [currentStore?.id]);

  useEffect(() => {
    if (!user?.id) return;
    useChatStore.getState().loadSessions();
  }, [user?.id]);

  useEffect(() => {
    if (!isLoadingSessions && hasInitialized) {
      if (!currentSessionId && user?.id && sessions.length === 0) {
        useChatStore.getState().createSession();
      }
    }
  }, [isLoadingSessions, hasInitialized, currentSessionId, user?.id, sessions.length]);

  useEffect(() => {
    if (currentSessionId) {
      console.log('loadSessionMessages triggered, currentSessionId:', currentSessionId, 'sessions.length:', sessions.length);
      const session = sessions.find(s => s.id === currentSessionId);
      console.log('Found session:', !!session, 'messages.length:', session?.messages.length);
      if (session && session.messages.length === 0) {
        console.log('Loading messages for session:', currentSessionId);
        useChatStore.getState().loadSessionMessages(currentSessionId);
      }
    }
  }, [currentSessionId, sessions.length]);

  useEffect(() => {
    if (pinnedToBottomRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distanceToBottom <= 100) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [currentSessionId, streamContent, messages.length]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
      }
    };
  }, []);

  const handleSendWithStream = useCallback(async (message: string) => {
    if (!message.trim()) return;
    
    const store = useChatStore.getState();
    const currentSession = store.getCurrentSession();
    if (!currentSession || currentSession.status === 'generating') {
      console.warn('Session is already generating, ignoring:', message);
      return;
    }
    
    isSendingRef.current = true;
    setPinnedToBottom(true);
    pinnedToBottomRef.current = true;
    
    const userMessage = { role: 'user' as const, content: message, timestamp: new Date() };
    store.addMessage(userMessage);
    
    const assistantMessage: any = {
      role: 'assistant' as const,
      content: '',
      timestamp: new Date(),
      status: 'thinking' as const,
    };
    store.addMessage(assistantMessage);
    
    const currentMessages = store.getCurrentSession()?.messages || [];
    const messageIndex = currentMessages.length - 1;
    
    store.updateSessionStatus(store.currentSessionId, 'generating');
    store.setLoading(true);
    setIsStreaming(true);
    setStreamContent('');
    streamContentRef.current = '';
    setThinkingProcess([]);
    setDataSourceCalls([]);

    const abortController = new AbortController();
    const signal = abortController.signal;
    store.setStreamingController(store.currentSessionId, abortController);

    try {
      store.updateMessageStatus(messageIndex, 'querying');

      await agentApi.chatStream(
        {
          message,
          sessionId: store.currentSessionId,
          userId: user?.id || '',
          storeId: currentStore?.id,
        },
        (data) => {
          const payload = data.payload || data;
          
          if (data.type === 'workflow_progress') {
            setWorkflowProgress(payload);
          } else if (data.type === 'thinking') {
            setThinkingProcess(prev => [...prev, payload]);
          } else if (data.type === 'data_source_call') {
            setDataSourceCalls(prev => {
              const existingIndex = prev.findIndex(c => c.callId === payload.callId);
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex] = payload;
                return updated;
              }
              return [...prev, payload];
            });
          } else if (data.type === 'end') {
            setWorkflowProgress(null);
          } else if (data.type === 'text') {
            const content = payload.content || data.content;
            if (content) {
              streamContentRef.current += content;
              
              if (streamTimeoutRef.current) {
                clearTimeout(streamTimeoutRef.current);
              }
              
              streamTimeoutRef.current = window.setTimeout(() => {
                const newContent = streamContentRef.current;
                setStreamContent(newContent);
                store.updateMessageContent(messageIndex, newContent);
              }, 30);
            }
          } else if (data.type === 'card') {
            console.log('Received card:', payload);
          }
        },
        (error) => {
          console.error('Stream error:', error);
          setWorkflowProgress(null);
        },
        signal
      );

      store.updateMessageStatus(messageIndex, 'completed');
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Chat error:', err);
        store.updateMessageStatus(messageIndex, 'failed');
        
        try {
          const response = await agentApi.chat({
            message,
            sessionId: store.currentSessionId,
            userId: user?.id || '',
            storeId: currentStore?.id,
          });

          if (response.success) {
            const content = response.data.content || '';
            store.updateMessageContent(messageIndex, content);
            store.updateMessageStatus(messageIndex, 'completed');
          }
        } catch (fallbackErr) {
          console.error('Fallback chat error:', fallbackErr);
        }
      }
    } finally {
      store.setLoading(false);
      setIsStreaming(false);
      isSendingRef.current = false;
      store.updateSessionStatus(store.currentSessionId, 'completed');
      store.removeStreamingController(store.currentSessionId);
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
        streamTimeoutRef.current = null;
      }
    }
  }, [user?.id, currentStore?.id]);

  const handleSend = useCallback(async (message: string) => {
    await handleSendWithStream(message);
  }, [handleSendWithStream]);

  const handleNewChat = () => {
    createSession();
  };

  const handleClear = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    clearCurrentMessages();
    setStreamContent('');
  };

  const displayedActions = (quickActions||[])?.slice(0, 6);

  return (
    <div className="flex h-full bg-gray-50 rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-w-0">
      <ChatSidebar
        currentSessionId={currentSessionId}
        onSelectSession={switchSession}
        onCreateSession={createSession}
      />

      <div className="flex-1 flex flex-col bg-white min-w-0">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-200">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">
                {currentSession?.title || 'AI智能对话助手'}
              </h3>
              <p className="text-xs text-gray-500">酒店经营智能专家</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* <button
              onClick={handleNewChat}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              新对话
            </button> */}
            <button
              onClick={handleClear}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <X className="w-4 h-4" />
              清空
            </button>
          </div>
        </div>

        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {dataSourceCalls.length > 0 && (
            <DataSourceMonitor calls={dataSourceCalls} />
          )}
          
          {messages.length === 0 && !streamContent ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-600 to-pink-500 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-purple-200">
                <Bot className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">欢迎使用 AI 智能助手</h3>
              <p className="text-gray-500 mb-8 max-w-md">
                一句话即可指挥AI批量调房态、改库存、录发票，24小时在线办公
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {displayedActions.map((action) => (
                  <button
                    key={`empty-${action.id}`}
                    onClick={() => handleSend(action.message || action.name)}
                    className="px-5 py-2.5 bg-white border border-purple-100 text-purple-700 text-sm rounded-full hover:bg-purple-50 hover:border-purple-200 transition-all shadow-sm"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((message, index) => {
                const isLast = index === messages.length - 1;
                return (
                  <ChatMessageItem
                    key={index}
                    message={message}
                    isStreaming={isLast && message.role === 'assistant' && isStreaming}
                    streamingContent={isLast && message.role === 'assistant' ? streamContent : undefined}
                    onSend={handleSend}
                    isLast={isLast}
                    thinkingProcess={isLast && message.role === 'assistant' ? thinkingProcess : undefined}
                  />
                );
              })}
            </>
          )}
          <div ref={messagesEndRef} />
          
          {showScrollButton && (
            <button
              onClick={scrollToBottom}
              className={`fixed bottom-[100px] left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-600 to-pink-500 text-white px-4 py-2.5 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 ${
                isStreaming ? 'animate-pulse' : ''
              }`}
            >
              <span className="flex items-center gap-2">
                {isStreaming && <span className="w-2 h-2 bg-white/80 rounded-full" />}
                <ChevronDown className="w-5 h-5" />
              </span>
            </button>
          )}
          
          <ContextIndicator />
        </div>

        <div className="bg-white border-t border-gray-100">
          {/* {workflowProgress && (
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <WorkflowProgress progress={workflowProgress} />
            </div>
          )} */}

          <div className="p-4">
            <div className="flex flex-wrap gap-2 mb-3">
              {displayedActions.map((action) => (
                <button
                  key={`input-${action.id}`}
                  onClick={() => handleSend(action.message || action.name)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    action.color === 'purple' 
                      ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {action.label}
                </button>
              ))}
            </div>
            <ChatInput onSend={handleSend} sessions={sessions} currentSessionId={currentSessionId} />
          </div>
        </div>
      </div>
    </div>
  );
}
