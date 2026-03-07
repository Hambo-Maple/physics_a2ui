// ========================================
// 聊天消息组件
// 功能：显示用户/AI消息，支持 KaTeX 公式渲染、流式显示、可视化建议
// ========================================

import { User, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { useNavigate } from 'react-router-dom';
import VisualizationButton from './VisualizationButton';
import { checkFormulaComplete } from '@utils/mathRender';
import '@styles/components.css';

// 显式导入 katex 以确保 rehype-katex 可以使用
import 'katex';

// remark-math 配置选项
const remarkMathOptions = {
  singleDollarTextMath: true,
};

// rehype-katex 配置选项
// 注意：displayMode 和 throwOnError 由 rehype-katex 自动处理
const katexOptions = {
  strict: false,
  errorColor: '#cc0000',
};

function ChatMessage({ message, isStreaming = false, pendingFormula = false }) {
  const navigate = useNavigate();
  const isUser = message.role === 'user';

  const handleVisualizationClick = (route) => {
    navigate(route);
  };

  // 确定显示内容
  const displayContent = message.content || '';

  // 调试日志 - 打印完整内容
  console.log('[ChatMessage] role:', message.role, 'content length:', displayContent.length, 'isStreaming:', isStreaming);
  console.log('[ChatMessage] COMPLETE CONTENT:', displayContent);

  // 检测公式完整性（公式片段缓存逻辑）
  const formulaCheck = checkFormulaComplete(displayContent);
  const hasIncompleteFormula = !formulaCheck.complete;

  // 用户消息：右侧对齐
  if (isUser) {
    return (
      <div className="message user">
        <div className="message-avatar" style={{ backgroundColor: '#e5e7eb', color: '#374151' }}>
          <User size={20} />
        </div>
        <div className="message-content">
          <div className="message-body">
            {displayContent}
          </div>
          <div className="message-time">
            {message.timestamp && new Date(message.timestamp).toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        </div>
      </div>
    );
  }

  // AI 消息：左侧对齐，支持 KaTeX 渲染
  return (
    <div className="message assistant">
      <div className="message-avatar" style={{ backgroundColor: '#f3f4f6', color: '#6b7280' }}>
        <Bot size={20} />
      </div>
      <div className="message-content">
        <div className="message-body">
          {hasIncompleteFormula && !isStreaming ? (
            <div style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #fbbf24', fontFamily: 'monospace' }}>
              <span style={{ color: '#d97706' }}>⚠️ 公式未闭合：</span>
              <code>{displayContent}</code>
            </div>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm, [remarkMath, remarkMathOptions]]}
              rehypePlugins={[[rehypeKatex, katexOptions]]}
              components={{
                code({ node, inline, className, children, ...props }) {
                  return !inline ? (
                    <pre style={{ backgroundColor: '#f3f4f6', padding: '0.75rem', borderRadius: '0.5rem', overflow: 'visible', whiteSpace: 'pre-wrap', margin: '0.75rem 0' }}>
                      <code style={{ fontFamily: 'monospace', fontSize: '0.875rem' }} {...props}>
                        {children}
                      </code>
                    </pre>
                  ) : (
                    <code style={{ backgroundColor: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem', fontFamily: 'monospace', fontSize: '0.875rem', color: '#1f2937' }} {...props}>
                      {children}
                    </code>
                  );
                },
                p({ children }) {
                  return <p style={{ margin: '0.5rem 0', lineHeight: '1.6' }}>{children}</p>;
                },
                ul({ children }) {
                  return <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>{children}</ul>;
                },
                ol({ children }) {
                  return <ol style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>{children}</ol>;
                },
                h1({ children }) {
                  return <h1 style={{ fontSize: '1.5rem', fontWeight: '600', marginTop: '0', marginBottom: '0.5rem' }}>{children}</h1>;
                },
                h2({ children }) {
                  return <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginTop: '0', marginBottom: '0.5rem' }}>{children}</h2>;
                },
                h3({ children }) {
                  return <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginTop: '0', marginBottom: '0.25rem' }}>{children}</h3>;
                },
              }}
            >
              {displayContent}
            </ReactMarkdown>
          )}
        </div>

        {isStreaming && (
          <div style={{ fontSize: '0.875rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#9ca3af', animation: 'pulse 1.5s ease-in-out infinite' }}></span>
            <span>生成中...</span>
          </div>
        )}

        {message.visualization_suggestion && !isStreaming && (
          <VisualizationButton
            suggestion={message.visualization_suggestion}
            onClick={handleVisualizationClick}
          />
        )}

        <div className="message-time">
          {message.timestamp && new Date(message.timestamp).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  );
}

export default ChatMessage;
