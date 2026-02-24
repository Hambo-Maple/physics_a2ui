// ========================================
// RAG 开关组件
// 功能：控制 RAG 功能的开关
// ========================================

import { Database, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRAGStore } from '@store';
import { ragAPI } from '@api';
import '@styles/components.css';

function RagSwitch() {
  const { enabled, setEnabled, serviceAvailable, setServiceAvailable, fileCount } = useRAGStore();
  const [loading, setLoading] = useState(false);

  // 初始化时获取 RAG 状态
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const status = await ragAPI.getStatus();
        setEnabled(status.enabled);
        setFileCount(status.file_count);
        setServiceAvailable(status.service_available);
      } catch (err) {
        console.error('获取 RAG 状态失败:', err);
      }
    };
    fetchStatus();
  }, [setEnabled, setServiceAvailable]);

  const setFileCount = (count) => {
    // 更新文件数量（需要添加到 store）
  };

  const handleToggle = async () => {
    setLoading(true);
    try {
      const response = await ragAPI.toggle(!enabled);
      setEnabled(response.enabled);
    } catch (err) {
      console.error('切换 RAG 状态失败:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rag-switch-card">
      <div className="rag-switch-header">
        <div className="rag-switch-title">
          <Database size={20} />
          <span>RAG 检索</span>
        </div>
        <div className="rag-switch-status">
          {fileCount > 0 && (
            <span className="rag-file-count">{fileCount} 个文件</span>
          )}
        </div>
      </div>

      <div className="rag-switch-body">
        <p className="rag-switch-description">
          {enabled
            ? '已启用知识库检索，AI 回复将包含上传资料的内容'
            : '已禁用知识库检索，AI 仅使用训练知识回答'}
        </p>

        <button
          className={`rag-toggle-button ${enabled ? 'enabled' : ''}`}
          onClick={handleToggle}
          disabled={loading}
        >
          {loading ? (
            <Loader2 size={18} className="spin" />
          ) : (
            <span>{enabled ? '已启用' : '已禁用'}</span>
          )}
          <div className="toggle-indicator" />
        </button>
      </div>
    </div>
  );
}

export default RagSwitch;
