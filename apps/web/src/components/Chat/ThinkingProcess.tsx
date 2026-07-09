'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, FileCode, Tag, Loader2 } from 'lucide-react';
import { ThinkingData } from '@agent/shared';

interface ThinkingProcessProps {
  thoughts: ThinkingData[];
  isLive?: boolean;
}

export default function ThinkingProcess({ thoughts, isLive = false }: ThinkingProcessProps) {
  const [isExpanded, setIsExpanded] = useState(isLive);

  useEffect(() => {
    if (isLive) setIsExpanded(true);
  }, [isLive]);

  if (thoughts.length === 0) return null;

  const latest = thoughts[thoughts.length - 1];
  const totalSteps = Math.max(
    latest?.totalSteps ?? 0,
    ...thoughts.map((t) => t.totalSteps ?? 0),
    thoughts.length,
  );
  const headerLabel = isLive
    ? (latest?.title ? `正在执行：${latest.title}` : '正在思考')
    : '思考过程';

  return (
    <div className="my-3 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-100 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/40 transition-colors"
      >
        <div className="flex items-center gap-2 text-sm">
          {isLive ? (
            <Loader2 className="w-4 h-4 text-purple-500 animate-spin" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-green-500" />
          )}
          <span className="font-medium text-gray-700">{headerLabel}</span>
          <span className="text-xs text-gray-500">
            {thoughts.length}/{totalSteps} 步
          </span>
        </div>
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="px-5 pb-4">
          <div className="relative pl-4 space-y-4">
            <div className="absolute left-1.5 top-2 bottom-2 w-px bg-purple-200" />

            {thoughts.map((thinking, index) => (
              <div key={`${thinking.step}-${thinking.title}-${index}`} className="relative">
                <div className={`absolute left-0 top-1 w-3 h-3 rounded-full border-2 border-white ${
                  isLive && index === thoughts.length - 1 ? 'bg-purple-500 animate-pulse' : 'bg-purple-300'
                }`} />

                <div className="ml-2">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-800">
                      {thinking.step}. {thinking.title}
                    </span>
                    {thinking.description && (
                      <span className="text-xs text-gray-500">{thinking.description}</span>
                    )}
                  </div>

                  {thinking.file && (
                    <div className="flex items-center gap-1 px-2 py-1 bg-white/70 rounded text-xs text-gray-500 inline-flex mb-1">
                      <FileCode className="w-3 h-3" />
                      <span className="truncate max-w-[240px]">{thinking.file}</span>
                    </div>
                  )}

                  {thinking.tags && thinking.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {thinking.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/80 rounded-full text-xs text-blue-600"
                        >
                          <Tag className="w-3 h-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
