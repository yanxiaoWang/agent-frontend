'use client';

import { Star, MessageSquare, ThumbsUp, AlertCircle } from 'lucide-react';

const reviews = [
  { id: 1, guest: '匿名用户', rating: 3, date: '1月6日', content: '房间设施比较旧，卫生一般，价格偏高，下次不会再来了。', tags: ['设施陈旧', '卫生'], status: 'pending' },
  { id: 2, guest: '李女士', rating: 5, date: '1月5日', content: '非常满意！服务态度很好，房间干净整洁，早餐丰富，下次还会来。', tags: ['服务态度', '早餐', '房间干净'], status: 'replied' },
  { id: 3, guest: '张先生', rating: 3, date: '1月4日', content: '卫生间有异味，空调噪音大，影响休息。', tags: ['卫生间', '噪音'], status: 'pending' },
  { id: 4, guest: '王女士', rating: 4, date: '1月3日', content: '整体不错，就是位置稍微有点偏，周边吃饭不太方便。', tags: ['位置'], status: 'replied' },
  { id: 5, guest: '刘先生', rating: 2, date: '1月2日', content: '入住时被告知没有预订记录，等待了很久才解决，体验非常差！', tags: ['预订问题'], status: 'pending' },
];

export default function ReviewsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">评价管理</h2>
            <p className="text-sm text-white/80 mt-1">自动回复生成与管理</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
              <Star className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">平均评分</p>
              <p className="text-2xl font-bold text-gray-900">4.7</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
              <ThumbsUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">好评率</p>
              <p className="text-2xl font-bold text-gray-900">85%</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待处理差评</p>
              <p className="text-2xl font-bold text-gray-900">3</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">回复率</p>
              <p className="text-2xl font-bold text-gray-900">92%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900">评价列表</h3>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg text-sm font-medium">全部</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">待回复</button>
              <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium">差评</button>
            </div>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {reviews.map((review) => (
            <div key={review.id} className="px-6 py-4 hover:bg-gray-50">
              <div className="flex gap-4">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-medium text-purple-600">{review.guest[0]}</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-gray-900">{review.guest}</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star 
                            key={star} 
                            className={`w-4 h-4 ${star <= review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} 
                          />
                        ))}
                      </div>
                      <span className="text-xs text-gray-500">{review.date}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      review.status === 'pending' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'
                    }`}>
                      {review.status === 'pending' ? '待回复' : '已回复'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{review.content}</p>
                  <div className="flex items-center gap-2 mb-3">
                    {review.tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                        {tag}
                      </span>
                    ))}
                  </div>
                  {review.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
                        AI生成回复
                      </button>
                      <button className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                        手动回复
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}