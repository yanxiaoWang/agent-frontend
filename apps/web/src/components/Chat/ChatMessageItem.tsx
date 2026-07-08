'use client';

import { useMemo } from 'react';
import { Bot, ThumbsUp, MessageCircle } from 'lucide-react';
import ToolCallStatusCard from './ToolCallStatusCard';
import { ChatMessage, ThinkingData } from '@agent/shared';
import MarkdownRenderer from './MarkdownRenderer';
import ThinkingProcess from './ThinkingProcess';
import CardRenderer from './CardRenderer';

interface ChatMessageItemProps {
  message: ChatMessage;
  /** 是否为当前正在流式生成的 AI 消息 */
  isStreaming?: boolean;
  /** 流式过程中的实时内容（来自 sessionStreamMap.rawBuffer） */
  streamingContent?: string;
  onSend?: (message: string) => void;
  isLast?: boolean;
  thinkingProcess?: ThinkingData[];
}

export default function ChatMessageItem({ message, isStreaming, streamingContent, onSend, isLast, thinkingProcess }: ChatMessageItemProps) {
  const displayContent = isStreaming ? streamingContent : message.content;
  
  const memoizedContent = useMemo(() => {
    if (!displayContent) return null;
    
    if (message.role === 'assistant') {
      return <MarkdownRenderer content={displayContent} />;
    }
    
    return (
      <p className="text-sm whitespace-pre-wrap leading-relaxed">
        {displayContent || (message.status && message.status !== 'completed' && message.status !== 'failed' ? '正在分析中...' : '')}
      </p>
    );
  }, [displayContent, message.role]);

  const formattedTime = useMemo(() => {
    if (message.timestamp instanceof Date) {
      return message.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
    return '刚刚';
  }, [message.timestamp]);

  return (
    <div className="space-y-4">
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
        <div className={`max-w-[75%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
          <div className={`px-4 py-3 rounded-2xl ${
            message.role === 'user' 
              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-tr-sm shadow-md' 
              : 'bg-white text-gray-800 rounded-tl-sm border border-gray-100 shadow-sm'
          }`}>
            {message.role === 'assistant' && message.status && (
              <div className="mb-3">
                <ToolCallStatusCard status={message.status} toolCalls={message.toolCalls} />
              </div>
            )}
            
            {message.role === 'assistant' && thinkingProcess && thinkingProcess.length > 0 && (
              <ThinkingProcess thoughts={thinkingProcess} />
            )}

            {message.role === 'assistant' && displayContent ? (
              memoizedContent
            ) : (
              <p className="text-sm whitespace-pre-wrap leading-relaxed">
                {displayContent || (message.status && message.status !== 'completed' && message.status !== 'failed' ? '正在分析中...' : '')}
              </p>
            )}
          </div>
          <div className={`flex items-center gap-2 mt-1 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <span className="text-xs text-gray-400">
              {formattedTime}
            </span>
            {message.role !== 'user' && (
              <div className="flex items-center gap-1">
                <button className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                  <ThumbsUp className="w-3.5 h-3.5 text-gray-400" />
                </button>
                <button className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                  <MessageCircle className="w-3.5 h-3.5 text-gray-400" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {message.role === 'assistant' && message.card && (
        <div className="px-11">
          <CardRenderer card={message.card} />
        </div>
      )}

      {/* {message.role === 'assistant' && isLast && onSend && !isStreaming && (
        <div className="px-11">
          <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
            <div className="text-xs text-gray-400 mb-2">猜你想问</div>
            <div className="flex flex-wrap gap-2">
              {['如何变更手机号', '房型上下架页面地址', '查看今日经营数据', '分析订单趋势'].map((question) => (
                <button
                  key={question}
                  onClick={() => onSend(question)}
                  className="px-3 py-1.5 bg-gray-50 border border-gray-200 text-gray-600 text-xs rounded-full hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-all"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        </div>
      )} */}
    </div>
  );
}