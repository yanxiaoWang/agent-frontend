import { useState } from 'react';
import { View, Text, Input, Button, ScrollView } from '@tarojs/components';
import { agentApi } from '/tmp/agent-frontend-install/packages/shared/dist/api';
import { generateSessionId } from '/tmp/agent-frontend-install/packages/shared/dist/utils';
import './chat.scss';

export default function ChatPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(generateSessionId());

  const handleSend = async () => {
    if (!inputValue.trim() || loading) return;

    const userMessage = { role: 'user', content: inputValue.trim() };
    setMessages([...messages, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const response = await agentApi.chat({
        message: inputValue.trim(),
        sessionId,
        userId: 'demo-user',
      });

      if (response.success) {
        const assistantMessage = {
          role: 'assistant',
          content: response.data.content,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    '今天的经营数据如何？',
    '生成本周周报',
    '分析美团订单趋势',
  ];

  return (
    <View className="chat-container">
      <ScrollView
        className="chat-messages"
        scrollY
        scrollWithAnimation
        scrollToBottom
      >
        {messages.length === 0 ? (
          <View className="welcome-message">
            <View className="welcome-icon">
              <Text className="icon-text">🤖</Text>
            </View>
            <Text className="welcome-title">欢迎使用 AI 助手</Text>
            <Text className="welcome-desc">我是您的智能门店管理助手</Text>
            <View className="quick-questions">
              {quickQuestions.map((q, i) => (
                <Button
                  key={i}
                  className="quick-question-btn"
                  onClick={() => {
                    setInputValue(q);
                  }}
                >
                  {q}
                </Button>
              ))}
            </View>
          </View>
        ) : (
          messages.map((msg, i) => (
            <View key={i} className={`message-item ${msg.role}`}>
              <View className="message-avatar">
                <Text>{msg.role === 'user' ? '👤' : '🤖'}</Text>
              </View>
              <View className="message-content">
                <Text className="message-text">{msg.content}</Text>
              </View>
            </View>
          ))
        )}
        {loading && (
          <View className="message-item assistant">
            <View className="message-avatar">
              <Text>🤖</Text>
            </View>
            <View className="message-content">
              <View className="typing-indicator">
                <View className="typing-dot" />
                <View className="typing-dot" />
                <View className="typing-dot" />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View className="chat-input-area">
        <Input
          className="chat-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.detail.value)}
          placeholder="输入消息..."
          confirmType="send"
          onConfirm={handleSend}
        />
        <Button
          className="send-btn"
          onClick={handleSend}
          disabled={!inputValue.trim() || loading}
        >
          <Text>{loading ? '发送中' : '发送'}</Text>
        </Button>
      </View>
    </View>
  );
}
