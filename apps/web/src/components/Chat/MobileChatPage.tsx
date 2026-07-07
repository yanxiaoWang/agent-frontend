'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import ChatInput from './ChatInput';
import MarkdownRenderer from './MarkdownRenderer';
import StorePerformanceCard from './StorePerformanceCard';
import ReviewCard from './ReviewCard';
import TaskCard from './TaskCard';
import WorkflowProgress from './WorkflowProgress';
import DataSourceMonitor from './DataSourceMonitor';
import { useChatStore } from '@/src/store/chat';
import { useAuthStore } from '@/src/store/auth';
import { useStoreStore } from '@/src/store/store';
import { agentApi } from '@agent/shared';
import { QuickAction, DataSourceCallData } from '@agent/shared';
import { Bot, X, RefreshCw, ThumbsUp, MessageCircle, Zap, BarChart3, FileText, CheckSquare, Clock, TrendingUp, Users } from 'lucide-react';

const iconMap: Record<string, any> = {
  Zap,
  BarChart3,
  FileText,
  CheckSquare,
  Clock,
  TrendingUp,
  Users,
  MessageCircle,
};

export default function MobileChatPage() {
  const router = useRouter();
  const { 
    sessions,
    currentSessionId,
    isLoading,
    addMessage,
    setMessages,
    createSession,
    switchSession,
    clearCurrentMessages,
    getCurrentSession,
    setLoading,
  } = useChatStore();
  const { user } = useAuthStore();
  const { currentStore, loadStores } = useStoreStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [quickActions, setQuickActions] = useState<QuickAction[]>([]);
  const [workflowProgress, setWorkflowProgress] = useState<{
    stepIndex: number;
    stepName: string;
    status: 'starting' | 'executing' | 'completed' | 'failed';
    totalSteps: number;
  } | null>(null);
  const [dataSourceCalls, setDataSourceCalls] = useState<DataSourceCallData[]>([]);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  useEffect(() => {
    if (currentStore?.id) {
      loadQuickActions(currentStore.id);
    }
  }, [currentStore?.id]);

  const loadQuickActions = async (storeId: string) => {
    try {
      const response = await agentApi.getQuickActions(storeId);
      if (response.success && response.data) {
        const rawData = response.data as any;
        const data = Array.isArray(rawData) ? rawData : (rawData.data || []);
        setQuickActions(data);
      }
    } catch (error) {
      console.error('Failed to load quick actions:', error);
    }
  };

  const handleQuickAction = async (action: QuickAction) => {
    if (action.actionType === 'MESSAGE' && action.message) {
      handleSend(action.message);
    } else if (action.actionType === 'SKILL' && action.skillKey) {
      handleSend(`执行技能: ${action.skillKey}`);
    } else if (action.actionType === 'WORKFLOW' && action.workflowKey) {
      handleSend(`执行工作流: ${action.workflowKey}`);
    }
  };

  useEffect(() => {
    if (!currentSessionId && sessions.length === 0) {
      createSession();
    } else if (!currentSessionId && sessions.length > 0) {
      switchSession(sessions[0].id);
    }
  }, [currentSessionId, sessions.length, createSession, switchSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [getCurrentSession()?.messages]);

  const currentSession = getCurrentSession();
  const messages = currentSession?.messages || [];

  const handleSend = async (message: string) => {
    const userMessage = { role: 'user' as const, content: message, timestamp: new Date() };
    addMessage(userMessage);
    setLoading(true);

    try {
      await agentApi.chatStream(
        {
          message,
          sessionId: currentSessionId,
          userId: user?.id || '',
          storeId: currentStore?.id,
        },
        (data) => {
          if (data.type === 'metadata') {
            addMessage({
              role: 'assistant' as const,
              content: '',
              timestamp: new Date(),
              messageType: data.messageType || 'markdown',
              card: data.card || undefined,
            });
          } else if (data.type === 'workflow_progress' && data.progress) {
            setWorkflowProgress(data.progress);
          } else if (data.type === 'data_source_call' && data.payload) {
            setDataSourceCalls((prev) => {
              const existingIndex = prev.findIndex((c) => c.callId === data.payload.callId);
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex] = data.payload;
                return updated;
              }
              return [...prev, data.payload];
            });
          } else if (data.type === 'text' && data.content) {
            const current = getCurrentSession();
            if (current) {
              const newMessages = [...current.messages];
              const lastIndex = newMessages.length - 1;
              if (lastIndex >= 0 && newMessages[lastIndex].role === 'assistant') {
                newMessages[lastIndex].content += data.content;
              }
              setMessages(newMessages);
            }
          } else if (data.type === 'card' && data.card) {
            setWorkflowProgress(null);
            const current = getCurrentSession();
            if (current) {
              const newMessages = [...current.messages];
              const lastIndex = newMessages.length - 1;
              if (lastIndex >= 0 && newMessages[lastIndex].role === 'assistant') {
                newMessages[lastIndex].card = data.card;
              }
              setMessages(newMessages);
            }
          } else if (data.type === 'end') {
            setWorkflowProgress(null);
          }
        },
        (error) => {
          console.error('Stream error:', error);
        }
      );
    } catch (err) {
      console.error('Chat error:', err);
      addMessage({
        role: 'assistant' as const,
        content: '聊天失败，请重试',
        timestamp: new Date(),
        messageType: 'text',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    clearCurrentMessages();
  };

  const handleNewChat = () => {
    createSession();
  };

  const defaultQuickActions: QuickAction[] = [
    {
      id: 'default-1',
      name: '今日经营数据',
      key: 'daily_performance',
      label: '今日经营数据',
      icon: 'BarChart3',
      color: 'bg-gradient-to-r from-blue-500 to-blue-600',
      actionType: 'MESSAGE',
      message: '查看今日经营数据',
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'default-2',
      name: '待处理差评',
      key: 'pending_reviews',
      label: '待处理差评',
      icon: 'FileText',
      color: 'bg-gradient-to-r from-orange-500 to-orange-600',
      actionType: 'MESSAGE',
      message: '查看待处理差评',
      sortOrder: 1,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'default-3',
      name: '工单列表',
      key: 'task_list',
      label: '工单列表',
      icon: 'CheckSquare',
      color: 'bg-gradient-to-r from-green-500 to-green-600',
      actionType: 'MESSAGE',
      message: '查看工单列表',
      sortOrder: 2,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'default-4',
      name: '快捷指令',
      key: 'quick_commands',
      label: '快捷指令',
      icon: 'Zap',
      color: 'bg-gradient-to-r from-purple-500 to-pink-500',
      actionType: 'MESSAGE',
      message: '快捷指令',
      sortOrder: 3,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-purple-50 via-white to-pink-50 overflow-hidden">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 px-4 py-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-medium text-white">
                {currentStore?.name || '商家智能助理'}
              </h3>
              <p className="text-xs text-white/70">AI智能运营专家</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleNewChat}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-white" />
            </button>
            <button
              onClick={handleClear}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {dataSourceCalls.length > 0 && (
          <DataSourceMonitor calls={dataSourceCalls} />
        )}
        
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
              <Bot className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">欢迎使用 AI 智能助理</h3>
            <p className="text-gray-500 mb-6 max-w-xs text-sm">
              一句话即可指挥AI批量调房态、改库存、录发票，24小时在线办公
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {['今天的经营数据', '快速上传发票', '调价信息确认'].map((question) => (
                <button
                  key={question}
                  onClick={() => handleSend(question)}
                  className="px-4 py-2 bg-white border border-purple-100 text-purple-700 text-sm rounded-full hover:bg-purple-50 hover:border-purple-200 transition-all shadow-sm"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
            <div key={index} className="space-y-3">
              <MobileChatBubble message={message} />
              {message.role === 'assistant' && (
                <div className="px-11">
                  <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
                    <div className="text-xs text-gray-400 mb-2">猜你想问</div>
                    <div className="flex flex-wrap gap-2">
                      {quickActions.slice(0, 4).map((action) => (
                        <button
                          key={`mobile-suggest-${action.id}`}
                          onClick={() => handleSend(action.message || action.name)}
                          className="px-3 py-1.5 bg-gray-50 border border-gray-200 text-gray-600 text-xs rounded-full hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-all"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white border-t border-gray-100 shadow-lg">
        {/* {workflowProgress && (
          <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50">
            <WorkflowProgress progress={workflowProgress} />
          </div>
        )} */}
        <div className="p-3">
          <div className="flex items-center justify-around mb-3 px-2">
          {(quickActions.length > 0 ? quickActions : defaultQuickActions).map((action) => {
            const Icon = iconMap[action.icon] || Zap;
            return (
              <button
                key={`mobile-input-${action.id}`}
                onClick={() => handleQuickAction(action)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${action.color} hover:opacity-90 active:scale-95`}
              >
                <Icon className="w-4 h-4" />
                {action.label}
              </button>
            );
          })}
          </div>
          <ChatInput onSend={handleSend} sessions={sessions} currentSessionId={currentSessionId} />
        </div>
      </div>
    </div>
  );
}

function MobileChatBubble({ message }: { message: any }) {
  const isUser = message.role === 'user';
  const isMarkdown = !isUser && (message.messageType === 'markdown' || message.messageType === 'mixed');
  const isCard = !isUser && message.card;

  if (isCard && message.card.type === 'store_performance' && message.card.storePerformance) {
    return (
      <div className="flex gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-purple-100 to-pink-100">
          <Bot className="w-4 h-4 text-purple-600" />
        </div>
        <div className="max-w-[85%]">
          {message.content && (
            <div className="px-4 py-3 bg-white rounded-2xl rounded-tl-sm border border-gray-100 shadow-sm mb-3">
              <MarkdownRenderer content={message.content} />
            </div>
          )}
          <StorePerformanceCard data={message.card.storePerformance} />
          <p className="text-xs text-gray-400 mt-2">
            {formatTime(message.timestamp)}
          </p>
        </div>
      </div>
    );
  }

  if (isCard && message.card.type === 'review' && message.card.reviews) {
    const reviews = message.card.reviews.map((r: any) => ({
      id: r.id,
      username: r.customerName,
      date: r.date,
      rating: r.score,
      type: r.platform === 'meituan' ? '美团' : r.platform === 'ctrip' ? '携程' : '抖音',
      stayDate: '',
      content: r.content,
      tags: r.tags || [],
      images: [],
    }));

    return (
      <div className="flex gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-purple-100 to-pink-100">
          <Bot className="w-4 h-4 text-purple-600" />
        </div>
        <div className="max-w-[85%]">
          {message.content && (
            <div className="px-4 py-3 bg-white rounded-2xl rounded-tl-sm border border-gray-100 shadow-sm mb-3">
              <MarkdownRenderer content={message.content} />
            </div>
          )}
          <ReviewCard reviews={reviews} />
          <p className="text-xs text-gray-400 mt-2">
            {formatTime(message.timestamp)}
          </p>
        </div>
      </div>
    );
  }

  if (isCard && message.card.type === 'task' && message.card.tasks) {
    return (
      <div className="flex gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-purple-100 to-pink-100">
          <Bot className="w-4 h-4 text-purple-600" />
        </div>
        <div className="max-w-[85%]">
          {message.content && (
            <div className="px-4 py-3 bg-white rounded-2xl rounded-tl-sm border border-gray-100 shadow-sm mb-3">
              <MarkdownRenderer content={message.content} />
            </div>
          )}
          <TaskCard tasks={message.card.tasks} />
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
        isUser ? 'bg-gradient-to-br from-blue-400 to-blue-500' : 'bg-gradient-to-br from-purple-100 to-pink-100'
      }`}>
        {isUser ? (
          <div className="w-4 h-4 bg-white rounded-full" />
        ) : (
          <Bot className="w-4 h-4 text-purple-600" />
        )}
      </div>
      
      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-tr-sm shadow-md' 
            : 'bg-white text-gray-800 rounded-tl-sm border border-gray-100 shadow-sm'
        }`}>
          {isMarkdown ? (
            <MarkdownRenderer content={message.content} />
          ) : (
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
          )}
        </div>
        <div className={`flex items-center gap-2 mt-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
          <p className={`text-xs text-gray-400`}>
            {formatTime(message.timestamp)}
          </p>
          {!isUser && (
            <div className="flex items-center gap-1">
              <button className="p-1 hover:bg-gray-100 rounded transition-colors">
                <ThumbsUp className="w-3.5 h-3.5 text-gray-400" />
              </button>
              <button className="p-1 hover:bg-gray-100 rounded transition-colors">
                <MessageCircle className="w-3.5 h-3.5 text-gray-400" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatTime(date: Date) {
  if (!(date instanceof Date)) {
    date = new Date(date);
  }
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  if (diff < 60000) {
    return '刚刚';
  } else if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`;
  } else if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`;
  }
  
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${month}月${day}日 ${hours}:${minutes}`;
}