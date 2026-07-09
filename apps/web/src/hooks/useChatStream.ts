import { useCallback } from 'react';
import { agentApi, normalizeBusinessCard } from '@agent/shared';
import { useChatStore } from '@/src/store/chat';

export interface SendMessageParams {
  message: string;
  sessionId: string;
  userId: string;
  storeId?: string;
}

/**
 * Web 端聊天流式 Hook：编排 sendMessage 流程，底层 API 复用 @agent/shared。
 * 状态仍由 useChatStore 管理，切换会话不会中断后台生成。 
 */
export function useChatStream() {
  const chatStream = useCallback(agentApi.chatStream, []);

  const sendMessage = useCallback(async ({ message, sessionId, userId, storeId }: SendMessageParams) => {
    const store = useChatStore.getState();
    const session = store.sessions.find((s) => s.id === sessionId);
    if (!session || session.status === 'generating') return;

    store.addMessage({ role: 'user', content: message, timestamp: new Date() }, sessionId);
    store.addMessage({
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      status: 'thinking',
    }, sessionId);

    const messageIndex = (useChatStore.getState().sessions.find((s) => s.id === sessionId)?.messages.length ?? 0) - 1;

    store.clearStreamingState(sessionId);
    const controller = store.startSessionStream(sessionId, messageIndex);
    store.updateMessageStatus(messageIndex, 'querying', sessionId);

    try {
      await chatStream(
        { message, sessionId, userId, storeId },
        (data) => store.handleStreamEvent(sessionId, data),
        (error) => {
          console.error('Stream error:', error);
          store.setWorkflowProgress(sessionId, null);
        },
        controller.signal,
      );

      store.updateMessageStatus(messageIndex, 'completed', sessionId);
      store.finishSessionStream(sessionId);
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (!isAbort) {
        console.error('Chat error:', err);
        store.updateMessageStatus(messageIndex, 'failed', sessionId);

        try {
          const response = await agentApi.chat({ message, sessionId, userId, storeId });
          if (response.success) {
            const content = response.data.content || '';
            store.updateMessageContent(messageIndex, content, sessionId);
            if (response.data.messageType) {
              store.updateMessageType(messageIndex, response.data.messageType, sessionId);
            }
            const card = response.data.card ? normalizeBusinessCard(response.data.card) : null;
            if (card) {
              store.updateMessageCard(messageIndex, card, sessionId);
            }
            store.updateMessageStatus(messageIndex, 'completed', sessionId);
          }
        } catch (fallbackErr) {
          console.error('Fallback chat error:', fallbackErr);
        }

        useChatStore.setState((state) => {
          const newMap = new Map(state.sessionStreamMap);
          newMap.delete(sessionId);
          return { sessionStreamMap: newMap };
        });
        store.updateSessionStatus(sessionId, 'completed');
      }
    }
  }, [chatStream]);

  return { chatStream, sendMessage };
}
