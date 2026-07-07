import { useEffect, useState } from 'react';

interface ElectronApi {
  getAppVersion: () => Promise<string>;
}

declare global {
  interface Window {
    electron?: ElectronApi;
  }
}

export default function App() {
  const [version, setVersion] = useState('');

  useEffect(() => {
    window.electron?.getAppVersion().then(setVersion);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-brand-50 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-primary-500 to-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <span className="text-white font-bold text-3xl">AI</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">AI Agent 门店助手</h1>
        <p className="text-gray-500 mb-6">桌面端应用</p>
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-600">
          版本 {version}
        </div>
        <p className="mt-8 text-gray-400 text-sm">正在加载 Web 应用...</p>
        <iframe
          src="http://localhost:3001"
          className="w-full h-[600px] mt-4 rounded-xl border border-gray-200 shadow-lg"
          title="AI Agent"
        />
      </div>
    </div>
  );
}
