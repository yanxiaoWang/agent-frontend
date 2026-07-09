'use client';

import { ChatMessage, ThinkingData } from '@agent/shared';
import { useChatStore } from '@/src/store/chat';
import ChatMessageItem from './ChatMessageItem';

interface StreamingChatMessageItemProps {
  message: ChatMessage;
  thinkingProcess?: ThinkingData[];
}

/** 仅订阅流式 buffer，避免 Chat 页面因每个 chunk 整页重渲染 */
export default function StreamingChatMessageItem({
  message,
  thinkingProcess,
}: StreamingChatMessageItemProps) {
  const streamContent = useChatStore((s) => s.sessionStreamMap.get(s.currentSessionId)?.rawBuffer ?? '');
  const isStreaming = useChatStore((s) => {
    const session = s.sessions.find((item) => item.id === s.currentSessionId);
    return session?.status === 'generating';
  });

  return (
    <ChatMessageItem
      message={message}
      isStreaming={isStreaming}
      streamingContent={streamContent}
      thinkingProcess={thinkingProcess}
    />
  );
}
