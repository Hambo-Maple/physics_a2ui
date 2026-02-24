// ========================================
// 聊天消息组件
// 功能：显示用户/AI消息，支持Markdown渲染、可视化建议按钮
// ========================================

import { User, Bot, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useNavigate } from 'react-router-dom';
import VisualizationButton from './VisualizationButton';
import '@styles/components.css';

function ChatMessage({ message }) {
  const navigate = useNavigate();
  const isUser = message.role === 'user';

  const handleVisualizationClick = (route) => {
    navigate(route);
  };

  return (
    <div className={`message ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-avatar">
        {isUser ? <User size={20} /> : <Bot size={20} />}
      </div>
      <div className="message-content">
        <div className="message-body">
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                // 代码块样式
                code({ node, inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline ? (
                    <pre className="code-block">
                      <code className={className} {...props}>
                        {children}
                      </code>
                    </pre>
                  ) : (
                    <code className="inline-code" {...props}>
                      {children}
                    </code>
                  );
                },
                // 段落样式
                p({ children }) {
                  return <p>{children}</p>;
                },
                // 列表样式
                ul({ children }) {
                  return <ul>{children}</ul>;
                },
                ol({ children }) {
                  return <ol>{children}</ol>;
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {/* 可视化建议按钮 */}
        {message.visualization_suggestion && (
          <VisualizationButton
            suggestion={message.visualization_suggestion}
            onClick={handleVisualizationClick}
          />
        )}

        <div className="message-time">
          {new Date(message.timestamp).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  );
}

export default ChatMessage;
