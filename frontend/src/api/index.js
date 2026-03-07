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
   * 发送聊天消息（同步模式）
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
   * 流式发送聊天消息 (SSE)
   * 使用 fetch 实现 SSE 客户端，支持 POST 请求和手动断连
   *
   * @param {string} message - 用户消息
   * @param {boolean} useRag - 是否使用 RAG
   * @param {Object} callbacks - 回调函数
   * @param {Function} callbacks.onChunk - 接收内容块 (chunk: string) => void
   * @param {Function} callbacks.onComplete - 流式完成 (data: { content, visualizationSuggestion, contextLength }) => void
   * @param {Function} callbacks.onError - 错误处理 (error: Error) => void
   * @returns {AbortController} - 用于取消请求的控制器
   */
  sendMessageStream: (message, useRag = false, callbacks = {}) => {
    const { onChunk, onComplete, onError } = callbacks;
    const controller = new AbortController();

    // 累积完整内容
    let accumulatedContent = '';
    let visualizationSuggestion = null;
    let contextLength = null;

    fetch(`${API_BASE_URL}/chat/message/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        use_rag: useRag,
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        // 读取流式响应
        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          // 解码并解析 SSE 事件
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);

              // 忽略 keep-alive ping
              if (data === ':ping') continue;

              try {
                const event = JSON.parse(data);

                // 调试日志
                console.log('[SSE Event]', event.type, event.type === 'chunk' ? event.content.slice(0, 50) : event);

                switch (event.type) {
                  case 'chunk':
                    // 内容块
                    accumulatedContent += event.content;
                    onChunk?.(event.content);
                    break;

                  case 'visualization_suggestion':
                    // 可视化建议
                    visualizationSuggestion = {
                      category: event.category,
                      scenario: event.scenario,
                      route: event.route,
                    };
                    break;

                  case 'context_length':
                    // 上下文长度
                    contextLength = event.value;
                    break;

                  case 'final_content':
                    // 后端处理后的完整内容（替换前端累积的原始内容）
                    console.log('[SSE] Final content received, length:', event.content.length);
                    accumulatedContent = event.content;
                    break;

                  case 'done':
                    // 完成 - 使用处理后的内容
                    console.log('[SSE] Done, calling onComplete with content length:', accumulatedContent.length);
                    onComplete?.({
                      content: accumulatedContent,
                      visualizationSuggestion,
                      contextLength,
                    });
                    break;

                  case 'error':
                    // 错误
                    onError?.(new Error(event.message));
                    return;
                }
              } catch (e) {
                console.warn('[SSE] Failed to parse event:', data, e);
              }
            }
          }
        }
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          console.log('[SSE] Connection aborted by user');
        } else {
          console.error('[SSE] Error:', error);
          onError?.(error);
        }
      });

    return controller;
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

  /**
   * 计算电磁场中带电粒子运动轨迹
   * @param {Object} params - Electromagnetic path parameters
   * @param {string} params.field_type - Field type: uniform-electric/uniform-magnetic/combined/point-charge
   * @param {Array} params.E_vector - Electric field [Ex, Ey, Ez] (N/C)
   * @param {Array} params.B_vector - Magnetic field [Bx, By, Bz] (T)
   * @param {number} params.particle_q - Particle charge (C)
   * @param {number} params.particle_m - Particle mass (kg)
   * @param {Array} params.v0_vector - Initial velocity [vx, vy, vz] (m/s)
   * @param {Array} params.pos0_vector - Initial position [x, y, z] (m)
   * @param {number} params.dt - Time step (s)
   * @param {number} params.max_steps - Maximum steps
   * @param {number} params.canvas_width - Canvas width (px)
   * @param {number} params.canvas_height - Canvas height (px)
   * @returns {Promise} Trajectory data with points, velocities, forces, derived values
   */
  getElectromagneticPath: async (params) => {
    return apiClient.post('/visual/electromagnetism/electromagnetic-path', params);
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
