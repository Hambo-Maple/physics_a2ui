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
    }),
    { name: 'ChatStore' }
  )
);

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

    setError: (error) => set({ error: null }),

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
