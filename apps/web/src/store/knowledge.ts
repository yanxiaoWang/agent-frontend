import { create } from 'zustand';
import {
  KnowledgeBase,
  Document,
  PromptTemplate,
  Skill,
  TenantScope,
} from '@agent/shared';
import { knowledgeApi } from '@agent/shared';
import {
  buildScopeKey,
  filterByScope,
  assertTenantAccess,
  withTenantScope,
} from '@agent/shared';

/**
 * 知识库 Store — 多租户数据隔离
 *
 * 隔离策略：
 * - KnowledgeBase / Document / Prompt / Skill：门店级（userId + storeId）
 * - storeId 为 null 的资源为公用，所有门店均可见
 * - 切换门店清空缓存并重新拉取
 *
 * 数据流：useTenantScope → setScope → API 带 scope 参数 → 客户端 filterByScope 二次过滤
 */

type TabType = 'knowledge' | 'documents' | 'prompts' | 'skills';

interface KnowledgeState {
  scopeKey: string;
  scope: TenantScope | null;
  /** 当前作用域数据是否已加载，null 表示未加载 */
  dataLoadedForScope: string | null;

  knowledgeBases: KnowledgeBase[];
  documents: Document[];
  prompts: PromptTemplate[];
  skills: Skill[];

  selectedKnowledgeBase: KnowledgeBase | null;
  activeTab: TabType;
  isLoading: boolean;
  deletingDocumentId: string | null;
  error: string | null;

  setScope: (scope: TenantScope) => void;
  setActiveTab: (tab: TabType) => void;
  setSelectedKnowledgeBase: (kb: KnowledgeBase | null) => void;
  resetForScopeChange: () => void;

  loadKnowledgeBases: () => Promise<void>;
  loadDocuments: (knowledgeBaseId: string) => Promise<void>;
  loadPrompts: () => Promise<void>;
  loadSkills: () => Promise<void>;
  loadActiveTab: () => Promise<void>;

  createKnowledgeBase: (data: { name: string; description?: string; status?: KnowledgeBase['status'], type: KnowledgeBase['type'] }) => Promise<void>;
  updateKnowledgeBase: (id: string, data: Partial<KnowledgeBase>) => Promise<void>;
  deleteKnowledgeBase: (id: string) => Promise<void>;

  createPrompt: (data: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt' | 'userId' | 'storeId'>) => Promise<void>;
  createSkill: (data: Omit<Skill, 'id' | 'createdAt' | 'updatedAt' | 'userId' | 'storeId'>) => Promise<void>;

  addLocalDocument: (doc: Document) => void;
  deleteDocument: (documentId: string) => Promise<void>;
  clearError: () => void;
}

const emptyState = {
  knowledgeBases: [] as KnowledgeBase[],
  documents: [] as Document[],
  prompts: [] as PromptTemplate[],
  skills: [] as Skill[],
  selectedKnowledgeBase: null as KnowledgeBase | null,
  isLoading: false,
  deletingDocumentId: null as string | null,
  error: null as string | null,
};

export const useKnowledgeStore = create<KnowledgeState>((set, get) => ({
  scopeKey: '',
  scope: null,
  dataLoadedForScope: null,
  activeTab: 'knowledge',
  ...emptyState,

  setScope: (scope) => {
    const newKey = buildScopeKey(scope);
    const state = get();

    // 仅当该门店数据已加载完成时才跳过
    if (state.dataLoadedForScope === newKey && state.scopeKey === newKey) {
      return;
    }

    set({
      scope,
      scopeKey: newKey,
      dataLoadedForScope: null,
      ...emptyState,
    });

    if (scope.storeId) {
      get().loadActiveTab().then(() => {
        set({ dataLoadedForScope: newKey });
      });
    }
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab });
    if (get().scope?.storeId) {
      get().loadActiveTab();
    }
  },

  setSelectedKnowledgeBase: (kb) => {
    if (kb) {
      const { scope } = get();
      if (scope) assertTenantAccess(kb, scope, '知识库');
    }
    set({ selectedKnowledgeBase: kb, documents: [] });
    if (kb && get().scope?.storeId) {
      get().loadDocuments(kb.id);
    }
  },

  resetForScopeChange: () => {
    set({ ...emptyState });
  },

  clearError: () => set({ error: null }),

  loadKnowledgeBases: async () => {
    const { scope } = get();
    if (!scope?.storeId) {
      set({ knowledgeBases: [], error: '请先选择门店' });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await knowledgeApi.getKnowledgeBases({
        userId: scope.userId,
        storeId: scope.storeId,
      });
      const items = response.success ? response.data?.data ?? [] : [];
      set({ knowledgeBases: filterByScope(items, scope), isLoading: false });
    } catch (err) {
      console.error('Failed to load knowledge bases:', err);
      set({ knowledgeBases: [], isLoading: false, error: '加载知识库失败' });
    }
  },

  loadDocuments: async (knowledgeBaseId) => {
    const { scope, knowledgeBases } = get();
    if (!scope) return;

    const kb = knowledgeBases.find((k) => k.id === knowledgeBaseId);
    if (kb) assertTenantAccess(kb, scope, '知识库');

    set({ isLoading: true, error: null });
    try {
      const response = await knowledgeApi.getDocuments(knowledgeBaseId);
      const items = response.success ? response.data.data : [];
      set({ documents: items, isLoading: false });
    } catch (err) {
      console.error('Failed to load documents:', err);
      set({ documents: [], isLoading: false, error: '加载文档失败' });
    }
  },

  loadPrompts: async () => {
    const { scope } = get();
    if (!scope?.storeId) {
      set({ prompts: [], error: '请先选择门店' });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await knowledgeApi.getPrompts({
        userId: scope.userId,
        storeId: scope.storeId,
      });
      const items = response.success ? response.data.data : [];
      set({ prompts: filterByScope(items, scope), isLoading: false });
    } catch (err) {
      console.error('Failed to load prompts:', err);
      set({ prompts: [], isLoading: false, error: '加载 Prompt 失败' });
    }
  },

  loadSkills: async () => {
    const { scope } = get();
    if (!scope?.storeId) {
      set({ skills: [], error: '请先选择门店' });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await knowledgeApi.getSkills({
        userId: scope.userId,
        storeId: scope.storeId,
      });
      const items = response.success ? response.data.data : [];
      set({ skills: filterByScope(items, scope), isLoading: false });
    } catch (err) {
      console.error('Failed to load skills:', err);
      set({ skills: [], isLoading: false, error: '加载 Skill 失败' });
    }
  },

  loadActiveTab: async () => {
    const { activeTab, selectedKnowledgeBase } = get();
    switch (activeTab) {
      case 'knowledge':
        await get().loadKnowledgeBases();
        break;
      case 'documents':
        if (selectedKnowledgeBase) {
          await get().loadDocuments(selectedKnowledgeBase.id);
        }
        break;
      case 'prompts':
        await get().loadPrompts();
        break;
      case 'skills':
        await get().loadSkills();
        break;
    }
  },

  createKnowledgeBase: async (data) => {
    const { scope } = get();
    if (!scope) return;

    const payload = withTenantScope(
      { ...data, status: data.status || 'ACTIVE', type: data.type || 'FAQ' },
      scope,
      'store',
    );
    await knowledgeApi.createKnowledgeBase(payload);
    await get().loadKnowledgeBases();
  },

  updateKnowledgeBase: async (id, data) => {
    const { scope, knowledgeBases } = get();
    if (!scope) return;

    const kb = knowledgeBases.find((k) => k.id === id);
    if (kb) assertTenantAccess(kb, scope, '知识库');

    await knowledgeApi.updateKnowledgeBase(id, data);
    await get().loadKnowledgeBases();
  },

  deleteKnowledgeBase: async (id) => {
    const { scope, knowledgeBases, selectedKnowledgeBase } = get();
    if (!scope) return;

    const kb = knowledgeBases.find((k) => k.id === id);
    if (kb) assertTenantAccess(kb, scope, '知识库');

    await knowledgeApi.deleteKnowledgeBase(id);
    if (selectedKnowledgeBase?.id === id) {
      set({ selectedKnowledgeBase: null, documents: [] });
    }
    await get().loadKnowledgeBases();
  },

  createPrompt: async (data) => {
    const { scope } = get();
    if (!scope) return;

    const payload = withTenantScope(data, scope, 'store');
    await knowledgeApi.createPrompt(payload);
    await get().loadPrompts();
  },

  createSkill: async (data) => {
    const { scope } = get();
    if (!scope) return;

    const payload = withTenantScope(data, scope, 'store');
    await knowledgeApi.createSkill(payload);
    await get().loadSkills();
  },

  addLocalDocument: (doc) => {
    set((state) => ({ documents: [doc, ...state.documents] }));
  },

  deleteDocument: async (documentId) => {
    const { scope, selectedKnowledgeBase, knowledgeBases } = get();
    if (!scope || !selectedKnowledgeBase) {
      set({ error: '请先选择知识库' });
      return;
    }

    const kb = knowledgeBases.find((k) => k.id === selectedKnowledgeBase.id);
    if (kb) assertTenantAccess(kb, scope, '知识库');

    set({ deletingDocumentId: documentId, error: null });
    try {
      const response = await knowledgeApi.deleteDocument(selectedKnowledgeBase.id, documentId);
      if (!response.success) {
        throw new Error(response.message || '删除文档失败');
      }
      set((state) => ({
        documents: state.documents.filter((d) => d.id !== documentId),
        deletingDocumentId: null,
      }));
    } catch (err) {
      console.error('Failed to delete document:', err);
      set({
        deletingDocumentId: null,
        error: err instanceof Error ? err.message : '删除文档失败',
      });
      throw err;
    }
  },
}));