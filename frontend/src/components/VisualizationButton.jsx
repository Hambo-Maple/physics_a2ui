// ========================================
// 可视化建议按钮组件
// 功能：显示可视化跳转按钮
// ========================================

import { Eye, ArrowRight } from 'lucide-react';
import '@styles/components.css';

function VisualizationButton({ suggestion, onClick }) {
  if (!suggestion) return null;

  const { category, scenario, route } = suggestion;

  return (
    <button
      className="visualization-button"
      onClick={() => onClick(route)}
    >
      <Eye size={18} />
      <div className="viz-button-content">
        <span className="viz-button-label">查看可视化演示</span>
        <span className="viz-button-scenario">
          {category} - {scenario}
        </span>
      </div>
      <ArrowRight size={18} />
    </button>
  );
}

export default VisualizationButton;
