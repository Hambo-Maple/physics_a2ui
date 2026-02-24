// ========================================
// 主页组件
// 功能：整合对话区域、RAG控制、知识库上传
// ========================================

import { useState } from 'react';
import { Send, Upload, FileText, Trash2, Settings } from 'lucide-react';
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

  // Store
  const { messages, addMessage, isLoading, setLoading, clearMessages, error, setError } = useChatStore();
  const { enabled: ragEnabled, files, fileCount } = useRAGStore();

  // 发送消息
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage = inputValue.trim();
    setInputValue('');

    // 添加用户消息到界面
    addMessage({
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    });

    setLoading(true);
    setError(null);

    try {
      const response = await chatAPI.sendMessage(userMessage, ragEnabled);

      // 添加 AI 回复
      addMessage({
        role: 'assistant',
        content: response.content,
        visualization_suggestion: response.visualization_suggestion,
        timestamp: new Date().toISOString(),
      });

      // 渲染数学公式
      if (window.MathJax && window.MathJax.typesetPromise) {
        await window.MathJax.typesetPromise();
      }
    } catch (err) {
      setError(err.message || '发送消息失败');
    } finally {
      setLoading(false);
    }
  };

  // 清空对话
  const handleClearChat = async () => {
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
      handleSendMessage();
    }
  };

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
            {messages.length === 0 ? (
              <div className="empty-state">
                <FileText size={48} />
                <p>开始提问吧！试试问我物理问题</p>
                <div className="example-questions">
                  <button
                    className="example-btn"
                    onClick={() => setInputValue('解释牛顿第二定律')}
                  >
                    解释牛顿第二定律
                  </button>
                  <button
                    className="example-btn"
                    onClick={() => setInputValue('平抛运动的轨迹是什么？')}
                  >
                    平抛运动的轨迹
                  </button>
                  <button
                    className="example-btn"
                    onClick={() => setInputValue('欧姆定律是什么？')}
                  >
                    欧姆定律
                  </button>
                </div>
              </div>
            ) : (
              messages.map((msg, index) => (
                <ChatMessage
                  key={index}
                  message={msg}
                />
              ))
            )}

            {isLoading && (
              <div className="message assistant">
                <div className="message-avatar">AI</div>
                <div className="message-content">
                  <div className="loading-spinner" />
                </div>
              </div>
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
              placeholder="输入你的问题... (Shift+Enter 换行)"
              rows={2}
              disabled={isLoading}
            />
            <button
              className="send-button"
              onClick={handleSendMessage}
              disabled={isLoading || !inputValue.trim()}
            >
              <Send size={20} />
            </button>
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
