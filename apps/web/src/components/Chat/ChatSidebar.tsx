import { useState } from 'react';
import { MessageCircle, Plus, Trash2, Search, MoreHorizontal } from 'lucide-react';
import { useChatStore } from '@/src/store/chat';
import { ChatSession } from '@/src/store/chat';

/** 会话列表侧边栏，展示各会话的流式状态标记（生成中/已完成/已终止） */
interface ChatSidebarProps {
  currentSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
}

export default function ChatSidebar({ 
  currentSessionId, 
  onSelectSession, 
  onCreateSession 
}: ChatSidebarProps) {
  const { sessions, deleteSession } = useChatStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredSessionId, setHoveredSessionId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  console.log('ChatSidebar render, sessions:', sessions.length);

  const filteredSessions = sessions.filter((session) =>
    session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    session.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return new Date(date).toLocaleDateString('zh-CN');
  };

  const handleDelete = (sessionId: string) => {
    deleteSession(sessionId);
    setShowDeleteConfirm(null);
  };

  return (
    <div className="w-72 shrink-0 bg-white border-r border-gray-100 flex flex-col">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">历史对话</h2>
          <button
            onClick={onCreateSession}
            className="w-8 h-8 flex items-center justify-center bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="搜索对话..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredSessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
              <MessageCircle className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 text-sm">暂无对话记录</p>
            <button
              onClick={onCreateSession}
              className="mt-4 px-4 py-2 bg-purple-50 text-purple-600 rounded-xl text-sm font-medium hover:bg-purple-100 transition-colors"
            >
              发起新对话
            </button>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {filteredSessions.map((session: ChatSession) => (
              <div
                key={session.id}
                className={`relative group cursor-pointer`}
                onMouseEnter={() => setHoveredSessionId(session.id)}
                onMouseLeave={() => setHoveredSessionId(null)}
              >
                <button
                  onClick={() => onSelectSession(session.id)}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl transition-all text-left ${
                    currentSessionId === session.id
                      ? 'bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    currentSessionId === session.id
                      ? 'bg-gradient-to-br from-purple-600 to-pink-500'
                      : 'bg-gray-100'
                  }`}>
                    <MessageCircle className={`w-5 h-5 ${
                      currentSessionId === session.id ? 'text-white' : 'text-gray-500'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <h3 className={`text-sm font-medium truncate ${
                          currentSessionId === session.id ? 'text-purple-700' : 'text-gray-900'
                        }`}>
                          {session.title}
                        </h3>
                        {/* 流式状态标记：橙=生成中 | 绿=已完成 | 灰=已终止 */}
                        {session.status === 'generating' && (
                          <span className="px-1.5 py-0.5 bg-orange-100 text-orange-600 text-xs rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse" />
                            生成中
                          </span>
                        )}
                        {session.status === 'completed' && (
                          <span className="px-1.5 py-0.5 bg-green-100 text-green-600 text-xs rounded-full">
                            已完成
                          </span>
                        )}
                        {session.status === 'aborted' && (
                          <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">
                            已终止
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        {formatTime(session.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {session.lastMessage || '暂无消息'}
                    </p>
                  </div>
                </button>

                {hoveredSessionId === session.id && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {showDeleteConfirm === session.id ? (
                      <>
                        <button
                          onClick={() => handleDelete(session.id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(null)}
                          className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setShowDeleteConfirm(session.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">
          共 {sessions.length} 条对话记录
        </p>
      </div>
    </div>
  );
}