// ========================================
// 错误页面组件
// ========================================

import { Link } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';
import '@styles/visual.css';

function ErrorPage({ error }) {
  return (
    <div className="error-page">
      <div className="error-container">
        <AlertCircle size={64} className="error-icon" />
        <h1>出错了</h1>
        <p className="error-message">
          {error?.message || '页面加载失败，请稍后重试'}
        </p>
        <div className="error-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={18} />
            返回首页
          </Link>
          <button className="btn btn-secondary" onClick={() => window.location.reload()}>
            刷新页面
          </button>
        </div>
      </div>
    </div>
  );
}

export default ErrorPage;
