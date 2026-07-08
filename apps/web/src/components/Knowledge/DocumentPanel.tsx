'use client';

import { useState } from 'react';
import { Document, KnowledgeBase, TenantScope, getResourcePermission } from '@agent/shared';
import {
  ChevronRight, Upload, FileText, Download, Edit, Trash2,
  Loader2, CheckCircle, XCircle, Clock,
} from 'lucide-react';
import { ProcessingTask } from '@/src/hooks/useDocumentTasks';

const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle }> = {
  INDEXED: { label: '已索引', color: 'bg-green-100 text-green-600', icon: CheckCircle },
  PROCESSING: { label: '处理中', color: 'bg-blue-100 text-blue-600', icon: Loader2 },
  PENDING: { label: '待处理', color: 'bg-yellow-100 text-yellow-600', icon: Clock },
  FAILED: { label: '失败', color: 'bg-red-100 text-red-600', icon: XCircle },
};

interface DocumentPanelProps {
  selectedKnowledgeBase: KnowledgeBase | null;
  documents: Document[];
  scope: TenantScope | null;
  userRole?: string;
  processingTasks: Record<string, ProcessingTask>;
  deletingDocumentId: string | null;
  canUpload: boolean;
  onBack: () => void;
  onUpload: () => void;
  onEdit: (doc: Document) => void;
  onDelete: (doc: Document) => Promise<void>;
}

export default function DocumentPanel({
  selectedKnowledgeBase,
  documents,
  scope,
  userRole,
  processingTasks,
  deletingDocumentId,
  canUpload,
  onBack,
  onUpload,
  onEdit,
  onDelete,
}: DocumentPanelProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const kbPermission = selectedKnowledgeBase && scope
    ? getResourcePermission(selectedKnowledgeBase, scope, userRole)
    : null;

  const handleDeleteClick = (doc: Document) => {
    if (processingTasks[doc.id]) {
      return;
    }
    setConfirmDeleteId(doc.id);
  };

  const handleConfirmDelete = async (doc: Document) => {
    setConfirmDeleteId(null);
    await onDelete(doc);
  };

  return (
    <div className="card">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-gray-500 hover:text-gray-700">
            <ChevronRight className="w-4 h-4 rotate-180" />
          </button>
          <span className="font-medium text-gray-900">{selectedKnowledgeBase?.name || '选择知识库'}</span>
          {kbPermission && <span className="text-xs text-gray-400">({kbPermission.scopeLabel})</span>}
        </div>
        {selectedKnowledgeBase && canUpload && kbPermission?.canWrite && (
          <button
            onClick={onUpload}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-sm"
          >
            <Upload className="w-4 h-4" />添加文档
          </button>
        )}
      </div>

      <div className="p-4">
        {!selectedKnowledgeBase ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">请选择一个知识库</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">暂无文档</p>
            {kbPermission?.canWrite && (
              <button onClick={onUpload} className="mt-3 text-sm text-primary-600 hover:text-primary-700">
                添加第一个文档
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => {
              const processingInfo = processingTasks[doc.id];
              const isDeleting = deletingDocumentId === doc.id;
              const statusInfo = statusConfig[doc.status] || {
                label: doc.status,
                color: 'bg-gray-100 text-gray-600',
                icon: FileText,
              };
              const StatusIcon = statusInfo.icon;
              const canEdit = kbPermission?.canWrite ?? false;
              const canDelete = canEdit && !processingInfo;

              return (
                <div key={doc.id} className="relative">
                  <div
                    className={`flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 ${
                      isDeleting ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`p-2 rounded-lg ${
                        processingInfo ? 'bg-blue-50' : statusInfo.color.replace('text-', 'bg-').replace('100', '50')
                      }`}>
                        {processingInfo || isDeleting ? (
                          <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                        ) : (
                          <StatusIcon className={`w-5 h-5 ${statusInfo.color.split(' ')[1]}`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{doc.title}</p>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span>
                            {isDeleting ? '删除中...' : processingInfo ? processingInfo.message : statusInfo.label}
                          </span>
                          <span>向量: {doc.embeddingStatus}</span>
                          <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    {processingInfo && processingInfo.progress > 0 && (
                      <div className="w-28 mr-4">
                        <div className="text-xs text-blue-600 text-right mb-1">{processingInfo.progress}%</div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className="bg-blue-500 h-1.5 rounded-full transition-all"
                            style={{ width: `${processingInfo.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      <button className="p-1.5 hover:bg-gray-200 rounded" title="下载">
                        <Download className="w-4 h-4 text-gray-400" />
                      </button>
                      {canEdit && (
                        <button onClick={() => onEdit(doc)} className="p-1.5 hover:bg-gray-200 rounded" title="编辑">
                          <Edit className="w-4 h-4 text-gray-400" />
                        </button>
                      )}
                      {/* {canDelete && ( */}
                        <button
                          onClick={() => handleDeleteClick(doc)}
                          className="p-1.5 hover:bg-red-100 rounded"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                      {/* )} */}
                    </div>
                  </div>

                  {confirmDeleteId === doc.id && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/90 rounded-lg border border-red-100 z-10">
                      <div className="text-center px-4">
                        <p className="text-sm text-gray-800 mb-1">确定删除文档？</p>
                        <p className="text-xs text-gray-500 mb-3 truncate max-w-xs">{doc.title}</p>
                        <p className="text-xs text-red-500 mb-3">删除后向量索引将一并清除，不可恢复</p>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                          >
                            取消
                          </button>
                          <button
                            onClick={() => handleConfirmDelete(doc)}
                            className="px-3 py-1.5 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg"
                          >
                            确认删除
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
