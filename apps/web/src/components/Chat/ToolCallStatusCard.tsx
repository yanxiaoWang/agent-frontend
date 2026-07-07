import { CheckCircle2, Loader2, XCircle, Circle } from 'lucide-react';
import { ToolCall, MessageStatus } from '@agent/shared';

interface ToolCallStatusCardProps {
  status: MessageStatus;
  toolCalls?: ToolCall[];
}

const statusConfig = {
  thinking: {
    label: '正在思考',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
    icon: Loader2,
  },
  querying: {
    label: '正在查询',
    color: 'text-purple-500',
    bgColor: 'bg-purple-50',
    icon: Loader2,
  },
  processing: {
    label: '正在处理',
    color: 'text-orange-500',
    bgColor: 'bg-orange-50',
    icon: Loader2,
  },
  completed: {
    label: '已完成',
    color: 'text-green-500',
    bgColor: 'bg-green-50',
    icon: CheckCircle2,
  },
  failed: {
    label: '查询失败',
    color: 'text-red-500',
    bgColor: 'bg-red-50',
    icon: XCircle,
  },
};

const toolStatusConfig = {
  pending: {
    label: '等待执行',
    color: 'text-gray-400',
    icon: Circle,
  },
  executing: {
    label: '执行中',
    color: 'text-purple-500',
    icon: Loader2,
  },
  completed: {
    label: '已完成',
    color: 'text-green-500',
    icon: CheckCircle2,
  },
  failed: {
    label: '失败',
    color: 'text-red-500',
    icon: XCircle,
  },
};

export default function ToolCallStatusCard({ status, toolCalls }: ToolCallStatusCardProps) {
  const config = statusConfig[status];
  const StatusIcon = config.icon;

  return (
    <div className="space-y-3">
      <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${config.bgColor}`}>
        <StatusIcon className={`w-5 h-5 ${config.color} ${status === 'thinking' || status === 'querying' || status === 'processing' ? 'animate-spin' : ''}`} />
        <span className={`text-sm font-medium ${config.color}`}>{config.label}</span>
      </div>

      {toolCalls && toolCalls.length > 0 && (
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="space-y-2">
            {toolCalls.map((toolCall) => {
              const ToolIcon = toolStatusConfig[toolCall.status].icon;
              return (
                <div
                  key={toolCall.id}
                  className="flex items-start gap-3 p-3 bg-white rounded-lg border border-gray-100"
                >
                  <div className={`mt-0.5 flex-shrink-0 ${toolStatusConfig[toolCall.status].color}`}>
                    <ToolIcon className={`w-4 h-4 ${toolCall.status === 'executing' ? 'animate-spin' : ''}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-700 text-sm">{toolCall.name}</span>
                      <span className={`text-xs ${toolStatusConfig[toolCall.status].color}`}>
                        {toolStatusConfig[toolCall.status].label}
                      </span>
                    </div>
                    {toolCall.description && (
                      <p className="text-gray-500 text-xs mt-1">{toolCall.description}</p>
                    )}
                    {toolCall.result && (
                      <p className="text-gray-600 text-sm mt-2 pt-2 border-t border-gray-100 whitespace-pre-wrap break-words">
                        {toolCall.result}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}