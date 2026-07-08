import { TaskCardData, TaskData } from '@agent/shared';
import { AlertCircle, Clock, User, CheckCircle2, Wrench, Sparkles, Settings } from 'lucide-react';

interface TaskCardProps {
  data: TaskCardData;
}

const getTaskTypeIcon = (type: TaskData['type']) => {
  switch (type) {
    case 'repair':
      return <Wrench className="w-4 h-4" />;
    case 'cleaning':
      return <Sparkles className="w-4 h-4" />;
    case 'maintenance':
      return <Settings className="w-4 h-4" />;
    default:
      return <AlertCircle className="w-4 h-4" />;
  }
};

const getTaskTypeLabel = (type: TaskData['type']) => {
  switch (type) {
    case 'repair':
      return '维修';
    case 'cleaning':
      return '清洁';
    case 'maintenance':
      return '维护';
    default:
      return '其他';
  }
};

const getPriorityColor = (priority: TaskData['priority']) => {
  switch (priority) {
    case 'high':
      return 'bg-red-100 text-red-600';
    case 'medium':
      return 'bg-yellow-100 text-yellow-600';
    case 'low':
      return 'bg-green-100 text-green-600';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};

const getPriorityLabel = (priority: TaskData['priority']) => {
  switch (priority) {
    case 'high':
      return '紧急';
    case 'medium':
      return '中等';
    case 'low':
      return '低';
    default:
      return '未知';
  }
};

const getStatusColor = (status: TaskData['status']) => {
  switch (status) {
    case 'pending':
      return 'bg-orange-100 text-orange-600';
    case 'processing':
      return 'bg-blue-100 text-blue-600';
    case 'completed':
      return 'bg-green-100 text-green-600';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};

const getStatusLabel = (status: TaskData['status']) => {
  switch (status) {
    case 'pending':
      return '待处理';
    case 'processing':
      return '处理中';
    case 'completed':
      return '已完成';
    default:
      return '未知';
  }
};

export default function TaskCard({ data }: TaskCardProps) {
  return (
    <div className="space-y-3">
      {data.title && <p className="text-sm font-medium text-gray-700">{data.title}</p>}
      {data.items.map((task) => (
        <div key={task.id} className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                task.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
              }`}>
                {task.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : getTaskTypeIcon(task.type)}
              </div>
              <div>
                <h4 className="font-medium text-gray-900 text-sm">{task.title}</h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                    {getTaskTypeLabel(task.type)}
                  </span>
                  <span className={`px-2 py-0.5 text-xs rounded-full ${getPriorityColor(task.priority)}`}>
                    {getPriorityLabel(task.priority)}
                  </span>
                </div>
              </div>
            </div>
            <span className={`px-3 py-1 text-xs rounded-full ${getStatusColor(task.status)}`}>
              {getStatusLabel(task.status)}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-gray-500">
            {task.assignee && (
              <div className="flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                <span>{task.assignee}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{task.createdAt}</span>
            </div>
            {task.deadline && (
              <div className="flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span className="text-orange-600">截止: {task.deadline}</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}