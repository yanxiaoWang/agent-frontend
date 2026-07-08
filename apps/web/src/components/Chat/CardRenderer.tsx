'use client';

import {
  BusinessCard,
  AlertData,
  ChartData,
  TableData,
  KnowledgeBaseData,
  WorkflowData,
  OrderData,
} from '@agent/shared';
import ReviewCard from './ReviewCard';
import StorePerformanceCard from './StorePerformanceCard';
import TaskCard from './TaskCard';

interface CardRendererProps {
  card: BusinessCard;
}

function AlertCardView({ data }: { data: AlertData }) {
  const colorMap = {
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-orange-50 border-orange-200 text-orange-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  };

  return (
    <div className={`rounded-xl border p-4 ${colorMap[data.type]}`}>
      <h4 className="font-medium mb-1">{data.title}</h4>
      <p className="text-sm">{data.message}</p>
    </div>
  );
}

function TableCardView({ data }: { data: TableData }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 font-medium text-gray-900">{data.title}</div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              {data.columns.map((col) => (
                <th key={col} className="px-4 py-2 text-left text-gray-600 font-medium">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={i} className="border-t border-gray-50">
                {data.columns.map((col) => (
                  <td key={col} className="px-4 py-2 text-gray-800">{String(row[col] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ChartCardView({ data }: { data: ChartData }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4">
      <h4 className="font-medium text-gray-900 mb-3">{data.title}</h4>
      <div className="space-y-2">
        {data.datasets.map((dataset) => (
          <div key={dataset.label}>
            <p className="text-xs text-gray-500 mb-1">{dataset.label}</p>
            <div className="flex items-end gap-1 h-16">
              {dataset.data.map((value, i) => (
                <div
                  key={i}
                  className="flex-1 bg-purple-400 rounded-t"
                  style={{ height: `${Math.max(8, (value / Math.max(...dataset.data)) * 100)}%` }}
                  title={`${data.labels[i]}: ${value}`}
                />
              ))}
            </div>
            <div className="flex gap-1 mt-1">
              {data.labels.map((label) => (
                <span key={label} className="flex-1 text-xs text-gray-400 text-center truncate">{label}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function KnowledgeBaseCardView({ data }: { data: KnowledgeBaseData }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
      <p className="text-sm text-gray-500">查询：{data.query}</p>
      {data.results.map((item) => (
        <div key={item.id} className="p-3 bg-gray-50 rounded-lg">
          <p className="font-medium text-gray-900 text-sm">{item.name}</p>
          <p className="text-xs text-gray-500 mt-1">{item.description}</p>
        </div>
      ))}
    </div>
  );
}

function WorkflowCardView({ data }: { data: WorkflowData }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4">
      <h4 className="font-medium text-gray-900">{data.name}</h4>
      <p className="text-sm text-gray-500 mt-1">{data.description}</p>
      {data.status && (
        <span className="inline-block mt-2 px-2 py-0.5 bg-purple-100 text-purple-600 text-xs rounded-full">
          {data.status}
        </span>
      )}
    </div>
  );
}

function OrderCardView({ data }: { data: { title?: string; items: OrderData[] } }) {
  const statusLabel: Record<OrderData['status'], string> = {
    pending: '待确认',
    confirmed: '已确认',
    completed: '已完成',
    cancelled: '已取消',
  };

  return (
    <div className="space-y-3">
      {data.title && <p className="text-sm font-medium text-gray-700">{data.title}</p>}
      {data.items.map((order) => (
        <div key={order.id} className="bg-white border border-gray-100 rounded-xl p-4">
          <div className="flex justify-between items-start mb-2">
            <span className="font-medium text-gray-900 text-sm">{order.orderNo}</span>
            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
              {statusLabel[order.status]}
            </span>
          </div>
          <p className="text-sm text-gray-600">{order.customerName} · {order.roomType}</p>
          <p className="text-xs text-gray-400 mt-1">{order.checkIn} — {order.checkOut}</p>
          <p className="text-sm font-medium text-purple-600 mt-2">¥{order.amount.toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * 业务卡片统一渲染入口，按 card.type 分发到对应业务组件
 */
export default function CardRenderer({ card }: CardRendererProps) {
  switch (card.type) {
    case 'review':
      return <ReviewCard data={card.data} />;
    case 'store_performance':
      return <StorePerformanceCard data={card.data} />;
    case 'task':
      return <TaskCard data={card.data} />;
    case 'order':
      return <OrderCardView data={card.data} />;
    case 'chart':
      return <ChartCardView data={card.data} />;
    case 'table':
      return <TableCardView data={card.data} />;
    case 'alert':
      return <AlertCardView data={card.data} />;
    case 'knowledge_base':
      return <KnowledgeBaseCardView data={card.data} />;
    case 'workflow':
      return <WorkflowCardView data={card.data} />;
    default:
      return null;
  }
}
