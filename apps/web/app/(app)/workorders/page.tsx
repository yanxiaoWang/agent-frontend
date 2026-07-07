'use client';

import { ClipboardList, User, Clock, MapPin, CheckCircle, AlertCircle } from 'lucide-react';

const workorders = [
  { id: 'WO20260106001', type: '保洁', room: '302', priority: 'high', status: 'pending', assignee: '张阿姨', time: '10:30' },
  { id: 'WO20260106002', type: '维修', room: '506', priority: 'medium', status: 'processing', assignee: '李师傅', time: '11:15' },
  { id: 'WO20260106003', type: '保洁', room: '208', priority: 'low', status: 'completed', assignee: '王阿姨', time: '昨日' },
  { id: 'WO20260106004', type: '维修', room: '412', priority: 'high', status: 'pending', assignee: '李师傅', time: '14:20' },
  { id: 'WO20260106005', type: '保洁', room: '101', priority: 'medium', status: 'pending', assignee: '张阿姨', time: '15:45' },
];

const priorityConfig = {
  high: { label: '紧急', color: 'bg-red-100 text-red-600' },
  medium: { label: '普通', color: 'bg-yellow-100 text-yellow-600' },
  low: { label: '低', color: 'bg-gray-100 text-gray-600' },
};

const statusConfig = {
  pending: { label: '待处理', color: 'bg-yellow-100 text-yellow-600' },
  processing: { label: '处理中', color: 'bg-blue-100 text-blue-600' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-600' },
};

export default function WorkOrdersPage() {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">工单调度</h2>
            <p className="text-sm text-white/80 mt-1">保洁维修管理</p>
          </div>
          <button className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors text-sm font-medium">
            创建工单
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待处理</p>
              <p className="text-2xl font-bold text-gray-900">3</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">处理中</p>
              <p className="text-2xl font-bold text-gray-900">1</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已完成</p>
              <p className="text-2xl font-bold text-gray-900">1</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900">工单列表</h3>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg text-sm font-medium">全部</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">保洁</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">维修</button>
            </div>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {workorders.map((order) => (
            <div key={order.id} className="px-6 py-4 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-2 rounded-full ${
                    order.priority === 'high' ? 'bg-red-500' :
                    order.priority === 'medium' ? 'bg-yellow-500' : 'bg-gray-400'
                  }`} />
                  <span className="text-sm font-medium text-gray-900">{order.id}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${statusConfig[order.status as keyof typeof statusConfig].color}`}>
                    {statusConfig[order.status as keyof typeof statusConfig].label}
                  </span>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-xs text-gray-500">类型</p>
                    <p className="text-sm font-medium text-gray-900">{order.type}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">房间</p>
                    <p className="text-sm font-medium text-gray-900">{order.room}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">优先级</p>
                    <span className={`px-2 py-0.5 rounded text-xs ${priorityConfig[order.priority as keyof typeof priorityConfig].color}`}>
                      {priorityConfig[order.priority as keyof typeof priorityConfig].label}
                    </span>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">负责人</p>
                    <p className="text-sm font-medium text-gray-900">{order.assignee}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">时间</p>
                    <p className="text-sm font-medium text-gray-900">{order.time}</p>
                  </div>
                  <button className="px-3 py-1.5 text-purple-600 hover:bg-purple-50 rounded-lg text-sm font-medium transition-colors">
                    详情
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}