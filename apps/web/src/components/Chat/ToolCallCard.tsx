'use client';

import { useState } from 'react';
import { Play, CheckCircle, AlertCircle, ChevronRight, Settings, Zap } from 'lucide-react';

interface ToolParameter {
  name: string;
  value: string | number;
  label: string;
}

interface ToolCallData {
  toolName: string;
  toolDescription: string;
  intent: string;
  parameters: ToolParameter[];
  result?: any;
  status?: 'pending' | 'executing' | 'success' | 'error';
}

interface ToolCallCardProps {
  data: ToolCallData;
  onExecute?: () => void;
  onCancel?: () => void;
}

export default function ToolCallCard({ data, onExecute, onCancel }: ToolCallCardProps) {
  const status = data.status || 'pending';
  const showResult = !!data.result;

  const handleExecute = async () => {
    onExecute?.();
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900">AI 智能工具调用</h3>
            <p className="text-xs text-gray-500">意图识别：{data.intent}</p>
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="bg-gray-50 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Settings className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">调用工具：{data.toolName}</span>
          </div>
          <p className="text-sm text-gray-600 mb-4">{data.toolDescription}</p>
          
          <div className="space-y-3">
            {data.parameters.map((param, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-0">
                <span className="text-sm text-gray-500">{param.label}</span>
                <span className="text-sm font-medium text-gray-900">{param.value}</span>
              </div>
            ))}
          </div>
        </div>

        {status === 'pending' && (
          <div className="flex gap-3">
            <button 
              onClick={onCancel}
              className="px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            <button onClick={handleExecute} className="flex-1 bg-gradient-to-r from-purple-600 to-pink-500 text-white py-3 rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
              <Play className="w-4 h-4" />
              确认执行
            </button>
          </div>
        )}

        {status === 'executing' && (
          <div className="flex items-center justify-center gap-2 py-3">
            <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-gray-600">正在执行...</span>
          </div>
        )}

        {status === 'success' && !showResult && (
          <div className="flex items-center justify-center gap-2 py-3 text-green-600">
            <CheckCircle className="w-5 h-5" />
            <span className="text-sm font-medium">执行成功</span>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-center justify-center gap-2 py-3 text-red-600">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm font-medium">执行失败，请重试</span>
          </div>
        )}

        {showResult && data.result && (
          <div className="mt-4 border-t border-gray-100 pt-4">
            <h4 className="text-sm font-medium text-gray-900 mb-3">执行结果</h4>
            <div className="bg-green-50 rounded-xl p-4">
              {typeof data.result === 'object' ? (
                <div className="space-y-3">
                  {Object.entries(data.result).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 capitalize">{key}</span>
                      <span className="text-sm font-medium text-gray-900">
                        {typeof value === 'number' ? `¥${value.toLocaleString()}` : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{String(data.result)}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}