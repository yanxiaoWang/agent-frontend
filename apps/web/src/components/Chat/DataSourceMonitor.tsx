'use client';

import { useState } from 'react';
import { Database, BookOpen, GitBranch, Wrench, Code2, Bot, Globe, CheckCircle, XCircle, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { DataSourceCallData, DataSourceType } from '@agent/shared';

const sourceTypeConfig: Record<DataSourceType, { icon: any; color: string; bgColor: string; label: string }> = {
  database: { icon: Database, color: 'text-blue-600', bgColor: 'bg-blue-100', label: '数据库' },
  knowledge_base: { icon: BookOpen, color: 'text-green-600', bgColor: 'bg-green-100', label: '知识库' },
  workflow: { icon: GitBranch, color: 'text-purple-600', bgColor: 'bg-purple-100', label: '工作流' },
  skill: { icon: Wrench, color: 'text-orange-600', bgColor: 'bg-orange-100', label: 'Skill' },
  function_calling: { icon: Code2, color: 'text-cyan-600', bgColor: 'bg-cyan-100', label: '函数调用' },
  llm_direct: { icon: Bot, color: 'text-pink-600', bgColor: 'bg-pink-100', label: 'LLM直接' },
  api: { icon: Globe, color: 'text-indigo-600', bgColor: 'bg-indigo-100', label: 'API' },
};

const statusConfig: Record<string, { icon: any; color: string; label: string }> = {
  starting: { icon: Loader2, color: 'text-yellow-500', label: '启动中' },
  executing: { icon: Loader2, color: 'text-blue-500', label: '执行中' },
  completed: { icon: CheckCircle, color: 'text-green-500', label: '完成' },
  failed: { icon: XCircle, color: 'text-red-500', label: '失败' },
};

interface DataSourceMonitorProps {
  calls: DataSourceCallData[];
}

export default function DataSourceMonitor({ calls }: DataSourceMonitorProps) {
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);

  if (calls.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
          <Globe className="w-4 h-4 text-white" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-gray-800">数据源调用监控</h4>
          <p className="text-xs text-gray-500">共 {calls.length} 次调用</p>
        </div>
      </div>

      <div className="space-y-2">
        {calls.map((call) => {
          const sourceConfig = sourceTypeConfig[call.sourceType];
          const StatusIcon = statusConfig[call.status]?.icon || Loader2;
          const statusColor = statusConfig[call.status]?.color || 'text-gray-500';
          const SourceIcon = sourceConfig.icon || Globe;
          const isExpanded = expandedCallId === call.callId;

          return (
            <div
              key={call.callId}
              className="bg-gray-50 rounded-lg overflow-hidden transition-all duration-200"
            >
              <div
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => setExpandedCallId(isExpanded ? null : call.callId)}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 ${sourceConfig.bgColor} rounded-lg flex items-center justify-center`}>
                    <SourceIcon className={`w-5 h-5 ${sourceConfig.color}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-800">{call.sourceName}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${sourceConfig.bgColor} ${sourceConfig.color}`}>
                        {sourceConfig.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{call.operation}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <StatusIcon className={`w-4 h-4 ${statusColor} ${call.status === 'executing' ? 'animate-spin' : ''}`} />
                    <span className={`text-xs ${statusColor}`}>{statusConfig[call.status]?.label}</span>
                  </div>
                  {call.duration !== undefined && (
                    <span className="text-xs text-gray-400">{call.duration}ms</span>
                  )}
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="px-3 pb-3 border-t border-gray-200 pt-3">
                  {call.parameters && Object.keys(call.parameters).length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs font-medium text-gray-600 mb-1">参数</p>
                      <pre className="text-xs text-gray-500 bg-white rounded p-2 overflow-x-auto">
                        {JSON.stringify(call.parameters, null, 2)}
                      </pre>
                    </div>
                  )}

                  {call.resultSummary && (
                    <div className="mb-3">
                      <p className="text-xs font-medium text-gray-600 mb-1">结果摘要</p>
                      <p className="text-xs text-gray-500 bg-green-50 rounded p-2">
                        {call.resultSummary}
                      </p>
                    </div>
                  )}

                  {call.error && (
                    <div>
                      <p className="text-xs font-medium text-gray-600 mb-1">错误信息</p>
                      <p className="text-xs text-red-500 bg-red-50 rounded p-2">
                        {call.error}
                      </p>
                    </div>
                  )}

                  {call.tableName && (
                    <div className="text-xs text-gray-500">
                      <span className="font-medium">表名:</span> {call.tableName}
                    </div>
                  )}

                  {call.skillKey && (
                    <div className="text-xs text-gray-500">
                      <span className="font-medium">Skill Key:</span> {call.skillKey}
                    </div>
                  )}

                  {call.apiEndpoint && (
                    <div className="text-xs text-gray-500">
                      <span className="font-medium">API:</span> {call.apiEndpoint}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}