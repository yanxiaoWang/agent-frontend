'use client';

import { Bot, ThumbsUp, MessageCircle } from 'lucide-react';
import ToolCallStatusCard from './ToolCallStatusCard';
import { ChatMessage, ThinkingData } from '@agent/shared';
import MarkdownRenderer from './MarkdownRenderer';
import ThinkingProcess from './ThinkingProcess';

interface ChatMessageItemProps {
  message: ChatMessage;
  isStreaming?: boolean;
  streamingContent?: string;
  onSend?: (message: string) => void;
  isLast?: boolean;
  thinkingProcess?: ThinkingData[];
}

export default function ChatMessageItem({ message, isStreaming, streamingContent, onSend, isLast, thinkingProcess }: ChatMessageItemProps) {
  const displayContent = isStreaming ? streamingContent : message.content;
  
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
              <MarkdownRenderer content={displayContent} />
            ) : (
              <p className="text-sm whitespace-pre-wrap leading-relaxed">
                {displayContent || (message.status && message.status !== 'completed' && message.status !== 'failed' ? '正在分析中...' : '')}
              </p>
            )}
          </div>
          <div className={`flex items-center gap-2 mt-1 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <span className="text-xs text-gray-400">
              {message.timestamp instanceof Date ? 
                message.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : 
                '刚刚'
              }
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

      {message.role === 'assistant' && message.messageType === 'card' && message.card?.type === 'store_performance' && message.card.storePerformance && (
        <div className="px-11">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 px-5 py-3">
              <div className="flex items-center justify-between">
                <h3 className="text-white font-medium">📊 经营数据分析</h3>
                <span className="text-white/80 text-sm">{message.card.storePerformance.date}</span>
              </div>
            </div>
            <div className="p-4 grid grid-cols-2 gap-4">
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs text-blue-600 mb-1">订单总数</p>
                <p className="text-xl font-bold text-gray-800">{message.card.storePerformance.totalOrders}</p>
              </div>
              <div className="bg-green-50 rounded-xl p-3">
                <p className="text-xs text-green-600 mb-1">总收入</p>
                <p className="text-xl font-bold text-gray-800">¥{message.card.storePerformance.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-orange-50 rounded-xl p-3">
                <p className="text-xs text-orange-600 mb-1">入住率</p>
                <p className="text-xl font-bold text-gray-800">86%</p>
              </div>
              <div className="bg-purple-50 rounded-xl p-3">
                <p className="text-xs text-purple-600 mb-1">待处理差评</p>
                <p className="text-xl font-bold text-gray-800">3</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {message.role === 'assistant' && isLast && onSend && !isStreaming && (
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
      )}
    </div>
  );
}
