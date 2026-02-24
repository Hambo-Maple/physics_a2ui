// ========================================
// 应用主组件
// 功能：整合导航栏、路由、布局
// ========================================

import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAppStore } from '@store';
import { Home, Zap, Settings, Menu, X } from 'lucide-react';
import './App.css';

// ========================================
// 导航栏组件
// ========================================

function Navbar() {
  const { sidebarOpen, setSidebarOpen } = useAppStore();
  const location = useLocation();

  const navItems = [
    { path: '/', label: '对话', icon: Home },
    { path: '/visual', label: '可视化', icon: Zap },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <button
            className="menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <h1>物理学习助手</h1>
        </div>

        <ul className="nav-links">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="nav-actions">
          <button className="icon-button" aria-label="Settings">
            <Settings size={20} />
          </button>
        </div>
      </div>
    </nav>
  );
}

// ========================================
// 侧边栏组件
// ========================================

function Sidebar() {
  const { sidebarOpen } = useAppStore();
  const location = useLocation();

  if (!sidebarOpen) return null;

  const quickLinks = [
    { path: '/', label: '聊天对话' },
    { path: '/visual', label: '可视化首页' },
    { path: '/visual/mechanics', label: '力学可视化' },
    { path: '/visual/electromagnetism', label: '电磁学可视化' },
  ];

  return (
    <aside className="sidebar">
      <ul className="sidebar-links">
        {quickLinks.map((link) => (
          <li key={link.path}>
            <Link
              to={link.path}
              className={`sidebar-link ${
                location.pathname === link.path ? 'active' : ''
              }`}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

// ========================================
// 主应用组件
// ========================================

function App() {
  return (
    <div className="app">
      <Navbar />
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default App;
