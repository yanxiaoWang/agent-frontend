export interface User {
  id: string;
  email: string;
  phone?: string;
  nickname?: string;
  avatar?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'ADMIN' | 'MERCHANT' | 'STAFF';

export interface Store {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  type: StoreType;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export type StoreType = 'HOTEL' | 'RETAIL' | 'RESTAURANT' | 'OTHER';

export type MessageType = 'text' | 'card' | 'markdown' | 'mixed';

export type CardType = 
  | 'store_performance'
  | 'knowledge_base'
  | 'workflow'
  | 'chart'
  | 'table'
  | 'alert'
  | 'review'
  | 'task'
  | 'order';

/** SSE 流式事件类型，与后端 /agent/chat/stream 返回的 data.type 对应 */
export type StreamEventType = 'metadata' | 'text' | 'card' | 'end' | 'error' | 'thinking' | 'workflow_progress' | 'data_source_call';

export type DataSourceType = 'database' | 'knowledge_base' | 'workflow' | 'skill' | 'function_calling' | 'llm_direct' | 'api';

export interface DataSourceCallData {
  callId: string;
  sourceType: DataSourceType;
  sourceName: string;
  operation: string;
  status: 'starting' | 'executing' | 'completed' | 'failed';
  parameters?: Record<string, any>;
  resultSummary?: string;
  error?: string;
  duration?: number;
  rowCount?: number;
  skillKey?: string;
  functionName?: string;
  tableName?: string;
  apiEndpoint?: string;
}

export type MessageStatus = 'thinking' | 'querying' | 'processing' | 'completed' | 'failed';

export interface ToolCall {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  result?: string;
  params?: Record<string, any>;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  messageType?: MessageType;
  card?: BusinessCard;
  status?: MessageStatus;
  toolCalls?: ToolCall[];
}

// ─── 业务卡片数据类型 ───────────────────────────────────────────

export interface ReviewItem {
  id: string;
  platform: 'meituan' | 'ctrip' | 'douyin';
  platformLabel?: string;
  score: number;
  content: string;
  customerName: string;
  date: string;
  stayDate?: string;
  replyStatus: 'pending' | 'replied';
  tags?: string[];
  images?: Array<{ url: string }>;
}

/** @deprecated 使用 ReviewItem */
export type ReviewData = ReviewItem;

export interface ReviewCardData {
  title?: string;
  summary?: {
    total: number;
    pendingReply: number;
    avgScore?: number;
  };
  items: ReviewItem[];
}

export interface TaskCardData {
  title?: string;
  items: TaskData[];
}

export interface OrderCardData {
  title?: string;
  items: OrderData[];
}

/**
 * 业务卡片判别联合类型
 * type 决定 data 结构，前端 CardRenderer 按 type 分发到对应组件
 */
export type BusinessCard =
  | { type: 'review'; data: ReviewCardData }
  | { type: 'store_performance'; data: StorePerformanceData }
  | { type: 'task'; data: TaskCardData }
  | { type: 'order'; data: OrderCardData }
  | { type: 'chart'; data: ChartData }
  | { type: 'table'; data: TableData }
  | { type: 'alert'; data: AlertData }
  | { type: 'knowledge_base'; data: KnowledgeBaseData }
  | { type: 'workflow'; data: WorkflowData };

/** 非流式聊天响应中附带的卡片数据 */
export interface ChatResponseData {
  content: string;
  sessionId: string;
  timestamp: Date;
  messageType?: MessageType;
  card?: BusinessCard;
}

export interface KnowledgeBaseData {
  query: string;
  results: Array<{
    id: string;
    name: string;
    description: string;
    type: string;
  }>;
}

export interface WorkflowData {
  id: string;
  name: string;
  description: string;
  status?: string;
}

export interface ChartData {
  type: 'line' | 'bar' | 'pie';
  title: string;
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    color?: string;
  }>;
}

export interface TableData {
  title: string;
  columns: string[];
  rows: Array<Record<string, any>>;
}

export interface AlertData {
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
}

export interface TaskData {
  id: string;
  title: string;
  type: 'repair' | 'cleaning' | 'maintenance' | 'other';
  status: 'pending' | 'processing' | 'completed';
  priority: 'high' | 'medium' | 'low';
  assignee?: string;
  createdAt: string;
  deadline?: string;
}

export interface OrderData {
  id: string;
  orderNo: string;
  customerName: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  amount: number;
}

export interface ThinkingData {
  step: number;
  totalSteps: number;
  title: string;
  description: string;
  code?: string;
  file?: string;
  tags?: string[];
  duration?: number;
}

export interface WorkflowProgressData {
  stepIndex: number;
  stepName: string;
  status: 'starting' | 'executing' | 'completed' | 'failed';
  totalSteps: number;
  duration?: number;
  error?: string;
}

export interface MetadataPayload {
  messageType: MessageType;
  sessionId: string;
  userId: string;
  storeId?: string;
}

export interface StreamEvent<T = any> {
  eventId: string;
  timestamp: number;
  sequence: number;
  traceId: string;
  type: StreamEventType;
  payload: T;
}

export interface StreamEventRaw {
  type: StreamEventType;
  messageType?: MessageType;
  content?: string;
  card?: BusinessCard;
  error?: string;
  thinking?: ThinkingData;
  progress?: WorkflowProgressData;
  dataSourceCall?: DataSourceCallData;
  payload?: ThinkingData | WorkflowProgressData | DataSourceCallData | { content?: string; card?: BusinessCard };
}

/** chatStream onMessage 回调的联合类型，按 type 字段区分不同事件载荷 */
export type ChatStreamEvent =
  | { type: 'metadata'; messageType?: MessageType; card?: BusinessCard; sessionId?: string }
  | { type: 'text'; content?: string; payload?: { content?: string } }
  | { type: 'card'; card?: BusinessCard; payload?: { card?: BusinessCard } }
  | ({ type: 'thinking' } & ThinkingData & { payload?: ThinkingData })
  | { type: 'workflow_progress'; payload?: WorkflowProgressData; progress?: WorkflowProgressData }
  | { type: 'data_source_call'; payload: DataSourceCallData }
  | { type: 'end'; content?: string }
  | { type: 'error'; error?: string };

export interface StorePerformanceData {
  date: string;
  totalOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  newCustomers: number;
  repeatCustomers: number;
  ordersTrend: number;
  revenueTrend: number;
}

export interface ChatSession {
  id: string;
  userId: string;
  storeId?: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

type KnowledgeBaseType =  'FAQ' | 'MANUAL'|'POLICY'|'DATA_ANALYSIS';

export interface KnowledgeBase {
  id: string;
  name: string;
  type: KnowledgeBaseType;
  description?: string;
  userId: string;
  storeId?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: string;
  knowledgeBaseId: string;
  title: string;
  content: string;
  status: 'PENDING' | 'INDEXED' | 'FAILED';
  embeddingStatus: 'PENDING' | 'INDEXED' | 'FAILED';
  sourceUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PromptTemplate {
  id: string;
  name: string;
  key: string;
  content: string;
  variables: string[];
  description?: string;
  category?: string;
  userId: string;
  storeId?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export interface Skill {
  id: string;
  name: string;
  key: string;
  description?: string;
  type: SkillType;
  config: Record<string, any>;
  userId: string;
  storeId?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export type SkillType = 'WEB_SEARCH' | 'DATA_ANALYSIS' | 'COMPUTER_USE' | 'WORKFLOW' | 'CUSTOM';

export interface ComputerSession {
  id: string;
  userId: string;
  storeId?: string;
  status: SessionStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type SessionStatus = 'CREATED' | 'ACTIVE' | 'PAUSED' | 'TERMINATED';

export interface Operation {
  id: string;
  sessionId: string;
  type: OperationType;
  data: Record<string, any>;
  result?: Record<string, any>;
  status: OperationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type OperationType = 'CLICK' | 'TYPE' | 'SCROLL' | 'NAVIGATE' | 'CAPTURE' | 'EXECUTE';

export type OperationStatus = 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED';

export interface SyncAccount {
  id: string;
  storeId: string;
  platform: SyncPlatform;
  name: string;
  credentials: Record<string, any>;
  status: 'ACTIVE' | 'INACTIVE' | 'ERROR';
  lastSyncAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type SyncPlatform = 'MEITUAN' | 'CTRIP' | 'ELEME' | 'SAAS';

export interface SyncLog {
  id: string;
  accountId: string;
  syncType: string;
  status: 'SUCCESS' | 'FAILED';
  message?: string;
  data?: Record<string, any>;
  createdAt: Date;
}

export interface AgentWorkflow {
  id: string;
  name: string;
  key: string;
  description?: string;
  config: Record<string, any>;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export interface Plan {
  id: string;
  workflowId: string;
  input: Record<string, any>;
  status: PlanStatus;
  steps: Record<string, any>[];
  currentStep: number;
  createdAt: Date;
  updatedAt: Date;
}

export type PlanStatus = 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED';

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  expiresIn?: number;
  user: User;
  stores?: Store[];
}

export interface RegisterDto {
  email: string;
  password: string;
  phone?: string;
  nickname?: string;
}

export interface ChatDto {
  message: string;
  sessionId: string;
  userId: string;
  storeId?: string;
  model?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  code: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export * from './tenant';
export * from './rag';
export * from './quick-action';
