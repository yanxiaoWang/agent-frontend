import { View, Text, Button, Image } from '@tarojs/components';
import './profile.scss';

export default function ProfilePage() {
  const userInfo = {
    nickname: '门店管理员',
    email: 'admin@example.com',
    role: '管理员',
  };

  const menuItems = [
    { icon: '📊', label: '经营数据', desc: '查看门店经营报表' },
    { icon: '📋', label: '订单管理', desc: '管理所有订单' },
    { icon: '⭐', label: '收藏管理', desc: '我的收藏内容' },
    { icon: '🔔', label: '消息通知', desc: '系统消息设置' },
    { icon: '⚙️', label: '账号设置', desc: '修改个人信息' },
    { icon: 'ℹ️', label: '关于我们', desc: '版本信息' },
  ];

  return (
    <View className="profile-container">
      <View className="profile-header">
        <View className="avatar">
          <Text className="avatar-text">👤</Text>
        </View>
        <View className="user-info">
          <Text className="user-name">{userInfo.nickname}</Text>
          <Text className="user-role">{userInfo.role}</Text>
        </View>
      </View>

      <View className="menu-list">
        {menuItems.map((item, i) => (
          <View key={i} className="menu-item">
            <Text className="menu-icon">{item.icon}</Text>
            <View className="menu-content">
              <Text className="menu-label">{item.label}</Text>
              <Text className="menu-desc">{item.desc}</Text>
            </View>
            <Text className="menu-arrow">›</Text>
          </View>
        ))}
      </View>

      <View className="logout-section">
        <Button className="logout-btn">退出登录</Button>
      </View>

      <View className="footer">
        <Text className="version">AI Agent 门店助手 v1.0.0</Text>
      </View>
    </View>
  );
}
