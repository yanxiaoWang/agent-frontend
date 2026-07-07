'use client';

import { useState, useEffect } from 'react';
import { syncApi } from '@agent/shared';
import { SyncAccount, SyncLog } from '@agent/shared';
import { getPlatformName, getStatusColor } from '@agent/shared';
import { 
  Plus, 
  RefreshCw, 
  Edit, 
  Trash2, 
  Play,
  Calendar,
  CheckCircle,
  XCircle,
  ChevronRight,
  X
} from 'lucide-react';

export default function SyncPage() {
  const [accounts, setAccounts] = useState<SyncAccount[]>([]);
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<SyncAccount | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [syncingId, setSyncingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      fetchLogs(selectedAccount.id);
    }
  }, [selectedAccount]);

  const fetchAccounts = async () => {
    try {
      const response = await syncApi.listAccounts();
      if (response.success) {
        setAccounts(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch accounts:', err);
    }
  };

  const fetchLogs = async (accountId: string) => {
    try {
      const response = await syncApi.getSyncLogs(accountId);
      if (response.success) {
        setLogs(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    }
  };

  const handleSync = async (accountId: string) => {
    setSyncingId(accountId);
    try {
      await syncApi.sync(accountId);
      fetchAccounts();
      if (selectedAccount?.id === accountId) {
        fetchLogs(accountId);
      }
    } catch (err) {
      console.error('Failed to sync:', err);
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAll = async () => {
    try {
      await syncApi.syncAll();
      fetchAccounts();
    } catch (err) {
      console.error('Failed to sync all:', err);
    }
  };

  const handleSubmit = async () => {
    try {
      await syncApi.createAccount(formData);
      setShowModal(false);
      setFormData({});
      fetchAccounts();
    } catch (err) {
      console.error('Failed to create account:', err);
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex gap-6">
      <div className="flex-1">
        <div className="card p-4 mb-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">同步账号管理</h2>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSyncAll}
                className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                全部同步
              </button>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                添加账号
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.map((account) => (
            <div
              key={account.id}
              onClick={() => setSelectedAccount(account)}
              className={`card p-4 cursor-pointer transition-all ${
                selectedAccount?.id === account.id ? 'ring-2 ring-primary-500 shadow-md' : 'hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-gray-900">{account.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(account.status)}`}>
                      {account.status === 'ACTIVE' ? '活跃' : account.status === 'INACTIVE' ? '停用' : '错误'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{getPlatformName(account.platform)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); }}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <Edit className="w-4 h-4 text-gray-400" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); }}
                    className="p-1 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSync(account.id);
                  }}
                  disabled={syncingId === account.id || account.status !== 'ACTIVE'}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    syncingId === account.id
                      ? 'bg-gray-100 text-gray-400 cursor-wait'
                      : account.status === 'ACTIVE'
                      ? 'bg-primary-50 text-primary-600 hover:bg-primary-100'
                      : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {syncingId === account.id ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  同步
                </button>
                {account.lastSyncAt && (
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <Calendar className="w-3 h-3" />
                    {new Date(account.lastSyncAt).toLocaleString('zh-CN')}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="w-80 card flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
          <span className="text-sm font-medium text-gray-700">同步日志</span>
          {selectedAccount && (
            <button onClick={() => setSelectedAccount(null)} className="text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex-1 p-4 overflow-y-auto">
          {selectedAccount ? (
            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">{log.syncType}</span>
                    {log.status === 'SUCCESS' ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                  {log.message && (
                    <p className="text-xs text-gray-500">{log.message}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(log.createdAt).toLocaleString('zh-CN')}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <RefreshCw className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">选择一个账号查看日志</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">添加同步账号</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">平台</label>
                <select
                  value={formData.platform || ''}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">请选择平台</option>
                  <option value="MEITUAN">美团</option>
                  <option value="CTRIP">携程</option>
                  <option value="ELEME">饿了么</option>
                  <option value="SAAS">SaaS</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">名称</label>
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="输入账号名称"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">凭证 (JSON)</label>
                <textarea
                  value={formData.credentials ? JSON.stringify(formData.credentials, null, 2) : ''}
                  onChange={(e) => {
                    try {
                      setFormData({ ...formData, credentials: JSON.parse(e.target.value) });
                    } catch {
                      setFormData({ ...formData, credentials: {} });
                    }
                  }}
                  placeholder='{"apiKey": "...", "secret": "..."}'
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono text-sm"
                  rows={4}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">门店 ID</label>
                <input
                  type="text"
                  value={formData.storeId || ''}
                  onChange={(e) => setFormData({ ...formData, storeId: e.target.value })}
                  placeholder="关联门店 ID"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
