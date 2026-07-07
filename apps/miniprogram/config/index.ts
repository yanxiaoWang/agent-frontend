import { defineConfig } from '@tarojs/cli';
import path from 'path';

export default defineConfig({
  projectName: 'ai-agent-miniprogram',
  framework: 'react',
  sourceRoot: 'src',
  outputRoot: 'dist',
  plugins: [
    '@tarojs/plugin-framework-react',
    '@tarojs/plugin-platform-h5',
    '@tarojs/plugin-platform-weapp',
  ],
  webpackChain(chain) {
    chain.resolve.alias
      .set('@agent/shared', path.resolve(__dirname, '../../packages/shared/dist'))
      .set('@agent/shared/', path.resolve(__dirname, '../../packages/shared/dist/'));
  },
  h5: {
    devServer: {
      port: 3002,
      hot: true,
    },
    designWidth: 750,
    deviceRatio: {
      640: 2.34 / 2,
      750: 1,
      828: 1.81 / 2,
    },
  },
  weapp: {},
});
