import {
  Document,
  RagChunkResult,
  RagDebugResponse,
  RagPipelineStep,
  RagSearchParams,
  RagTokenUsage,
} from '../types';

const STEP_LABELS: Record<RagPipelineStep['step'], string> = {
  scope_filter: '租户过滤',
  query_rewrite: 'Query 改写',
  embedding: '向量化',
  vector_search: '向量检索',
  rerank: '重排序',
  truncate: 'Token 截断',
  assemble: 'Prompt 拼装',
};

const estimateTokens = (text: string) => Math.floor(text.length * 0.3);

function parseRecallSource(raw: Record<string, unknown>, fallback?: RagChunkResult['source']): RagChunkResult['source'] | undefined {
  const s = String(raw.source ?? raw.recallSource ?? raw.recall_source ?? raw.channel ?? '').toLowerCase();
  if (s === 'es' || s === 'elasticsearch' || s === 'keyword' || s === 'fulltext' || s === 'full_text') return 'es';
  if (s === 'milvus' || s === 'vector' || s === 'semantic') return 'milvus';
  if (s === 'both' || s === 'hybrid' || s === 'dual') return 'both';
  return fallback;
}

function flattenChunkRaw(raw: Record<string, unknown>): Record<string, unknown> {
  const metadata = (raw.metadata && typeof raw.metadata === 'object')
    ? (raw.metadata as Record<string, unknown>)
    : {};
  const flat: Record<string, unknown> = {
    ...metadata,
    ...raw,
    source: raw.source ?? metadata.source,
    score: raw.score ?? metadata.score,
    title: raw.title ?? metadata.title,
    documentTitle: raw.documentTitle ?? metadata.documentTitle ?? metadata.title,
    documentId: raw.documentId ?? raw.docId ?? metadata.documentId ?? metadata.docId,
    chunkIndex: raw.chunkIndex ?? metadata.chunkIndex ?? metadata.chunk_index,
  };

  if (!flat.documentId && typeof flat.id === 'string') {
    const matched = String(flat.id).match(/^(.+)-chunk-(\d+)$/);
    if (matched) {
      flat.documentId = matched[1];
      flat.chunkIndex = flat.chunkIndex ?? `chunk_${matched[2]}`;
    }
  }

  return flat;
}

function readNumericField(
  source: Record<string, unknown> | undefined,
  ...keys: string[]
): number | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (value != null && value !== '') return Number(value);
  }
  return undefined;
}

function isEsSearchMode(mode: unknown): boolean {
  const m = String(mode ?? '').toLowerCase();
  return m === 'elasticsearch' || m === 'es' || m === 'fulltext' || m === 'keyword';
}

/** 将后端 chunk 条目统一映射为 RagChunkResult */
function mapBackendChunk(
  rawInput: Record<string, unknown>,
  index: number,
  defaultSource?: RagChunkResult['source'],
): RagChunkResult {
  const raw = flattenChunkRaw(rawInput);
  const documentId = String(
    raw.documentId ?? raw.docId ?? raw.document_id ?? raw.kbId ?? raw.knowledgeBaseId ?? '',
  );
  const chunkIndex = String(
    raw.chunkIndex ?? raw.chunk_index ?? raw.chunkId ?? raw.chunk_id ?? raw.index ?? `chunk_${index + 1}`,
  );
  const source = parseRecallSource(raw, defaultSource);
  const esScoreRaw = raw.esScore ?? raw.es_score ?? raw._score;
  const vectorScoreRaw = raw.vectorScore ?? raw.vector_score ?? raw.similarity;
  const rerankScore = raw.rerankScore ?? raw.rerank_score ?? raw.relevanceScore;
  const crossScore = raw.crossScore ?? raw.cross_score ?? raw.rerankScore2 ?? raw.crossEncoderScore;

  const esScore = esScoreRaw != null
    ? Number(esScoreRaw)
    : (source === 'es' ? Number(raw.score ?? 0) : undefined);
  const vectorScore = vectorScoreRaw != null
    ? Number(vectorScoreRaw)
    : (source === 'milvus' ? Number(raw.score ?? 0) : undefined);

  return {
    id: String(raw.id ?? `${documentId}-${chunkIndex}`),
    documentId,
    documentTitle: String(
      (raw.documentTitle ?? raw.document_title ?? raw.docTitle ?? raw.title ?? raw.name ?? documentId) || '未命名',
    ),
    content: String(raw.content ?? raw.text ?? raw.snippet ?? raw.preview ?? raw.chunkText ?? raw.contentPreview ?? ''),
    score: Number(rerankScore ?? vectorScore ?? esScore ?? raw.score ?? 0),
    rank: Number(raw.rank ?? index + 1),
    chunkIndex,
    truncated: Boolean(raw.truncated),
    tokenCount: raw.tokenCount != null ? Number(raw.tokenCount) : undefined,
    esScore,
    vectorScore,
    rerankScore: rerankScore != null ? Number(rerankScore) : undefined,
    rerankScore2: crossScore != null ? Number(crossScore) : undefined,
    source,
    metadata: raw.metadata as Record<string, unknown> | undefined,
  };
}

function mapChunkArray(arr: unknown, defaultSource?: RagChunkResult['source']): RagChunkResult[] {
  if (!Array.isArray(arr)) return [];
  return (arr as Record<string, unknown>[]).map((item, i) => mapBackendChunk(item, i, defaultSource));
}

function chunkKey(chunk: Pick<RagChunkResult, 'documentId' | 'chunkIndex' | 'id'>) {
  return `${chunk.documentId}:${chunk.chunkIndex ?? chunk.id}`;
}

/** 后端未返回 merge 块时，由 ES + Milvus 两路结果合成合并候选 */
function synthesizeMergedChunks(esChunks: RagChunkResult[], milvusChunks: RagChunkResult[]): RagChunkResult[] {
  const seen = new Map<string, RagChunkResult>();

  for (const chunk of esChunks) {
    const key = chunkKey(chunk);
    seen.set(key, { ...chunk, source: 'es' });
  }

  for (const chunk of milvusChunks) {
    const key = chunkKey(chunk);
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, { ...chunk, source: 'milvus' });
    } else {
      seen.set(key, {
        ...existing,
        vectorScore: chunk.vectorScore ?? existing.vectorScore,
        content: existing.content || chunk.content,
        documentTitle: existing.documentTitle || chunk.documentTitle,
        source: 'both',
      });
    }
  }

  return Array.from(seen.values());
}

function enrichChunksWithSource(
  chunks: RagChunkResult[],
  lookup: Map<string, RagChunkResult['source']>,
): RagChunkResult[] {
  return chunks.map((chunk) => {
    if (chunk.source) return chunk;
    const inferred = lookup.get(chunkKey(chunk));
    return inferred ? { ...chunk, source: inferred } : chunk;
  });
}

function toChunk(doc: Document, index: number, source: RagChunkResult['source']): RagChunkResult {
  const base = Math.max(0.95 - index * 0.06, 0.5);
  return {
    id: `chunk-${doc.id}-${index}`,
    documentId: doc.id,
    documentTitle: doc.title,
    content: doc.content?.slice(0, 300) || '酒店退房时间为中午12:00，如需延迟退房请提前联系前台。',
    score: Number(base.toFixed(4)),
    rank: index + 1,
    chunkIndex: `chunk_${index + 1}`,
    tokenCount: estimateTokens(doc.content || ''),
    esScore: source === 'es' || source === 'both' ? Number((base + 0.02).toFixed(4)) : undefined,
    vectorScore: source === 'milvus' || source === 'both' ? Number(base.toFixed(4)) : undefined,
    rerankScore: Number((base + 0.01).toFixed(4)),
    rerankScore2: Number((base - 0.005).toFixed(4)),
    source,
    metadata: { status: doc.status },
  };
}

function buildRerankChunks(chunks: RagChunkResult[], topK: number, enableRerank: boolean): RagChunkResult[] {
  const sorted = [...chunks].sort((a, b) => (b.rerankScore ?? b.score) - (a.rerankScore ?? a.score));
  return (enableRerank ? sorted : sorted.slice(0, topK)).slice(0, topK).map((c, i) => ({
    ...c,
    rank: i + 1,
    rerankScore: Number((0.98 - i * 0.015).toFixed(4)),
    rerankScore2: Number((0.975 - i * 0.012).toFixed(4)),
  }));
}

/** 从普通 search 响应构建调试视图（后端 debug 接口不可用时的降级） */
export function buildRagDebugFromSearch(
  params: RagSearchParams,
  documents: Document[],
  knowledgeBaseName?: string,
): RagDebugResponse {
  const topK = params.topK ?? 6;
  const threshold = params.scoreThreshold ?? 0;
  const maxToken = params.maxToken ?? 3500;
  const enableRerank = params.enableRerank ?? true;
  const start = Date.now();

  const pool = documents.length > 0 ? documents : [{
    id: 'mock-doc-1',
    knowledgeBaseId: params.knowledgeBaseId,
    title: '酒店服务手册',
    content: '酒店退房时间为中午12:00，如需延迟退房请提前联系前台办理。',
    status: 'INDEXED' as const,
    embeddingStatus: 'INDEXED' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  }];

  const esChunks = pool.slice(0, 6).map((d, i) => toChunk(d, i, 'es'));
  const milvusChunks = pool.slice(0, 8).map((d, i) => toChunk(d, i, 'milvus'));
  const mergedChunks = [
    ...esChunks.slice(0, 4),
    ...milvusChunks.slice(0, 4).map((c, i) => ({ ...c, id: `merged-v-${i}`, source: 'milvus' as const })),
    { ...esChunks[0], id: 'merged-both-0', source: 'both' as const },
  ];
  const rerankChunks = buildRerankChunks(mergedChunks, topK, enableRerank);

  let usedTokens = estimateTokens(params.query);
  const keptChunks: RagChunkResult[] = [];
  const truncatedChunks: RagChunkResult[] = [];

  for (const chunk of rerankChunks) {
    const chunkTokens = chunk.tokenCount ?? estimateTokens(chunk.content);
    if (usedTokens + chunkTokens <= maxToken) {
      keptChunks.push(chunk);
      usedTokens += chunkTokens;
    } else {
      truncatedChunks.push({ ...chunk, truncated: true });
    }
  }

  const truncatedContext = keptChunks
    .map((c, i) => `[${i + 1}] ${c.documentTitle} (${c.documentId}|${c.chunkIndex})\n${c.content}`)
    .join('\n\n');

  const fullPrompt = [
    '你是一个酒店经营助手，请根据以下知识库内容回答用户问题。',
    '',
    '## 检索上下文',
    truncatedContext,
    '',
    '## 用户问题',
    params.query,
    '',
    '请基于上下文准确回答，若无相关信息请说明。',
  ].join('\n');

  const durationMs = Date.now() - start + 320;

  const response: RagDebugResponse = {
    query: params.query,
    knowledgeBaseId: params.knowledgeBaseId,
    knowledgeBaseName,
    embeddingModel: 'text-embedding-3-small',
    vectorStore: 'Milvus',
    topK,
    scoreThreshold: threshold,
    maxToken,
    enableRerank,
    enableMapReduce: params.enableMapReduce,
    scopeApplied: { userId: params.userId, storeId: params.storeId, includePublic: true },
    totalCandidates: pool.length,
    chunks: keptChunks,
    droppedChunks: truncatedChunks,
    esChunks,
    milvusChunks,
    mergedChunks,
    rerankChunks,
    esTriggered: true,
    metrics: {
      durationMs,
      esRecallCount: esChunks.length,
      milvusRecallCount: milvusChunks.length,
      mergedCandidateCount: mergedChunks.length,
      rerankEffectiveCount: rerankChunks.length,
    },
    pipeline: [],
    assembledPrompt: fullPrompt,
    truncatedContext,
    fullPrompt,
    tokenUsage: {
      query: estimateTokens(params.query),
      chunks: keptChunks.reduce((s, c) => s + (c.tokenCount ?? 0), 0),
      total: usedTokens,
      budget: maxToken,
      truncatedCount: truncatedChunks.length,
    },
    durationMs,
  };

  response.rawJson = response;
  return response;
}

/**
 * 规范化后端 RAG debug 响应
 *
 * 真实接口结构（兼容多版）：
 * - vectorSearch.elasticsearch.count/candidates → ES 独立召回（计数与列表）
 * - hybrid.esCount / hybrid.milvusCount         → 多路召回统计
 * - searchResult.results                        → 流水线最终结果（仅用于 Rerank Tab，不作 ES 计数）
 * - merge / mergedCandidates                 → 两路合并去重候选
 * - truncate.rerankedPreview / afterRerank     → Rerank 后有效片段
 * - finalContext / fullPrompt                  → 截断上下文与完整 Prompt
 */
export function normalizeRagDebugResponse(raw: unknown, fallbackParams: RagSearchParams): RagDebugResponse | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const searchResult = (data.searchResult ?? data.search_result) as Record<string, unknown> | undefined;
  const searchMeta = (searchResult?.meta ?? searchResult?.metadata) as Record<string, unknown> | undefined;
  const searchResultsRaw = searchResult?.results ?? searchResult?.items ?? searchResult?.candidates;
  const searchChunks = mapChunkArray(searchResultsRaw);

  const esSearch = (data.esSearch ?? data.es_search) as Record<string, unknown> | undefined;
  const vectorSearch = (data.vectorSearch ?? data.vector_search) as Record<string, unknown> | undefined;
  const vectorElasticsearch = (vectorSearch?.elasticsearch ?? vectorSearch?.es) as Record<string, unknown> | undefined;
  const vectorMilvus = (vectorSearch?.milvus ?? vectorSearch?.vector) as Record<string, unknown> | undefined;
  const hybrid = (data.hybrid ?? data.hybridMerge ?? data.hybrid_merge) as Record<string, unknown> | undefined;
  const vectorMode = vectorSearch?.mode ?? vectorSearch?.searchMode ?? vectorSearch?.search_mode;
  const mergeBlock = (data.merge ?? hybrid ?? data.merged) as Record<string, unknown> | undefined;
  const truncate = data.truncate as Record<string, unknown> | undefined;

  const esListRaw = data.esList
    ?? data.es_list
    ?? esSearch?.candidates
    ?? esSearch?.list
    ?? esSearch?.esList
    ?? vectorElasticsearch?.candidates
    ?? vectorElasticsearch?.results
    ?? vectorElasticsearch?.list;
  const esChunks = mapChunkArray(esListRaw, 'es');

  const milvusListRaw = vectorMilvus?.candidates
    ?? vectorMilvus?.results
    ?? vectorMilvus?.list
    ?? (isEsSearchMode(vectorMode) ? undefined : (vectorSearch?.candidates ?? vectorSearch?.results));
  const milvusChunks = mapChunkArray(milvusListRaw, 'milvus');
  const esFromVectorSearch = isEsSearchMode(vectorMode)
    ? mapChunkArray(vectorSearch?.candidates ?? vectorSearch?.results, 'es')
    : [];

  const mergedListRaw = mergeBlock?.candidates
    ?? mergeBlock?.candidateList
    ?? mergeBlock?.mergedCandidates
    ?? data.mergedCandidates
    ?? data.merged_candidates;
  const mergedChunks = mapChunkArray(mergedListRaw);

  const rerankChunks = mapChunkArray(truncate?.rerankedPreview ?? truncate?.reranked_preview);

  const esTriggered = (
    data.esSearch !== undefined
    || data.es_search !== undefined
    || data.esList !== undefined
    || data.es_list !== undefined
    || data.esChunks !== undefined
    || vectorElasticsearch !== undefined
    || hybrid?.esCount != null
    || isEsSearchMode(vectorMode)
  );

  // ES / Milvus 独立召回列表：不回落到 searchResult.results（那是流水线最终结果）
  let finalEsChunks = esChunks.length ? esChunks : mapChunkArray(data.esChunks ?? data.es_chunks, 'es');
  if (!finalEsChunks.length) finalEsChunks = esFromVectorSearch;

  let finalMilvusChunks = milvusChunks.length ? milvusChunks : mapChunkArray(data.milvusChunks ?? data.milvus_chunks, 'milvus');

  let finalMergedChunks = mergedChunks.length ? mergedChunks : mapChunkArray(data.mergedChunks ?? data.merged_chunks);
  if (!finalMergedChunks.length) {
    finalMergedChunks = mapChunkArray(
      mergeBlock?.candidates
        ?? mergeBlock?.mergedCandidates
        ?? hybrid?.mergedCandidates
        ?? hybrid?.candidates,
    );
  }
  if (!finalMergedChunks.length && (finalEsChunks.length || finalMilvusChunks.length)) {
    finalMergedChunks = synthesizeMergedChunks(finalEsChunks, finalMilvusChunks);
  }

  let finalRerankChunks = rerankChunks.length
    ? rerankChunks
    : mapChunkArray(data.rerankChunks ?? data.rerank_chunks);
  if (!finalRerankChunks.length && searchChunks.length && searchMeta?.afterRerank != null) {
    finalRerankChunks = searchChunks;
  }

  const sourceLookup = new Map(finalMergedChunks.map((c) => [chunkKey(c), c.source]));
  finalRerankChunks = enrichChunksWithSource(finalRerankChunks, sourceLookup);

  const finalEsCount = readNumericField(vectorElasticsearch, 'count', 'candidateCount', 'total')
    ?? readNumericField(hybrid, 'esCount', 'es_count')
    ?? readNumericField(esSearch, 'candidateCount', 'count')
    ?? readNumericField(searchMeta, 'esCount', 'esRecallCount')
    ?? readNumericField(data, 'esCount')
    ?? finalEsChunks.length;

  const finalMilvusCount = readNumericField(vectorMilvus, 'count', 'candidateCount', 'total')
    ?? readNumericField(hybrid, 'milvusCount', 'vectorCount', 'milvus_count', 'vector_count')
    ?? (isEsSearchMode(vectorMode)
      ? 0
      : (readNumericField(vectorSearch, 'candidateCount', 'count')
        ?? readNumericField(searchMeta, 'milvusCount', 'vectorRecallCount')
        ?? finalMilvusChunks.length));

  const finalMergedCount = readNumericField(hybrid, 'mergedCount', 'totalCandidates', 'candidateCount')
    ?? readNumericField(searchMeta, 'totalCandidates')
    ?? readNumericField(mergeBlock, 'candidateCount', 'count')
    ?? readNumericField(data, 'mergedCandidateCount')
    ?? finalMergedChunks.length;

  const finalRerankCount = searchMeta?.afterRerank != null
    ? Number(searchMeta.afterRerank)
    : (truncate?.afterRerank != null
      ? Number(truncate.afterRerank)
      : (truncate?.after_rerank != null
        ? Number(truncate.after_rerank)
        : finalRerankChunks.length));

  const durationMs = Number(
    data.durationMs ?? data.duration_ms ?? data.elapsedMs ?? data.totalDurationMs ?? 0,
  );

  const truncatedContext = data.finalContext != null
    ? String(data.finalContext)
    : (data.final_context != null
      ? String(data.final_context)
      : (truncate?.finalContext != null
        ? String(truncate.finalContext)
        : (truncate?.final_context != null
          ? String(truncate.final_context)
          : (truncate?.context != null
            ? String(truncate.context)
            : (truncate?.truncatedContext != null
              ? String(truncate.truncatedContext)
              : (data.truncatedContext ? String(data.truncatedContext) : undefined))))));

  const fullPrompt = data.fullPrompt != null
    ? String(data.fullPrompt)
    : (data.full_prompt != null
      ? String(data.full_prompt)
      : (truncate?.fullPrompt != null
        ? String(truncate.fullPrompt)
        : (data.assembledPrompt ? String(data.assembledPrompt) : undefined)));

  const tokenUsageRaw = (truncate?.tokenUsage ?? data.tokenUsage) as Record<string, unknown> | undefined;

  const result: RagDebugResponse = {
    query: String(data.query ?? fallbackParams.query),
    rewrittenQuery: data.rewrittenQuery ? String(data.rewrittenQuery) : undefined,
    knowledgeBaseId: String(data.knowledgeBaseId ?? fallbackParams.knowledgeBaseId),
    knowledgeBaseName: data.knowledgeBaseName ? String(data.knowledgeBaseName) : undefined,
    embeddingModel: data.embeddingModel ? String(data.embeddingModel) : undefined,
    vectorStore: data.vectorStore ? String(data.vectorStore) : 'Milvus',
    topK: Number(data.topK ?? fallbackParams.topK ?? 6),
    scoreThreshold: data.scoreThreshold != null ? Number(data.scoreThreshold) : fallbackParams.scoreThreshold,
    maxToken: data.maxToken != null ? Number(data.maxToken) : fallbackParams.maxToken,
    enableRerank: data.enableRerank != null ? Boolean(data.enableRerank) : fallbackParams.enableRerank,
    enableMapReduce: data.enableMapReduce != null ? Boolean(data.enableMapReduce) : fallbackParams.enableMapReduce,
    scopeApplied: data.scopeApplied as RagDebugResponse['scopeApplied'],
    totalCandidates: finalMergedCount || finalMilvusCount,
    chunks: finalRerankChunks.length ? finalRerankChunks : finalMergedChunks,
    droppedChunks: mapChunkArray(truncate?.dropped ?? data.droppedChunks, 'milvus'),
    esChunks: finalEsChunks.length ? finalEsChunks : (esTriggered ? [] : undefined),
    milvusChunks: finalMilvusChunks.length ? finalMilvusChunks : undefined,
    mergedChunks: finalMergedChunks.length ? finalMergedChunks : undefined,
    rerankChunks: finalRerankChunks.length ? finalRerankChunks : undefined,
    esTriggered,
    metrics: {
      durationMs: Number((data.metrics as Record<string, unknown> | undefined)?.durationMs ?? durationMs),
      esRecallCount: finalEsCount,
      milvusRecallCount: finalMilvusCount,
      mergedCandidateCount: finalMergedCount,
      rerankEffectiveCount: finalRerankCount,
    },
    pipeline: Array.isArray(data.pipeline)
      ? (data.pipeline as Record<string, unknown>[]).map((s) => ({
          step: (s.step as RagPipelineStep['step']) || 'vector_search',
          label: String(s.label ?? STEP_LABELS[(s.step as RagPipelineStep['step']) || 'vector_search']),
          status: (s.status as RagPipelineStep['status']) || 'completed',
          durationMs: s.durationMs != null ? Number(s.durationMs) : undefined,
          input: s.input,
          output: s.output,
          message: s.message ? String(s.message) : undefined,
        }))
      : [],
    assembledPrompt: fullPrompt,
    truncatedContext,
    fullPrompt,
    tokenUsage: tokenUsageRaw ? {
      query: Number(tokenUsageRaw.query ?? 0),
      chunks: Number(tokenUsageRaw.chunks ?? 0),
      total: Number(tokenUsageRaw.total ?? 0),
      budget: Number(tokenUsageRaw.budget ?? fallbackParams.maxToken ?? 3500),
      truncatedCount: tokenUsageRaw.truncatedCount != null ? Number(tokenUsageRaw.truncatedCount) : undefined,
    } as RagTokenUsage : undefined,
    durationMs: Number((data.metrics as Record<string, unknown> | undefined)?.durationMs ?? durationMs),
    rawJson: data,
  };

  return result;
}
