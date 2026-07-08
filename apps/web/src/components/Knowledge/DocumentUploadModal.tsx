'use client';

import { useRef, useState } from 'react';
import { knowledgeApi } from '@agent/shared';
import { Document, KnowledgeBase } from '@agent/shared';
import {
  X, Upload, File, FileText, Globe, AlertCircle, RefreshCw,
} from 'lucide-react';

export type UploadMode = 'file' | 'content' | 'url';

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_FILE_TYPES = ['.txt', '.md', '.json', '.csv', '.pdf', '.doc', '.docx', '.xls', '.xlsx'];

interface DocumentUploadModalProps {
  knowledgeBase: KnowledgeBase;
  onClose: () => void;
  onDocumentAdded: (doc: Document, needsPolling: boolean) => void;
}

export default function DocumentUploadModal({
  knowledgeBase,
  onClose,
  onDocumentAdded,
}: DocumentUploadModalProps) {
  const [uploadMode, setUploadMode] = useState<UploadMode>('file');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadMessage, setUploadMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_FILE_TYPES.includes(`.${ext}`)) return `不支持的文件类型: ${ext}`;
    if (file.size > MAX_FILE_SIZE) return '文件大小不能超过50MB';
    return null;
  };

  const handleFileSelect = (file: File) => {
    const err = validateFile(file);
    if (err) { setUploadError(err); return; }
    setUploadError('');
    setUploadFile(file);
    if (!uploadTitle) setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleUpload = async () => {
    setIsUploading(true);
    setUploadProgress(0);
    setUploadError('');
    setUploadMessage('');

    try {
      if (uploadMode === 'file' && uploadFile) {
        setUploadMessage('正在上传文件...');
        setUploadProgress(10);
        const response = await knowledgeApi.uploadDocuments(knowledgeBase.id, [uploadFile]);
        if (!response.success || !response.data?.documents?.length) {
          throw new Error(response.data?.message || '上传失败');
        }
        const doc = response.data.documents[0];
        onDocumentAdded({
          id: doc.id,
          knowledgeBaseId: knowledgeBase.id,
          title: doc.title || uploadFile.name,
          content: doc.content || '',
          status: doc.status || 'PROCESSING',
          embeddingStatus: doc.embeddingStatus || 'PENDING',
          createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
          updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
        }, true);
      } else if (uploadMode === 'content' && uploadContent.trim()) {
        setUploadMessage('正在保存内容...');
        const response = await knowledgeApi.addDocument(knowledgeBase.id, {
          title: uploadTitle.trim() || '未命名文档',
          content: uploadContent.trim(),
        });
        if (!response.success || !response.data) throw new Error('保存失败');
        onDocumentAdded({
          id: response.data.id,
          knowledgeBaseId: knowledgeBase.id,
          title: response.data.title,
          content: response.data.content,
          status: response.data.status || 'INDEXED',
          embeddingStatus: response.data.embeddingStatus || 'INDEXED',
          createdAt: new Date(response.data.createdAt),
          updatedAt: new Date(response.data.updatedAt),
        }, false);
      } else if (uploadMode === 'url' && uploadUrl.trim()) {
        setUploadMessage('正在抓取网页...');
        const response = await knowledgeApi.importFromUrl(knowledgeBase.id, uploadUrl.trim());
        if (!response.success || !response.data?.document) {
          throw new Error(response.data?.message || '导入失败');
        }
        const doc = response.data.document;
        onDocumentAdded({
          id: doc.id,
          knowledgeBaseId: knowledgeBase.id,
          title: doc.title || uploadUrl,
          content: doc.content || '',
          status: doc.status || 'PROCESSING',
          embeddingStatus: doc.embeddingStatus || 'PENDING',
          createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
          updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
        }, true);
      } else {
        setUploadError('请填写完整信息');
        return;
      }

      setUploadMessage('操作成功');
      setUploadProgress(100);
      setTimeout(onClose, 1200);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">添加文档 · {knowledgeBase.name}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>

        <div className="flex gap-2 mb-6 bg-gray-50 p-1 rounded-lg">
          {(['file', 'content', 'url'] as UploadMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => { setUploadMode(mode); setUploadError(''); }}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-medium ${
                uploadMode === mode ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600'
              }`}
            >
              {mode === 'file' ? '上传文件' : mode === 'content' ? '输入内容' : 'URL导入'}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {uploadMode !== 'url' && (
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="文档标题"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
            />
          )}

          {uploadMode === 'file' && (
            <div
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFileSelect(f); }}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer ${
                uploadFile ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-primary-500'
              }`}
            >
              <input ref={fileInputRef} type="file" className="hidden" accept={ALLOWED_FILE_TYPES.join(',')} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }} />
              {uploadFile ? (
                <p className="text-sm text-green-600 font-medium">{uploadFile.name}</p>
              ) : (
                <p className="text-sm text-gray-500">点击或拖拽文件（最大 50MB）</p>
              )}
            </div>
          )}

          {uploadMode === 'content' && (
            <textarea
              value={uploadContent}
              onChange={(e) => setUploadContent(e.target.value)}
              placeholder="文档内容..."
              className="w-full h-40 px-4 py-2 border border-gray-300 rounded-lg text-sm resize-none"
            />
          )}

          {uploadMode === 'url' && (
            <input
              type="url"
              value={uploadUrl}
              onChange={(e) => setUploadUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
            />
          )}

          {uploadError && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />{uploadError}
            </div>
          )}
          {uploadMessage && (
            <div className="flex items-center gap-2 text-blue-600 bg-blue-50 p-3 rounded-lg text-sm">
              <RefreshCw className={`w-4 h-4 ${isUploading ? 'animate-spin' : ''}`} />{uploadMessage}
            </div>
          )}
          {uploadProgress > 0 && (
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-primary-500 h-2 rounded-full" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm">取消</button>
          <button
            onClick={handleUpload}
            disabled={isUploading}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg text-sm disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {isUploading ? '处理中...' : '确认添加'}
          </button>
        </div>
      </div>
    </div>
  );
}
