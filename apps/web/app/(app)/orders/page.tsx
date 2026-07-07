'use client';

import { ShoppingCart, Package, Truck, CheckCircle, Clock } from 'lucide-react';

const orders = [
  { id: 'ORD20260106001', channel: '携程', guest: '张先生', room: '高级大床房', price: 358, status: 'confirmed', time: '10:30' },
  { id: 'ORD20260106002', channel: '美团', guest: '李女士', room: '豪华双床房', price: 428, status: 'confirmed', time: '11:15' },
  { id: 'ORD20260106003', channel: '飞猪', guest: '王先生', room: '商务套房', price: 688, status: 'pending', time: '14:20' },
  { id: 'ORD20260106004', channel: '携程', guest: '陈女士', room: '家庭房', price: 528, status: 'completed', time: '昨日' },
  { id: 'ORD20260106005', channel: '美团', guest: '刘先生', room: '特价房', price: 288, status: 'confirmed', time: '15:45' },
];

const statusConfig = {
  confirmed: { label: '已确认', color: 'bg-green-100 text-green-600' },
  pending: { label: '待确认', color: 'bg-yellow-100 text-yellow-600' },
  completed: { label: '已完成', color: 'bg-gray-100 text-gray-600' },
};

export default function OrdersPage() {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">OTA订单</h2>
            <p className="text-sm text-white/80 mt-1">多平台订单统一管理</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">今日订单</p>
              <p className="text-2xl font-bold text-gray-900">12</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已确认</p>
              <p className="text-2xl font-bold text-gray-900">8</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待确认</p>
              <p className="text-2xl font-bold text-gray-900">4</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">订单总额</p>
              <p className="text-2xl font-bold text-gray-900">¥5,680</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900">订单列表</h3>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg text-sm font-medium">全部</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">待确认</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">已确认</button>
            </div>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {orders.map((order) => (
            <div key={order.id} className="px-6 py-4 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-2 rounded-full ${
                    order.status === 'confirmed' ? 'bg-green-500' :
                    order.status === 'pending' ? 'bg-yellow-500' : 'bg-gray-400'
                  }`} />
                  <span className="text-sm font-medium text-gray-900">{order.id}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${statusConfig[order.status as keyof typeof statusConfig].color}`}>
                    {statusConfig[order.status as keyof typeof statusConfig].label}
                  </span>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-xs text-gray-500">渠道</p>
                    <p className="text-sm font-medium text-gray-900">{order.channel}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">客人</p>
                    <p className="text-sm font-medium text-gray-900">{order.guest}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">房型</p>
                    <p className="text-sm font-medium text-gray-900">{order.room}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">价格</p>
                    <p className="text-sm font-medium text-gray-900">¥{order.price}</p>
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