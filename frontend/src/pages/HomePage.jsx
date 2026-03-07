// ========================================
// 主页组件
// 功能：整合对话区域、RAG控制、知识库上传、SSE 流式输出
// ========================================

import { useState, useRef, useEffect } from 'react';
import { Send, Upload, FileText, Trash2, Settings, Square } from 'lucide-react';
import { useChatStore, useRAGStore } from '@store';
import { chatAPI, ragAPI } from '@api';
import ChatMessage from '@components/ChatMessage';
import RagSwitch from '@components/RagSwitch';
import UploadComponent from '@components/UploadComponent';
import VisualizationButton from '@components/VisualizationButton';
import '@styles/pages.css';

function HomePage() {
  // 状态
  const [inputValue, setInputValue] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [streamController, setStreamController] = useState(null); // AbortController

  // Store
  const {
    messages,
    addMessage,
    isLoading,
    setLoading,
    clearMessages,
    error,
    setError,
    // 流式状态 (ADDED for SSE streaming)
    streaming,
    streamingContent,
    pendingFormula,
    startStreaming,
    stopStreaming,
    appendStreamChunk,
    finalizeStreamingMessage,
  } = useChatStore();

  const { enabled: ragEnabled, files, fileCount } = useRAGStore();

  // 消息容器引用（用于自动滚动）
  const messagesEndRef = useRef(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  // 发送消息（使用 SSE 流式输出）
  const handleSendMessage = async () => {
    if (!inputValue.trim() || streaming) return;

    const userMessage = inputValue.trim();
    setInputValue('');

    // 添加用户消息到界面
    addMessage({
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    });

    setError(null);
    startStreaming();

    try {
      // 调用 SSE 流式 API
      const controller = chatAPI.sendMessageStream(
        userMessage,
        ragEnabled,
        {
          // 接收内容块
          onChunk: (chunk) => {
            appendStreamChunk(chunk);
          },
          // 流式完成
          onComplete: (data) => {
            finalizeStreamingMessage({
              role: 'assistant',
              content: data.content,
              visualization_suggestion: data.visualizationSuggestion,
              timestamp: new Date().toISOString(),
            });
            setStreamController(null);
          },
          // 错误处理
          onError: (error) => {
            setError(error.message || '发送消息失败');
            stopStreaming();
            setStreamController(null);
          },
        }
      );

      setStreamController(controller);
    } catch (err) {
      setError(err.message || '发送消息失败');
      stopStreaming();
    }
  };

  // 停止生成
  const handleStopGeneration = () => {
    if (streamController) {
      streamController.abort(); // 关闭 SSE 连接
    }
    stopStreaming();
    setStreamController(null);
  };

  // 清空对话
  const handleClearChat = async () => {
    // 先停止流式生成
    if (streaming) {
      handleStopGeneration();
    }
    try {
      await chatAPI.clearContext();
      clearMessages();
    } catch (err) {
      console.error('清空对话失败:', err);
    }
  };

  // 回车发送
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (streaming) {
        // 流式中，回车键停止生成
        handleStopGeneration();
      } else {
        handleSendMessage();
      }
    }
  };

  // 构建显示消息列表（包含流式临时消息）
  const displayMessages = [...messages];
  if (streaming && streamingContent) {
    displayMessages.push({
      role: 'assistant',
      content: streamingContent,
      timestamp: new Date().toISOString(),
      // 流式消息不显示可视化建议
    });
  }

  // 调试日志
  console.log('[HomePage] messages:', messages.length, 'displayMessages:', displayMessages.length, 'streaming:', streaming);
  if (displayMessages.length > 0) {
    console.log('[HomePage] Last displayMessage content length:', displayMessages[displayMessages.length - 1].content?.length);
  }

  return (
    <div className="home-page">
      <div className="home-container">
        {/* 左侧：对话区域 */}
        <div className="chat-section">
          <div className="section-header">
            <h2>对话</h2>
            <div className="header-actions">
              <button
                className="icon-button"
                onClick={handleClearChat}
                title="清空对话"
              >
                <Trash2 size={18} />
              </button>
              <button className="icon-button" title="设置">
                <Settings size={18} />
              </button>
            </div>
          </div>

          {/* 消息列表 */}
          <div className="messages-container">
            {displayMessages.length === 0 ? (
              <div className="empty-state">
                <FileText size={48} />
                <p>开始提问吧！试试问我物理问题</p>
                <div className="example-questions">
                  <button
                    className="example-btn"
                    onClick={() => setInputValue('解释牛顿第二定律')}
                    disabled={streaming}
                  >
                    解释牛顿第二定律
                  </button>
                  <button
                    className="example-btn"
                    onClick={() => setInputValue('推导平抛运动位移公式并解释微积分推导过程')}
                    disabled={streaming}
                  >
                    平抛运动位移公式推导
                  </button>
                  <button
                    className="example-btn"
                    onClick={() => setInputValue('欧姆定律是什么？')}
                    disabled={streaming}
                  >
                    欧姆定律
                  </button>
                </div>
              </div>
            ) : (
              <>
                {displayMessages.map((msg, index) => {
                  // 判断是否是最后一条消息且正在流式输出
                  const isLastStreaming = streaming && index === displayMessages.length - 1;
                  return (
                    <ChatMessage
                      key={index}
                      message={msg}
                      isStreaming={isLastStreaming}
                      pendingFormula={pendingFormula}
                    />
                  );
                })}
                <div ref={messagesEndRef} />
              </>
            )}

            {error && (
              <div className="error-message">
                {error}
                <button onClick={() => setError(null)}>×</button>
              </div>
            )}
          </div>

          {/* 输入框 */}
          <div className="input-container">
            <textarea
              className="message-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="输入你的问题... (Shift+Enter 换行, 流式中回车停止生成)"
              rows={2}
              disabled={streaming}
            />
            {streaming ? (
              // 停止生成按钮
              <button
                className="stop-button"
                onClick={handleStopGeneration}
                title="停止生成"
              >
                <Square size={20} fill="currentColor" />
              </button>
            ) : (
              // 发送按钮
              <button
                className="send-button"
                onClick={handleSendMessage}
                disabled={!inputValue.trim()}
              >
                <Send size={20} />
              </button>
            )}
          </div>
        </div>

        {/* 右侧：RAG 控制 + 知识库上传 */}
        <div className="sidebar-section">
          <RagSwitch />

          <div className="sidebar-card">
            <div className="card-header">
              <h3>
                <FileText size={18} />
                知识库 ({fileCount})
              </h3>
            </div>
            <UploadComponent />
            {files.length > 0 && (
              <div className="file-list">
                {files.map((file, index) => (
                  <div key={index} className="file-item">
                    <FileText size={16} />
                    <span className="file-name">{file.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sidebar-card">
            <div className="card-header">
              <h3>快速导航</h3>
            </div>
            <div className="quick-links">
              <a href="/visual" className="quick-link">
                可视化模块 →
              </a>
              <a href="/visual/mechanics" className="quick-link">
                力学可视化 →
              </a>
              <a href="/visual/mechanics/force-interactive" className="quick-link">
                交互式受力分析 →
              </a>
              <a href="/visual/electromagnetism" className="quick-link">
                电磁学可视化 →
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
