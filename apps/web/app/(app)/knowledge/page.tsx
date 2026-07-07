'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { knowledgeApi } from '@agent/shared';
import { KnowledgeBase, Document, PromptTemplate, Skill } from '@agent/shared';
import { Plus, Search, Edit, Trash2, Folder, FileText, Sparkles, ChevronRight, X, Upload, Download, Copy, Check, File, FileText as FileTextIcon, AlertCircle, Globe, RefreshCw, Loader2, CheckCircle, XCircle, Clock, ArrowRight } from 'lucide-react';

type TabType = 'knowledge' | 'documents' | 'prompts' | 'skills';
type UploadMode = 'file' | 'content' | 'url';
type TaskStatus = 'PENDING' | 'UPLOADING' | 'PARSING' | 'INDEXING' | 'VECTORIZING' | 'KNOWLEDGE_GRAPH' | 'COMPLETED' | 'FAILED';

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_FILE_TYPES = ['.txt', '.md', '.json', '.csv', '.pdf', '.doc', '.docx', '.xls', '.xlsx'];

const mockKnowledgeBases: KnowledgeBase[] = [
  { id: 'kb-review', name: '评价回复库', description: '酒店评价回复模板', userId: 'user-1', storeId: 'store-1', status: 'ACTIVE', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-15') },
  { id: 'kb-customer', name: '客服话术库', description: '客服问题回复模板', userId: 'user-1', storeId: 'store-1', status: 'ACTIVE', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-10') },
  { id: 'kb-analysis', name: '经营数据分析', description: '数据指标定义分析', userId: 'user-1', storeId: 'store-1', status: 'ACTIVE', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-05') },
];

const mockDocuments: Record<string, Document[]> = {
  'kb-review': [
    { id: 'doc-1', knowledgeBaseId: 'kb-review', title: '五星好评回复模板', content: '感谢您的五星好评！', status: 'INDEXED', embeddingStatus: 'INDEXED', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-01') },
    { id: 'doc-2', knowledgeBaseId: 'kb-review', title: '差评回复模板', content: '非常抱歉给您带来不便！', status: 'INDEXED', embeddingStatus: 'INDEXED', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-01') },
  ],
};

const mockPrompts: PromptTemplate[] = [
  { id: 'prompt-good-review', name: '好评回复生成', key: 'review_reply_good', content: '你是酒店运营专家。根据客人好评生成回复。', variables: ['review_content', 'hotel_name'], description: '根据好评内容自动生成回复', category: '评价回复', userId: 'user-1', status: 'ACTIVE', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-01') },
  { id: 'prompt-bad-review', name: '差评回复生成', key: 'review_reply_bad', content: '你是酒店运营专家。根据客人差评生成诚恳回复。', variables: ['review_content', 'issue_type', 'hotel_name'], description: '根据差评内容自动生成回复', category: '评价回复', userId: 'user-1', status: 'ACTIVE', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-01') },
];

const mockSkills: Skill[] = [
  { id: 'skill-review', name: '自动回复评价', key: 'auto_reply_review', description: '根据评价内容自动生成回复', type: 'WORKFLOW', config: {}, userId: 'user-1', status: 'ACTIVE', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-01') },
];

const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle }> = {
  INDEXED: { label: '已索引', color: 'bg-green-100 text-green-600', icon: CheckCircle },
  PROCESSING: { label: '处理中', color: 'bg-blue-100 text-blue-600', icon: Loader2 },
  PENDING: { label: '待处理', color: 'bg-yellow-100 text-yellow-600', icon: Clock },
  FAILED: { label: '失败', color: 'bg-red-100 text-red-600', icon: XCircle },
};

export default function KnowledgePage() {
  const [activeTab, setActiveTab] = useState<TabType>('knowledge');
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [addedDocuments, setAddedDocuments] = useState<Document[]>([]);
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<KnowledgeBase | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [formData, setFormData] = useState<any>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMode, setUploadMode] = useState<UploadMode>('file');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadMessage, setUploadMessage] = useState('');
  const [processingDocuments, setProcessingDocuments] = useState<Record<string, { progress: number; status: TaskStatus; message: string }>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollingRefs = useRef<Record<string, number>>({});

  useEffect(() => { fetchData(); }, [activeTab, selectedKnowledgeBase]);

  useEffect(() => {
    return () => {
      Object.values(pollingRefs.current).forEach(id => clearInterval(id));
    };
  }, []);

  const fetchData = async () => {
    try {
      switch (activeTab) {
        case 'knowledge': { const r = await knowledgeApi.getKnowledgeBases(); setKnowledgeBases(r.success ? r.data.data : mockKnowledgeBases); break; }
        case 'documents': { 
          if (selectedKnowledgeBase) { 
            const r = await knowledgeApi.getDocuments(selectedKnowledgeBase.id); 
            const baseDocs = r.success ? r.data.data : (mockDocuments[selectedKnowledgeBase.id] || []);
            const filteredAdded = addedDocuments.filter(doc => doc.knowledgeBaseId === selectedKnowledgeBase.id);
            setDocuments([...filteredAdded, ...baseDocs]); 
          } 
          break; 
        }
        case 'prompts': { const r = await knowledgeApi.getPrompts(); setPrompts(r.success ? r.data.data : mockPrompts); break; }
        case 'skills': { const r = await knowledgeApi.getSkills(); setSkills(r.success ? r.data.data : mockSkills); break; }
      }
    } catch {
      switch (activeTab) {
        case 'knowledge': setKnowledgeBases(mockKnowledgeBases); break;
        case 'documents': {
          if (selectedKnowledgeBase) { 
            const baseDocs = mockDocuments[selectedKnowledgeBase.id] || [];
            const filteredAdded = addedDocuments.filter(doc => doc.knowledgeBaseId === selectedKnowledgeBase.id);
            setDocuments([...filteredAdded, ...baseDocs]); 
          }
          break; 
        }
        case 'prompts': setPrompts(mockPrompts); break;
        case 'skills': setSkills(mockSkills); break;
      }
    }
  };

  const handleOpenModal = (type: 'create' | 'edit', data?: any) => { setModalType(type); setFormData(data || {}); setShowModal(true); };

  const handleSubmit = async () => {
    try {
      if (modalType === 'create') {
        switch (activeTab) {
          case 'knowledge': await knowledgeApi.createKnowledgeBase(formData); break;
          case 'prompts': await knowledgeApi.createPrompt(formData); break;
          case 'skills': await knowledgeApi.createSkill(formData); break;
        }
      } else {
        switch (activeTab) {
          case 'knowledge': await knowledgeApi.updateKnowledgeBase(formData.id, formData); break;
          case 'prompts': await knowledgeApi.updatePrompt(formData.id, formData); break;
          case 'skills': await knowledgeApi.updateSkill(formData.id, formData); break;
        }
      }
      setShowModal(false); fetchData();
    } catch (err) { console.error('Failed to save:', err); }
  };

  const handleCopyKey = (key: string) => { navigator.clipboard.writeText(key); setCopiedId(key); setTimeout(() => setCopiedId(null), 2000); };

  const handleOpenUploadModal = () => {
    setUploadMode('file');
    setUploadTitle('');
    setUploadContent('');
    setUploadFile(null);
    setUploadUrl('');
    setUploadProgress(0);
    setUploadError('');
    setUploadMessage('');
    setShowUploadModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_FILE_TYPES.includes(`.${ext}`)) {
        setUploadError(`不支持的文件类型: ${ext}`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setUploadError('文件大小不能超过50MB');
        return;
      }
      setUploadError('');
      setUploadFile(file);
      if (!uploadTitle) {
        setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_FILE_TYPES.includes(`.${ext}`)) {
        setUploadError(`不支持的文件类型: ${ext}`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setUploadError('文件大小不能超过50MB');
        return;
      }
      setUploadError('');
      setUploadFile(file);
      if (!uploadTitle) {
        setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const startPollingTaskStatus = useCallback((documentId: string, title: string) => {
    setProcessingDocuments(prev => ({
      ...prev,
      [documentId]: { progress: 10, status: 'UPLOADING', message: '开始上传' },
    }));

    const intervalId = window.setInterval(async () => {
      try {
        const response = await knowledgeApi.getTaskStatus(documentId);
        if (response.success && response.data) {
          const { progress, status, message } = response.data;
          setProcessingDocuments(prev => ({
            ...prev,
            [documentId]: { progress, status: status as TaskStatus, message },
          }));

          if (status === 'COMPLETED' || status === 'FAILED') {
            clearInterval(intervalId);
            delete pollingRefs.current[documentId];
            
            setTimeout(() => {
              fetchData();
              setProcessingDocuments(prev => {
                const newState = { ...prev };
                delete newState[documentId];
                return newState;
              });
            }, 1000);
          }
        }
      } catch {
        clearInterval(intervalId);
        delete pollingRefs.current[documentId];
      }
    }, 2000);

    pollingRefs.current[documentId] = intervalId;
  }, []);

  const handleUpload = async () => {
    if (!selectedKnowledgeBase) {
      setUploadError('请先选择知识库');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError('');
    setUploadMessage('');

    try {
      let newDocument: Document | null = null;

      if (uploadMode === 'file' && uploadFile) {
        setUploadMessage('正在上传文件...');
        setUploadProgress(10);

        const response = await knowledgeApi.uploadDocuments(selectedKnowledgeBase.id, [uploadFile]);
        
        if (response.success && response.data?.documents?.length > 0) {
          const doc = response.data.documents[0];
          newDocument = {
            id: doc.id,
            knowledgeBaseId: selectedKnowledgeBase.id,
            title: doc.title || uploadFile.name,
            content: doc.content || '',
            status: doc.status || 'PROCESSING',
            embeddingStatus: doc.embeddingStatus || 'PENDING',
            createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
            updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
          };

          if (doc.id) {
            startPollingTaskStatus(doc.id, doc.title);
          }
        } else {
          throw new Error(response.data?.message || '上传失败');
        }

      } else if (uploadMode === 'content' && uploadContent.trim()) {
        setUploadMessage('正在保存内容...');
        setUploadProgress(10);

        const response = await knowledgeApi.addDocument(selectedKnowledgeBase.id, {
          title: uploadTitle.trim() || '未命名文档',
          content: uploadContent.trim(),
        });

        if (response.success && response.data) {
          newDocument = {
            id: response.data.id,
            knowledgeBaseId: selectedKnowledgeBase.id,
            title: response.data.title || uploadTitle.trim() || '未命名文档',
            content: response.data.content || uploadContent.trim(),
            status: response.data.status || 'INDEXED',
            embeddingStatus: response.data.embeddingStatus || 'INDEXED',
            createdAt: response.data.createdAt ? new Date(response.data.createdAt) : new Date(),
            updatedAt: response.data.updatedAt ? new Date(response.data.updatedAt) : new Date(),
          };
        } else {
          throw new Error('保存失败');
        }

      } else if (uploadMode === 'url' && uploadUrl.trim()) {
        setUploadMessage('正在抓取网页内容...');
        setUploadProgress(10);

        const response = await knowledgeApi.importFromUrl(selectedKnowledgeBase.id, uploadUrl.trim());
        
        if (response.success && response.data?.document) {
          const doc = response.data.document;
          newDocument = {
            id: doc.id,
            knowledgeBaseId: selectedKnowledgeBase.id,
            title: doc.title || uploadUrl.trim(),
            content: doc.content || '',
            status: doc.status || 'PROCESSING',
            embeddingStatus: doc.embeddingStatus || 'PENDING',
            createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
            updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
          };

          if (doc.id) {
            startPollingTaskStatus(doc.id, doc.title);
          }
        } else {
          throw new Error(response.data?.message || '导入失败');
        }

      } else {
        setUploadError('请选择文件、输入内容或输入URL');
        return;
      }

      if (newDocument) {
        setAddedDocuments(prev => [newDocument, ...prev]);
        setDocuments(prev => [newDocument, ...prev]);
        setUploadMessage('上传成功，正在处理...');
        setUploadProgress(100);
        
        setTimeout(() => {
          setShowUploadModal(false);
          setUploadTitle('');
          setUploadContent('');
          setUploadFile(null);
          setUploadUrl('');
        }, 1500);
      }

    } catch (error) {
      const errMsg = error instanceof Error ? error.message : '上传失败';
      setUploadError(errMsg);
      console.error('Upload error:', error);
    } finally {
      if (uploadError) {
        setIsUploading(false);
      }
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    if (!confirm('确定要删除这个文档吗？')) return;
    
    try {
      const response = await knowledgeApi.deleteDocument(documentId);
      if (response.success) {
        setDocuments(prev => prev.filter(doc => doc.id !== documentId));
        setAddedDocuments(prev => prev.filter(doc => doc.id !== documentId));
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const tabs = [{ id: 'knowledge' as TabType, label: '知识库', icon: Folder }, { id: 'documents' as TabType, label: '文档', icon: FileText }, { id: 'prompts' as TabType, label: 'Prompt', icon: Sparkles }, { id: 'skills' as TabType, label: '技能', icon: Sparkles }];

  return (
    <div className="space-y-6">
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {tabs.map((tab) => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id); setSelectedKnowledgeBase(null); }} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${activeTab === tab.id ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="搜索..." className="pl-10 pr-4 py-2 w-64 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" onChange={(e) => setSearchQuery(e.target.value)} value={searchQuery} />
            </div>
            <button onClick={() => handleOpenModal('create')} className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors">
              <Plus className="w-4 h-4" />
              新建
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'knowledge' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {knowledgeBases.map((kb) => (
            <div key={kb.id} className="card p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => { setSelectedKnowledgeBase(kb); setActiveTab('documents'); }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center"><Folder className="w-5 h-5 text-primary-600" /></div>
                  <div>
                    <h3 className="font-medium text-gray-900">{kb.name}</h3>
                    <p className="text-xs text-gray-500">{kb.description || '暂无描述'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={(e) => { e.stopPropagation(); handleOpenModal('edit', kb); }} className="p-1 hover:bg-gray-100 rounded"><Edit className="w-4 h-4 text-gray-400" /></button>
                  <button onClick={(e) => { e.stopPropagation(); }} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4 text-red-400" /></button>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm text-gray-500">
                <span className={`text-xs px-2 py-1 rounded-full ${kb.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>{kb.status === 'ACTIVE' ? '活跃' : '停用'}</span>
                <span>{new Date(kb.createdAt).toLocaleDateString()}</span>
              </div>
              <button className="flex items-center gap-1 mt-3 text-sm text-primary-600 hover:text-primary-700">查看文档<ChevronRight className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="card">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveTab('knowledge')} className="text-gray-500 hover:text-gray-700"><ChevronRight className="w-4 h-4 rotate-180" /></button>
              <span className="font-medium text-gray-900">{selectedKnowledgeBase?.name || '选择知识库'}</span>
            </div>
            {selectedKnowledgeBase && <button onClick={handleOpenUploadModal} className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"><Upload className="w-4 h-4" />添加文档</button>}
          </div>
          <div className="p-4">
            {selectedKnowledgeBase ? (
              <div className="space-y-3">
                {documents.length === 0 ? (
                  <div className="text-center py-12"><FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" /><p className="text-gray-500">暂无文档，请添加文档到知识库</p></div>
                ) : (
                  documents.map((doc) => {
                    const processingInfo = processingDocuments[doc.id];
                    const statusInfo = statusConfig[doc.status] || { label: doc.status, color: 'bg-gray-100 text-gray-600', icon: FileText };
                    const StatusIcon = statusInfo.icon;

                    return (
                      <div key={doc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`p-2 rounded-lg ${processingInfo ? 'bg-blue-50' : statusInfo.color.replace('text-', 'bg-').replace('100', '50')}`}>
                            {processingInfo ? (
                              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                            ) : (
                              <StatusIcon className={`w-5 h-5 ${statusInfo.color.split(' ')[1]}`} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{doc.title}</p>
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              <span>{processingInfo ? processingInfo.message : statusInfo.label}</span>
                              <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        
                        {processingInfo && processingInfo.progress > 0 && (
                          <div className="w-32 mr-4">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-blue-600">处理进度</span>
                              <span className="text-blue-600 font-medium">{processingInfo.progress}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5">
                              <div className="bg-blue-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${processingInfo.progress}%` }} />
                            </div>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2">
                          <button className="p-1.5 hover:bg-gray-200 rounded" title="下载"><Download className="w-4 h-4 text-gray-400" /></button>
                          <button onClick={() => handleOpenModal('edit', doc)} className="p-1.5 hover:bg-gray-200 rounded" title="编辑"><Edit className="w-4 h-4 text-gray-400" /></button>
                          <button onClick={() => handleDeleteDocument(doc.id)} className="p-1.5 hover:bg-red-100 rounded" title="删除"><Trash2 className="w-4 h-4 text-red-400" /></button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="text-center py-12"><Folder className="w-12 h-12 mx-auto text-gray-300 mb-4" /><p className="text-gray-500">请选择一个知识库</p></div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'prompts' && (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="bg-gray-50"><th className="text-left px-4 py-3 text-sm font-medium text-gray-700">名称</th><th className="text-left px-4 py-3 text-sm font-medium text-gray-700">Key</th><th className="text-left px-4 py-3 text-sm font-medium text-gray-700">分类</th><th className="text-left px-4 py-3 text-sm font-medium text-gray-700">变量</th><th className="text-left px-4 py-3 text-sm font-medium text-gray-700">状态</th><th className="text-left px-4 py-3 text-sm font-medium text-gray-700">操作</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {prompts.map((prompt) => (
                  <tr key={prompt.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{prompt.name}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <code className="text-sm text-gray-600 font-mono bg-gray-100 px-2 py-1 rounded">{prompt.key}</code>
                        <button onClick={() => handleCopyKey(prompt.key)} className="p-1 hover:bg-gray-100 rounded">
                          {copiedId === prompt.key ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-400" />}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">{prompt.category || '-'}</span></td>
                    <td className="px-4 py-3">
                      {prompt.variables.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {prompt.variables.map((varName) => (
                            <span key={varName} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded font-mono">{`{{${varName}}}`}</span>
                          ))}
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded-full ${prompt.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>{prompt.status === 'ACTIVE' ? '活跃' : '停用'}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleOpenModal('edit', prompt)} className="p-1 hover:bg-gray-100 rounded"><Edit className="w-4 h-4 text-gray-400" /></button>
                        <button className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4 text-red-400" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'skills' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {skills.map((skill) => (
            <div key={skill.id} className="card p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center"><Sparkles className="w-5 h-5 text-purple-600" /></div>
                  <div><h3 className="font-medium text-gray-900">{skill.name}</h3><p className="text-xs text-gray-500">{skill.type}</p></div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleOpenModal('edit', skill)} className="p-1 hover:bg-gray-100 rounded"><Edit className="w-4 h-4 text-gray-400" /></button>
                  <button className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4 text-red-400" /></button>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-3">{skill.description || '暂无描述'}</p>
              <div className="flex items-center justify-between">
                <span className={`text-xs px-2 py-1 rounded-full ${skill.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>{skill.status === 'ACTIVE' ? '活跃' : '停用'}</span>
                <code className="text-xs text-gray-400 font-mono">{skill.key}</code>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">{modalType === 'create' ? '新建' : '编辑'}{activeTab === 'knowledge' && '知识库'}{activeTab === 'prompts' && 'Prompt'}{activeTab === 'skills' && '技能'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              {activeTab === 'knowledge' && (
                <>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">名称</label><input type="text" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">描述</label><textarea value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" rows={3} /></div>
                </>
              )}
              {activeTab === 'prompts' && (
                <>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">名称</label><input type="text" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Key</label><input type="text" value={formData.key || ''} onChange={(e) => setFormData({ ...formData, key: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">内容</label><textarea value={formData.content || ''} onChange={(e) => setFormData({ ...formData, content: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono" rows={6} /></div>
                </>
              )}
              {activeTab === 'skills' && (
                <>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">名称</label><input type="text" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Key</label><input type="text" value={formData.key || ''} onChange={(e) => setFormData({ ...formData, key: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">类型</label>
                    <select value={formData.type || 'CUSTOM'} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
                      <option value="WEB_SEARCH">网页搜索</option><option value="DATA_ANALYSIS">数据分析</option><option value="COMPUTER_USE">电脑操作</option><option value="WORKFLOW">工作流</option><option value="CUSTOM">自定义</option>
                    </select>
                  </div>
                </>
              )}
              {activeTab === 'documents' && (
                <>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">标题</label><input type="text" value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">内容</label><textarea value={formData.content || ''} onChange={(e) => setFormData({ ...formData, content: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" rows={6} /></div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">取消</button>
              <button onClick={handleSubmit} className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors">保存</button>
            </div>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">添加文档</h3>
              <button onClick={() => setShowUploadModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            
            <div className="flex gap-2 mb-6 bg-gray-50 p-1 rounded-lg">
              <button onClick={() => { setUploadMode('file'); setUploadError(''); }} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${uploadMode === 'file' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
                <File className="w-4 h-4" />
                上传文件
              </button>
              <button onClick={() => { setUploadMode('content'); setUploadError(''); }} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${uploadMode === 'content' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
                <FileTextIcon className="w-4 h-4" />
                输入内容
              </button>
              <button onClick={() => { setUploadMode('url'); setUploadError(''); }} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${uploadMode === 'url' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
                <Globe className="w-4 h-4" />
                URL导入
              </button>
            </div>

            <div className="space-y-4">
              {uploadMode !== 'url' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">文档标题</label>
                  <input
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="请输入文档标题"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              )}

              {uploadMode === 'file' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">上传文件</label>
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                      uploadFile ? 'border-green-500 bg-green-50' : uploadError ? 'border-red-500 bg-red-50' : 'border-gray-300 hover:border-primary-500 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileChange}
                      className="hidden"
                      accept={ALLOWED_FILE_TYPES.join(',')}
                    />
                    {uploadFile ? (
                      <div className="flex flex-col items-center gap-2">
                        <File className="w-12 h-12 text-green-500" />
                        <p className="text-sm font-medium text-green-600">{uploadFile.name}</p>
                        <p className="text-xs text-gray-500">{(uploadFile.size / 1024).toFixed(2)} KB</p>
                      </div>
                    ) : uploadError ? (
                      <div className="flex flex-col items-center gap-2">
                        <AlertCircle className="w-12 h-12 text-red-500" />
                        <p className="text-sm font-medium text-red-600">{uploadError}</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="w-12 h-12 text-gray-400" />
                        <p className="text-sm font-medium text-gray-700">点击或拖拽文件到此处</p>
                        <p className="text-xs text-gray-500">支持 {ALLOWED_FILE_TYPES.join(', ')}</p>
                        <p className="text-xs text-gray-400">最大 50MB</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {uploadMode === 'content' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">文档内容</label>
                  <textarea
                    value={uploadContent}
                    onChange={(e) => setUploadContent(e.target.value)}
                    placeholder="请输入文档内容..."
                    className="w-full h-40 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  />
                </div>
              )}

              {uploadMode === 'url' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">网页URL</label>
                  <input
                    type="url"
                    value={uploadUrl}
                    onChange={(e) => setUploadUrl(e.target.value)}
                    placeholder="请输入网页地址，如 https://example.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">系统将自动抓取网页内容并添加到知识库</p>
                </div>
              )}

              {uploadError && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">{uploadError}</span>
                </div>
              )}

              {uploadMessage && (
                <div className="flex items-center gap-2 text-blue-600 bg-blue-50 p-3 rounded-lg">
                  <RefreshCw className={`w-4 h-4 ${isUploading ? 'animate-spin' : ''}`} />
                  <span className="text-sm">{uploadMessage}</span>
                </div>
              )}

              {uploadProgress > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">处理进度</span>
                    <span className="text-primary-600">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowUploadModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">取消</button>
              <button
                onClick={handleUpload}
                disabled={isUploading || (uploadMode === 'file' && !uploadFile) || (uploadMode === 'content' && !uploadContent.trim()) || (uploadMode === 'url' && !uploadUrl.trim())}
                className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {isUploading ? '处理中...' : '确认添加'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}