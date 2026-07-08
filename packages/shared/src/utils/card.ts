import {
  BusinessCard,
  CardType,
  ReviewItem,
  ReviewCardData,
  StorePerformanceData,
  TaskData,
  OrderData,
  ChartData,
  TableData,
  AlertData,
  KnowledgeBaseData,
  WorkflowData,
} from '../types';

const PLATFORM_LABELS: Record<ReviewItem['platform'], string> = {
  meituan: '美团',
  ctrip: '携程',
  douyin: '抖音',
};

export function getReviewPlatformLabel(platform: ReviewItem['platform']): string {
  return PLATFORM_LABELS[platform] || platform;
}

function normalizeReviewItem(raw: Record<string, unknown>): ReviewItem {
  const platform = (raw.platform as ReviewItem['platform']) || 'meituan';
  return {
    id: String(raw.id ?? ''),
    platform,
    platformLabel: (raw.platformLabel as string) || getReviewPlatformLabel(platform),
    score: Number(raw.score ?? raw.rating ?? 0),
    content: String(raw.content ?? ''),
    customerName: String(raw.customerName ?? raw.username ?? '匿名用户'),
    date: String(raw.date ?? ''),
    stayDate: raw.stayDate ? String(raw.stayDate) : undefined,
    replyStatus: (raw.replyStatus as ReviewItem['replyStatus']) || 'pending',
    tags: Array.isArray(raw.tags) ? raw.tags as string[] : [],
    images: Array.isArray(raw.images) ? raw.images as Array<{ url: string }> : [],
  };
}

function normalizeStorePerformanceData(raw: Record<string, unknown>): StorePerformanceData {
  return {
    date: String(raw.date ?? ''),
    totalOrders: Number(raw.totalOrders ?? raw.total_orders ?? 0),
    totalRevenue: Number(raw.totalRevenue ?? raw.total_revenue ?? 0),
    avgOrderValue: Number(raw.avgOrderValue ?? raw.avg_order_value ?? 0),
    newCustomers: Number(raw.newCustomers ?? raw.new_customers ?? 0),
    repeatCustomers: Number(raw.repeatCustomers ?? raw.repeat_customers ?? 0),
    ordersTrend: Number(raw.ordersTrend ?? raw.orders_trend ?? 0),
    revenueTrend: Number(raw.revenueTrend ?? raw.revenue_trend ?? 0),
  };
}

/**
 * 将后端返回的卡片 JSON 规范化为判别联合类型 BusinessCard。
 * 兼容旧格式（reviews / storePerformance 等平铺字段）和新格式（type + data）。
 */
export function normalizeBusinessCard(raw: unknown): BusinessCard | null {
  if (!raw || typeof raw !== 'object') return null;

  const card = raw as Record<string, unknown>;
  const type = card.type as CardType | undefined;
  if (!type) return null;

  // 新格式：{ type, data }
  if (card.data && typeof card.data === 'object') {
    if (type === 'review') {
      const data = card.data as Record<string, unknown>;
      const items = Array.isArray(data.items)
        ? data.items.map((item) => normalizeReviewItem(item as Record<string, unknown>))
        : [];
      return {
        type: 'review',
        data: {
          title: data.title as string | undefined,
          summary: data.summary as ReviewCardData['summary'],
          items,
        },
      };
    }
    if (type === 'store_performance') {
      return {
        type: 'store_performance',
        data: normalizeStorePerformanceData(card.data as Record<string, unknown>),
      };
    }
    return { type, data: card.data } as BusinessCard;
  }

  // 旧格式兼容
  switch (type) {
    case 'review': {
      const items: ReviewItem[] = [];
      if (Array.isArray(card.reviews)) {
        items.push(...card.reviews.map((r) => normalizeReviewItem(r as Record<string, unknown>)));
      } else if (card.review) {
        items.push(normalizeReviewItem(card.review as Record<string, unknown>));
      }
      if (items.length === 0) return null;
      return { type: 'review', data: { items } };
    }
    case 'store_performance':
      if (card.storePerformance) {
        return {
          type: 'store_performance',
          data: normalizeStorePerformanceData(card.storePerformance as Record<string, unknown>),
        };
      }
      break;
    case 'task': {
      const items = (card.tasks || (card.task ? [card.task] : [])) as TaskData[];
      if (items.length === 0) return null;
      return { type: 'task', data: { items } };
    }
    case 'order': {
      const items = (card.orders || (card.order ? [card.order] : [])) as OrderData[];
      if (items.length === 0) return null;
      return { type: 'order', data: { items } };
    }
    case 'chart':
      if (card.chart) return { type: 'chart', data: card.chart as ChartData };
      break;
    case 'table':
      if (card.table) return { type: 'table', data: card.table as TableData };
      break;
    case 'alert':
      if (card.alert) return { type: 'alert', data: card.alert as AlertData };
      break;
    case 'knowledge_base':
      if (card.knowledgeBase) return { type: 'knowledge_base', data: card.knowledgeBase as KnowledgeBaseData };
      break;
    case 'workflow':
      if (card.workflow) return { type: 'workflow', data: card.workflow as WorkflowData };
      break;
  }

  return null;
}
