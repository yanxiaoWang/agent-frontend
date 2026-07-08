import { StorePerformanceData } from '@agent/shared';
import { TrendingUp, TrendingDown, ShoppingCart, DollarSign, Users, Repeat } from 'lucide-react';

interface StorePerformanceCardProps {
  data: StorePerformanceData;
}

export default function StorePerformanceCard({ data }: StorePerformanceCardProps) {
  const formatCurrency = (value: number | undefined | null) => {
    return Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const ordersTrend = data.ordersTrend ?? 0;
  const revenueTrend = data.revenueTrend ?? 0;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-primary-500 to-brand-500 px-4 py-3">
        <div className="flex items-center justify-between">
          <h3 className="text-white font-medium">📊 经营数据分析</h3>
          <span className="text-white/80 text-sm">{data.date}</span>
        </div>
      </div>
      
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-blue-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <ShoppingCart className="w-4 h-4 text-blue-600" />
              <span className="text-xs text-blue-600 font-medium">订单总数</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-gray-800">{data.totalOrders}</span>
              <span className={`text-xs flex items-center ${ordersTrend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {ordersTrend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(ordersTrend)}%
              </span>
            </div>
          </div>
          
          <div className="bg-green-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-green-600" />
              <span className="text-xs text-green-600 font-medium">总收入</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-gray-800">¥{formatCurrency(data.totalRevenue)}</span>
              <span className={`text-xs flex items-center ${revenueTrend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {revenueTrend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(revenueTrend)}%
              </span>
            </div>
          </div>
          
          <div className="bg-orange-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-orange-600" />
              <span className="text-xs text-orange-600 font-medium">客单价</span>
            </div>
            <div className="text-xl font-bold text-gray-800">¥{formatCurrency(data.avgOrderValue)}</div>
          </div>
          
          <div className="bg-purple-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-purple-600" />
              <span className="text-xs text-purple-600 font-medium">新客数</span>
            </div>
            <div className="text-xl font-bold text-gray-800">{data.newCustomers}</div>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <Repeat className="w-4 h-4 text-gray-600" />
            <span className="text-xs text-gray-600 font-medium">复购客户</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold text-gray-800">{data.repeatCustomers}</span>
            <span className="text-sm text-gray-500">人</span>
          </div>
        </div>
      </div>
    </div>
  );
}