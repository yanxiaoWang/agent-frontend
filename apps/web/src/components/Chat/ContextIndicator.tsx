'use client';

import { useChatStore } from '@/src/store/chat';
import { AlertTriangle, HardDrive } from 'lucide-react';

const MAX_TOKENS = 8000;

export default function ContextIndicator() {
  const { contextUsage, contextWarning, compressContext } = useChatStore();
  const percentage = Math.min((contextUsage / MAX_TOKENS) * 100, 100);
  
  const getColor = () => {
    if (percentage > 90) return 'bg-red-500';
    if (percentage > 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="bg-gray-50 border-t border-gray-100 px-4 py-2">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-gray-500" />
          <span className="text-xs text-gray-500">上下文容量</span>
        </div>
        <span className="text-xs text-gray-600">
          {contextUsage.toLocaleString()} / {MAX_TOKENS.toLocaleString()} tokens
        </span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className={`h-full ${getColor()} transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {contextWarning && (
        <div className="mt-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-yellow-500" />
          <span className="text-xs text-yellow-600">
            上下文即将达到上限，建议开启压缩或新建对话
          </span>
          <button
            onClick={compressContext}
            className="ml-auto px-3 py-1 bg-yellow-100 text-yellow-700 text-xs rounded-lg hover:bg-yellow-200 transition-colors"
          >
            压缩历史
          </button>
        </div>
      )}
    </div>
  );
}