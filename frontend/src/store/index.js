// ========================================
// 状态管理模块
// 功能：使用 Zustand 管理应用状态
// ========================================

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

// ========================================
// 聊天状态
// ========================================

export const useChatStore = create(
  devtools(
    (set, get) => ({
      // 状态
      messages: [],
      contextLength: 5,
      isLoading: false,
      error: null,

      // 流式输出状态 (ADDED for SSE streaming)
      streaming: false,                    // 是否正在流式输出
      streamingContent: '',                // 流式累积内容
      pendingFormula: false,               // 是否有未闭合的公式
      streamingMessageId: null,            // 当前流式消息的临时 ID

      // Actions
      addMessage: (message) =>
        set((state) => ({
          messages: [...state.messages, message],
        })),

      setMessages: (messages) => set({ messages }),

      clearMessages: () => set({ messages: [] }),

      setContextLength: (length) => set({ contextLength: length }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      // 流式输出 Actions (ADDED for SSE streaming)
      startStreaming: () => set({
        streaming: true,
        streamingContent: '',
        pendingFormula: false,
        error: null,
      }),

      stopStreaming: () => set({
        streaming: false,
        streamingContent: '',
        pendingFormula: false,
        streamingMessageId: null,
      }),

      appendStreamChunk: (chunk) => set((state) => {
        const newContent = state.streamingContent + chunk;
        // 调试日志：每100个字符记录一次
        if (newContent.length % 100 < 20) {
          console.log('[Store] Streaming content length:', newContent.length, 'last 50 chars:', newContent.slice(-50));
        }
        // 检测是否有未闭合的公式（公式片段缓存逻辑）
        const pendingFormula = _checkPendingFormula(newContent);
        return {
          streamingContent: newContent,
          pendingFormula,
        };
      }),

      setStreamingContent: (content) => set({
        streamingContent: content,
      }),

      finalizeStreamingMessage: (finalMessage) => set((state) => {
        console.log('[Store] Finalize streaming, content length:', finalMessage.content?.length);
        console.log('[Store] Final message first 100 chars:', finalMessage.content?.slice(0, 100));
        return {
          messages: [...state.messages, finalMessage],
          streaming: false,
          streamingContent: '',
          pendingFormula: false,
          streamingMessageId: null,
        };
      }),

      setStreamingMessageId: (id) => set({ streamingMessageId: id }),
    }),
    { name: 'ChatStore' }
  )
);

/**
 * 公式片段检测函数（公式缓冲逻辑）
 * 检测文本中是否有未闭合的 LaTeX 公式标记
 *
 * 策略：
 * 1. 统计 $$ (块级公式) 的数量，奇数表示未闭合
 * 2. 排除 $$ 后，统计 $ (行内公式) 的数量，奇数表示未闭合
 * 3. 忽略转义的 \$ 符号
 *
 * @param {string} text - 待检测文本
 * @returns {boolean} - 是否有未闭合的公式
 */
function _checkPendingFormula(text) {
  // 检测未闭合的块级公式 $$
  const blockCount = (text.match(/\$\$/g) || []).length;
  if (blockCount % 2 !== 0) return true;

  // 移除块级公式标记后，检测行内公式 $
  const tempText = text.replace(/\$\$/g, '');
  // 排除转义的 \$
  const inlineCount = (tempText.replace(/\\\$/g, '').match(/\$/g) || []).length;

  return inlineCount % 2 !== 0;
}

// ========================================
// RAG 状态
// ========================================

export const useRAGStore = create(
  devtools(
    persist(
      (set, get) => ({
        // 状态
        enabled: false,
        files: [],
        fileCount: 0,
        serviceAvailable: false,

        // Actions
        setEnabled: (enabled) => set({ enabled }),

        setFiles: (files) => set({ files }),

        setFileCount: (count) => set({ fileCount: count }),

        setServiceAvailable: (available) => set({ serviceAvailable: available }),

        toggle: () =>
          set((state) => ({
            enabled: !state.enabled,
          })),

        addFile: (file) =>
          set((state) => ({
            files: [...state.files, file],
            fileCount: state.fileCount + 1,
          })),

        clearFiles: () =>
          set({
            files: [],
            fileCount: 0,
          }),
      }),
      {
        name: 'RAGStore',
        partialize: (state) => ({ enabled: state.enabled }),
      }
    )
  )
);

// ========================================
// 可视化状态
// ========================================

export const useVisualStore = create(
  devtools((set, get) => ({
    // 状态
    currentCategory: null, // 'mechanics' | 'electromagnetism'
    currentScenario: null,
    parameters: {},
    visualizationData: null,
    isLoading: false,
    error: null,

    // Actions
    setCategory: (category) => set({ currentCategory: category }),

    setScenario: (scenario) => set({ currentScenario: scenario }),

    setParameters: (params) =>
      set((state) => ({
        parameters: { ...state.parameters, ...params },
      })),

    resetParameters: () => set({ parameters: {} }),

    setVisualizationData: (data) => set({ visualizationData: data }),

    setLoading: (isLoading) => set({ isLoading }),

    // **修复**：setError 应该设置传入的 error 值，而不是总是 null
    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    // 获取当前场景的默认参数
    getScenarioDefaultParams: (scenarioId) => {
      const defaults = {
        projectile: { v0: 10, angle: 45, height: 0, g: 9.8 },
        'force-analysis': { mass: 1, forces: [{ magnitude: 10, angle: 0 }] },
        newton: { lawType: 'second' },
        'electric-field': {
          charges: [
            { q: 1e-6, x: -2, y: 0 },
            { q: -1e-6, x: 2, y: 0 },
          ],
          grid_size: 50,
          range_limit: 5,
        },
        circuit: { voltage: 12, resistors: [10, 20, 30], circuit_type: 'series' },
        ohm: { voltage: 12, resistance: 10 },
      };
      return defaults[scenarioId] || {};
    },
  }))
);

// ========================================
// 应用全局状态
// ========================================

export const useAppStore = create(
  devtools(
    persist(
      (set) => ({
        // 侧边栏状态
        sidebarOpen: true,

        // 当前导航路径
        currentPath: '/',

        // 主题模式
        theme: 'light',

        // Actions
        setSidebarOpen: (open) => set({ sidebarOpen: open }),

        toggleSidebar: () =>
          set((state) => ({ sidebarOpen: !state.sidebarOpen })),

        setCurrentPath: (path) => set({ currentPath: path }),

        setTheme: (theme) => set({ theme }),
      }),
      {
        name: 'AppStore',
        partialize: (state) => ({ theme: state.theme }),
      }
    )
  )
);

// ========================================
// 导出所有 store
// ========================================

export default {
  useChatStore,
  useRAGStore,
  useVisualStore,
  useAppStore,
};

// 单独导出 useForceAnalysisStore（用于直接导入）
export { useForceAnalysisStore } from './useForceAnalysisStore';
