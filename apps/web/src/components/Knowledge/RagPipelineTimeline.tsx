'use client';

import { RagPipelineStep } from '@agent/shared';
import { CheckCircle, XCircle, Loader2, MinusCircle, AlertCircle } from 'lucide-react';

const statusIcon: Record<RagPipelineStep['status'], typeof CheckCircle> = {
  pending: MinusCircle,
  running: Loader2,
  completed: CheckCircle,
  failed: XCircle,
  skipped: MinusCircle,
};

const statusColor: Record<RagPipelineStep['status'], string> = {
  pending: 'text-gray-400',
  running: 'text-blue-500',
  completed: 'text-green-500',
  failed: 'text-red-500',
  skipped: 'text-gray-300',
};

interface RagPipelineTimelineProps {
  steps: RagPipelineStep[];
}

export default function RagPipelineTimeline({ steps }: RagPipelineTimelineProps) {
  return (
    <div className="space-y-0">
      {steps.map((step, index) => {
        const Icon = statusIcon[step.status];
        const isLast = index === steps.length - 1;

        return (
          <div key={`${step.step}-${index}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <Icon className={`w-5 h-5 ${statusColor[step.status]} ${step.status === 'running' ? 'animate-spin' : ''}`} />
              {!isLast && <div className="w-px flex-1 bg-gray-200 my-1 min-h-[24px]" />}
            </div>
            <div className={`flex-1 pb-4 ${isLast ? '' : ''}`}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-800">{step.label}</p>
                {step.durationMs != null && (
                  <span className="text-xs text-gray-400">{step.durationMs}ms</span>
                )}
              </div>
              {step.message && (
                <p className="text-xs text-gray-500 mt-0.5">{step.message}</p>
              )}
              {step.input != null && (
                <details className="mt-2">
                  <summary className="text-xs text-gray-500 cursor-pointer">输入</summary>
                  <pre className="text-xs bg-gray-50 rounded p-2 mt-1 overflow-x-auto">
                    {JSON.stringify(step.input, null, 2)}
                  </pre>
                </details>
              )}
              {step.output != null && (
                <details className="mt-1">
                  <summary className="text-xs text-gray-500 cursor-pointer">输出</summary>
                  <pre className="text-xs bg-green-50 rounded p-2 mt-1 overflow-x-auto">
                    {JSON.stringify(step.output, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
