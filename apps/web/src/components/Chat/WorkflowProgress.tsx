'use client';

import { CheckCircle2, Loader2, XCircle, Clock, Play, ChevronRight } from 'lucide-react';

interface WorkflowProgressProps {
  progress: {
    stepIndex: number;
    stepName: string;
    status: 'starting' | 'executing' | 'completed' | 'failed';
    totalSteps: number;
    error?: string;
  };
}

const defaultStepNames: Record<number, { name: string; icon: string }> = {
  0: { name: '获取营收数据', icon: '📊' },
  1: { name: '订单统计分析', icon: '📈' },
  2: { name: '入住率计算', icon: '🏨' },
  3: { name: '汇总分析报告', icon: '📋' },
};

const orderTrendSteps: Record<number, { name: string; icon: string }> = {
  0: { name: '获取7天营收数据', icon: '📊' },
  1: { name: '获取美团渠道客流', icon: '🛵' },
  2: { name: '综合分析生成调价方案', icon: '🎯' },
};

function getStepNames(totalSteps: number, stepName: string): Record<number, { name: string; icon: string }> {
  if (totalSteps === 3 && (stepName.includes('7天') || stepName.includes('美团') || stepName.includes('调价'))) {
    return orderTrendSteps;
  }
  return defaultStepNames;
}

export default function WorkflowProgress({ progress }: WorkflowProgressProps) {
  const { stepIndex, stepName, status, totalSteps, error } = progress;
  const stepNames = getStepNames(totalSteps, stepName);

  const completedCount = stepIndex >= 0 && status === 'completed' 
    ? stepIndex + 1 
    : stepIndex >= 0 
      ? stepIndex 
      : 0;
  
  const percent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const getStepStatus = (stepId: number) => {
    if (stepId < stepIndex) return 'completed';
    if (stepId === stepIndex) return status;
    return 'pending';
  };

  const getStepInfo = (stepId: number) => {
    if (stepId === stepIndex) {
      return { name: stepName, icon: stepNames[stepId]?.icon || '📝' };
    }
    return stepNames[stepId] || { name: `步骤 ${stepId + 1}`, icon: '📝' };
  };

  return (
    <div className="bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 rounded-xl border border-purple-100 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <Play className="w-4 h-4 text-white" />
            </div>
            <div>
              <h4 className="text-white font-medium text-sm">工作流执行中</h4>
              <p className="text-white/70 text-xs">近7天经营数据分析</p>
            </div>
          </div>
          <span className="text-white font-bold text-lg">{percent}%</span>
        </div>
      </div>

      <div className="px-4 py-3">
        <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden mb-4">
          <div 
            className="h-full bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
          <div className="absolute inset-0 flex items-center">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div 
                key={i} 
                className="flex-1 flex justify-center"
              >
                <div className={`w-3 h-3 rounded-full -mt-0.5 transition-all duration-300 ${
                  i < completedCount 
                    ? 'bg-green-400 scale-125' 
                    : i === stepIndex 
                      ? 'bg-indigo-400 scale-150 animate-pulse' 
                      : 'bg-gray-300'
                }`} />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {Array.from({ length: totalSteps }).map((_, index) => {
            const stepId = index;
            const stepInfo = getStepInfo(stepId);
            const stepStatus = getStepStatus(stepId);
            const isActive = stepStatus === 'executing';
            const isCompleted = stepStatus === 'completed';
            const isPending = stepStatus === 'pending';
            const isFailed = stepStatus === 'failed';

            return (
              <div 
                key={stepId}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-300 ${
                  isActive 
                    ? 'bg-indigo-100/80 border border-indigo-200' 
                    : isCompleted 
                      ? 'bg-green-50/50' 
                      : 'hover:bg-gray-50'
                }`}
              >
                <div className={`relative w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                  isActive 
                    ? 'bg-indigo-500 text-white' 
                    : isCompleted 
                      ? 'bg-green-100 text-green-600' 
                      : isFailed
                        ? 'bg-red-100 text-red-600'
                        : 'bg-gray-100 text-gray-400'
                }`}>
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : isActive ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isFailed ? (
                    <XCircle className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${
                      isActive 
                        ? 'text-indigo-700' 
                        : isCompleted 
                          ? 'text-green-700' 
                          : isFailed
                            ? 'text-red-600'
                            : 'text-gray-500'
                    }`}>
                      {stepInfo.icon} {stepInfo.name}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-500 text-white text-xs rounded-full">
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        执行中
                      </span>
                    )}
                    {isCompleted && (
                      <span className="text-xs text-green-500">✓ 已完成</span>
                    )}
                    {isFailed && (
                      <span className="text-xs text-red-500">✗ 失败</span>
                    )}
                  </div>
                  {isActive && (
                    <p className="text-xs text-indigo-500 mt-0.5">正在处理中，请稍候...</p>
                  )}
                  {isFailed && error && (
                    <p className="text-xs text-red-500 mt-0.5">{error}</p>
                  )}
                </div>

                <ChevronRight className={`w-4 h-4 flex-shrink-0 transition-colors ${
                  isActive ? 'text-indigo-400' : isCompleted ? 'text-green-400' : 'text-gray-300'
                }`} />
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">
              {status === 'starting' && '🚀 工作流启动中...'}
              {status === 'executing' && `⚡ 正在执行：${stepName}`}
              {status === 'completed' && '✅ 步骤已完成'}
              {status === 'failed' && '❌ 工作流执行失败'}
            </span>
            <span className="text-xs text-gray-400">
              {completedCount}/{totalSteps} 步骤
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
