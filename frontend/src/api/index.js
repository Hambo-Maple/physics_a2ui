// ========================================
// API 客户端模块
// 功能：封装所有后端 API 调用
// ========================================

import axios from 'axios';

// 获取 API 基础地址
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// 创建 axios 实例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => {
    console.log(`[API] Response:`, response.data);
    return response.data;
  },
  (error) => {
    console.error('[API] Response error:', error.response?.data || error.message);
    return Promise.reject(error.response?.data || { message: error.message });
  }
);

// ========================================
// 聊天 API
// ========================================

export const chatAPI = {
  /**
   * 发送聊天消息
   * @param {string} message - 用户消息
   * @param {boolean} useRag - 是否使用 RAG
   */
  sendMessage: async (message, useRag = false) => {
    return apiClient.post('/chat/message', {
      message,
      use_rag: useRag,
      stream: false,
    });
  },

  /**
   * 获取对话上下文
   */
  getContext: async () => {
    return apiClient.get('/chat/context');
  },

  /**
   * 清空对话上下文
   */
  clearContext: async () => {
    return apiClient.post('/chat/context/clear', { confirm: true });
  },

  /**
   * 设置上下文记忆长度
   * @param {number} length - 记忆长度
   */
  setContextLength: async (length) => {
    return apiClient.post('/chat/context/length', { length });
  },
};

// ========================================
// RAG API
// ========================================

export const ragAPI = {
  /**
   * 切换 RAG 开关
   * @param {boolean} enabled - 目标状态
   */
  toggle: async (enabled) => {
    return apiClient.post('/rag/toggle', { enabled });
  },

  /**
   * 上传知识库文件
   * @param {File} file - 文件对象
   */
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient.post('/rag/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  /**
   * 获取 RAG 状态
   */
  getStatus: async () => {
    return apiClient.get('/rag/status');
  },

  /**
   * 获取文件列表
   */
  listFiles: async () => {
    return apiClient.get('/rag/files');
  },

  /**
   * 重新加载知识库
   */
  reloadKnowledgeBase: async () => {
    return apiClient.post('/rag/reload');
  },
};

// ========================================
// 可视化 API
// ========================================

export const visualAPI = {
  /**
   * 获取所有可视化场景
   */
  getScenarios: async () => {
    return apiClient.get('/visual/scenarios');
  },

  // ================== 力学可视化 ==================

  /**
   * 获取平抛运动数据
   * @param {Object} params - { v0, angle, height, g }
   */
  getProjectileMotion: async (params = {}) => {
    const {
      v0 = 10,
      angle = 45,
      height = 0,
      g = 9.8,
    } = params;
    return apiClient.get('/visual/mechanics/projectile', {
      params: { v0, angle, height, g },
    });
  },

  /**
   * 获取受力分析数据
   * @param {Object} params - { mass, forces }
   */
  getForceAnalysis: async (params) => {
    return apiClient.post('/visual/mechanics/force-analysis', params);
  },

  /**
   * 获取牛顿定律演示
   * @param {string} lawType - first/second/third
   */
  getNewtonLawsDemo: async (lawType = 'second') => {
    return apiClient.get('/visual/mechanics/newton', {
      params: { law_type: lawType },
    });
  },

  // ================== 电磁学可视化 ==================

  /**
   * 获取电场线数据
   * @param {Object} params - { charges, grid_size, range_limit }
   */
  getElectricField: async (params) => {
    return apiClient.post('/visual/electromagnetism/electric-field', params);
  },

  /**
   * 获取电路模拟数据
   * @param {Object} params - { voltage, resistors, circuit_type }
   */
  getCircuitSimulation: async (params) => {
    return apiClient.post('/visual/electromagnetism/circuit', params);
  },

  /**
   * 获取欧姆定律演示
   * @param {Object} params - { voltage, resistance }
   */
  getOhmLawDemo: async (params = {}) => {
    const {
      voltage = 12,
      resistance = 10,
    } = params;
    return apiClient.get('/visual/electromagnetism/ohm', {
      params: { voltage, resistance },
    });
  },
};

// ========================================
// 导出所有 API
// ========================================

export default {
  chat: chatAPI,
  rag: ragAPI,
  visual: visualAPI,
};
