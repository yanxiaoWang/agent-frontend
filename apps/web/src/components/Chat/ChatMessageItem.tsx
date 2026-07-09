'use client';

import { memo } from 'react';
import { Bot, ThumbsUp, MessageCircle } from 'lucide-react';
import ToolCallStatusCard from './ToolCallStatusCard';
import { ChatMessage, ThinkingData } from '@agent/shared';
import StreamingMarkdown from './StreamingMarkdown';
import ThinkingProcess from './ThinkingProcess';
import CardRenderer from './CardRenderer';

interface ChatMessageItemProps {
  message: ChatMessage;
  isStreaming?: boolean;
  streamingContent?: string;
  thinkingProcess?: ThinkingData[];
}

function ChatMessageItem({
  message,
  isStreaming,
  streamingContent,
  thinkingProcess,
}: ChatMessageItemProps) {
  const displayContent = isStreaming ? (streamingContent ?? message.content) : message.content;
  const hasThinking = Boolean(thinkingProcess?.length);
  const hasCard = Boolean(message.card);
  const hasText = Boolean(displayContent?.trim());
  const isAssistant = message.role === 'assistant';
  const showAssistantBody = isAssistant && (hasThinking || hasCard || hasText || isStreaming);

  const formattedTime = message.timestamp instanceof Date
    ? message.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    : '刚刚';

  return (
    <div className="space-y-3">
      <div className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          message.role === 'user' ? 'bg-blue-500' : 'bg-gradient-to-br from-purple-100 to-pink-100'
        }`}>
          {message.role === 'user' ? (
            <div className="w-4 h-4 bg-white rounded-full" />
          ) : (
            <Bot className="w-4 h-4 text-purple-600" />
          )}
        </div>

        <div className={`max-w-[85%] min-w-0 ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
          <div className={`px-4 py-3 rounded-2xl ${
            message.role === 'user'
              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-tr-sm shadow-md'
              : 'bg-white text-gray-800 rounded-tl-sm border border-gray-100 shadow-sm'
          }`}>
            {isAssistant && message.status && isStreaming && !hasThinking && (
              <div className="mb-3">
                <ToolCallStatusCard status={message.status} toolCalls={message.toolCalls} />
              </div>
            )}

            {isAssistant && hasThinking && (
              <ThinkingProcess thoughts={thinkingProcess!} isLive={isStreaming} />
            )}

            {isAssistant && hasCard && (
              <div className="mb-3">
                <CardRenderer card={message.card!} />
              </div>
            )}

            {isAssistant && (hasText || isStreaming) && (
              <StreamingMarkdown content={displayContent || ''} isStreaming={isStreaming} />
            )}

            {isAssistant && !showAssistantBody && (
              <p className="text-sm text-gray-400">正在生成回复...</p>
            )}

            {!isAssistant && (
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
            )}
          </div>

          <div className={`flex items-center gap-2 mt-1 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <span className="text-xs text-gray-400">{formattedTime}</span>
            {isAssistant && !isStreaming && (
              <div className="flex items-center gap-1">
                <button type="button" className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                  <ThumbsUp className="w-3.5 h-3.5 text-gray-400" />
                </button>
                <button type="button" className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                  <MessageCircle className="w-3.5 h-3.5 text-gray-400" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(ChatMessageItem);
