'use client';

/**
 * Chat 主页面 — 仅负责 UI 渲染和用户交互。
 * 流式生命周期由 useChatStream.sendMessage / stopSessionStream 管理，
 * 切换会话不会中断后台生成。
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import ChatSidebar from '@/src/components/Chat/ChatSidebar';
import ChatInput from '@/src/components/Chat/ChatInput';
import ChatMessageItem from '@/src/components/Chat/ChatMessageItem';
import StreamingChatMessageItem from '@/src/components/Chat/StreamingChatMessageItem';
import { useChatStore } from '@/src/store/chat';
import { useShallow } from 'zustand/react/shallow';
import { useChatStream } from '@/src/hooks/useChatStream';
import { useAuthStore } from '@/src/store/auth';
import { useStoreStore } from '@/src/store/store';
import { Bot, X, ChevronDown, Settings2 } from 'lucide-react';
import DataSourceMonitor from '@/src/components/Chat/DataSourceMonitor';
import ContextIndicator from '@/src/components/Chat/ContextIndicator';
import QuickActionBar from '@/src/components/Chat/QuickActionBar';
import QuickActionSettingsPanel from '@/src/components/Chat/QuickActionSettingsPanel';
import { useQuickActions } from '@/src/hooks/useQuickActions';

export default function ChatPage() {
  const {
    sessions,
    currentSessionId,
    isLoadingSessions,
    hasInitialized,
    createSession,
    switchSession,
    clearCurrentMessages,
    stopSessionStream,
  } = useChatStore(useShallow((s) => ({
    sessions: s.sessions,
    currentSessionId: s.currentSessionId,
    isLoadingSessions: s.isLoadingSessions,
    hasInitialized: s.hasInitialized,
    createSession: s.createSession,
    switchSession: s.switchSession,
    clearCurrentMessages: s.clearCurrentMessages,
    stopSessionStream: s.stopSessionStream,
  })));

  const isStreaming = useChatStore((s) => {
    const session = s.sessions.find((item) => item.id === s.currentSessionId);
    return session?.status === 'generating';
  });

  const currentSession = useMemo(
    () => sessions.find((s) => s.id === currentSessionId),
    [sessions, currentSessionId],
  );
  const messages = useMemo(
    () => (Array.isArray(currentSession?.messages) ? currentSession.messages : []),
    [currentSession?.messages],
  );
  const thinkingProcess = currentSession?.thinkingProcess || [];
  const dataSourceCalls = currentSession?.dataSourceCalls || [];

  const { sendMessage } = useChatStream();
  const { user, stores } = useAuthStore();
  const { currentStore } = useStoreStore();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const [virtuosoHeight, setVirtuosoHeight] = useState<number | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [showQuickActionSettings, setShowQuickActionSettings] = useState(false);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);
  const pinnedToBottomRef = useRef(true);
  const isScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  const lastMessageIndex = messages.length - 1;

  const renderMessage = useCallback((index: number) => {
    const message = messages[index];
    const isLastAssistant = index === lastMessageIndex && message.role === 'assistant';

    // if (isLastAssistant && isStreaming) {
    //   return (
    //     <div className="p-5">
    //       <StreamingChatMessageItem
    //         message={message}
    //         thinkingProcess={thinkingProcess}
    //       />
    //     </div>
    //   );
    // }

    return (
      <div className="p-5">
        <ChatMessageItem
          message={message}
          thinkingProcess={isLastAssistant ? thinkingProcess : undefined}
        />
      </div>
    );
  }, [messages, lastMessageIndex, isStreaming, thinkingProcess]);

  useEffect(() => {
    if (!user?.id || stores.length === 0) return;
    useStoreStore.getState().loadStores(stores);
  }, [user?.id, stores]);

  useEffect(() => {
    if (!user?.id) return;
    useChatStore.getState().setScopeStoreId(currentStore?.id);
  }, [user?.id, currentStore?.id]);

  const scrollToBottom = () => {
    setPinnedToBottom(true);
    pinnedToBottomRef.current = true;
    isScrollingRef.current = true;
    virtuosoRef.current?.scrollToIndex({ index: messages.length - 1, behavior: 'smooth' });

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = window.setTimeout(() => {
      isScrollingRef.current = false;
    }, 500);
  };

  const {
    groupedViews,
    executeAction,
  } = useQuickActions({
    storeId: currentStore?.id,
    userId: user?.id,
    maxDisplay: 8,
  });

  const canManageQuickActions = user?.role === 'ADMIN' || user?.role === 'MERCHANT';

  useEffect(() => {
    if (!isLoadingSessions && hasInitialized) {
      if (!currentSessionId && user?.id && sessions.length === 0) {
        useChatStore.getState().createSession(currentStore?.id);
      }
    }
  }, [isLoadingSessions, hasInitialized, currentSessionId, user?.id, sessions.length, currentStore?.id]);

  useEffect(() => {
    const updateHeight = () => {
      if (scrollContainerRef.current) {
        const rect = scrollContainerRef.current.getBoundingClientRect();
        setVirtuosoHeight(rect.height);
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);

    return () => {
      window.removeEventListener('resize', updateHeight);
    };
  }, [messages.length, showQuickActionSettings]);

  useEffect(() => {
    if (messages.length > 0 && virtuosoHeight) {
      const timer = setTimeout(() => {
        virtuosoRef.current?.scrollToIndex({ index: messages.length - 1, behavior: 'smooth', align: 'end' });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [currentSessionId, messages.length, virtuosoHeight]);

  /** 组件卸载时仅终止当前激活会话的流，其他会话后台任务不受影响 */
  useEffect(() => {
    return () => {
      const { currentSessionId: activeId } = useChatStore.getState();
      if (activeId) {
        useChatStore.getState().stopSessionStream(activeId);
      }
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const handleSend = useCallback(async (message: string) => {
    if (!message.trim() || !currentSessionId) return;

    setPinnedToBottom(true);
    pinnedToBottomRef.current = true;

    await sendMessage({
      message,
      sessionId: currentSessionId,
      userId: user?.id || '',
      storeId: currentStore?.id,
    });
  }, [currentSessionId, user?.id, currentStore?.id, sendMessage]);

  const handleStop = useCallback(() => {
    if (currentSessionId) {
      stopSessionStream(currentSessionId);
    }
  }, [currentSessionId, stopSessionStream]);

  const handleNewChat = () => {
    createSession(currentStore?.id);
  };

  const handleClear = () => {
    if (currentSessionId && isStreaming) {
      stopSessionStream(currentSessionId);
    }
    clearCurrentMessages();
  };

  const handleQuickAction = useCallback(async (action: Parameters<typeof executeAction>[0]) => {
    await executeAction(action, handleSend);
  }, [executeAction, handleSend]);

  return (
    <div className="flex h-full bg-gray-50 rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-w-0">
      <div className="shrink-0 flex flex-col h-full">
        <ChatSidebar
          currentSessionId={currentSessionId}
          onSelectSession={switchSession}
          onCreateSession={handleNewChat}
        />
      </div>

      <div className="flex-1 flex flex-col bg-white min-w-0">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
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
            {canManageQuickActions && (
              <button
                onClick={() => setShowQuickActionSettings((v) => !v)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
              >
                <Settings2 className="w-4 h-4" />
                快捷按钮
              </button>
            )}
            <button
              onClick={handleClear}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <X className="w-4 h-4" />
              清空
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          {showQuickActionSettings && canManageQuickActions && (
            <div className="border-b border-gray-100 p-5 max-h-[50vh] overflow-y-auto bg-gray-50/30">
              <QuickActionSettingsPanel
                storeId={currentStore?.id}
                userId={user?.id}
                canManage={canManageQuickActions}
              />
            </div>
          )}

          {dataSourceCalls.length > 0 && (
            <DataSourceMonitor calls={dataSourceCalls} />
          )}

          {messages.length === 0 && !isStreaming ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-5">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-600 to-pink-500 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-purple-200">
                <Bot className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">欢迎使用 AI 智能助手</h3>
              <p className="text-gray-500 mb-8 max-w-md">
                一句话即可指挥AI批量调房态、改库存、录发票，24小时在线办公
              </p>
              <QuickActionBar
                groupedViews={groupedViews}
                onAction={handleQuickAction}
                variant="pill"
              />
            </div>
          ) : (
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto"
              style={{ height: '100%' }}
            >
              <Virtuoso
                ref={virtuosoRef}
                style={{ height: '100%' }}
                data={messages}
                computeItemKey={(index) => `msg-${index}`}
                itemContent={renderMessage}
                followOutput={isStreaming && pinnedToBottom ? 'auto' : false}
                increaseViewportBy={200}
                initialTopMostItemIndex={Math.max(0, messages.length - 1)}
                onScroll={(e) => {
                  if (isScrollingRef.current) return;

                  const target = e.currentTarget as HTMLDivElement;
                  const { scrollTop, scrollHeight, clientHeight } = target;
                  const distanceToBottom = scrollHeight - scrollTop - clientHeight;
                  const isScrolledUp = distanceToBottom > 100;
                  const shouldPin = distanceToBottom <= 50;
                  setShowScrollButton(isScrolledUp);
                  setPinnedToBottom(shouldPin);
                  pinnedToBottomRef.current = shouldPin;
                }}
              />
            </div>
          )}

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

        <div className="bg-white border-t border-gray-100 shrink-0">
          <div className="p-4">
            <QuickActionBar
              groupedViews={groupedViews}
              onAction={handleQuickAction}
              disabled={isStreaming}
              variant="chip"
            />
            <ChatInput
              onSend={handleSend}
              onStop={handleStop}
              sessions={sessions}
              currentSessionId={currentSessionId}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
