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

export type ActionType = 'MESSAGE' | 'SKILL' | 'WORKFLOW';

export interface QuickAction {
  id: string;
  name: string;
  key: string;
  label: string;
  icon: string;
  color: string;
  actionType: ActionType;
  message?: string;
  skillKey?: string;
  workflowKey?: string;
  parameters?: Record<string, any>;
  sortOrder: number;
  isActive: boolean;
  storeId?: string;
  createdAt: Date;
  updatedAt: Date;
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

export interface BusinessCard {
  type: CardType;
  storePerformance?: StorePerformanceData;
  knowledgeBase?: KnowledgeBaseData;
  workflow?: WorkflowData;
  chart?: ChartData;
  table?: TableData;
  alert?: AlertData;
  review?: ReviewData;
  reviews?: ReviewData[];
  task?: TaskData;
  tasks?: TaskData[];
  order?: OrderData;
  orders?: OrderData[];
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

export interface ReviewData {
  id: string;
  platform: 'meituan' | 'ctrip' | 'douyin';
  score: number;
  content: string;
  customerName: string;
  date: string;
  replyStatus: 'pending' | 'replied';
  tags?: string[];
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
}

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

export interface KnowledgeBase {
  id: string;
  name: string;
  description?: string;
  userId: string;
  storeId?: string;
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
