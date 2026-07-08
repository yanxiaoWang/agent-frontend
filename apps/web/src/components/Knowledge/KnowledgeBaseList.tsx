'use client';

import { KnowledgeBase, TenantScope, getResourcePermission } from '@agent/shared';
import { Folder, Edit, Trash2, ChevronRight } from 'lucide-react';
import PermissionBadge from './PermissionBadge';

interface KnowledgeBaseListProps {
  knowledgeBases: KnowledgeBase[];
  scope: TenantScope | null;
  userRole?: string;
  searchQuery: string;
  onSelect: (kb: KnowledgeBase) => void;
  onEdit: (kb: KnowledgeBase) => void;
  onDelete: (id: string) => void;
}

export default function KnowledgeBaseList({
  knowledgeBases,
  scope,
  userRole,
  searchQuery,
  onSelect,
  onEdit,
  onDelete,
}: KnowledgeBaseListProps) {
  const filtered = knowledgeBases.filter(
    (kb) =>
      kb.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (kb.description || '').toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (filtered.length === 0) {
    return (
      <div className="card p-12 text-center">
        <Folder className="w-12 h-12 mx-auto text-gray-300 mb-4" />
        <p className="text-gray-500">暂无知识库</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {filtered.map((kb) => {
        const permission = scope
          ? getResourcePermission(kb, scope, userRole)
          : { canRead: true, canWrite: false, canDelete: false, isPublic: false, scopeLabel: '门店专属' as const };

        return (
          <div
            key={kb.id}
            className="card p-4 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => onSelect(kb)}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
                  <Folder className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">{kb.name}</h3>
                  <p className="text-xs text-gray-500">{kb.description || '暂无描述'}</p>
                </div>
              </div>
              {permission.canWrite && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); onEdit(kb); }}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <Edit className="w-4 h-4 text-gray-400" />
                  </button>
                  {permission.canDelete && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDelete(kb.id); }}
                      className="p-1 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mb-2">
              <PermissionBadge permission={permission} compact />
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                kb.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {kb.status === 'ACTIVE' ? '活跃' : '停用'}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm text-gray-500">
              <span className="text-xs">{new Date(kb.createdAt).toLocaleDateString()}</span>
              <span className="flex items-center gap-1 text-primary-600 text-xs">
                查看文档 <ChevronRight className="w-3 h-3" />
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
