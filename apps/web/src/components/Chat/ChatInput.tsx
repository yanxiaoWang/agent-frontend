import { useState, KeyboardEvent } from 'react';
import { Send, Paperclip, Smile, Square } from 'lucide-react';
import { ChatSession } from '@/src/store/chat';

/** 聊天输入框：当前会话 generating 时禁用发送，显示停止按钮 */
interface ChatInputProps {
  onSend: (message: string) => void;
  onStop?: () => void;
  sessions: ChatSession[];
  currentSessionId: string;
}

export default function ChatInput({ onSend, onStop, sessions, currentSessionId }: ChatInputProps) {
  const [message, setMessage] = useState('');

  const currentSession = sessions.find((s) => s.id === currentSessionId);
  // 仅当前会话的 generating 状态会禁用输入，其他会话并发生成不影响
  const isGenerating = currentSession?.status === 'generating';

  const handleSend = () => {
    if (message.trim() && !isGenerating) {
      onSend(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="bg-white border-t border-gray-200 p-4">
      <div className="flex items-end gap-3">
        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0">
          <Paperclip className="w-5 h-5 text-gray-400" />
        </button>

        <div className="flex-1 relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isGenerating ? 'AI 正在生成中...' : '输入消息...'}
            disabled={isGenerating}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:opacity-60"
            rows={1}
            style={{ minHeight: '44px', maxHeight: '120px' }}
          />
          <button className="absolute right-3 bottom-3 p-1 hover:bg-gray-200 rounded-lg transition-colors">
            <Smile className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {isGenerating ? (
          // 生成中：停止按钮触发 stopSessionStream，abort 后端推理
          <button
            onClick={onStop}
            className="p-3 rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors"
            title="停止生成"
          >
            <Square className="w-5 h-5 fill-current" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!message.trim()}
            className={`p-3 rounded-xl transition-colors ${
              message.trim()
                ? 'bg-primary-500 hover:bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
