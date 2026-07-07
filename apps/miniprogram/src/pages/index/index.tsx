import { useState } from 'react';
import { View, Text, Button, Image } from '@tarojs/components';
import { agentApi } from '/tmp/agent-frontend-install/packages/shared/dist/api';
import './index.scss';

export default function IndexPage() {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const response = await agentApi.summarize('demo-session');
      if (response.success) {
        setSummary(response.data.summary);
      }
    } catch (err) {
      console.error('Failed to generate report:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="page-container">
      <View className="header">
        <View className="logo">
          <Text className="logo-text">AI</Text>
        </View>
        <Text className="header-title">门店助手</Text>
        <Text className="header-subtitle">智能经营分析</Text>
      </View>

      <View className="stats-card">
        <View className="stat-item">
          <Text className="stat-value">128</Text>
          <Text className="stat-label">今日订单</Text>
        </View>
        <View className="stat-divider" />
        <View className="stat-item">
          <Text className="stat-value">¥8,650</Text>
          <Text className="stat-label">今日营收</Text>
        </View>
        <View className="stat-divider" />
        <View className="stat-item">
          <Text className="stat-value">98%</Text>
          <Text className="stat-label">好评率</Text>
        </View>
      </View>

      <View className="quick-actions">
        <Text className="section-title">快捷操作</Text>
        <View className="action-grid">
          <View className="action-item">
            <View className="action-icon chat">
              <Text className="icon-text">💬</Text>
            </View>
            <Text className="action-label">智能问答</Text>
          </View>
          <View className="action-item" onClick={handleGenerateReport}>
            <View className="action-icon report">
              <Text className="icon-text">📊</Text>
            </View>
            <Text className="action-label">经营周报</Text>
          </View>
          <View className="action-item">
            <View className="action-icon data">
              <Text className="icon-text">📈</Text>
            </View>
            <Text className="action-label">数据概览</Text>
          </View>
          <View className="action-item">
            <View className="action-icon settings">
              <Text className="icon-text">⚙️</Text>
            </View>
            <Text className="action-label">系统设置</Text>
          </View>
        </View>
      </View>

      {summary && (
        <View className="report-card">
          <Text className="section-title">AI 周报分析</Text>
          <View className="report-content">
            <Text className="report-text">{summary}</Text>
          </View>
        </View>
      )}

      <View className="footer">
        <Text className="footer-text">AI Agent 门店助手 v1.0</Text>
      </View>
    </View>
  );
}
