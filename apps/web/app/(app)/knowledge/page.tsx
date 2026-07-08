'use client';

import { useState, useEffect } from 'react';
import { knowledgeApi } from '@agent/shared';
import { Document, PromptTemplate, Skill } from '@agent/shared';
import { buildTenantScope } from '@agent/shared';
import { useTenantScope } from '@/src/hooks/useTenantScope';
import { useKnowledgeStore } from '@/src/store/knowledge';
import { useAuthStore } from '@/src/store/auth';
import { useStoreStore } from '@/src/store/store';
import { useDocumentTasks } from '@/src/hooks/useDocumentTasks';
import { useRagDebug } from '@/src/hooks/useRagDebug';
import TenantScopeBanner from '@/src/components/Knowledge/TenantScopeBanner';
import KnowledgeBaseList from '@/src/components/Knowledge/KnowledgeBaseList';
import DocumentPanel from '@/src/components/Knowledge/DocumentPanel';
import DocumentUploadModal from '@/src/components/Knowledge/DocumentUploadModal';
import TaskMonitorPanel from '@/src/components/Knowledge/TaskMonitorPanel';
import RagDebugPanel from '@/src/components/Knowledge/RagDebugPanel';
import {
  Plus, Search, Edit, Trash2, Folder, FileText, Sparkles,
  X, Copy, Check, Activity, Bug,
} from 'lucide-react';

type PageTab = 'knowledge' | 'documents' | 'prompts' | 'skills' | 'tasks' | 'rag-debug';

export default function KnowledgePage() {
  const { user, stores } = useAuthStore();
  const { currentStore } = useStoreStore();
  const { storeName, canAccessStoreResources, scope } = useTenantScope();

  const {
    knowledgeBases,
    documents,
    prompts,
    skills,
    selectedKnowledgeBase,
    activeTab,
    isLoading,
    error,
    scope: storeScope,
    setScope,
    setActiveTab,
    setSelectedKnowledgeBase,
    loadActiveTab,
    createKnowledgeBase,
    updateKnowledgeBase,
    deleteKnowledgeBase,
    createPrompt,
    createSkill,
    addLocalDocument,
    deleteDocument,
    deletingDocumentId,
    clearError,
  } = useKnowledgeStore();

  const { tasks, taskList, startPolling, stopPolling, clearTask, trackDocumentIfProcessing } = useDocumentTasks({
    onTaskComplete: () => loadActiveTab(),
  });

  const { result: ragResult, isLoading: ragLoading, error: ragError, isFallback, runDebug } = useRagDebug(storeScope);

  const [pageTab, setPageTab] = useState<PageTab>('knowledge');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 初始化租户作用域
  useEffect(() => {
    if (!user?.id) return;
    useStoreStore.getState().loadStores(stores);
    const storeId = useStoreStore.getState().currentStore?.id;
    setScope(buildTenantScope(user.id, storeId));
  }, [user?.id, stores, currentStore?.id, setScope]);

  // 文档 tab 兜底加载
  useEffect(() => {
    if (!currentStore?.id || !user?.id) return;
    if (pageTab === 'documents' && selectedKnowledgeBase) {
      loadActiveTab();
    }
  }, [pageTab, selectedKnowledgeBase?.id, currentStore?.id, user?.id, loadActiveTab]);

  // 追踪处理中的文档
  useEffect(() => {
    documents.forEach(trackDocumentIfProcessing);
  }, [documents, trackDocumentIfProcessing]);

  const handleTabChange = (tab: PageTab) => {
    setPageTab(tab);
    if (tab === 'knowledge' || tab === 'prompts' || tab === 'skills') {
      setActiveTab(tab === 'knowledge' ? 'knowledge' : tab);
      setSelectedKnowledgeBase(null);
    }
    if (tab === 'documents' && selectedKnowledgeBase) {
      setActiveTab('documents');
    }
    if (tab === 'rag-debug' || tab === 'tasks') {
      useKnowledgeStore.getState().loadKnowledgeBases();
    }
  };

  const handleOpenModal = (type: 'create' | 'edit', data?: Record<string, unknown>) => {
    setModalType(type);
    setFormData(data || {});
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (modalType === 'create') {
        if (pageTab === 'knowledge') await createKnowledgeBase(formData as { name: string; description?: string });
        else if (pageTab === 'prompts') await createPrompt(formData as Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt' | 'userId' | 'storeId'>);
        else if (pageTab === 'skills') await createSkill(formData as Omit<Skill, 'id' | 'createdAt' | 'updatedAt' | 'userId' | 'storeId'>);
      } else {
        if (pageTab === 'knowledge') await updateKnowledgeBase(formData.id as string, formData);
        else if (pageTab === 'prompts') { await knowledgeApi.updatePrompt(formData.id as string, formData); await loadActiveTab(); }
        else if (pageTab === 'skills') { await knowledgeApi.updateSkill(formData.id as string, formData); await loadActiveTab(); }
      }
      setShowModal(false);
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  const handleDocumentAdded = (doc: Document, needsPolling: boolean) => {
    addLocalDocument(doc);
    if (needsPolling) startPolling(doc.id, doc.title);
  };

  const handleDeleteDocument = async (doc: Document) => {
    try {
      stopPolling(doc.id);
      await deleteDocument(doc.id);
      clearTask(doc.id);
    } catch {
      // error 已由 store 设置
    }
  };

  const tabs: { id: PageTab; label: string; icon: typeof Folder }[] = [
    { id: 'knowledge', label: '知识库', icon: Folder },
    { id: 'documents', label: '文档', icon: FileText },
    { id: 'tasks', label: '任务监控', icon: Activity },
    { id: 'rag-debug', label: 'RAG 调试', icon: Bug },
    { id: 'prompts', label: 'Prompt', icon: Sparkles },
    { id: 'skills', label: '技能', icon: Sparkles },
  ];

  return (
    <div className="space-y-6">
      <TenantScopeBanner storeName={storeName} canAccessStoreResources={canAccessStoreResources} />

      {error && (
        <div className="flex items-center justify-between px-4 py-2 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
          <span>{error}</span>
          <button onClick={clearError}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Tab 导航 */}
      <div className="card p-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  pageTab === tab.id ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.id === 'tasks' && taskList.length > 0 && (
                  <span className="bg-blue-500 text-white text-xs px-1.5 rounded-full">{taskList.length}</span>
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {pageTab !== 'rag-debug' && pageTab !== 'tasks' && (
              <>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="搜索..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 w-48 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                {pageTab !== 'documents' && (
                  <button
                    onClick={() => handleOpenModal('create')}
                    disabled={!canAccessStoreResources}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-sm disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />新建
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {isLoading && pageTab !== 'rag-debug' && (
        <div className="text-center py-8 text-gray-400 text-sm">加载中...</div>
      )}

      {/* 知识库列表 */}
      {pageTab === 'knowledge' && (
        <KnowledgeBaseList
          knowledgeBases={knowledgeBases}
          scope={storeScope}
          userRole={user?.role}
          searchQuery={searchQuery}
          onSelect={(kb) => { setSelectedKnowledgeBase(kb); setPageTab('documents'); setActiveTab('documents'); }}
          onEdit={(kb) => handleOpenModal('edit', kb as unknown as Record<string, unknown>)}
          onDelete={async (id) => { if (confirm('确定删除？')) await deleteKnowledgeBase(id); }}
        />
      )}

      {/* 文档管理 */}
      {pageTab === 'documents' && (
        <DocumentPanel
          selectedKnowledgeBase={selectedKnowledgeBase}
          documents={documents}
          scope={storeScope}
          userRole={user?.role}
          processingTasks={tasks}
          deletingDocumentId={deletingDocumentId}
          canUpload={canAccessStoreResources}
          onBack={() => setPageTab('knowledge')}
          onUpload={() => setShowUploadModal(true)}
          onEdit={(doc) => handleOpenModal('edit', doc as unknown as Record<string, unknown>)}
          onDelete={handleDeleteDocument}
        />
      )}

      {/* 任务监控 */}
      {pageTab === 'tasks' && <TaskMonitorPanel tasks={taskList} />}

      {/* RAG 调试面板 */}
      {pageTab === 'rag-debug' && (
        <RagDebugPanel
          knowledgeBases={knowledgeBases}
          scope={storeScope}
          result={ragResult}
          isLoading={ragLoading}
          error={ragError}
          isFallback={isFallback}
          tasks={taskList}
          onRun={runDebug}
          onTaskStarted={startPolling}
        />
      )}

      {/* Prompt 列表 */}
      {pageTab === 'prompts' && (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                {['名称', 'Key', '分类', '状态', '操作'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-sm font-medium text-gray-700">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {prompts.filter((p) => p.name.includes(searchQuery) || p.key.includes(searchQuery)).map((prompt) => (
                <tr key={prompt.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{prompt.name}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">{prompt.key}</code>
                      <button onClick={() => { navigator.clipboard.writeText(prompt.key); setCopiedId(prompt.key); setTimeout(() => setCopiedId(null), 2000); }}>
                        {copiedId === prompt.key ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-400" />}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">{prompt.category || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${prompt.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>
                      {prompt.status === 'ACTIVE' ? '活跃' : '停用'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleOpenModal('edit', prompt as unknown as Record<string, unknown>)} className="p-1 hover:bg-gray-100 rounded">
                      <Edit className="w-4 h-4 text-gray-400" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Skill 列表 */}
      {pageTab === 'skills' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {skills.filter((s) => s.name.includes(searchQuery)).map((skill) => (
            <div key={skill.id} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium">{skill.name}</h3>
                <button onClick={() => handleOpenModal('edit', skill as unknown as Record<string, unknown>)} className="p-1 hover:bg-gray-100 rounded">
                  <Edit className="w-4 h-4 text-gray-400" />
                </button>
              </div>
              <p className="text-sm text-gray-500 mb-2">{skill.description || '暂无描述'}</p>
              <code className="text-xs text-gray-400">{skill.key}</code>
            </div>
          ))}
        </div>
      )}

      {/* 新建/编辑弹窗 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{modalType === 'create' ? '新建' : '编辑'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-3">
              {(pageTab === 'knowledge' || activeTab === 'knowledge') && (
                <>
                  <input placeholder="名称" value={String(formData.name || '')} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm" />
                  <textarea placeholder="描述" value={String(formData.description || '')} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm" rows={3} />
                </>
              )}
              {pageTab === 'prompts' && (
                <>
                  <input placeholder="名称" value={String(formData.name || '')} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm" />
                  <input placeholder="Key" value={String(formData.key || '')} onChange={(e) => setFormData({ ...formData, key: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm font-mono" />
                  <textarea placeholder="内容" value={String(formData.content || '')} onChange={(e) => setFormData({ ...formData, content: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm font-mono" rows={5} />
                </>
              )}
              {pageTab === 'skills' && (
                <>
                  <input placeholder="名称" value={String(formData.name || '')} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm" />
                  <input placeholder="Key" value={String(formData.key || '')} onChange={(e) => setFormData({ ...formData, key: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm font-mono" />
                </>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm">取消</button>
              <button onClick={handleSubmit} className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm">保存</button>
            </div>
          </div>
        </div>
      )}

      {/* 文档上传弹窗 */}
      {showUploadModal && selectedKnowledgeBase && (
        <DocumentUploadModal
          knowledgeBase={selectedKnowledgeBase}
          onClose={() => setShowUploadModal(false)}
          onDocumentAdded={handleDocumentAdded}
        />
      )}
    </div>
  );
}
