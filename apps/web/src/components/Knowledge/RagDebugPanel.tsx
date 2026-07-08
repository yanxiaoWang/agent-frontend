'use client';

import { useRef, useState, useEffect } from 'react';
import {
  KnowledgeBase,
  RagDebugResponse,
  RagChunkResult,
  RagSearchParams,
  TenantScope,
  knowledgeApi,
} from '@agent/shared';
import { ProcessingTask } from '@/src/hooks/useDocumentTasks';
import {
  Play, Upload, Loader2, CheckCircle2, FileText, AlertTriangle,
  Clock, Database, Search, Layers,
} from 'lucide-react';

type ResultTab = 'es' | 'milvus' | 'merged' | 'rerank' | 'json';
type ChunkTableMode = 'es' | 'milvus' | 'merged' | 'rerank';
type ViewFilter = 'docId' | 'recall' | 'source' | 'context' | 'prompt' | 'raw';

const FILE_TYPES = [
  { id: 'pdf', label: 'PDF', accept: '.pdf' },
  { id: 'word', label: 'Word', accept: '.doc,.docx' },
  { id: 'txt', label: 'TXT', accept: '.txt' },
  { id: 'md', label: 'MD', accept: '.md' },
];

const TASK_STATUS_LABEL: Record<string, string> = {
  PENDING: '待处理',
  UPLOADING: '上传中',
  PARSING: '解析中',
  INDEXING: '索引中',
  VECTORIZING: '向量化',
  KNOWLEDGE_GRAPH: '知识图谱',
  COMPLETED: '已完成',
  FAILED: '失败',
};

interface RagDebugPanelProps {
  knowledgeBases: KnowledgeBase[];
  scope: TenantScope | null;
  result: RagDebugResponse | null;
  isLoading: boolean;
  error: string | null;
  isFallback: boolean;
  tasks: ProcessingTask[];
  onRun: (params: Omit<RagSearchParams, 'userId' | 'storeId'>) => void;
  onTaskStarted?: (documentId: string, title: string) => void;
}

function MetricCard({ label, value, unit, highlight }: {
  label: string; value: string | number; unit?: string; highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'border-blue-200 bg-blue-50' : 'border-gray-100 bg-white'}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${highlight ? 'text-blue-600' : 'text-gray-900'}`}>
        {value}
        {unit && <span className="text-sm font-normal text-gray-400 ml-1">{unit}</span>}
      </p>
    </div>
  );
}

function SourceBadge({ source }: { source?: RagChunkResult['source'] }) {
  if (!source) return <span className="text-gray-300">—</span>;
  const styles: Record<NonNullable<RagChunkResult['source']>, string> = {
    es: 'bg-amber-50 text-amber-700 border-amber-200',
    milvus: 'bg-violet-50 text-violet-700 border-violet-200',
    both: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  const labels: Record<NonNullable<RagChunkResult['source']>, string> = {
    es: '关键词(ES)',
    milvus: '语义(Milvus)',
    both: '双路命中',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${styles[source]}`}>
      {labels[source]}
    </span>
  );
}

function ChunkTable({ chunks, mode, emptyHint }: {
  chunks: RagChunkResult[];
  mode: ChunkTableMode;
  emptyHint?: string;
}) {
  if (!chunks.length) {
    return (
      <p className="text-sm text-gray-400 text-center py-8">
        {emptyHint || '暂无结果'}
      </p>
    );
  }

  const formatScore = (v?: number) => (v != null && !Number.isNaN(v) ? v.toFixed(4) : '—');

  const headers: Record<ChunkTableMode, { key: string; label: string }[]> = {
    es: [
      { key: 'doc', label: 'DocID · Chunk' },
      { key: 'esScore', label: 'ES 匹配分' },
      { key: 'title', label: '标题' },
      { key: 'content', label: '原文片段' },
    ],
    milvus: [
      { key: 'doc', label: 'DocID · Chunk' },
      { key: 'vectorScore', label: '向量相似度' },
      { key: 'title', label: '标题' },
      { key: 'content', label: '原文片段' },
    ],
    merged: [
      { key: 'doc', label: 'DocID · Chunk' },
      { key: 'source', label: '来源' },
      { key: 'esScore', label: 'ES 分' },
      { key: 'vectorScore', label: '向量分' },
      { key: 'title', label: '标题' },
      { key: 'content', label: '原文片段' },
    ],
    rerank: [
      { key: 'doc', label: 'DocID · Chunk' },
      { key: 'source', label: '来源' },
      { key: 'rerankScore', label: 'Rerank 分' },
      { key: 'crossScore', label: 'Cross 分' },
      { key: 'title', label: '标题' },
      { key: 'content', label: '原文片段' },
    ],
  };

  const cols = headers[mode];

  const renderCell = (chunk: RagChunkResult, key: string) => {
    switch (key) {
      case 'doc':
        return (
          <span className="font-mono text-xs text-gray-600 whitespace-nowrap">
            {chunk.documentId} | {chunk.chunkIndex || `chunk_${chunk.rank}`}
          </span>
        );
      case 'esScore':
        return <span className="font-mono text-xs text-amber-600">{formatScore(chunk.esScore)}</span>;
      case 'vectorScore':
        return <span className="font-mono text-xs text-violet-600">{formatScore(chunk.vectorScore)}</span>;
      case 'rerankScore':
        return <span className="font-mono text-xs text-blue-600">{formatScore(chunk.rerankScore ?? chunk.score)}</span>;
      case 'crossScore':
        return (
          <span className="font-mono text-xs text-indigo-600">
            {formatScore(chunk.rerankScore2 ?? chunk.vectorScore)}
          </span>
        );
      case 'source':
        return <SourceBadge source={chunk.source} />;
      case 'title':
        return <span className="text-gray-800 text-xs">{chunk.documentTitle}</span>;
      case 'content':
        return <p className="line-clamp-2 text-gray-700">{chunk.content}</p>;
      default:
        return null;
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
            {cols.map((col) => (
              <th key={col.key} className="px-3 py-2 font-medium whitespace-nowrap">{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chunks.map((chunk) => (
            <tr key={chunk.id} className="border-b border-gray-50 hover:bg-blue-50/30">
              {cols.map((col) => (
                <td key={col.key} className={`px-3 py-3 ${col.key === 'content' ? 'max-w-md' : ''}`}>
                  {renderCell(chunk, col.key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function RagDebugPanel({
  knowledgeBases,
  scope,
  result,
  isLoading,
  error,
  isFallback,
  tasks,
  onRun,
  onTaskStarted,
}: RagDebugPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [kbId, setKbId] = useState(knowledgeBases[0]?.id || '');
  const [query, setQuery] = useState('酒店中午几点退房？');
  const [topK, setTopK] = useState(6);
  const [maxToken, setMaxToken] = useState(3500);
  const [scoreThreshold, setScoreThreshold] = useState(0.5);
  const [enableRerank, setEnableRerank] = useState(true);
  const [rerankThreshold, setRerankThreshold] = useState(0.35);
  const [enableMapReduce, setEnableMapReduce] = useState(false);
  const [fileType, setFileType] = useState('pdf');
  const [uploading, setUploading] = useState(false);
  const [resultTab, setResultTab] = useState<ResultTab>('rerank');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('recall');

  useEffect(() => {
    if (knowledgeBases.length && !kbId) setKbId(knowledgeBases[0].id);
  }, [knowledgeBases, kbId]);

  const selectedKb = knowledgeBases.find((k) => k.id === kbId);

  const handleRun = () => {
    onRun({
      knowledgeBaseId: kbId,
      query,
      topK,
      maxToken,
      scoreThreshold,
      enableRerank,
      rerankThreshold,
      enableMapReduce,
    });
  };

  const handleUpload = async (file: File) => {
    if (!kbId) return;
    setUploading(true);
    try {
      const res = await knowledgeApi.uploadDocuments(kbId, [file]);
      const doc = res.data?.documents?.[0];
      if (doc?.id) onTaskStarted?.(doc.id, doc.title || file.name);
    } finally {
      setUploading(false);
    }
  };

  const metrics = result?.metrics ?? {
    durationMs: result?.durationMs ?? 0,
    esRecallCount: result?.esChunks?.length ?? 0,
    milvusRecallCount: result?.milvusChunks?.length ?? 0,
    mergedCandidateCount: result?.mergedChunks?.length ?? 0,
    rerankEffectiveCount: result?.rerankChunks?.length ?? 0,
  };

  const tabChunks: Record<Exclude<ResultTab, 'json'>, RagChunkResult[]> = {
    es: result?.esChunks ?? [],
    milvus: result?.milvusChunks ?? [],
    merged: result?.mergedChunks ?? [],
    rerank: result?.rerankChunks ?? [],
  };

  const tabEmptyHints: Record<Exclude<ResultTab, 'json'>, string | undefined> = {
    es: undefined,
    milvus: undefined,
    merged: undefined,
    rerank: undefined,
  };

  const accept = FILE_TYPES.find((f) => f.id === fileType)?.accept ?? '.pdf';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* 标题栏 */}
      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-600 to-blue-500">
        <h2 className="text-white font-semibold text-lg">RAG 知识库全链路调试面板</h2>
        <p className="text-blue-100 text-xs mt-0.5">验证文档入库 → 检索召回 → Rerank → 截断 → Prompt 拼装全链路</p>
        <p className="text-blue-100 text-xs mt-0.5">文档入库预处理 → ES+Milvus 多路召回 → Rerank 重排打分 → 文本清洗过滤 → Token 阈值截断 → Map-Reduce 长文本摘要 (可选) → LLM Prompt 拼装</p>
      </div>

      <div className="flex flex-col lg:flex-row min-h-[640px]">
        {/* ── 左侧配置区 35% ── */}
        <div className="lg:w-[360px] shrink-0 border-r border-gray-100 p-5 space-y-5 bg-gray-50/50">
          {/* 文档上传入库 */}
          <section>
            <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-600" />
              文档上传入库
            </h3>
            <select
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
              className="w-full mb-2 px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
            >
              {FILE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading || !kbId}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-blue-200 rounded-xl text-sm text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-50"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              选择文件上传
            </button>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept={accept}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ''; }}
            />
            <p className="text-[10px] text-gray-400 mt-2 font-mono">document-parser · minio · task-queue</p>

            {/* 任务列表 */}
            {tasks.length > 0 && (
              <div className="mt-3 space-y-1.5 max-h-32 overflow-y-auto">
                {tasks.map((t) => (
                  <div key={t.documentId} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-100 text-xs">
                    <span className="font-mono text-gray-500 truncate max-w-[140px]">
                      task_{t.documentId.slice(-6)}
                    </span>
                    <span className="flex items-center gap-1 text-blue-600">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {TASK_STATUS_LABEL[t.status] || t.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="border-t border-dashed border-blue-200" />

          {/* 检索参数配置 */}
          <section>
            <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-600" />
              检索参数配置
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">知识库</label>
                <select
                  value={kbId}
                  onChange={(e) => setKbId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                >
                  {knowledgeBases.map((kb) => (
                    <option key={kb.id} value={kb.id}>{kb.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-1 block">用户问题</label>
                <textarea
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white resize-none"
                  placeholder="酒店中午几点退房？"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">TopK</label>
                  <input type="number" min={1} max={20} value={topK}
                    onChange={(e) => setTopK(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Max Token</label>
                  <input type="number" min={500} max={8000} value={maxToken}
                    onChange={(e) => setMaxToken(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white" />
                </div>
              </div>

              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-200">
                <span className="text-xs text-gray-600">Rerank 重排序</span>
                <div className="flex items-center gap-2">
                  <input type="number" min={0} max={1} step={0.05} value={rerankThreshold}
                    onChange={(e) => setRerankThreshold(Number(e.target.value))}
                    className="w-16 px-2 py-1 border rounded text-xs" disabled={!enableRerank} />
                  <button
                    onClick={() => setEnableRerank(!enableRerank)}
                    className={`w-10 h-5 rounded-full transition-colors ${enableRerank ? 'bg-blue-500' : 'bg-gray-300'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform mx-0.5 ${enableRerank ? 'translate-x-5' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-200">
                <span className="text-xs text-gray-600">长文本 MapReduce</span>
                <button
                  onClick={() => setEnableMapReduce(!enableMapReduce)}
                  className={`w-10 h-5 rounded-full transition-colors ${enableMapReduce ? 'bg-blue-500' : 'bg-gray-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform mx-0.5 ${enableMapReduce ? 'translate-x-5' : ''}`} />
                </button>
              </div>

              <button
                onClick={handleRun}
                disabled={isLoading || !kbId || !query.trim()}
                className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 shadow-lg shadow-blue-200"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                执行 RAG 检索
              </button>
              <p className="text-[10px] text-gray-400 font-mono text-center">rag · context-builder</p>
            </div>
          </section>
        </div>

        {/* ── 右侧结果区 65% ── */}
        <div className="flex-1 p-5 space-y-4 overflow-y-auto">
          {isFallback && (
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-700">
              <AlertTriangle className="w-3.5 h-3.5" />
              后端 debug 接口不可用，已降级模拟全链路数据
            </div>
          )}
          {error && (
            <div className="px-3 py-2 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">{error}</div>
          )}

          {!result && !isLoading && (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-20">
              <Layers className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">配置参数后点击「执行 RAG 检索」查看全链路中间数据</p>
            </div>
          )}

          {(result || isLoading) && (
            <>
              {/* 指标卡片 */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <MetricCard label="ES 全文召回" value={isLoading ? '...' : metrics.esRecallCount} unit="条" />
                <MetricCard label="Milvus 向量召回" value={isLoading ? '...' : metrics.milvusRecallCount} unit="条" />
                <MetricCard label="合并后原始候选" value={isLoading ? '...' : metrics.mergedCandidateCount} unit="条" highlight />
                <MetricCard label="Rerank 后有效片段" value={isLoading ? '...' : metrics.rerankEffectiveCount} unit="条" />
                <MetricCard label="检索总耗时" value={isLoading ? '...' : metrics.durationMs} unit="ms" />
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                </div>
              ) : result && (
                <>
                  {/* 结果 Tab */}
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="flex border-b border-gray-100 bg-gray-50">
                      {([
                        { id: 'es' as const, label: 'ES 全文检索' },
                        { id: 'milvus' as const, label: 'Milvus 向量召回' },
                        { id: 'merged' as const, label: '合并候选结果' },
                        { id: 'rerank' as const, label: 'Rerank 结果' },
                        { id: 'json' as const, label: 'Final JSON' },
                      ]).map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setResultTab(tab.id)}
                          className={`px-4 py-2.5 text-xs font-medium transition-colors ${
                            resultTab === tab.id
                              ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* 视图过滤 */}
                    <div className="flex flex-wrap gap-1.5 px-4 py-2 border-b border-gray-50">
                      {([
                        { id: 'docId' as const, label: 'Doc ID' },
                        { id: 'recall' as const, label: 'Active Recall' },
                        { id: 'source' as const, label: 'Source Data' },
                        { id: 'context' as const, label: 'Final Context' },
                        { id: 'prompt' as const, label: 'Full Prompt' },
                        { id: 'raw' as const, label: 'Raw JSON' },
                      ]).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setViewFilter(f.id)}
                          className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                            viewFilter === f.id ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="p-4 min-h-[200px]">
                      {viewFilter === 'context' ? (
                        <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4 max-h-64 overflow-auto">
                          {result.truncatedContext || '(无截断上下文)'}
                        </pre>
                      ) : viewFilter === 'prompt' ? (
                        <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4 max-h-64 overflow-auto font-mono">
                          {result.fullPrompt || result.assembledPrompt || '(无 Prompt)'}
                        </pre>
                      ) : viewFilter === 'raw' || resultTab === 'json' ? (
                        <pre className="text-xs text-green-700 bg-gray-900 rounded-lg p-4 max-h-64 overflow-auto">
                          {JSON.stringify(result.rawJson ?? result, null, 2)}
                        </pre>
                      ) : (
                        <ChunkTable
                          chunks={tabChunks[resultTab]}
                          mode={resultTab}
                          emptyHint={tabEmptyHints[resultTab]}
                        />
                      )}
                    </div>
                  </div>

                  {/* 底部双卡片 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="border border-green-200 rounded-xl p-4 bg-green-50/30">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                        <h4 className="text-sm font-medium text-gray-800">截断后上下文 Context</h4>
                      </div>
                      <pre className="text-xs text-gray-600 whitespace-pre-wrap max-h-36 overflow-auto leading-relaxed">
                        {result.truncatedContext || '(无截断上下文)'}
                      </pre>
                      {result.tokenUsage && (
                        <p className="text-[10px] text-gray-400 mt-2 font-mono">
                          {result.tokenUsage.total}/{result.tokenUsage.budget} tokens
                          {result.tokenUsage.truncatedCount ? ` · 截断 ${result.tokenUsage.truncatedCount} 段` : ''}
                        </p>
                      )}
                    </div>

                    <div className="border border-blue-200 rounded-xl p-4 bg-blue-50/30">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                        <h4 className="text-sm font-medium text-gray-800">送入 LLM 完整 Prompt</h4>
                      </div>
                      <pre className="text-xs text-gray-600 whitespace-pre-wrap max-h-36 overflow-auto leading-relaxed font-mono">
                        {result.fullPrompt || result.assembledPrompt || '(无 Prompt)'}
                      </pre>
                      <p className="text-[10px] text-gray-400 mt-2 font-mono">
                        {selectedKb?.name} · {result.embeddingModel} · {result.vectorStore}
                      </p>
                    </div>
                  </div>

                  {/* Pipeline 耗时 */}
                  <div className="flex items-center gap-4 text-xs text-gray-400 px-1">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{metrics.durationMs}ms</span>
                    <span className="flex items-center gap-1"><Database className="w-3 h-3" />{result.vectorStore}</span>
                    <span className="flex items-center gap-1"><FileText className="w-3 h-3" />TopK={result.topK}</span>
                    {scope && <span>storeId={scope.storeId || 'public'}</span>}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
