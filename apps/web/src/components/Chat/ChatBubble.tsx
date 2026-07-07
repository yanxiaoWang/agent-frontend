import { ChatMessage } from '@agent/shared';
import { formatTime } from '@agent/shared';
import { User, Bot } from 'lucide-react';
import StorePerformanceCard from './StorePerformanceCard';
import MarkdownRenderer from './MarkdownRenderer';

interface ChatBubbleProps {
  message: ChatMessage;
}

export default function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === 'user';
  const isCardMessage = message.messageType === 'card' && message.card;

  if (!isUser && isCardMessage && message.card?.type === 'store_performance' && message.card.storePerformance) {
    return (
      <div className="flex gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-200">
          <Bot className="w-4 h-4 text-gray-600" />
        </div>
        <div className="max-w-[85%]">
          <StorePerformanceCard data={message.card.storePerformance} />
          <p className="text-xs text-gray-400 mt-2">
            {formatTime(message.timestamp)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-primary-500' : 'bg-gray-200'
      }`}>
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Bot className="w-4 h-4 text-gray-600" />
        )}
      </div>
      
      <div className={`max-w-[70%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-primary-500 text-white rounded-tr-sm' 
            : 'bg-white text-gray-800 rounded-tl-sm border border-gray-100 shadow-sm'
        }`}>
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>
        <p className={`text-xs text-gray-400 mt-1 ${isUser ? 'text-right' : ''}`}>
          {formatTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
}
