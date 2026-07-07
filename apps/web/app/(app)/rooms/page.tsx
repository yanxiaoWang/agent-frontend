'use client';

import { Calendar, Bed, AlertCircle, RefreshCw } from 'lucide-react';

const roomTypes = [
  { id: 1, name: '高级大床房', count: 20, available: 5, price: 358 },
  { id: 2, name: '豪华双床房', count: 15, available: 3, price: 428 },
  { id: 3, name: '商务套房', count: 8, available: 2, price: 688 },
  { id: 4, name: '家庭房', count: 5, available: 0, price: 528 },
  { id: 5, name: '特价房', count: 12, available: 8, price: 288 },
];

export default function RoomsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">房态中心</h2>
            <p className="text-sm text-white/80 mt-1">多平台房态实时同步</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors">
            <RefreshCw className="w-4 h-4" />
            同步房态
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
              <Bed className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">总房间数</p>
              <p className="text-2xl font-bold text-gray-900">60</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <Bed className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">可售房间</p>
              <p className="text-2xl font-bold text-gray-900">18</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">今日预订</p>
              <p className="text-2xl font-bold text-gray-900">12</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900">房型列表</h3>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg text-sm font-medium">今日</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">明日</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">本周</button>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">房型名称</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">总房量</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">可售</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">已订</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">价格</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {roomTypes.map((room) => (
                <tr key={room.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                        <Bed className="w-5 h-5 text-purple-600" />
                      </div>
                      <span className="font-medium text-gray-900">{room.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-gray-900">{room.count}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      room.available === 0 ? 'bg-red-100 text-red-600' :
                      room.available < 5 ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'
                    }`}>
                      {room.available}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center text-gray-900">{room.count - room.available}</td>
                  <td className="px-6 py-4 text-center font-medium text-gray-900">¥{room.price}</td>
                  <td className="px-6 py-4 text-center">
                    <button className="px-3 py-1.5 text-purple-600 hover:bg-purple-50 rounded-lg text-sm font-medium transition-colors">
                      调价
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}