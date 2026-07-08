'use client';

import { ProcessingTask } from '@/src/hooks/useDocumentTasks';
import { Loader2, CheckCircle, XCircle, Clock } from 'lucide-react';

const PIPELINE_STEPS = [
  'PENDING',
  'UPLOADING',
  'PARSING',
  'INDEXING',
  'VECTORIZING',
  'KNOWLEDGE_GRAPH',
  'COMPLETED',
] as const;

const stepLabels: Record<string, string> = {
  PENDING: '待处理',
  UPLOADING: '上传中',
  PARSING: '解析中',
  INDEXING: '索引中',
  VECTORIZING: '向量化',
  KNOWLEDGE_GRAPH: '知识图谱',
  COMPLETED: '已完成',
  FAILED: '失败',
};

interface TaskMonitorPanelProps {
  tasks: ProcessingTask[];
}

export default function TaskMonitorPanel({ tasks }: TaskMonitorPanelProps) {
  if (tasks.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Clock className="w-10 h-10 mx-auto text-gray-300 mb-3" />
        <p className="text-gray-500 text-sm">暂无进行中的文档处理任务</p>
        <p className="text-xs text-gray-400 mt-1">上传文件或 URL 导入后将在此显示全链路进度</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {tasks.map((task) => {
        const currentIndex = PIPELINE_STEPS.indexOf(task.status as typeof PIPELINE_STEPS[number]);
        const isFailed = task.status === 'FAILED';

        return (
          <div key={task.documentId} className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-sm font-medium text-gray-900">{task.title}</h4>
                <p className="text-xs text-gray-500 font-mono">{task.documentId}</p>
              </div>
              <div className="flex items-center gap-2">
                {isFailed ? (
                  <XCircle className="w-4 h-4 text-red-500" />
                ) : task.status === 'COMPLETED' ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                )}
                <span className="text-sm text-gray-600">{stepLabels[task.status] || task.status}</span>
              </div>
            </div>

            <p className="text-xs text-gray-500 mb-3">{task.message}</p>

            {/* 流水线步骤 */}
            <div className="flex items-center gap-1 mb-3 overflow-x-auto pb-1">
              {PIPELINE_STEPS.map((step, index) => {
                const isActive = !isFailed && currentIndex >= index;
                const isCurrent = task.status === step;
                return (
                  <div key={step} className="flex items-center gap-1 shrink-0">
                    <div
                      className={`px-2 py-1 rounded text-xs ${
                        isFailed && isCurrent
                          ? 'bg-red-100 text-red-600'
                          : isActive
                            ? 'bg-green-100 text-green-700'
                            : isCurrent
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {stepLabels[step]}
                    </div>
                    {index < PIPELINE_STEPS.length - 1 && (
                      <span className="text-gray-300">→</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-gray-500">处理进度</span>
              <span className="text-primary-600 font-medium">{task.progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${isFailed ? 'bg-red-500' : 'bg-primary-500'}`}
                style={{ width: `${task.progress}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
