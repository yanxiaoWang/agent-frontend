'use client';

import { useState, useEffect } from 'react';
import { useComputerStore } from '@/src/store/computer';
import { useAuthStore } from '@/src/store/auth';
import { computerApi } from '@agent/shared';
import { 
  Play, 
  Pause, 
  Square, 
  MousePointer, 
  Keyboard, 
  RefreshCw,
  Monitor,
  Settings,
  X
} from 'lucide-react';
import { SessionStatus, OperationType } from '@agent/shared';

export default function ComputerPage() {
  const { session, status, operations, isConnecting, setSession, updateStatus, addOperation, setConnecting } = useComputerStore();
  const { user } = useAuthStore();
  const [screenConnected, setScreenConnected] = useState(false);

  useEffect(() => {
    if (status === 'ACTIVE') {
      setScreenConnected(true);
    } else {
      setScreenConnected(false);
    }
  }, [status]);

  const handleStartSession = async () => {
    setConnecting(true);
    try {
      const response = await computerApi.createSession({
        userId: user?.id || '',
      });
      if (response.success) {
        setSession(response.data);
      }
    } catch (err) {
      console.error('Failed to create session:', err);
    } finally {
      setConnecting(false);
    }
  };

  const handleUpdateStatus = async (newStatus: SessionStatus) => {
    if (!session) return;
    try {
      const response = await computerApi.updateSessionStatus(session.id, newStatus);
      if (response.success) {
        updateStatus(newStatus);
      }
    } catch (err) {
      console.error('Failed to update session:', err);
    }
  };

  const handleOperation = async (type: OperationType, data: Record<string, any>) => {
    if (!session || status !== 'ACTIVE') return;
    try {
      const response = await computerApi.executeOperation({
        sessionId: session.id,
        type,
        data,
      });
      if (response.success) {
        addOperation(response.data);
      }
    } catch (err) {
      console.error('Failed to execute operation:', err);
    }
  };

  const statusButtons = [
    { status: 'ACTIVE' as SessionStatus, label: '启动', icon: Play, color: 'bg-green-500 hover:bg-green-600', disabled: status === 'ACTIVE' },
    { status: 'PAUSED' as SessionStatus, label: '暂停', icon: Pause, color: 'bg-yellow-500 hover:bg-yellow-600', disabled: status !== 'ACTIVE' },
    { status: 'TERMINATED' as SessionStatus, label: '结束', icon: Square, color: 'bg-red-500 hover:bg-red-600', disabled: status === 'TERMINATED' },
  ];

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col gap-6">
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Monitor className="w-6 h-6 text-primary-600" />
            <div>
              <h3 className="font-medium text-gray-900">云电脑会话</h3>
              <p className="text-sm text-gray-500">
                {session ? `会话 ID: ${session.id}` : '未创建会话'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!session ? (
              <button
                onClick={handleStartSession}
                disabled={isConnecting}
                className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors disabled:opacity-70"
              >
                {isConnecting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                创建会话
              </button>
            ) : (
              statusButtons.map((btn) => (
                <button
                  key={btn.status}
                  onClick={() => handleUpdateStatus(btn.status)}
                  disabled={btn.disabled || isConnecting}
                  className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors ${btn.color} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <btn.icon className="w-4 h-4" />
                  {btn.label}
                </button>
              ))
            )}
          </div>
        </div>
        {session && (
          <div className="mt-4 flex items-center gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              status === 'ACTIVE' ? 'bg-green-100 text-green-600' :
              status === 'PAUSED' ? 'bg-yellow-100 text-yellow-600' :
              status === 'TERMINATED' ? 'bg-gray-100 text-gray-600' :
              'bg-blue-100 text-blue-600'
            }`}>
              {status === 'ACTIVE' ? '运行中' :
               status === 'PAUSED' ? '已暂停' :
               status === 'TERMINATED' ? '已结束' : '已创建'}
            </span>
            <span className="text-sm text-gray-500">
              创建时间: {new Date(session.createdAt).toLocaleString('zh-CN')}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 flex gap-6">
        <div className="flex-1 card overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
            <span className="text-sm font-medium text-gray-700">远程桌面</span>
            {screenConnected ? (
              <span className="flex items-center gap-2 text-sm text-green-600">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                已连接
              </span>
            ) : (
              <span className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-2 h-2 bg-gray-400 rounded-full" />
                {session ? '等待连接...' : '请先创建会话'}
              </span>
            )}
          </div>
          <div className="flex-1 bg-gray-900 flex items-center justify-center relative">
            {screenConnected ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <Monitor className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">远程桌面视图</p>
                  <p className="text-sm mt-2">WebRTC 视频流将在此显示</p>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-600">
                <Monitor className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg">桌面未连接</p>
                <p className="text-sm mt-2">点击"启动"开始远程会话</p>
              </div>
            )}
          </div>
        </div>

        <div className="w-80 card flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
            <span className="text-sm font-medium text-gray-700">操作面板</span>
            <Settings className="w-4 h-4 text-gray-400" />
          </div>
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">快捷操作</h4>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleOperation('CLICK', { x: 100, y: 100 })}
                    disabled={status !== 'ACTIVE'}
                    className="flex flex-col items-center gap-2 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <MousePointer className="w-5 h-5 text-gray-600" />
                    <span className="text-xs text-gray-600">点击</span>
                  </button>
                  <button
                    onClick={() => handleOperation('TYPE', { text: 'hello' })}
                    disabled={status !== 'ACTIVE'}
                    className="flex flex-col items-center gap-2 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Keyboard className="w-5 h-5 text-gray-600" />
                    <span className="text-xs text-gray-600">输入</span>
                  </button>
                  <button
                    onClick={() => handleOperation('SCROLL', { direction: 'down' })}
                    disabled={status !== 'ACTIVE'}
                    className="flex flex-col items-center gap-2 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className="w-5 h-5 text-gray-600" />
                    <span className="text-xs text-gray-600">滚动</span>
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">操作历史</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {operations.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">暂无操作记录</p>
                  ) : (
                    operations.slice().reverse().map((op) => (
                      <div key={op.id} className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-700 capitalize">{op.type}</span>
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            op.status === 'COMPLETED' ? 'bg-green-100 text-green-600' :
                            op.status === 'EXECUTING' ? 'bg-yellow-100 text-yellow-600' :
                            op.status === 'FAILED' ? 'bg-red-100 text-red-600' :
                            'bg-gray-100 text-gray-600'
                          }`}>
                            {op.status === 'COMPLETED' ? '完成' :
                             op.status === 'EXECUTING' ? '执行中' :
                             op.status === 'FAILED' ? '失败' : '等待'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">{JSON.stringify(op.data).slice(0, 50)}...</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
