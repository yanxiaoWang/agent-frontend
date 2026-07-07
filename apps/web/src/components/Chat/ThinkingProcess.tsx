'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, FileCode, Tag, Clock } from 'lucide-react';
import { ThinkingData } from '@agent/shared';

interface ThinkingProcessProps {
  thoughts: ThinkingData[];
}

export default function ThinkingProcess({ thoughts }: ThinkingProcessProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (thoughts.length === 0) return null;

  const completedCount = thoughts.length;
  const totalSteps = thoughts[thoughts.length - 1]?.totalSteps || completedCount;

  return (
    <div className="my-4 bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-2 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-gray-400">思考过程</span>
        </div>
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="px-6 pb-4">
          <div className="relative pl-4 space-y-4">
            <div className="absolute left-1.5 top-2 bottom-2 w-px bg-gray-200" />
            
            {thoughts.map((thinking, index) => (
              <div key={index} className="relative">
                <div className="absolute left-0 top-1 w-3 h-3 bg-gray-300 rounded-full border-2 border-white" />
                
                <div className="ml-2">
                  <div className="flex items-start gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-700">
                      {thinking.step}. {thinking.title}
                    </span>
                    {thinking.description && (
                      <span className="text-xs text-gray-500">
                        {thinking.description}
                      </span>
                    )}
                  </div>

                  {thinking.file && (
                    <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-xs text-gray-500 inline-flex">
                      <FileCode className="w-3 h-3" />
                      <span className="truncate max-w-[200px]">{thinking.file}</span>
                    </div>
                  )}

                  {thinking.tags?.map((tag, tagIndex) => (
                    <span 
                      key={tagIndex} 
                      className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 rounded text-xs text-blue-600 ml-2"
                    >
                      <Tag className="w-3 h-3" />
                      {tag}
                    </span>
                  ))}

                  {thinking.code && (
                    <div className="mt-2 bg-gray-900 rounded-lg p-3 overflow-x-auto">
                      <pre className="text-xs text-gray-300 whitespace-pre-wrap">
                        {thinking.code}
                      </pre>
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
