// ========================================
// Vite 配置文件
// 适配 React + @zhama/a2ui
// ========================================

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [
    react({
      // 使用默认 React JSX 运行时
      // @zhama/a2ui 不需要作为 JSX 运行时源
      babel: {
        plugins: [
          // 如果需要额外的 Babel 插件
        ],
      },
    }),
  ],

  // 确保 KaTeX 字体文件被正确处理
  assetsInclude: ['**/*.woff', '**/*.woff2', '**/*.ttf', '**/*.eot'],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@styles': path.resolve(__dirname, './src/styles'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@api': path.resolve(__dirname, './src/api'),
      '@store': path.resolve(__dirname, './src/store'),
    },
  },

  server: {
    port: 5173,
    host: true,
    // 代理后端 API 请求
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
    },
  },

  build: {
    outDir: 'dist',
    sourcemap: true,
    // 优化分包
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'a2ui-vendor': ['@zhama/a2ui', 'lucide-react'],
          'viz-vendor': ['echarts', 'echarts-for-react'],
          'markdown-vendor': ['react-markdown', 'remark-gfm'],
        },
      },
    },
  },

  // 环境变量前缀
  envPrefix: 'VITE_',

  // 优化依赖预构建
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@zhama/a2ui',
      'echarts',
      'echarts-for-react',
      'react-markdown',
      'remark-gfm',
      'remark-math',
      'rehype-katex',
      'katex',
    ],
  },
});
