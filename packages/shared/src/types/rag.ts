/** RAG 检索调试 — 全链路中间数据结构 */

export type RagPipelineStepName =
  | 'scope_filter'
  | 'query_rewrite'
  | 'embedding'
  | 'vector_search'
  | 'rerank'
  | 'truncate'
  | 'assemble';

export type RagStepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

export interface RagSearchParams {
  knowledgeBaseId: string;
  query: string;
  topK?: number;
  scoreThreshold?: number;
  maxToken?: number;
  enableRerank?: boolean;
  rerankThreshold?: number;
  enableMapReduce?: boolean;
  userId?: string;
  storeId?: string;
}

export interface RagChunkResult {
  id: string;
  documentId: string;
  documentTitle: string;
  content: string;
  score: number;
  rank: number;
  chunkIndex?: string;
  truncated?: boolean;
  tokenCount?: number;
  esScore?: number;
  vectorScore?: number;
  rerankScore?: number;
  rerankScore2?: number;
  /** 召回来源：es=关键词 / milvus=语义 / both=双路命中 */
  source?: 'es' | 'milvus' | 'both';
  metadata?: Record<string, unknown>;
}

export type RagRecallSource = NonNullable<RagChunkResult['source']>;

export interface RagPipelineStep {
  step: RagPipelineStepName;
  label: string;
  status: RagStepStatus;
  durationMs?: number;
  input?: unknown;
  output?: unknown;
  message?: string;
}

export interface RagTokenUsage {
  query: number;
  chunks: number;
  total: number;
  budget: number;
  truncatedCount?: number;
}

export interface RagDebugMetrics {
  durationMs: number;
  esRecallCount: number;
  milvusRecallCount: number;
  /** 两路合并去重后的原始候选数 */
  mergedCandidateCount: number;
  rerankEffectiveCount: number;
}

export interface RagDebugResponse {
  query: string;
  rewrittenQuery?: string;
  knowledgeBaseId: string;
  knowledgeBaseName?: string;
  embeddingModel?: string;
  vectorStore?: string;
  topK: number;
  scoreThreshold?: number;
  maxToken?: number;
  enableRerank?: boolean;
  enableMapReduce?: boolean;
  scopeApplied?: { userId?: string; storeId?: string; includePublic: boolean };
  totalCandidates: number;
  chunks: RagChunkResult[];
  droppedChunks?: RagChunkResult[];
  /** ES 全文召回 */
  esChunks?: RagChunkResult[];
  /** Milvus 向量召回 */
  milvusChunks?: RagChunkResult[];
  /** 两路合并去重后的候选 */
  mergedChunks?: RagChunkResult[];
  /** Rerank 后结果 */
  rerankChunks?: RagChunkResult[];
  /** 本次响应是否包含 ES 检索段（esSearch / esList 字段存在） */
  esTriggered?: boolean;
  metrics?: RagDebugMetrics;
  pipeline: RagPipelineStep[];
  assembledPrompt?: string;
  truncatedContext?: string;
  fullPrompt?: string;
  tokenUsage?: RagTokenUsage;
  durationMs?: number;
  rawJson?: unknown;
}

export interface DocumentTaskInfo {
  documentId: string;
  documentTitle: string;
  knowledgeBaseId: string;
  knowledgeBaseName?: string;
  status: string;
  progress: number;
  step: string;
  message: string;
  updatedAt?: string;
}
